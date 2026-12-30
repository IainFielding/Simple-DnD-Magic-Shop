import {
  FIXED_VALUE_LOOT, MODULE_ID, PHYSICAL_TYPES, RARITIES, clamp, itemRarity, maxStockLines
} from "../config.mjs";
import { copperPerUnit, itemValueCp, toCopper } from "./pricing.mjs";

/**
 * A Trader's stock lines: the per-item settings the GM controls, and the rules that decide what
 * a given character may see and sell.
 *
 * Stock is the Trader actor's **embedded Items** — real dnd5e documents, so price, rarity,
 * attunement, weight and tooltips all come for free, and `system.quantity` *is* the count. This
 * file owns only the shop-specific settings layered on top, stored in a flag on each embedded
 * item rather than in a map on the actor so they survive duplication and can never orphan.
 *
 * Every function is pure: items arrive as plain objects (a document works too — nothing here
 * calls a method on them), and nothing reads a setting or writes a document.
 *
 * ## Rarity and the "mundane" token
 *
 * A buy filter is a membership test, and a plain steel longsword has no rarity at all. Treating
 * an absent rarity as "fails the rarity filter" would stop a blacksmith buying a sword, so
 * {@link rarityToken} maps it to the explicit token `"mundane"`, which a GM can include or
 * exclude like any other. That is what makes "magic items only" and "no magic items" both
 * expressible with one mechanism.
 */

/** The extra token a buy filter can hold, for gear with no rarity of its own. */
export const MUNDANE = "mundane";

/** Every value a buy filter's rarity list may contain. */
export const FILTER_RARITIES = [MUNDANE, ...RARITIES];

/* -------------------------------------------- */
/*  Stock lines (pure)                          */
/* -------------------------------------------- */

/**
 * @typedef {object} StockLine
 * @property {boolean} unlimited    Never runs out; the tile shows an infinity badge.
 * @property {number|null} overrideCp  Forced list value in copper, before multipliers.
 * @property {number|null} revealAt    Attitude a character needs before they can see this.
 * @property {number} baseQty       The quantity a restock returns this line to.
 */

/** A stock line's defaults: a single, freely visible, normally priced item. */
export function defaultLine() {
  return { unlimited: false, overrideCp: null, revealAt: null, baseQty: 1 };
}

/**
 * Guard one stored stock line field by field, so a hand-edited flag or an older shape can never
 * break the shelf.
 *
 * `overrideCp` and `revealAt` are deliberately nullable rather than zero-defaulted: 0 is a
 * meaningful `revealAt` (visible to a Trader that loathes you) and would be a catastrophic
 * `overrideCp` (a free item). `null` is the only safe way to say "unset".
 * @param {*} raw
 * @returns {StockLine}
 */
export function sanitizeLine(raw) {
  const line = raw && typeof raw === "object" ? raw : {};
  const override = Number(line.overrideCp);
  // Blank means unset, and must be checked before `Number()`: `Number(null)` and `Number("")` are
  // both 0, which made every stored "always visible" line read back as "reveal at 0" — harmless
  // to who could see it, but the Trader Manager then showed a 0 in a field the GM had left empty.
  const blank = line.revealAt === null || line.revealAt === undefined || line.revealAt === "";
  const reveal = blank ? NaN : Number(line.revealAt);
  const base = Number(line.baseQty);
  return {
    unlimited: !!line.unlimited,
    overrideCp: Number.isFinite(override) && override > 0 ? Math.round(override) : null,
    revealAt: Number.isFinite(reveal) ? clamp(Math.round(reveal), 0, 100) : null,
    baseQty: Number.isFinite(base) && base > 0 ? Math.round(base) : 1
  };
}

/**
 * Whether a character with this attitude may see this line at all.
 *
 * Called on the **GM side**, before a context payload is built, so hidden stock never reaches
 * a player's browser rather than merely being hidden by CSS. A player who cannot see a line
 * also cannot name it in a trade intent, because the authoritative path re-checks visibility.
 * @param {StockLine} line
 * @param {number} attitude
 * @returns {boolean}
 */
export function lineVisible(line, attitude) {
  const reveal = sanitizeLine(line).revealAt;
  if ( reveal === null ) return true;
  return clamp(attitude, 0, 100) >= reveal;
}

