import { describe, expect, it } from "vitest";
import {
  calculatePollPercentages,
  countXCharacters,
  formatCompactCount,
  tokenizeXText,
} from "../helpers";

/* ------------------------------------------------------------------ */
/* countXCharacters                                                    */
/* ------------------------------------------------------------------ */

describe("countXCharacters", () => {
  it("counts plain text one char at a time", () => {
    expect(countXCharacters("")).toBe(0);
    expect(countXCharacters("Hello world")).toBe(11);
    expect(countXCharacters("Hello world!")).toBe(12);
  });

  it("counts every URL as exactly 23 characters (t.co rule)", () => {
    expect(countXCharacters("https://example.com/a/very/long/path?query=1")).toBe(23);
    expect(countXCharacters("See https://example.com/a/very/long/path here")).toBe(
      4 + 23 + 5,
    );
    expect(countXCharacters("http://x.co/abc")).toBe(23);
  });

  it("counts multiple URLs as a flat 23 each", () => {
    expect(countXCharacters("https://a.com https://b.com/longer/path")).toBe(23 + 1 + 23);
  });

  it("keeps surrounding text and punctuation at face value", () => {
    expect(countXCharacters("Check this out https://t.co/xyz!")).toBe(15 + 23 + 1);
  });

  it("counts adjacent URLs separated by a single space", () => {
    expect(countXCharacters("https://a.com https://b.com")).toBe(47);
  });

  it("counts unicode by code point, not UTF-16 unit", () => {
    expect(countXCharacters("hi 🚀🚀")).toBe(5);
    expect(countXCharacters("#café")).toBe(5);
  });
});

/* ------------------------------------------------------------------ */
/* tokenizeXText                                                       */
/* ------------------------------------------------------------------ */

describe("tokenizeXText", () => {
  it("returns an empty array for empty text", () => {
    expect(tokenizeXText("")).toEqual([]);
  });

  it("returns a single text token for plain text", () => {
    expect(tokenizeXText("just some words")).toEqual([
      { type: "text", value: "just some words" },
    ]);
  });

  it("splits hashtags out of plain text", () => {
    expect(tokenizeXText("shipping today #buildinpublic")).toEqual([
      { type: "text", value: "shipping today " },
      { type: "hashtag", value: "#buildinpublic" },
    ]);
  });

  it("splits mentions out of plain text", () => {
    expect(tokenizeXText("thanks @alice for this")).toEqual([
      { type: "text", value: "thanks " },
      { type: "mention", value: "@alice" },
      { type: "text", value: " for this" },
    ]);
  });

  it("splits URLs out and keeps them whole", () => {
    expect(tokenizeXText("read https://example.com/post?id=1 now")).toEqual([
      { type: "text", value: "read " },
      { type: "url", value: "https://example.com/post?id=1" },
      { type: "text", value: " now" },
    ]);
  });

  it("keeps a #fragment inside a URL as part of the URL token", () => {
    expect(tokenizeXText("https://example.com/page#section")).toEqual([
      { type: "url", value: "https://example.com/page#section" },
    ]);
  });

  it("handles hashtags at the start and mentions at the end", () => {
    expect(tokenizeXText("#launch day @team")).toEqual([
      { type: "hashtag", value: "#launch" },
      { type: "text", value: " day " },
      { type: "mention", value: "@team" },
    ]);
  });

  it("handles consecutive entities separated by single spaces", () => {
    expect(tokenizeXText("@a #b @c")).toEqual([
      { type: "mention", value: "@a" },
      { type: "text", value: " " },
      { type: "hashtag", value: "#b" },
      { type: "text", value: " " },
      { type: "mention", value: "@c" },
    ]);
  });

  it("stops a hashtag or mention at punctuation", () => {
    expect(tokenizeXText("love #x, wow @bob!")).toEqual([
      { type: "text", value: "love " },
      { type: "hashtag", value: "#x" },
      { type: "text", value: ", wow " },
      { type: "mention", value: "@bob" },
      { type: "text", value: "!" },
    ]);
  });

  it("round-trips: concatenated token values reproduce the input", () => {
    const samples = [
      "Plain text only.",
      "#tag @user https://example.com/a?b=c#frag end",
      "multi\nline @some_one #hash_tag_2 https://t.co/abc123",
      "@start and end #final",
      "no entities but an email-like a@b.co string",
    ];
    for (const sample of samples) {
      expect(tokenizeXText(sample).map((token) => token.value).join("")).toBe(sample);
    }
  });

  it("supports underscores and digits in handles and hashtags", () => {
    expect(tokenizeXText("@user_42 #tag2")).toEqual([
      { type: "mention", value: "@user_42" },
      { type: "text", value: " " },
      { type: "hashtag", value: "#tag2" },
    ]);
  });
});

