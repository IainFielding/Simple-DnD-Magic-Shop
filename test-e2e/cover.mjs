/**
 * Build the module's cover, `assets/cover.webp`, which Foundry shows on its setup screen.
 *
 *   node cover.mjs
 *
 * Composed from `media/shop.webp`, so take that first (`node screenshots.mjs --only=shop`) if the
 * shop has changed. Needs no Foundry, only Playwright and ImageMagick's `magick`.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const inline = (file, type) => `data:${type};base64,${fs.readFileSync(path.join(root, file)).toString("base64")}`;
const shop = inline("media/shop.webp", "image/webp");
const cinzel = fs.readdirSync(path.join(root, "fonts")).find(f => /^cinzel.*\.woff2$/i.test(f));

/** A crop of the 2400x1350 screenshot, scaled to `width`. */
const crop = (x, y, w, h, width, style = "") => {
  const k = width / w;
  return `<i style="display:block;width:${width}px;height:${h * k}px;background:url(${shop}) ${-x * k}px ${-y * k}px/${2400 * k}px;${style}"></i>`;
};

const html = `<style>
  @font-face { font-family: Cinzel; src: url(${inline(`fonts/${cinzel}`, "font/woff2")}); font-weight: 400 900; }
  * { box-sizing: border-box; }
  body { margin: 0; width: 1200px; height: 675px; overflow: hidden; color: #f3ead2; font-family: Cinzel;
    background: radial-gradient(ellipse at 50% 30%, #24303a, #101216 70%); display: flex; flex-direction: column; }
  header { flex: 1; display: flex; align-items: center; justify-content: space-between; padding: 0 36px; text-align: center; }
  header i { border: 3px solid #c9a227; }
  h1 { margin: 0; font-size: 88px; line-height: 1; font-weight: 700; }
  p { margin: 0 0 14px; font-size: 34px; color: #dcb53a; }
  footer { border-top: 3px solid #c9a227; }
</style>
<header>
  ${crop(32, 20, 302, 302, 306)}
  <div><p>Simple D&amp;D</p><h1>Magic<br>Shop</h1></div>
  ${crop(1714, 20, 302, 302, 306)}
</header>
<footer>${crop(1558, 550, 744, 210, 1200, "height:290px")}</footer>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 675 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
const png = path.join(root, "assets", "cover.png");
await page.screenshot({ path: png });
await browser.close();
execFileSync("magick", [png, "-quality", "88", "-define", "webp:method=6", path.join(root, "assets", "cover.webp")]);
fs.rmSync(png);
