// Usage: node scripts/render.mjs brands/<brand>/posts/<slug>/index.html
// Saves each .slide as out/01.png, 02.png, ... plus out/preview.jpg. Exits 1 if it finds a problem.
import { mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/render.mjs brands/<brand>/posts/<slug>/index.html");
  process.exit(1);
}

const out = path.join(path.dirname(path.resolve(file)), "out");
const problems = [];
const browser = await chromium.launch({ channel: "chrome" });

try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
  page.on("requestfailed", (r) => problems.push(`failed to load ${r.url()}`));
  page.on("response", (r) => r.status() >= 400 && problems.push(`HTTP ${r.status()} for ${r.url()}`));
  await page.goto(pathToFileURL(path.resolve(file)).href, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  const slides = await page.locator(".slide").all();
  if (!slides.length) throw new Error(`No element with class "slide" in ${file}`);

  await mkdir(out, { recursive: true });
  // A shorter re-render must not leave old slides behind.
  for (const name of await readdir(out)) if (/^\d+\.png$/.test(name)) await rm(path.join(out, name));

  const images = [];
  const sizes = new Set();
  for (const [i, slide] of slides.entries()) {
    const name = `${String(i + 1).padStart(2, "0")}.png`;
    const cutOff = await slide.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const found = [];
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!node.data.trim() || !node.parentElement.checkVisibility({ visibilityProperty: true })) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        const outside = [...range.getClientRects()].some(
          (r) =>
            r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1
        );
        if (outside) found.push(node.data.trim().slice(0, 60));
      }
      return found;
    });
    problems.push(...cutOff.map((text) => `${name}: text runs off the slide: "${text}"`));

    const png = await slide.screenshot({ path: path.join(out, name), animations: "disabled" });
    const size = `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
    sizes.add(size);
    images.push(png);
    console.log(`${path.join(out, name)} ${size}`);
  }
  if (sizes.size > 1) problems.push(`slides differ in size: ${[...sizes].join(", ")}`);

  const sheet = await browser.newPage({ viewport: { width: Math.min(images.length, 4) * 410 - 10, height: 100 } });
  await sheet.setContent(
    `<body style="margin:0;display:flex;flex-wrap:wrap;gap:10px;align-items:start">` +
      images.map((png) => `<img width="400" src="data:image/png;base64,${png.toString("base64")}">`).join("")
  );
  await sheet.screenshot({ path: path.join(out, "preview.jpg"), type: "jpeg", quality: 70, fullPage: true });
  console.log(path.join(out, "preview.jpg"));
} finally {
  await browser.close();
}

if (problems.length) {
  console.error(`\nProblems to fix:\n${problems.map((p) => `- ${p}`).join("\n")}`);
  process.exitCode = 1;
}