/**
 * The list value a line prices from: the GM's override when set, else the item's own price.
 * @param {object} item   An Item document or index entry.
 * @param {StockLine} [line]
 * @returns {number}  Copper; 0 means "not for sale".
 */
export function effectiveValueCp(item, line) {
  const override = sanitizeLine(line).overrideCp;
  if ( override !== null ) return override;
  return itemValueCp(item?.system?.price);
}

/**
 * The lowest price override on each kind of thing a Trader stocks, by {@link stockKey}.
 *
 * What a Trader pays for something is capped by this. A GM who marks an 840 gp blade down to
 * 200 gp has said what it is worth *here*; paid for at its list value, the same blade could be
 * bought at the marked-down price and sold straight back for a profit, over and over.
 * @param {{item: object, line: StockLine}[]} entries
 * @returns {Map<string, number>}  Copper, only for goods with an override.
 */
export function overrideCaps(entries) {
  const caps = new Map();
  for ( const { item, line } of entries ?? [] ) {
    const { overrideCp } = sanitizeLine(line);
    if ( overrideCp === null ) continue;
    const key = stockKey(item);
    caps.set(key, Math.min(caps.get(key) ?? Infinity, overrideCp));
  }
  return caps;
}

/**
 * The list value a Trader reckons a character's own item at: its price, or the Trader's own
 * marked-down price for the same thing where that is lower. An override *above* the list value
 * is ignored, so raising a price never raises what the Trader pays.
 * @param {object} item
 * @param {Map<string, number>} caps  From {@link overrideCaps}.
 * @returns {number}  Copper.
 */
export function saleValueCp(item, caps) {
  return Math.min(effectiveValueCp(item, null), caps?.get(stockKey(item)) ?? Infinity);
}

/**
 * Whether a line stays on the Trader, at quantity 0, once its last unit is bought.
 *
 * It has to for a restock to have anything to refill. Two exceptions. A Trader that never
 * restocks has no use for an empty line, and neither has one line of something a character sold
 * in: refilling that would conjure a second copy of a one-off. An overridden line stays whatever
 * else is true, because it is what caps the buy-back price ({@link overrideCaps}).
 * @param {object} item
 * @param {StockLine} line
 * @param {string} restockMode
 * @returns {boolean}
 */
export function keepsEmptyLine(item, line, restockMode) {
  if ( sanitizeLine(line).overrideCp !== null ) return true;
  return restockMode !== "none" && !isBoughtIn(item);
}

/** Whether a line began as something a character sold to the Trader, rather than the GM's stock. */
export function isBoughtIn(item) {
  return item?.flags?.[MODULE_ID]?.boughtIn === true;
}

/**
 * Fold repeated ids in one side of a trade request into a single quantity each.
 *
 * Every line is checked against what is held or stocked, so the same id listed twice would be
 * checked twice against the same count — and three on the shelf could be sold as five.
 * @param {{id: string, qty: number}[]} requests
 * @returns {{id: string, qty: number}[]}  Whole, positive quantities only.
 */
export function mergeRequests(requests) {
  const byId = new Map();
  for ( const request of Array.isArray(requests) ? requests : [] ) {
    const qty = Math.floor(Number(request?.qty) || 0);
    if ( qty > 0 ) byId.set(request.id, (byId.get(request.id) ?? 0) + qty);
  }
  return [...byId].map(([id, qty]) => ({ id, qty }));
}

/**
 * Whether an item trades at full value — a gemstone, an art object or a trade good — so neither
 * Charisma nor attitude moves its price. See `config.mjs#FIXED_VALUE_LOOT` for why.
 *
 * `enabled` is the world setting, injected so this stays pure.
 * @param {object} item
 * @param {boolean} [enabled]
 * @returns {boolean}
 */
export function isFixedValue(item, enabled = true) {
  if ( !enabled || item?.type !== "loot" ) return false;
  return FIXED_VALUE_LOOT.includes(item?.system?.type?.value);
}

/**
 * How many of a line are on the shelf. `Infinity` for an unlimited line, which every caller
 * compares against rather than special-casing.
 * @param {object} item
 * @param {StockLine} [line]
 * @returns {number}
 */
