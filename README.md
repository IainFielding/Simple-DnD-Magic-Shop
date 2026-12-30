<div align="center">

# Simple D&D Magic Shop

**Traders your players can actually haggle with, for Foundry VTT and D&D 5e.**

![Foundry v14.371](https://img.shields.io/badge/Foundry-v14.371-informational)
![D&D 5e v6.1.2](https://img.shields.io/badge/D&D-v6.1.2-informational)
![Latest Release Download Count](https://img.shields.io/github/downloads/IainFielding/Simple-DnD-Magic-Shop/latest/module.zip?label=Downloads)
[![Ko-fi](https://img.shields.io/badge/Ko--fi-sogrom?logo=ko-fi&logoColor=white)](https://ko-fi.com/sogrom)

[Install](#install) · [Your first shop](#your-first-shop) · [For players](#for-players) · [For GMs](#for-gms) · [Settings](#settings) · [API](#for-macro-and-module-authors)

</div>

![Alfira shopping at Dammon's: her pack on the left, his shelves on the right, and the deal on the counter between them](media/shop.webp)

Stock a Trader, post them to chat, and let the party loose. Each player gets the shop at **their own
character's prices**, set by their Charisma and by how much this Trader likes them. They can buy,
sell, barter and haggle. Gold and goods really change hands, and the Trader's purse can run dry.

## See it in action

![Opening the shop from chat, filling the counter, haggling and confirming the trade](media/demo.webp)

Here Alfira opens Dammon's shop from chat, puts a few things on the counter and talks him round. Her
prices drop, and he likes her enough to bring out a suit of armour he had been keeping back.

## Same trident, different price

| Alfira: Charisma 20, and Dammon likes her | Lann Tarv: Charisma 6, and he doesn't |
| :---: | :---: |
| ![Alfira pays about 701 gp](media/price-alfira.webp) | ![Lann Tarv pays 1,079 gp](media/price-lann.webp) |
| Pays **701 gp** | Pays **1,079 gp** |

Hover any price on the counter to see where it comes from. Charisma matters most and goodwill comes
second. Buying something and selling it straight back never turns a profit, even when you mark the price
down, so there is no gold loop to find.

## Install

In Foundry, open **Add-on Modules → Install Module**, paste this manifest URL and press **Install**:

```
https://github.com/IainFielding/Simple-DnD-Magic-Shop/releases/latest/download/module.json
```

You need **Foundry VTT v14** and the **D&D 5e system 6.0.0 or later** in the 6.x line. A GM has to be
logged in for players to shop.

## Your first shop

1. Enable the module, then open the **Trader Manager** from the shop button in the scene controls, or
   from *Configure Settings → Manage Traders*.
2. Press **New Trader**, and give them a name, a portrait and some gold.
3. Pick an archetype, such as Blacksmith, and press **Apply and stock the shelves**.
4. Press **Post to chat**. Players click the card, and they're shopping.

## For players

### Look before you buy

<img src="media/tooltip.webp" alt="Hovering a trident shows its full item card" width="100%">

Hover an item for its full card. Border colours show rarity, and a warning badge marks anything your
character would struggle to use. Double-click or drag an item to put it on the counter, or right-click
for more. You can also search and filter both sides.

### Swap, don't shop

![Bartering a lantern, a scroll and 150 gp for a hood, gloves and a ring from Omeluum](media/barter.webp)

Switch to **Barter** to trade goods for goods, with coins to make up the difference. In **Trade**, what
you sell counts towards what you buy, so the old sword can help pay for the new one.

### Talk them round

<table>
<tr>
<td width="55%"><img src="media/haggle.webp" alt="Choosing how to haggle: Persuasion, Deception, Intimidation or Performance"></td>
<td width="45%"><img src="media/chat.webp" alt="The Trader's card, the haggle roll and the receipt in chat"></td>
</tr>
</table>

Choose Persuasion, Deception, Intimidation or Performance and make the check in front of everyone.
Succeed and the Trader warms to you. Fail and they cool, and you can't try that approach on them again
until tomorrow.

Every deal posts a receipt. Players can also:

- **Look back** at their own past trades with a Trader.
- **Pay from the party fund**, if the GM has made them an owner of the party's Group.

## For GMs

### Start from an archetype

![The Trader Manager's Identity tab, with the Blacksmith archetype chosen](media/manager-identity.webp)

General Store, Blacksmith, Apothecary, Outfitter, Arcanist, Jeweller or Fence: one click sets what a
Trader stocks, what they buy and how often they restock. You can save your own Traders as archetypes
too.

### Fill the shelves your way

![The Stock tab: quantities, restock levels, price overrides and reveal thresholds](media/manager-stock.webp)

- **Drag in** items, a whole folder, or an entire compendium.
- **Browse** your compendiums, or draw from a roll table.
- **Generate** stock by rarity, item type, price and source.
- **Fine-tune** each item: quantity, unlimited supply, your own price, or **Reveal at**, which keeps it
  off the shelf until the Trader likes a character enough.

![Generating stock from a budget for each rarity](media/manager-generator.webp)

### Make real magic items

<img src="media/magic-item.webp" alt="Making a Flame Tongue greatsword" width="480" align="right">

The *Dungeon Master's Guide* gives you Flame Tongue and "Weapon, +1, +2, or +3" as templates, with no
weapon attached.

Press **Magic item…**, choose the enchantment and what it goes on, and your Trader stocks a finished
Flame Tongue greatsword.

**Spell scroll…** does the same for any spell.

<br clear="right">

### Traders who remember

![The Attitudes tab: what Dammon thinks of each character, and the prices that gives them](media/manager-attitudes.webp)

Every Trader has an opinion of every character, from 0 to 100. It rises as they spend, moves when they
haggle, and you can set it whenever the story calls for it.

### A record of every deal

![The Ledger tab: who bought and sold what, and for how much](media/manager-ledger.webp)

### And the rest

- **Show to players** opens the shop on every connected player's screen at once.
- **Choose what a Trader buys** by item type and rarity. Anything else is greyed out, with the reason.
- **Restock** on a timer of in-game days, by hand, or never. Sold-out items come back with the rest.
- **Export and import** a Trader, stock and all, to use in another world.
- **Gems, art and trade goods** change hands at full value, as the rules say. You can switch this off.
- **Matches Ember.** With the Ember module active, both windows take on its look.

## Settings

Find these under *Configure Settings → Module Settings*.

| Setting | Default | What it does |
| --- | --- | --- |
| Pricing | Standard | How hard Traders bargain: **Fair**, **Standard** or **Harsh** |
| Starting attitude | 50 | How Traders feel about someone they've just met |
| Copper spent per point of attitude | 10,000 (100 gp) | How quickly spending earns goodwill |
| Attitude earned per visit | 5 | The most goodwill one in-game day of shopping can earn |
| Good and bad haggles | 5 each | How far a haggle moves a Trader |
| Window style | Windowed | A window, or **Full screen** as pictured here |
| Most items one Trader can stock | 150 | Up to 300. A stack counts once |
| Toolbar button | On | The GM's shortcut to the Trader Manager |

## Good to know

**Prices can't be faked.** A player's client only says what it wants. The GM's client works out the
price, checks the stock and both purses, and settles the whole trade or none of it.

**Hidden stock is not a secret from a determined player.** Items waiting on **Reveal at** never appear
in the shop, but Foundry sends every actor to every connected client, so someone could find them
through the browser console.

## For macro and module authors

The API is at `game.modules.get("sogrom-simple-dnd5e-magic-shop").api`. This GM macro opens a new
blacksmith for business:

```js
const { api } = game.modules.get("sogrom-simple-dnd5e-magic-shop");

const smith = await api.createTrader({ name: "Dammon", greeting: "Honest steel, fair prices." });
await smith.update({ "system.currency.gp": 2000 });
await api.applyArchetype(smith.id, "builtin-blacksmith", { stock: true });
await api.postTraderCard(smith.id);
```

There are hooks for shops, trades, attitudes, restocking and haggling, such as
`simpleMagicShop.tradeCompleted`. Return `false` from a `pre…` hook, such as
`simpleMagicShop.preTrade`, to stop something happening. The full list is in
[scripts/config.mjs](scripts/config.mjs), and every API call is documented in
[scripts/api.mjs](scripts/api.mjs).

<details>
<summary><b>Working on the module</b></summary>

<br>

```bash
npm install
npm run check      # syntax, JSON, localisation keys, packaging, lint and unit tests
```

The end-to-end harness in `test-e2e/` drives a real Foundry with a GM and two players joined at once.
Foundry locks its data folder, so close the app first.

```bash
cd test-e2e
npm install
cp config.example.mjs config.mjs    # then edit the paths
npm run link-module
npm run provision
npm test
npm run screenshots                 # retakes every picture on this page
```

See [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

</details>

## Licence and credits

Freeware: see [LICENSE](LICENSE). The bundled Cinzel and Spectral fonts are SIL OFL 1.1.

**The module includes no game content.** It works with what you already own. The items and portraits
pictured come from separate Foundry modules for *Baldur's Gate 3*, *The Griffon's Saddlebag* and the
official D&D books, and belong to their respective owners.

Unofficial fan content, not affiliated with or endorsed by Wizards of the Coast. Dungeons & Dragons and
D&D are trademarks of Wizards of the Coast.
