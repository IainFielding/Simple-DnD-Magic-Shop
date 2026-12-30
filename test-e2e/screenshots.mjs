/**
 * Take the README's screenshots: `media/*.webp`, from a live world with a GM and a player joined.
 *
 *   node screenshots.mjs                  # dress the showcase world and take everything
 *   node screenshots.mjs --keep           # reuse the last set, unless the demo has traded on it
 *   node screenshots.mjs --only=shop,gm   # some of the groups: shop, gm, prices, demo
 *
 * It uses a world of its own, `magicshop-showcase`, which it creates and rebuilds on every run (see
 * `in-world/showcase.mjs`). Needs ImageMagick's `magick` on the PATH for the WebP conversion. If a
 * Foundry is already serving that world on the harness's port it is used and left running.
 */

import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { DATA_DIR, FOUNDRY_ROOT, MODULE_ID, PORT } from "./config.mjs";
import { portInUse, startFoundry } from "./lib/server.mjs";
import { Session } from "./lib/session.mjs";

const run = promisify(execFile);
const WORLD = "magicshop-showcase";
const MEDIA = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "media");
const MODULES = [
  MODULE_ID, "dnd-players-handbook", "dnd-dungeon-masters-guide", "sogrom-baldurs-gate-3-5e",
  "sogrom-griffons-saddlebag", "dnd-heroes-faerun", "dnd-ravenloft-horrors-within", "dnd-forge-artificer"
];
const VIEW = { viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.5 };

const argv = process.argv.slice(2);
const only = argv.find(a => a.startsWith("--only="))?.slice(7).split(",");
const wants = group => !only || only.includes(group);

/** Every client opened, so they can be closed whatever happened. */
const sessions = [];

async function main() {
  fs.mkdirSync(MEDIA, { recursive: true });
  ensureWorld();
  const server = await portInUse() ? null : await startFoundry(WORLD);
  try {
    const gm = await open();
    // Before anything is written: a server already on this port may be serving somebody's own world,
    // and `enable` would rewrite which modules it has on.
    const world = await gm.eval(() => game.world.id);
    if ( world !== WORLD ) throw new Error(`port ${PORT} is serving "${world}", not "${WORLD}"; stop that server first`);
    await enable(gm, MODULES);
    // The demo really trades, so a set it has been played on is dressed again whatever was asked.
    const kept = argv.includes("--keep") ? await gm.inWorld("showcase.mjs", "find") : null;
    const set = kept ?? await gm.inWorld("showcase.mjs", "dress");
    if ( set.missing?.length ) console.warn(`not found, so left off the shelves: ${set.missing.join(", ")}`);

    const player = await open("Sam");
    // Different clients, so they can work at the same time. Within one, order matters.
    await Promise.all([
      (async () => {
        if ( wants("gm") ) await managerShots(gm, set);
        if ( wants("prices") ) await priceShots(gm, set);
      })(),
      wants("shop") ? shopShots(player, set) : null
    ]);
    // Last, because it trades: everything above photographs the set as it was dressed.
    if ( wants("demo") ) await demo(gm, player, set);
    for ( const s of sessions ) for ( const line of s.errors() ) console.warn(`${s.userName}: ${line.slice(0, 300)}`);
  } finally {
    // The Gamemaster last, and back to setup when the server is ours to stop: that is what closes the
    // databases cleanly, and stopping the server is a hard kill on Windows.
    const [gm, ...players] = sessions;
    await Promise.all(players.map(s => s.close()));
    await gm?.close({ returnToSetup: !!server });
    await server?.stop();
  }
}

/* -------------------------------------------- */
/*  The world                                   */
/* -------------------------------------------- */

