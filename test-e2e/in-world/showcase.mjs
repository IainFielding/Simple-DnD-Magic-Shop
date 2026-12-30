/**
 * The set the README's screenshots are taken on: Traders with stocked shelves, two characters at
 * opposite ends of Charisma, a party fund and some history between them.
 *
 * Runs on the GM's client, and **only in the showcase world**: it starts by deleting every actor
 * and chat message there, so that a second run photographs the same scene as the first. The guard
 * in {@link dress} is what keeps that away from a world somebody plays in.
 *
 * Everything on the shelves comes from content modules by name. A name that is not found is
 * reported and skipped, so a renamed item costs one tile rather than the whole run.
 */

const MODULE = "sogrom-simple-dnd5e-magic-shop";
const WORLD = "magicshop-showcase";
const BG3 = "sogrom-baldurs-gate-3-5e.items";
const TGS = "sogrom-griffons-saddlebag.items";
const CLASSES = "dnd-players-handbook.classes";
const FACES = "modules/sogrom-baldurs-gate-3-5e/assets/actors/portraits";

/** World time the history starts at: spring of 1492, mid-morning, on a 365-day year. */
const START = ((1493 * 365 + 96) * 24 + 9) * 3600;

const CHARACTERS = [
  {
    user: "Sam", name: "Alfira", class: "Bard", img: `${FACES}/alfira.webp`, cha: 20, skills: { per: 2, prf: 2, dec: 1 },
    currency: { pp: 40, gp: 3260, ep: 0, sp: 45, cp: 80 },
    pack: {
      [BG3]: ["Phalar Aluve", "Potion of Flying", "Elixir of Bloodlust", "Potion of Invisibility",
        "The Annals of Karsus", "Personal Portrait", "Amulet of Misty Step", "Dagger +2", "Infernal Iron",
        "Lohse's Lute", "Cloth of Authority", "Karabasan's Gift", "Spell Scroll: Cloudkill",
        "Hat Of Uproarious Laughter", "Runepowder Vial", "Sussur Bloom"],
      [TGS]: ["Cat Eye Glasses", "Lucky Bell", "Prism Lantern", "Champagne Saber", "Ribbon of Tongue-Tying"]
    },
    equipped: ["Phalar Aluve", "Amulet of Misty Step", "Cloth of Authority"],
    attuned: ["Amulet of Misty Step", "Phalar Aluve"]
  },
  {
    user: "Robin", name: "Lann Tarv", class: "Fighter", img: `${FACES}/lanntarv.webp`, cha: 6, skills: { itm: 1 },
    currency: { pp: 0, gp: 1840, ep: 0, sp: 12, cp: 5 },
    pack: {
      [BG3]: ["Greataxe +2", "Githyanki Breastplate", "Elixir of Viciousness", "Fake Portrait of a Noble Before His Death"],
      [TGS]: ["Hag's Head Flail"]
    },
    equipped: ["Greataxe +2", "Githyanki Breastplate"], attuned: []
  },
  {
    user: "Casey", name: "Rolan", class: "Wizard", img: `${FACES}/rolan.webp`, cha: 14, skills: { per: 1 },
    currency: { pp: 0, gp: 2100, ep: 0, sp: 0, cp: 0 }, equipped: [], attuned: [],
    pack: { [BG3]: ["Spell Scroll: Cone of Cold", "Quarterstaff +2"], [TGS]: [] }
  },
  {
    user: "Jo", name: "Cordula Eltan", class: "Paladin", img: `${FACES}/cordulaeltan.webp`, cha: 11, skills: {},
    currency: { pp: 0, gp: 1500, ep: 0, sp: 0, cp: 0 }, equipped: [], attuned: [],
    pack: { [BG3]: ["Mace +2", "Chain Mail +2"], [TGS]: [] }
  }
];

