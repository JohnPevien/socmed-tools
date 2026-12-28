import { describe, expect, it } from "vitest";
import {
  clampCarouselIndex,
  countThreadsCharacters,
  formatThreadsCount,
  tokenizeThreadsText,
} from "../helpers";

describe("countThreadsCharacters", () => {
  it("counts plain ASCII text", () => {
    expect(countThreadsCharacters("hello")).toBe(5);
    expect(countThreadsCharacters("hello world")).toBe(11);
  });

  it("returns 0 for empty text", () => {
    expect(countThreadsCharacters("")).toBe(0);
  });

  it("counts whitespace and newlines", () => {
    expect(countThreadsCharacters("a b\nc")).toBe(5);
    expect(countThreadsCharacters("  ")).toBe(2);
  });

  it("counts an emoji outside the BMP as one character", () => {
    expect(countThreadsCharacters("a👋b")).toBe(3);
    expect(countThreadsCharacters("👋👋")).toBe(2);
  });

  it("counts precomposed accented letters as one character each", () => {
    expect(countThreadsCharacters("café")).toBe(4);
  });
});

describe("tokenizeThreadsText", () => {
  it("returns an empty list for empty text", () => {
    expect(tokenizeThreadsText("")).toEqual([]);
  });

  it("keeps plain text as a single text token", () => {
    expect(tokenizeThreadsText("just some words")).toEqual([
      { type: "text", value: "just some words" },
    ]);
  });

  it("recognizes a mention at the start of the text", () => {
    expect(tokenizeThreadsText("@bob hello")).toEqual([
      { type: "mention", value: "@bob" },
      { type: "text", value: " hello" },
    ]);
  });

  it("recognizes a mention after whitespace", () => {
    expect(tokenizeThreadsText("hi @bob bye")).toEqual([
      { type: "text", value: "hi " },
      { type: "mention", value: "@bob" },
      { type: "text", value: " bye" },
    ]);
  });

  it("recognizes a mention after a newline", () => {
    expect(tokenizeThreadsText("hi\n@bob")).toEqual([
      { type: "text", value: "hi\n" },
      { type: "mention", value: "@bob" },
    ]);
  });

  it("recognizes topics, including numeric ones", () => {
    expect(tokenizeThreadsText("love #design and #2024")).toEqual([
      { type: "text", value: "love " },
      { type: "topic", value: "#design" },
      { type: "text", value: " and " },
      { type: "topic", value: "#2024" },
    ]);
  });

  it("recognizes mentions and topics in the same text", () => {
    expect(tokenizeThreadsText("thanks @alex! #buildinpublic")).toEqual([
      { type: "text", value: "thanks " },
      { type: "mention", value: "@alex" },
      { type: "text", value: "! " },
      { type: "topic", value: "#buildinpublic" },
    ]);
  });

  it("does not treat an email address as a mention", () => {
    expect(tokenizeThreadsText("mail a@b.com today")).toEqual([
      { type: "text", value: "mail a@b.com today" },
    ]);
  });

  it("does not treat a handle glued to a word as a mention", () => {
    expect(tokenizeThreadsText("hi@bob")).toEqual([
      { type: "text", value: "hi@bob" },
    ]);
  });

  it("keeps a sentence-ending period out of a mention", () => {
    expect(tokenizeThreadsText("ask @bob.")).toEqual([
      { type: "text", value: "ask " },
      { type: "mention", value: "@bob" },
      { type: "text", value: "." },
    ]);
  });

  it("keeps punctuation after a topic as text", () => {
    expect(tokenizeThreadsText("#design!")).toEqual([
      { type: "topic", value: "#design" },
      { type: "text", value: "!" },
    ]);
  });

  it("leaves a bare @ or # as plain text", () => {
    expect(tokenizeThreadsText("a @ b # c")).toEqual([
      { type: "text", value: "a @ b # c" },
    ]);
  });

  it("allows dots and underscores inside mentions", () => {
    expect(tokenizeThreadsText("hi @bob.smith_2 ok")).toEqual([
      { type: "text", value: "hi " },
      { type: "mention", value: "@bob.smith_2" },
      { type: "text", value: " ok" },
    ]);
  });
});