export function availableQty(item, line) {
  if ( sanitizeLine(line).unlimited ) return Infinity;
  const qty = Number(item?.system?.quantity);
  return Number.isFinite(qty) && qty > 0 ? Math.floor(qty) : 0;
}

/* -------------------------------------------- */
/*  Shelf space (pure)                          */
/* -------------------------------------------- */

/**
 * How many more lines a Trader has room for. Never negative: a Trader from before the limit that
 * holds more than it keeps what it has, and simply takes no new lines until it is under.
 * @param {number} lineCount
 * @param {number} [max]  The world's limit, unless given.
 * @returns {number}
 */
export function stockRoom(lineCount, max = maxStockLines()) {
  return Math.max(0, max - Math.max(0, Math.floor(Number(lineCount) || 0)));
}

/**
 * The document to show someone who asks to see an item: its compendium entry where it has one.
 *
 * Shared by the receipt's link and the shop's "View item", so the two always open the same thing.
 * The traded copy is the last resort, not the first: it lives on a Trader the player cannot open,
 * and may be gone once its last unit is bought.
 *
 *  - An item made from a magic item template shows the **template**: a Flame Tongue should open
 *    the Flame Tongue, not the plain longsword it was built on.
 *  - Anything else shows where it was copied from.
 *  - A scroll the shop wrote with nothing else to point at shows its spell.
 *  - Something hand-made that never came from a compendium falls back to the item itself.
 * @param {object} item  A document or its data.
 * @returns {string}  "" when there is nothing at all to point at.
 */
export function sourceUuid(item) {
  const madeFrom = item?.flags?.[MODULE_ID]?.madeFrom;
  return madeFrom?.template || item?._stats?.compendiumSource || madeFrom?.spell || item?.uuid || "";
}

/**
 * The key two items must share to sit on one stock line: type, name and image.
 *
 * The image is part of it because a GM uses it to tell things apart. A folder of "Potion of
 * Healing" copies each given its own bottle, or the same sword re-skinned per region, are the same
 * item by every other measure — but merged into one line, all but one picture silently vanished.
 * @param {{type: string, name: string, img?: string}} item
 * @returns {string}
 */
export function stockKey(item) {
  return `${item?.type}:${item?.name}:${item?.img ?? ""}`;
}

/**
 * How many new lines a sale would add to a Trader's shelves.
 *
 * A sold item merges into a line with the same {@link stockKey} (see `trade/transaction.mjs`), so
 * only the goods the Trader does not already stock take up room — and two of the same thing sold in
 * one deal take up one.
 * @param {{type: string, name: string, img?: string}[]} shelf    What stays on the shelf.
 * @param {{type: string, name: string, img?: string}[]} selling  What the character is handing over.
 * @returns {number}
 */
export function newLinesFromSale(shelf, selling) {
  const have = new Set((shelf ?? []).map(stockKey));
  const added = new Set();
  for ( const item of selling ?? [] ) {
    const key = stockKey(item);
    if ( !have.has(key) ) added.add(key);
  }
  return added.size;
}

/* -------------------------------------------- */
/*  Moving an item between actors (pure)        */
/* -------------------------------------------- */

/**
 * An item's data, ready to be created on the actor receiving it.
 *
 * Whatever state the item was in belongs to whoever was using it, not to the item: a character
 * who sells the cloak they are attuned to has not sold an *attuned* cloak. Left in, that state
 * travelled — onto the Trader's shelf, and from there to the next buyer, who received it already
 * equipped and attuned without ever spending the attunement slot it costs.
 *
 * Only fields the item's own data actually has are touched, so a type with no attunement does not
 * grow an `attuned: false` it never had.
 * @param {object} source   The item's `toObject()` data. Not modified.
 * @param {number} qty      How many the receiving actor gets.
 * @returns {object}        A new object, without an `_id`.
 */
export function transferData(source, qty) {
  const data = structuredClone(source ?? {});
  delete data._id;
  const system = data.system && typeof data.system === "object" ? data.system : {};
  data.system = { ...system, quantity: qty };
  if ( "equipped" in system ) data.system.equipped = false;
  if ( "attuned" in system ) data.system.attuned = false;
  return data;
}

/* -------------------------------------------- */
/*  Buy filters (pure)                          */
/* -------------------------------------------- */