const TRADERS = [
  {
    key: "dammon", name: "Dammon", img: `${FACES}/dammon.webp`, archetype: "builtin-blacksmith", gp: 6400,
    greeting: "Infernal iron, if you have it. Honest steel, if you don't.",
    attitudes: { "Alfira": 74, "Lann Tarv": 32, "Rolan": 55, "Cordula Eltan": 83 },
    stock: {
      [BG3]: ["Helldusk Armour", "Balduran's Giantslayer", "Nyrulna", "Duellist's Prerogative", "Crimson Mischief",
        "The Blood of Lathander", "Helm of Balduran", "Viconia's Walking Fortress", "Helldusk Helmet",
        "Helldusk Gloves", "Helldusk Boots", "Dwarven Thrower", "Adamantine Splint Armour", "Flame Enamelled Armour",
        "Armour of Agility", "Armour of Landfall", "Shield of Returning", "Gauntlets of the Warmaster",
        "Infernal Longsword", "Harmonium Halberd", "Hellbeard Halberd", "Everburn Blade", "Adamantine Longsword",
        "Adamantine Scimitar", "Adamantine Shield", "Sussur Greatsword", "Githyanki Greatsword", "Rebound Battleaxe",
        "Combination Axe", "Dwarven Splintmail", "Splint Armour +2", "Rippling Force Mail", "Harmonic Dueller",
        "Magical Hand Crossbow", "Ne'er Misser", "Cold Snap", "Sorrow", "Rapier +2", "Glaive +2"],
      [TGS]: ["Violet King's Promise", "Astral Aegis", "Dragon-Kindled Edge", "Angelic Plate", "Greatbell Maul",
        "Void Render", "Oathkeeper's Resolve", "Shield of the Eldritch Maw", "Warhammer of Eruptions",
        "Rime of the Justicar", "Mirror Aegis", "Storm Sickle", "Spellsword", "Feywatch Shield",
        "Seadevil's Fang", "Sharp Tongue", "Steel Hawk Elite Helm"]
    },
    buys: ["weapon", "equipment", "consumable"],
    lines: {
      "Helldusk Armour": { revealAt: 70 },
      "Balduran's Giantslayer": { revealAt: 90 },
      "Adamantine Longsword": { quantity: 3, baseQty: 3 },
      "Adamantine Shield": { quantity: 2, baseQty: 4 },
      "Angelic Plate": { revealAt: 80, overrideCp: 4_500_000 },
      "Astral Aegis": { overrideCp: 3_800_000 },
      "Cold Snap": { unlimited: true },
      "Combination Axe": { quantity: 2, baseQty: 2 },
      "Rapier +2": { quantity: 4, baseQty: 4 },
      "Glaive +2": { quantity: 2, baseQty: 2 }
    }
  },
  {
    key: "omeluum", name: "Omeluum", img: `${FACES}/omeluum.webp`, archetype: "builtin-arcanist", gp: 9800,
    greeting: "I mean you no harm. I merely wish to do business, and to observe.",
    attitudes: { "Alfira": 58, "Lann Tarv": 44 },
    stock: {
      [BG3]: ["Markoheshkir", "Cloak of the Weave", "Hood of the Weave", "Quickspell Gloves", "Ring of Feywild Sparks",
        "Amulet of Greater Health", "Ring of Blink", "Boots of Psionic Movement", "Mask of Soul Perception",
        "Spell Scroll: Cloudkill", "Spell Scroll: Eyebite", "Spell Scroll: Wall of Ice", "Spell Scroll: Circle of Death",
        "Spell Scroll: Cone of Cold", "Staff of the Emperor", "Helm of Arcane Gate", "Pyroquickness Hat"],
      [TGS]: ["Staff of the Weaver Arcane", "Tome of the Unknowable", "Mastery Gem", "Chronomancer's Eyepiece",
        "Astral Bracelet", "Dream Mantle", "Archivist's Key", "Elemental Dial", "Meta Medallion",
        "Tome of the Dragon's Hoard", "Hat of the Nimbus Mage", "Sash of Sorcerous Synergy", "Stitchwitch's Wand",
        "Ring of the Five Lights", "Eye of the Bookwurm", "Griffon Component Pack", "Ring of the Mute Mage"]
    }
  },
  {
    key: "ethel", name: "Auntie Ethel", img: `${FACES}/auntieethelhuman.webp`, archetype: "builtin-apothecary", gp: 1150,
    greeting: "Come in, petal. Auntie has just the thing for what ails you.",
    attitudes: { "Alfira": 88, "Lann Tarv": 12 },
    stock: {
      [BG3]: ["Potion of Flying", "Potion of Gaseous Form", "Potion of Feather Fall", "Potion of Animal Speaking",
        "Elixir of Cloud Giant Strength", "Elixir of Bloodlust", "Elixir of Universal Resistance", "Elixir of Barkskin",
        "Elixir of Viciousness", "Wyvern Toxin", "Oil of Bane", "Malice", "Sussur Bloom"],
      [TGS]: ["Gorgon Potion", "Oozo (Very Rare)", "Alchemimic", "Hag's Claw", "Hedgewitch's Gardening Gloves"]
    }
  },
  {
    key: "roah", name: "Roah Moonglow", img: `${FACES}/roahmoonglow.webp`, archetype: "builtin-fence", gp: 3300,
    greeting: "No questions asked. None answered, either.",
    attitudes: { "Alfira": 41, "Lann Tarv": 63 },
    stock: {
      [BG3]: ["Gloves of Dexterity", "Killer's Sweetheart", "Ring of Evasion", "Drow Studded Leather Armour",
        "Sussur Dagger", "Personal Portrait", "Runepowder Bomb"],
      [TGS]: ["Shadowcutter", "Shadowshawl", "Pickpocket's Pouch", "Incognito Cane", "Lordly Garrote", "Cinnabar Rapier"]
    }
  },
  {
    key: "volo", name: "Volo's Curiosities", img: `${FACES}/volo.webp`, archetype: "builtin-general", gp: 420,
    greeting: "As described in my forthcoming bestseller, available here, signed!",
    attitudes: { "Alfira": 95, "Lann Tarv": 50 },
    stock: {
      [BG3]: ["Hat Of Uproarious Laughter", "Stolyarof's Table Lute", "Balduran the Sailor", "Envoys at Table"],
      [TGS]: ["Cloche of Surprise Treats", "Hasty Sugarbombs", "Hobbysteed (Uncommon)", "Bubble Collar", "Camper's Respite"]
    }
  },
  {
    key: "araj", name: "Araj Oblodra", img: `${FACES}/arajoblodra.webp`, archetype: "builtin-apothecary", gp: 2750,
    greeting: "A drop of blood is worth more to me than your gold. But I take gold.",
    attitudes: { "Alfira": 47, "Lann Tarv": 55 },
    stock: {
      [BG3]: ["Bloodthirst", "Elixir of Bloodlust", "Potion of Everlasting Vigour"],
      [TGS]: ["Bloodmage Dagger", "Blood Pact Pendants"]
    }
  }
];