describe("clampCarouselIndex", () => {
  it("keeps in-range indexes unchanged", () => {
    expect(clampCarouselIndex(0, 3)).toBe(0);
    expect(clampCarouselIndex(1, 3)).toBe(1);
    expect(clampCarouselIndex(2, 3)).toBe(2);
  });

  it("clamps past-the-end indexes to the last slide", () => {
    expect(clampCarouselIndex(3, 3)).toBe(2);
    expect(clampCarouselIndex(99, 4)).toBe(3);
  });

  it("clamps negative indexes to the first slide", () => {
    expect(clampCarouselIndex(-1, 3)).toBe(0);
    expect(clampCarouselIndex(-100, 6)).toBe(0);
  });

  it("returns 0 when there are no slides", () => {
    expect(clampCarouselIndex(0, 0)).toBe(0);
    expect(clampCarouselIndex(2, 0)).toBe(0);
    expect(clampCarouselIndex(2, -3)).toBe(0);
  });

  it("floors fractional indexes", () => {
    expect(clampCarouselIndex(1.7, 5)).toBe(1);
    expect(clampCarouselIndex(0.99, 5)).toBe(0);
  });

  it("returns 0 for NaN", () => {
    expect(clampCarouselIndex(Number.NaN, 5)).toBe(0);
  });

  it("returns 0 for fractional totals below 1", () => {
    expect(clampCarouselIndex(0, 0.5)).toBe(0);
    expect(clampCarouselIndex(2, 0.5)).toBe(0);
    expect(clampCarouselIndex(1, 0.99)).toBe(0);
  });

  it("clamps +Infinity to the last slide and -Infinity to the first", () => {
    expect(clampCarouselIndex(Number.POSITIVE_INFINITY, 5)).toBe(4);
    expect(clampCarouselIndex(Number.POSITIVE_INFINITY, 1)).toBe(0);
    expect(clampCarouselIndex(Number.NEGATIVE_INFINITY, 5)).toBe(0);
  });
});

describe("formatThreadsCount", () => {
  it("formats small counts verbatim", () => {
    expect(formatThreadsCount(0)).toBe("0");
    expect(formatThreadsCount(7)).toBe("7");
    expect(formatThreadsCount(42)).toBe("42");
    expect(formatThreadsCount(999)).toBe("999");
  });

  it("formats thousands with a K suffix", () => {
    expect(formatThreadsCount(1000)).toBe("1K");
    expect(formatThreadsCount(1500)).toBe("1.5K");
    expect(formatThreadsCount(1099)).toBe("1K");
    expect(formatThreadsCount(128400)).toBe("128.4K");
    expect(formatThreadsCount(999999)).toBe("999.9K");
  });

  it("formats millions with an M suffix", () => {
    expect(formatThreadsCount(1000000)).toBe("1M");
    expect(formatThreadsCount(2500000)).toBe("2.5M");
    expect(formatThreadsCount(12345678)).toBe("12.3M");
  });

  it("formats billions with a B suffix", () => {
    expect(formatThreadsCount(1000000000)).toBe("1B");
    expect(formatThreadsCount(1234567890)).toBe("1.2B");
  });

  it("truncates fractional input", () => {
    expect(formatThreadsCount(42.9)).toBe("42");
    expect(formatThreadsCount(1999.5)).toBe("1.9K");
  });

  it("returns 0 for negative and non-finite input", () => {
    expect(formatThreadsCount(-5)).toBe("0");
    expect(formatThreadsCount(Number.NaN)).toBe("0");
    expect(formatThreadsCount(Number.POSITIVE_INFINITY)).toBe("0");
  });
});
