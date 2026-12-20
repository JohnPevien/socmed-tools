import { describe, expect, it } from "vitest";
import {
  analyzeTikTokBio,
  enforceMaxPinned,
  formatTikTokLinkDisplay,
  TIKTOK_BIO_MAX_CHARS,
  TIKTOK_BIO_MAX_LINES,
  TIKTOK_MAX_PINNED,
  type PinnableVideo,
} from "../helpers";

/* ------------------------------------------------------------------ */
/* analyzeTikTokBio                                                    */
/* ------------------------------------------------------------------ */

describe("analyzeTikTokBio", () => {
  it("reports the TikTok limits of 80 characters and 5 lines", () => {
    expect(TIKTOK_BIO_MAX_CHARS).toBe(80);
    expect(TIKTOK_BIO_MAX_LINES).toBe(5);
    const result = analyzeTikTokBio("hello");
    expect(result.maxChars).toBe(80);
    expect(result.maxLines).toBe(5);
  });

  it("counts a short single-line bio", () => {
    expect(analyzeTikTokBio("hello")).toEqual({
      charCount: 5,
      lineCount: 1,
      isOverChars: false,
      isOverLines: false,
      maxChars: 80,
      maxLines: 5,
    });
  });

  it("treats an empty bio as 0 characters on 0 lines", () => {
    expect(analyzeTikTokBio("")).toEqual({
      charCount: 0,
      lineCount: 0,
      isOverChars: false,
      isOverLines: false,
      maxChars: 80,
      maxLines: 5,
    });
  });

  it("counts newlines as characters and splits lines on them", () => {
    // "line one" (8) + "\n" (1) + "line two" (8) = 17 chars, 2 lines.
    expect(analyzeTikTokBio("line one\nline two")).toEqual({
      charCount: 17,
      lineCount: 2,
      isOverChars: false,
      isOverLines: false,
      maxChars: 80,
      maxLines: 5,
    });
  });

  it("splits CRLF and CR line endings too", () => {
    expect(analyzeTikTokBio("a\r\nb\rc").lineCount).toBe(3);
    expect(analyzeTikTokBio("a\r\nb\rc").charCount).toBe(6);
  });

  it("counts emoji by code point, not UTF-16 unit", () => {
    expect(analyzeTikTokBio("hi 🚀🚀").charCount).toBe(5);
    expect(analyzeTikTokBio("café").charCount).toBe(4);
  });

  it("passes at exactly 80 characters and flags 81", () => {
    const atLimit = analyzeTikTokBio("a".repeat(80));
    expect(atLimit.charCount).toBe(80);
    expect(atLimit.isOverChars).toBe(false);
    const over = analyzeTikTokBio("a".repeat(81));
    expect(over.charCount).toBe(81);
    expect(over.isOverChars).toBe(true);
    expect(over.isOverLines).toBe(false);
  });

  it("passes at exactly 5 lines and flags 6", () => {
    const five = analyzeTikTokBio("1\n2\n3\n4\n5");
    expect(five.lineCount).toBe(5);
    expect(five.isOverLines).toBe(false);
    const six = analyzeTikTokBio("1\n2\n3\n4\n5\n6");
    expect(six.lineCount).toBe(6);
    expect(six.charCount).toBe(11);
    expect(six.isOverLines).toBe(true);
    expect(six.isOverChars).toBe(false);
  });

  it("flags a bio that is over on both axes", () => {
    const result = analyzeTikTokBio("aaaa\nbbbb\ncccc\ndddd\neeee\nffff\ngggg");
    expect(result.charCount).toBe(34);
    expect(result.lineCount).toBe(7);
    expect(result.isOverChars).toBe(false);
    expect(result.isOverLines).toBe(true);
    const long = analyzeTikTokBio(("a".repeat(20) + "\n").repeat(6));
    expect(long.charCount).toBe(126);
    expect(long.lineCount).toBe(7);
    expect(long.isOverChars).toBe(true);
    expect(long.isOverLines).toBe(true);
  });

  it("counts a trailing newline as a new empty line", () => {
    expect(analyzeTikTokBio("hello\n").lineCount).toBe(2);
    expect(analyzeTikTokBio("hello\n").charCount).toBe(6);
  });

  it("honours custom limits when given", () => {
    expect(analyzeTikTokBio("hello world", 10, 2)).toEqual({
      charCount: 11,
      lineCount: 1,
      isOverChars: true,
      isOverLines: false,
      maxChars: 10,
      maxLines: 2,
    });
  });
});

/* ------------------------------------------------------------------ */
/* formatTikTokLinkDisplay                                             */
/* ------------------------------------------------------------------ */