/** Write the showcase world's manifest, stamped with whatever Foundry and dnd5e are installed. */
function ensureWorld() {
  const file = path.join(DATA_DIR, "worlds", WORLD, "world.json");
  const json = p => JSON.parse(fs.readFileSync(p, "utf8"));
  const { release } = json(path.join(FOUNDRY_ROOT, "package.json"));
  const world = {
    playtime: 0, lastPlayed: "", ...(fs.existsSync(file) ? json(file) : {}),
    id: WORLD, title: "Magic Shop Showcase", system: "dnd5e",
    description: "<p>README screenshots for the Simple D&amp;D Magic Shop. Rebuilt by test-e2e/screenshots.mjs.</p>",
    coreVersion: `${release.generation}.${release.build}`,
    systemVersion: json(path.join(DATA_DIR, "systems", "dnd5e", "system.json")).version
  };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(world, null, 2)}\n`);
}

async function open(user) {
  const session = await Session.open({ ...VIEW, ...(user ? { user } : {}) });
  sessions.push(session);
  return session;
}

/** Enable exactly these modules, reloading only if that changed anything. */
async function enable(gm, modules) {
  const changed = await gm.eval(async wanted => {
    const before = game.settings.get("core", "moduleConfiguration") ?? {};
    const after = Object.fromEntries([...game.modules.keys()].map(id => [id, wanted.includes(id)]));
    const differs = Object.keys(after).some(id => !!before[id] !== after[id]);
    if ( differs ) await game.settings.set("core", "moduleConfiguration", after);
    return differs;
  }, modules);
  if ( !changed ) return;
  await gm.page.reload({ waitUntil: "domcontentloaded" });
  await gm.waitForReady();
}

/* -------------------------------------------- */
/*  Camera                                      */
/* -------------------------------------------- */

/** Save a screenshot as `media/<name>.webp`. `clip` is in CSS pixels. */
async function shoot(session, name, clip) {
  await quiet(session);
  const png = path.join(MEDIA, `${name}.png`);
  await session.page.screenshot({ path: png, ...(clip ? { clip } : {}) });
  await run("magick", [png, "-quality", "86", "-define", "webp:method=6", path.join(MEDIA, `${name}.webp`)]);
  fs.rmSync(png);
  console.log(`  ${name}`);
}

/** The box around everything matching `selectors`, with a margin, kept on screen. */
async function around(session, selectors, margin = 16) {
  return session.eval(({ selectors, margin }) => {
    const boxes = selectors.flatMap(s => [...document.querySelectorAll(s)]).map(e => e.getBoundingClientRect())
      .filter(b => b.width && b.height);
    if ( !boxes.length ) throw new Error(`nothing on screen matches ${selectors.join(", ")}`);
    const x = Math.max(0, Math.min(...boxes.map(b => b.left)) - margin);
    const y = Math.max(0, Math.min(...boxes.map(b => b.top)) - margin);
    return {
      x, y,
      width: Math.min(innerWidth, Math.max(...boxes.map(b => b.right)) + margin) - x,
      height: Math.min(innerHeight, Math.max(...boxes.map(b => b.bottom)) + margin) - y
    };
  }, { selectors, margin });
}

/** Clear toasts, which would otherwise sit across the top of every picture. */
const quiet = session => session.eval(() => ui.notifications.clear());

/** Move the pointer to where it hovers nothing, and let any tooltip go. */
async function rest(session) {
  await session.page.mouse.move(800, 885);
  await session.eval(() => game.tooltip.deactivate());
  await pause(session, 900);
}

const pause = (session, ms = 500) => session.page.waitForTimeout(ms);
const tile = (name, panel = "") => `${panel} .shop-tile[data-name="${name}"] .shop-tile-button`;
const PACK = ".shop-panel--pack";
const SHELVES = ".shop-panel--stock";

/** Open one shop, closing any other window first. */
async function openShop(session, traderId, actorId) {
  await session.eval(async ({ id, traderId, actorId }) => {
    for ( const app of foundry.applications.instances.values() ) {
      if ( app.constructor.name === "ShopApp" ) await app.close({ animate: false });
    }
    await game.modules.get(id).api.openShop(traderId, { actor: actorId });
  }, { id: MODULE_ID, traderId, actorId });
  await session.page.waitForLoadState("networkidle").catch(() => {});
  await pause(session, 900);
}

/** Double-click tiles onto the counter. */
async function stage(session, names, panel = SHELVES) {
  for ( const name of names ) {
    await session.page.locator(tile(name, panel)).dblclick();
    await pause(session, 200);
  }
  await rest(session);
}

/* -------------------------------------------- */
/*  Shots                                       */
/* -------------------------------------------- */

async function shopShots(player, set) {
  const { page } = player;
  await openShop(player, set.traders.dammon);
  await stage(player, ["Karabasan's Gift", "Champagne Saber", "Potion of Flying"], PACK);
  await stage(player, ["Duellist's Prerogative", "Shield of Returning", "Infernal Longsword", "Crimson Mischief"]);
  await shoot(player, "shop");

  // The item card on hover.
  await page.locator(tile("Nyrulna", SHELVES)).hover();
  await pause(player, 1500);
  await shoot(player, "tooltip", { x: 736, y: 226, width: 864, height: 674 });
  await rest(player);

  // Barter: goods against goods, with coin to balance.
  await openShop(player, set.traders.omeluum);
  await page.locator('[data-action="setMode"][data-mode="barter"]').click();
  await stage(player, ["Prism Lantern", "Spell Scroll: Cloudkill", "Karabasan's Gift"], PACK);
  await stage(player, ["Hood of the Weave", "Quickspell Gloves", "Ring of the Five Lights"]);
  await page.locator('[data-shop-coin="gp"]').fill("150");
  await rest(player);
  await shoot(player, "barter");

  await page.locator('[data-action="haggle"]').click();
  await pause(player, 700);
  await shoot(player, "haggle", await around(player, [".sogrom-shop-dialog"], 24));
  await page.keyboard.press("Escape");
  await pause(player);
}

async function managerShots(gm, set) {
  const { page } = gm;
  await gm.eval(id => { game.modules.get(id).api.openManager(); }, MODULE_ID);
  await pause(gm, 1200);
  await page.locator(`[data-trader-id="${set.traders.dammon}"] [data-action="selectTrader"]`).click();
  await pause(gm);
  await page.locator('[data-shop-field="view.archetype"]').selectOption("builtin-blacksmith");
  await pause(gm);
  for ( const tab of ["identity", "stock", "attitudes", "ledger"] ) {
    await page.locator(`[data-action="selectTab"][data-tab="${tab}"]`).click();
    await pause(gm, 700);
    // The two tables end well short of the window; the picture need not show the empty floor.
    const short = ["attitudes", "ledger"].includes(tab);
    await shoot(gm, `manager-${tab}`, short ? { x: 0, y: 0, width: 1600, height: 560 } : undefined);
  }
  await page.locator('[data-action="selectTab"][data-tab="stock"]').click();
  await pause(gm);
  await page.locator('[data-action="toggleGenerator"]').click();
  await pause(gm, 2500);
  await shoot(gm, "manager-generator");
  await page.locator('[data-action="toggleGenerator"]').click();
  await page.locator('[data-action="makeMagicItem"]').click();
  await page.locator(".sogrom-shop-dialog [name=template]").waitFor({ timeout: 40_000 });
  await gm.eval(() => {
    const pick = (name, match) => {
      const select = document.querySelector(`.sogrom-shop-dialog [name=${name}]`);
      const option = [...select.options].find(o => match.test(o.textContent));
      if ( !option ) return;
      select.value = option.value;
      select.dispatchEvent(new Event("change"));
    };
    pick("template", /^Flame Tongue/);
    return new Promise(resolve => setTimeout(() => { pick("base", /^Greatsword/); resolve(); }, 1500));
  });
  await pause(gm);
  await shoot(gm, "magic-item", await around(gm, [".sogrom-shop-dialog"], 24));
  await page.keyboard.press("Escape");
  await gm.eval(async () => {
    for ( const app of foundry.applications.instances.values() ) {
      if ( app.constructor.name === "TraderManagerApp" ) await app.close({ animate: false });
    }
  });
}

/** One item, two characters: the breakdown behind each one's price. */
async function priceShots(gm, set) {
  for ( const [name, file] of [["Alfira", "price-alfira"], ["Lann Tarv", "price-lann"]] ) {
    await openShop(gm, set.traders.dammon, set.characters[name]);
    await stage(gm, ["Nyrulna"]);
    await gm.page.locator(".shop-staged-line").hover();
    await pause(gm, 1200);
    await shoot(gm, file, { x: 0, y: 0, width: 1032, height: 540 });
  }
}

/**
 * The animated walk-through, and the chat log it leaves behind: open the shop from the card, look
 * at an item, fill the counter, haggle, confirm.
 */
async function demo(gm, player, set) {
  const { page } = player;
  const frames = [];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "magic-shop-demo-"));
  /** One frame, held for `hold` hundredths of a second. */
  const frame = async hold => {
    const file = path.join(dir, `${String(frames.length).padStart(3, "0")}.png`);
    await page.screenshot({ path: file });
    frames.push("-delay", String(hold), file);
  };
  const point = async locator => {
    await locator.hover();
    await pause(player, 120);
  };

  await player.eval(async () => {
    for ( const app of foundry.applications.instances.values() ) {
      if ( app.constructor.name === "ShopApp" ) await app.close({ animate: false });
    }
    // Screenshots have no pointer in them, so draw one.
    const cursor = document.createElement("div");
    cursor.id = "demo-cursor";
    cursor.popover = "manual";
    cursor.innerHTML = `<svg width="26" height="26" viewBox="0 0 24 24"><path d="M4 2l15 11-7 1 4 7-3 1-4-7-5 5z" fill="#fff" stroke="#000" stroke-width="1.5"/></svg>`;
    cursor.style.cssText = "position:fixed;inset:auto;margin:0;padding:0;border:0;background:none;overflow:visible;pointer-events:none;z-index:2147483647";
    document.body.append(cursor);
    cursor.showPopover();
    addEventListener("mousemove", e => {
      cursor.style.left = `${e.clientX - 3}px`;
      cursor.style.top = `${e.clientY - 2}px`;
      // Re-shown so it stays above whatever joined the top layer since.
      cursor.hidePopover();
      cursor.showPopover();
    }, true);
    await ui.sidebar.changeTab("chat", "primary");
    ui.sidebar.expand();
  });
  await gm.eval(async ({ id, trader }) => {
    if ( game.paused ) game.togglePause(false, { broadcast: true });
    await ChatMessage.deleteDocuments([], { deleteAll: true });
    await game.modules.get(id).api.postTraderCard(trader);
  }, { id: MODULE_ID, trader: set.traders.dammon });
  await pause(player, 900);
  await quiet(player);

  const card = page.locator("#sidebar [data-shop-trader]").last();
  await frame(120);
  await point(card);
  await frame(80);
  await card.click();
  await page.locator(tile("Nyrulna", SHELVES)).waitFor();
  await pause(player, 900);
  await frame(140);
  await page.locator(tile("Nyrulna", SHELVES)).hover();
  await pause(player, 1200);
  await frame(220);
  for ( const [name, panel] of [["Nyrulna", SHELVES], ["Shield of Returning", SHELVES], ["Champagne Saber", PACK]] ) {
    await player.eval(() => game.tooltip.deactivate());
    await page.locator(tile(name, panel)).dblclick();
    await pause(player, 250);
    await player.eval(() => game.tooltip.deactivate());
    await pause(player, 250);
    await frame(90);
  }
  const haggle = page.locator('[data-action="haggle"]');
  await point(haggle);
  await haggle.click();
  await pause(player, 700);
  await frame(170);
  await page.locator('.sogrom-shop-dialog button[data-action="ok"]').click();
  await pause(player, 1600);
  await frame(230);
  const confirm = page.locator('[data-action="confirmTrade"]');
  await point(confirm);
  await quiet(player);
  await frame(90);
  await confirm.click();
  await pause(player, 1500);
  await frame(150);
  await page.locator('.sogrom-shop [data-action="closeShell"]').click();
  await pause(player, 1200);
  await quiet(player);
  await pause(player, 300);
  await frame(320);

  await run("magick", [...frames, "-resize", "1200x", "-loop", "0", "-quality", "78", path.join(MEDIA, "demo.webp")],
    { maxBuffer: 1 << 26 });
  fs.rmSync(dir, { recursive: true });
  console.log("  demo");

  await player.eval(() => document.querySelector("#demo-cursor")?.remove());
  await shoot(player, "chat", await around(player, ["#sidebar .chat-message"], 8));
}

await main();
