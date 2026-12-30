import { beforeEach, describe, expect, it, vi } from "vitest";
import { MODULE_ID } from "../scripts/config.mjs";
import { bookSpend, clearHistory, newTraderData } from "../scripts/data/trader.mjs";
import { planTrade } from "../scripts/trade/transaction.mjs";

/** An item as planning reads it. */
const item = (id, { name = id, quantity = 1, gp = 10, flags = {} } = {}) => ({
  id, name, type: "weapon", img: "icons/a.webp",
  system: { quantity, price: { value: gp, denomination: "gp" } },
  flags: { [MODULE_ID]: flags }
});

/** An actor holding these items, with a purse deep enough not to be the point. */
function actor(id, items, flags = {}) {
  const map = new Map(items.map(i => [i.id, i]));
  const doc = {
    id, name: id,
    flags: { [MODULE_ID]: { startingAttitude: 50, ...flags } },
    system: { currency: { gp: 100_000 }, abilities: { cha: { value: 20, mod: 5 } } },
    items: { get: key => map.get(key), contents: items, [Symbol.iterator]: () => map.values() },
    setFlag: vi.fn(async (scope, path, value) => foundrySet(doc.flags[scope], path, value))
  };
  for ( const i of items ) i.parent = doc;
  return doc;
}

function foundrySet(target, path, value) {
  const keys = path.split(".");
  const last = keys.pop();
  for ( const key of keys ) target = target[key] ??= {};
  target[last] = value;
}

const intent = (buy = [], sell = []) => ({ mode: "trade", buy, sell });

describe("planTrade with an id repeated", () => {
  it("will not buy more than is stocked by asking twice", () => {
    const trader = actor("trader", [item("sword", { quantity: 3 })]);
    const buyer = actor("buyer", []);
    expect(() => planTrade({ trader, actor: buyer, intent: intent([{ id: "sword", qty: 3 }, { id: "sword", qty: 2 }]) })).toThrow();
    const plan = planTrade({ trader, actor: buyer, intent: intent([{ id: "sword", qty: 1 }, { id: "sword", qty: 2 }]) });
    expect(plan.buying.map(l => l.qty)).toEqual([3]);
  });

  it("will not pay for more than the character holds", () => {
    const trader = actor("trader", []);
    const seller = actor("seller", [item("gem", { quantity: 5 })]);
    expect(() => planTrade({ trader, actor: seller, intent: intent([], [{ id: "gem", qty: 5 }, { id: "gem", qty: 4 }]) })).toThrow();
  });
});

describe("a marked-down price", () => {
  const sword = { name: "Nyrulna", gp: 840 };

  it("caps what the Trader pays, so buying and selling back loses money", () => {
    const trader = actor("trader", [item("a", { ...sword, quantity: 2, flags: { overrideCp: 20_000 } })]);
    const player = actor("player", [item("b", sword)]);
    const { costCp } = planTrade({ trader, actor: player, intent: intent([{ id: "a", qty: 1 }]) });
    const { creditCp } = planTrade({ trader, actor: player, intent: intent([], [{ id: "b", qty: 1 }]) });
    expect(creditCp).toBeGreaterThan(0);
    expect(creditCp).toBeLessThanOrEqual(costCp);
  });

  it("still caps it once the last one has been bought", () => {
    const line = item("a", { ...sword, flags: { overrideCp: 20_000 } });
    const trader = actor("trader", [line], { restock: { mode: "none" } });
    const player = actor("player", [item("b", sword)]);
    expect(planTrade({ trader, actor: player, intent: intent([{ id: "a", qty: 1 }]) }).buying[0].keepEmpty).toBe(true);
    line.system.quantity = 0;
    expect(planTrade({ trader, actor: player, intent: intent([], [{ id: "b", qty: 1 }]) }).selling[0].valueCp).toBe(20_000);
  });

  it("does not raise what the Trader pays when it is marked up", () => {
    const trader = actor("trader", [item("a", { ...sword, flags: { overrideCp: 200_000 } })]);
    const player = actor("player", [item("b", sword)]);
    expect(planTrade({ trader, actor: player, intent: intent([], [{ id: "b", qty: 1 }]) }).selling[0].valueCp).toBe(84_000);
  });
});

describe("the last of a line", () => {
  const kept = (flags, restock) => planTrade({
    trader: actor("trader", [item("a", { flags })], { restock }),
    actor: actor("buyer", []),
    intent: intent([{ id: "a", qty: 1 }])
  }).buying[0].keepEmpty;

  it("stays for a restock to refill", () => {
    expect(kept({}, { mode: "time" })).toBe(true);
    expect(kept({}, { mode: "manual" })).toBe(true);
  });

  it("goes when nothing will refill it, or a character sold it in", () => {
    expect(kept({}, { mode: "none" })).toBe(false);
    expect(kept({ boughtIn: true }, { mode: "time" })).toBe(false);
  });
});

describe("a new Trader's restock clock", () => {
  beforeEach(() => { game.time.worldTime = 25_920_000; });

  it("starts when it is made or copied", () => {
    expect(newTraderData({ name: "A" }).flags[MODULE_ID].restock.lastAt).toBe(25_920_000);
    const copy = clearHistory({ flags: { [MODULE_ID]: { restock: { mode: "time", days: 3, lastAt: 5 } } } });
    expect(copy.flags[MODULE_ID].restock).toEqual({ mode: "time", days: 3, lastAt: 25_920_000 });
  });
});

describe("bookSpend", () => {
  const trader = attitude => actor("trader", [], {
    attitude: { pc: attitude }, attitudeGain: { cpPerPoint: 100, capPerVisit: 5 }
  });

  it("reports only what the attitude moved by", async () => {
    expect((await bookSpend(trader(50), "pc", 300)).points).toBe(3);
    expect((await bookSpend(trader(99), "pc", 300)).points).toBe(1);
    expect((await bookSpend(trader(100), "pc", 300)).points).toBe(0);
  });

  it("reports nothing when a listener refuses the change", async () => {
    const call = vi.spyOn(Hooks, "call").mockReturnValue(false);
    expect((await bookSpend(trader(50), "pc", 300)).points).toBe(0);
    call.mockRestore();
  });
});