describe("formatTikTokLinkDisplay", () => {
  it("strips the protocol and a leading www.", () => {
    expect(formatTikTokLinkDisplay("https://www.example.com")).toBe("example.com");
    expect(formatTikTokLinkDisplay("http://example.com/page")).toBe("example.com/page");
    expect(formatTikTokLinkDisplay("HTTPS://WWW.EXAMPLE.COM")).toBe("EXAMPLE.COM");
  });

  it("leaves a bare domain untouched and trims whitespace", () => {
    expect(formatTikTokLinkDisplay("example.com")).toBe("example.com");
    expect(formatTikTokLinkDisplay("  example.com/links  ")).toBe("example.com/links");
  });

  it("strips trailing slashes", () => {
    expect(formatTikTokLinkDisplay("https://example.com/")).toBe("example.com");
    expect(formatTikTokLinkDisplay("https://example.com/links///")).toBe(
      "example.com/links",
    );
  });

  it("returns an empty string for empty input", () => {
    expect(formatTikTokLinkDisplay("")).toBe("");
    expect(formatTikTokLinkDisplay("   ")).toBe("");
    expect(formatTikTokLinkDisplay("https://")).toBe("");
  });

  it("keeps labels up to 30 characters intact", () => {
    expect(formatTikTokLinkDisplay("example.com/123456789012345678")).toBe(
      "example.com/123456789012345678",
    );
    expect(formatTikTokLinkDisplay("a".repeat(30))).toBe("a".repeat(30));
  });

  it("truncates longer labels to 30 characters with an ellipsis", () => {
    const result = formatTikTokLinkDisplay(
      "https://www.example.com/very/long/path/to/somewhere",
    );
    expect(result).toBe("example.com/very/long/path/to…");
    expect(result.length).toBe(30);
    expect(formatTikTokLinkDisplay("a".repeat(31))).toBe(`${"a".repeat(29)}…`);
  });

  it("honours a custom max length", () => {
    expect(formatTikTokLinkDisplay("example.com/some/path", 10)).toBe("example.c…");
  });
});

/* ------------------------------------------------------------------ */
/* enforceMaxPinned                                                    */
/* ------------------------------------------------------------------ */

function videos(...pinned: boolean[]): PinnableVideo[] {
  return pinned.map((flag, index) => ({ id: `v${index + 1}`, pinned: flag }));
}

describe("enforceMaxPinned", () => {
  it("defaults the cap to TikTok's 3 pinned videos", () => {
    expect(TIKTOK_MAX_PINNED).toBe(3);
  });

  it("pins an unpinned video while under the cap", () => {
    const result = enforceMaxPinned(videos(false, false, false), "v2");
    expect(result.map((v) => v.pinned)).toEqual([false, true, false]);
  });

  it("unpins a pinned video", () => {
    const result = enforceMaxPinned(videos(true, true, false), "v1");
    expect(result.map((v) => v.pinned)).toEqual([false, true, false]);
  });

  it("refuses to pin a fourth video, leaving the list unchanged", () => {
    const input = videos(true, true, true, false);
    const result = enforceMaxPinned(input, "v4");
    expect(result.map((v) => v.pinned)).toEqual([true, true, true, false]);
    expect(result).toEqual(input);
  });

  it("still allows unpinning while at the cap", () => {
    const result = enforceMaxPinned(videos(true, true, true), "v3");
    expect(result.map((v) => v.pinned)).toEqual([true, true, false]);
  });

  it("pins the third and final slot exactly at the cap boundary", () => {
    const result = enforceMaxPinned(videos(true, true, false), "v3");
    expect(result.map((v) => v.pinned)).toEqual([true, true, true]);
  });

  it("does not mutate the input list", () => {
    const input = videos(false, false);
    enforceMaxPinned(input, "v1");
    expect(input.map((v) => v.pinned)).toEqual([false, false]);
    expect(enforceMaxPinned(input, "v1")[0]).not.toBe(input[0]);
  });

  it("returns an unchanged copy for an unknown target id", () => {
    const input = videos(true, false);
    const result = enforceMaxPinned(input, "missing");
    expect(result).toEqual(input);
    expect(result).not.toBe(input);
  });

  it("clears pre-existing excess pins beyond the first three", () => {
    const result = enforceMaxPinned(videos(true, true, true, true, false), "v5");
    expect(result.map((v) => v.pinned)).toEqual([true, true, true, false, false]);
  });

  it("honours a custom cap", () => {
    expect(
      enforceMaxPinned(videos(true, false, false), "v2", 1).map((v) => v.pinned),
    ).toEqual([true, false, false]);
    expect(
      enforceMaxPinned(videos(true, false, false), "v3", 2).map((v) => v.pinned),
    ).toEqual([true, false, true]);
  });

  it("preserves other fields on each video", () => {
    interface Tile extends PinnableVideo {
      title: string;
    }
    const input: Tile[] = [
      { id: "v1", pinned: false, title: "One" },
      { id: "v2", pinned: false, title: "Two" },
    ];
    expect(enforceMaxPinned(input, "v2")).toEqual([
      { id: "v1", pinned: false, title: "One" },
      { id: "v2", pinned: true, title: "Two" },
    ]);
  });
});
