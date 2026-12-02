// Saves a homepage screenshot for every URL in src/config/projectsConfig.ts
// to public/assets/images/{slug}.png, where the cards pick them up instantly.
//
//   npm i -D playwright && npx playwright install chromium   (once)
//   npm run shots                       all projects
//   npm run shots -- https://new.site   just one URL
import { createRequire } from "node:module";
import { readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  console.error("Playwright is not installed. Run: npm i -D playwright && npx playwright install chromium");
  process.exit(1);
}

const cli = process.argv.slice(2).filter((a) => a.startsWith("http"));
const config = readFileSync(path.join(root, "src/config/projectsConfig.ts"), "utf8");
const urls = cli.length ? cli : [...config.matchAll(/^\s*"(https?:\/\/[^"]+)"/gm)].map((m) => m[1]);

const out = path.join(root, "public/assets/images");
mkdirSync(out, { recursive: true });

const slug = (u) => new URL(u).hostname.replace(/^www\./, "").split(".")[0];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
for (const url of urls) {
  try {
    await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForTimeout(1500);
    const file = path.join(out, `${slug(url)}.png`);
    await page.screenshot({ path: file });
    console.log("saved", path.relative(root, file));
  } catch (e) {
    console.warn("skipped", url, "-", e.message.split("\n")[0]);
  }
}
await browser.close();
