import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

const render = (t, body) => {
  const dir = mkdtempSync(path.join(tmpdir(), "render-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, "index.html");
  const run = (html) => {
    writeFileSync(file, `<style>body{margin:0}.slide{width:1080px;height:1350px;overflow:hidden}</style>${html}`);
    const { status, stderr } = spawnSync(process.execPath, ["scripts/render.mjs", file], { encoding: "utf8" });
    return { status, stderr, dir, run };
  };
  return run(body);
};

test("exports each slide at its exact size and drops old slides", (t) => {
  const { status, stderr, dir, run } = render(t, `<div class="slide">One</div><div class="slide">Two</div>`);
  assert.equal(status, 0, stderr);
  assert.deepEqual(readdirSync(path.join(dir, "out")).sort(), ["01.png", "02.png", "preview.jpg"]);
  const png = readFileSync(path.join(dir, "out", "02.png"));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1350]);

  run(`<div class="slide">One</div>`);
  assert.deepEqual(readdirSync(path.join(dir, "out")).sort(), ["01.png", "preview.jpg"]);
});

test("reports cut-off text, missing images and mixed sizes", (t) => {
  const { status, stderr } = render(
    t,
    `<div class="slide"><p style="margin-top:1340px">Too low</p><img src="missing.png"></div>
     <div class="slide" style="height:1080px">Square</div>`
  );
  assert.equal(status, 1);
  assert.match(stderr, /01\.png: text runs off the slide: "Too low"/);
  assert.match(stderr, /failed to load .*missing\.png/);
  assert.match(stderr, /slides differ in size: 1080x1350, 1080x1080/);
});

test("fails when there is no slide", (t) => {
  const { status, stderr } = render(t, `<p>Nothing</p>`);
  assert.equal(status, 1);
  assert.match(stderr, /No element with class "slide"/);
});
