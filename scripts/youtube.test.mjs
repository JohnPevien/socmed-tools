import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { captionLines, isBrandFolder, isVideoId, pickCaptions, toTranscript } from "./youtube.mjs";

test("accepts only a video id", () => {
  assert.ok(isVideoId("jNQXAC9IVRw"));
  for (const bad of [undefined, "--exec=calc", "$(whoami)xx", "https://youtu.be/jNQXAC9IVRw", "jNQXAC9IVRw\n"])
    assert.equal(isVideoId(bad), false, bad);
});

test("writes only to a folder directly inside brands", () => {
  assert.ok(isBrandFolder("brands/personal"));
  for (const bad of [undefined, "src", "..", "brands", "brands/../src", "brands/personal/posts"])
    assert.equal(isBrandFolder(bad), false, bad);
});

test("prefers written captions, then automatic ones, in the spoken language", () => {
  const auto = { en: [], "tl-orig": [], tl: [] };
  assert.equal(pickCaptions({ language: "en", subtitles: { de: [], "en-GB": [] }, automatic_captions: auto }), "en-GB");
  assert.equal(pickCaptions({ language: "tl", subtitles: { en: [] }, automatic_captions: auto }), "tl-orig");
  assert.equal(pickCaptions({ language: null, subtitles: {}, automatic_captions: auto }), "tl-orig");
  assert.equal(pickCaptions({ language: "en-US", subtitles: {}, automatic_captions: { en: [] } }), "en");
  assert.equal(pickCaptions({ language: "ja", subtitles: { live_chat: [] }, automatic_captions: { en: [] } }), undefined);
});

test("groups captions into one paragraph per minute", () => {
  const events = [
    { tStartMs: 0 },
    { tStartMs: 1200, segs: [{ utf8: "Hello" }, { utf8: " there" }] },
    { tStartMs: 2000, segs: [{ utf8: "\n" }] },
    { tStartMs: 3000, segs: [{ utf8: "again\nfriend" }] },
    { tStartMs: 65000, segs: [{ utf8: "\n" }] },
    { tStartMs: 3725000, segs: [{ utf8: "Bye" }] },
  ];
  assert.equal(toTranscript(captionLines({ events })), "[0:00] Hello there again friend\n\n[62:00] Bye");
});

test("runs when started through a linked folder", (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "youtube-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  symlinkSync(path.resolve("scripts"), path.join(dir, "link"), "junction");
  const { status, stderr } = spawnSync(process.execPath, [path.join(dir, "link", "youtube.mjs")], { encoding: "utf8" });
  assert.equal(status, 1);
  assert.match(stderr, /Usage/);
});