/**
 * @typedef {object} BuyFilter
 * @property {boolean} allowAll    Take anything; the lists are ignored.
 * @property {string[]} types      dnd5e item types accepted; empty means "any type".
 * @property {string[]} rarities   Rarity tokens accepted; empty means "any rarity".
 */

/** A Trader that buys anything, which is the friendliest default. */
export function defaultBuyFilter() {
  return { allowAll: true, types: [], rarities: [] };
}

/**
 * Guard a stored buy filter, dropping any type or rarity the system no longer knows.
 * @param {*} raw
 * @returns {BuyFilter}
 */
export function sanitizeBuyFilter(raw) {
  const f = raw && typeof raw === "object" ? raw : {};
  const list = (value, allowed) => (Array.isArray(value) ? value : [])
    .filter(v => allowed.includes(v));
  return {
    allowAll: f.allowAll !== false,
    types: list(f.types, PHYSICAL_TYPES),
    rarities: list(f.rarities, FILTER_RARITIES)
  };
}

/**
 * The rarity token an item filters as: its normalised rarity, or {@link MUNDANE}.
 * @param {object} item
 * @returns {string}
 */
export function rarityToken(item) {
  return itemRarity(item) || MUNDANE;
}

/**
 * Whether a Trader will buy an item, and if not, why not.
 *
 * The reason matters as much as the verdict: a greyed tile with no explanation is a bug report
 * waiting to happen, so every rejection names a localisation key the tile can show on hover.
 *
 * The two hard rules come before the GM's filter, because they are properties of the item
 * rather than preferences: a Trader cannot buy something that is not physical gear, and cannot
 * put a price on something with no value.
 * @param {object} item
 * @param {BuyFilter} [filter]
 * @param {StockLine} [line]   When selling *to* a Trader there is no line; only the item.
 * @returns {{accepted: boolean, reason: string|null}}  `reason` is a key below
 *   `sogrom-simple-dnd5e-magic-shop.reject`.
 */
export function acceptsItem(item, filter, line) {
  if ( !PHYSICAL_TYPES.includes(item?.type) ) return { accepted: false, reason: "notPhysical" };
  if ( effectiveValueCp(item, line) <= 0 ) return { accepted: false, reason: "unpriced" };

  const f = sanitizeBuyFilter(filter);
  if ( f.allowAll ) return { accepted: true, reason: null };

  if ( f.types.length && !f.types.includes(item.type) ) {
    return { accepted: false, reason: "wrongType" };
  }
  if ( f.rarities.length && !f.rarities.includes(rarityToken(item)) ) {
    return { accepted: false, reason: "wrongRarity" };
  }
  return { accepted: true, reason: null };
}

/* -------------------------------------------- */
/*  GM price-override inputs (pure)             */
/* -------------------------------------------- */

/**
 * Parse the GM's price-override inputs (a number and a denomination) into copper.
 *
 * Blank, non-numeric and non-positive all mean "no override" — never a free item. That is why
 * this returns `null` rather than 0: 0 would be stored as a price.
 * @param {string|number} value
 * @param {string} [denomination]
 * @returns {number|null}
 */
export function parsePriceInput(value, denomination = "gp") {
  const raw = String(value ?? "").trim();
  if ( !raw ) return null;
  const amount = Number(raw);
  if ( !Number.isFinite(amount) || amount <= 0 ) return null;
  const cp = toCopper(amount, denomination);
  return cp > 0 ? cp : null;
}

/**
 * Re-express copper as the largest denomination that divides it cleanly, for pre-filling the
 * override inputs: 1500 becomes 15 gp, 30 becomes 3 sp, 7 stays 7 cp.
 *
 * Without this, reopening the stock table would show a GM's "15 gp" override back to them as
 * "1500 cp", which reads as though the module had mangled it.
 * @param {number} cp
 * @returns {{value: number, denomination: string}}
 */
export function cpToPriceParts(cp) {
  const value = Math.max(0, Math.round(Number(cp) || 0));
  if ( value > 0 ) {
    for ( const denomination of ["pp", "gp", "ep", "sp"] ) {
      const per = copperPerUnit(denomination);
      if ( per > 1 && value % per === 0 ) return { value: value / per, denomination };
    }
  }
  return { value, denomination: "cp" };
}