/* -------------------------------------------- */

/**
 * Build the whole set.
 * @returns {Promise<{traders: Record<string, string>, characters: Record<string, string>, group: string, missing: string[]}>}
 */
export async function dress() {
  if ( game.world.id !== WORLD ) throw new Error(`refusing to dress "${game.world.id}": it is not the showcase world`);
  const api = game.modules.get(MODULE).api;
  const missing = [];

  await game.settings.set(MODULE, "displayMode", "fullscreen");
  await ChatMessage.deleteDocuments([], { deleteAll: true });
  await Actor.deleteDocuments(game.actors.map(a => a.id));

  // Names to uuids, once per pack rather than once per item.
  const index = {};
  for ( const id of [BG3, TGS] ) {
    index[id] = new Map(game.packs.get(id).index.map(e => [e.name, e.uuid]));
  }
  const uuidsFor = lists => Object.entries(lists).flatMap(([pack, names]) => names.flatMap(name => {
    const uuid = index[pack].get(name);
    if ( !uuid ) missing.push(`${name} (${pack})`);
    return uuid ? [uuid] : [];
  }));

  const characters = {};
  for ( const spec of CHARACTERS ) {
    const items = (await Promise.all(uuidsFor(spec.pack).map(uuid => fromUuid(uuid)))).map(doc => {
      const data = game.items.fromCompendium(doc);
      data.system.quantity ||= 1;
      if ( spec.equipped.includes(doc.name) ) data.system.equipped = true;
      if ( spec.attuned.includes(doc.name) ) data.system.attuned = true;
      if ( doc.name.startsWith("Potion") || doc.name.startsWith("Elixir") ) data.system.quantity = 3;
      return data;
    });
    // A class, for the level and so the proficiency bonus.
    const entry = game.packs.get(CLASSES).index.find(e => e.type === "class" && e.name === spec.class);
    if ( entry ) {
      const data = game.items.fromCompendium(await fromUuid(entry.uuid));
      data.system.levels = 8;
      items.push(data);
    } else missing.push(`${spec.class} (${CLASSES})`);

    const actor = await Actor.create({
      name: spec.name, type: "character", img: spec.img, prototypeToken: { texture: { src: spec.img } },
      system: {
        abilities: { cha: { value: spec.cha }, str: { value: spec.name === "Alfira" ? 10 : 18 } },
        currency: spec.currency,
        // The ability has to be named: an entry created without one is read as a Dexterity skill.
        skills: Object.fromEntries(Object.entries(spec.skills).map(([k, value]) => [k, { value, ability: "cha" }])),
        traits: { weaponProf: { value: ["sim", "mar"] }, armorProf: { value: ["lgt", "med"] } }
      },
      items
    });
    let user = game.users.getName(spec.user);
    if ( user ) await user.update({ character: actor.id });
    else user = await User.create({ name: spec.user, role: CONST.USER_ROLES.PLAYER, character: actor.id });
    await actor.update({ [`ownership.${user.id}`]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER });
    characters[spec.name] = actor.id;
  }

  const group = await Actor.create({
    name: "The Grove Irregulars", type: "group", img: "icons/svg/chest.svg",
    ownership: { default: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER },
    system: {
      members: Object.values(characters).map(actor => ({ actor })),
      currency: { pp: 0, gp: 12500, ep: 0, sp: 0, cp: 0 }
    }
  });

  const traders = {};
  for ( const spec of TRADERS ) {
    const trader = await api.createTrader({ name: spec.name, img: spec.img, greeting: spec.greeting });
    await api.applyArchetype(trader.id, spec.archetype);
    if ( spec.buys ) {
      await trader.update({ [`flags.${MODULE}.buyFilter`]: { allowAll: false, types: spec.buys, rarities: [] } });
    }
    await trader.update({ "system.currency": { pp: 0, gp: spec.gp, ep: 0, sp: 0, cp: 0 } });
    await api.addStock(trader.id, uuidsFor(spec.stock), { synthesize: false });
    for ( const [name, patch] of Object.entries(spec.lines ?? {}) ) {
      const line = trader.items.getName(name);
      if ( line ) await api.setStockLine(trader.id, line.id, patch);
    }
    for ( const [name, value] of Object.entries(spec.attitudes) ) await api.setAttitude(trader.id, characters[name], value);
    traders[spec.key] = trader.id;
  }

  await trade(api, traders, characters);
  return { traders, characters, group: group.id, missing };
}