/* ------------------------------------------------------------------ */
/* calculatePollPercentages                                            */
/* ------------------------------------------------------------------ */

describe("calculatePollPercentages", () => {
  it("returns all zeros when there are no votes", () => {
    expect(calculatePollPercentages([0, 0])).toEqual([0, 0]);
    expect(calculatePollPercentages([0, 0, 0, 0])).toEqual([0, 0, 0, 0]);
    expect(calculatePollPercentages([])).toEqual([]);
  });

  it("gives a single voted option 100%", () => {
    expect(calculatePollPercentages([42, 0])).toEqual([100, 0]);
    expect(calculatePollPercentages([7])).toEqual([100]);
  });

  it("normalizes uneven votes to percentages summing to 100", () => {
    expect(calculatePollPercentages([75, 25])).toEqual([75, 25]);
    expect(calculatePollPercentages([1, 3])).toEqual([25, 75]);
    expect(calculatePollPercentages([2, 2, 1])).toEqual([40, 40, 20]);
  });

  it("breaks thirds deterministically toward earlier options", () => {
    expect(calculatePollPercentages([1, 1, 1])).toEqual([34, 33, 33]);
    expect(calculatePollPercentages([1, 1, 1, 1, 1, 1])).toEqual([
      17, 17, 17, 17, 16, 16,
    ]);
  });

  it("always sums to exactly 100 when votes exist", () => {
    const cases = [
      [3, 7, 11, 13],
      [999, 1],
      [10, 10, 10, 10],
      [12345, 6789, 42],
    ];
    for (const votes of cases) {
      const sum = calculatePollPercentages(votes).reduce((a, b) => a + b, 0);
      expect(sum).toBe(100);
    }
  });

  it("accepts { votes } option objects", () => {
    expect(
      calculatePollPercentages([{ votes: 30 }, { votes: 70 }, { votes: 0 }]),
    ).toEqual([30, 70, 0]);
  });

  it("clamps negative and non-finite votes to zero", () => {
    expect(calculatePollPercentages([-5, 50, Number.NaN])).toEqual([0, 100, 0]);
  });
});

/* ------------------------------------------------------------------ */
/* formatCompactCount                                                  */
/* ------------------------------------------------------------------ */

describe("formatCompactCount", () => {
  it("formats small counts as plain integers", () => {
    expect(formatCompactCount(0)).toBe("0");
    expect(formatCompactCount(1)).toBe("1");
    expect(formatCompactCount(42)).toBe("42");
    expect(formatCompactCount(999)).toBe("999");
  });

  it("formats thousands with a K suffix", () => {
    expect(formatCompactCount(1000)).toBe("1K");
    expect(formatCompactCount(1200)).toBe("1.2K");
    expect(formatCompactCount(1500)).toBe("1.5K");
    expect(formatCompactCount(12300)).toBe("12.3K");
  });

  it("formats millions with an M suffix", () => {
    expect(formatCompactCount(1_000_000)).toBe("1M");
    expect(formatCompactCount(4_500_000)).toBe("4.5M");
    expect(formatCompactCount(12_000_000)).toBe("12M");
  });

  it("formats billions with a B suffix", () => {
    expect(formatCompactCount(2_300_000_000)).toBe("2.3B");
  });

  it("promotes when rounding crosses a unit boundary", () => {
    expect(formatCompactCount(999_999)).toBe("1M");
    expect(formatCompactCount(999_950)).toBe("1M");
  });

  it("floors fractional input", () => {
    expect(formatCompactCount(1999.9)).toBe("2K");
    expect(formatCompactCount(999.9)).toBe("999");
  });

  it("returns 0 for negative or non-finite input", () => {
    expect(formatCompactCount(-10)).toBe("0");
    expect(formatCompactCount(Number.NaN)).toBe("0");
    expect(formatCompactCount(Number.POSITIVE_INFINITY)).toBe("0");
  });
});