/**
 * A few settled deals over a tenday, so the ledger, the receipts and the shop's own history have
 * something to say. The attitudes they earn are left in: that is the module working.
 */
async function trade(api, traders, characters) {
  const { dammon, omeluum } = traders;
  const line = (owner, name, qty = 1) => ({ id: game.actors.get(owner).items.getName(name).id, qty });
  const deal = async (hours, traderId, who, { buy = [], sell = [] }) => {
    await game.time.advance(hours * 3600);
    const actor = characters[who];
    await api.trade({
      traderId, actor,
      buy: buy.map(([name, qty]) => line(traderId, name, qty)),
      sell: sell.map(([name, qty]) => line(actor, name, qty))
    });
  };

  // The year 1492, some time in the morning.
  await game.time.set?.(START);
  await deal(1, dammon, "Lann Tarv", { buy: [["Rebound Battleaxe"]] });
  await deal(27, dammon, "Cordula Eltan", { buy: [["Adamantine Shield"]], sell: [["Mace +2"]] });
  await deal(4, dammon, "Lann Tarv", { sell: [["Elixir of Viciousness", 2]] });
  await deal(45, dammon, "Rolan", { buy: [["Rapier +2"]], sell: [["Quarterstaff +2"]] });
  await deal(22, dammon, "Alfira", { buy: [["Adamantine Scimitar"]], sell: [["Dagger +2"]] });
  await deal(30, dammon, "Cordula Eltan", { buy: [["Combination Axe"]], sell: [["Chain Mail +2"]] });
  await deal(3, omeluum, "Alfira", { buy: [["Ring of Feywild Sparks"]] });
  await deal(20, dammon, "Alfira", { buy: [["Harmonium Halberd"]] });
}

/**
 * The set as the last {@link dress} left it, found by name — or null when it is not there to reuse:
 * never dressed, or already traded on by the demo, which leaves the trident off Dammon's shelf.
 */
export async function find() {
  if ( game.world.id !== WORLD ) throw new Error(`"${game.world.id}" is not the showcase world`);
  const ids = specs => Object.fromEntries(specs.map(s => [s.key ?? s.name, game.actors.getName(s.name)?.id]));
  const traders = ids(TRADERS);
  const characters = ids(CHARACTERS);
  const group = game.actors.find(a => a.type === "group")?.id;
  if ( !group || ![...Object.values(traders), ...Object.values(characters)].every(Boolean) ) return null;
  if ( !game.actors.get(traders.dammon).items.getName("Nyrulna") ) return null;
  return { traders, characters, group };
}
