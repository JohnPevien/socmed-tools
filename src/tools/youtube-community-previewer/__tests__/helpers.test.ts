import { describe, expect, it } from "vitest";
import {
  computeVotePercentages,
  formatYouTubeCount,
  splitYouTubeReadMore,
} from "../helpers";

/* ------------------------------------------------------------------ */
/* computeVotePercentages                                              */
/* ------------------------------------------------------------------ */

describe("computeVotePercentages", () => {
  it("returns an empty array for empty input", () => {
    expect(computeVotePercentages([])).toEqual([]);
  });

  it("returns all zeros when the total vote count is zero", () => {
    expect(computeVotePercentages([0, 0, 0])).toEqual([0, 0, 0]);
    expect(computeVotePercentages([0])).toEqual([0]);
  });

  it("gives a single option the full 100%", () => {
    expect(computeVotePercentages([5])).toEqual([100]);
    expect(computeVotePercentages([0, 10])).toEqual([0, 100]);
  });

  it("splits even weights evenly", () => {
    expect(computeVotePercentages([1, 1])).toEqual([50, 50]);
    expect(computeVotePercentages([2, 3, 5])).toEqual([20, 30, 50]);
  });

  it("breaks rounding ties toward the earlier option", () => {
    expect(computeVotePercentages([1, 1, 1])).toEqual([34, 33, 33]);
    expect(computeVotePercentages([1, 1, 1, 1, 1, 1])).toEqual([
      17, 17, 17, 17, 16, 16,
    ]);
  });

  it("normalizes uneven weights so percentages sum to exactly 100", () => {
    expect(computeVotePercentages([2, 1])).toEqual([67, 33]);
    expect(computeVotePercentages([1, 2])).toEqual([33, 67]);
    expect(computeVotePercentages([8900, 4200, 900])).toEqual([64, 30, 6]);
    expect(computeVotePercentages([6400, 4200, 3400])).toEqual([46, 30, 24]);
  });

  it("clamps negative and non-finite weights to zero", () => {
    expect(computeVotePercentages([-4, 0])).toEqual([0, 0]);
    expect(computeVotePercentages([-3, 3])).toEqual([0, 100]);
    expect(computeVotePercentages([Number.NaN, Number.POSITIVE_INFINITY, 4])).toEqual([
      0, 0, 100,
    ]);
  });

  it("floors fractional weights before normalizing", () => {
    expect(computeVotePercentages([1.9, 1.9])).toEqual([50, 50]);
    expect(computeVotePercentages([2.5, 1.5])).toEqual([67, 33]);
  });
});

/* ------------------------------------------------------------------ */
/* splitYouTubeReadMore                                                */
/* ------------------------------------------------------------------ */

describe("splitYouTubeReadMore", () => {
  it("returns empty parts for empty text", () => {
    expect(splitYouTubeReadMore("", 240, 3)).toEqual({
      visibleText: "",
      hiddenText: "",
      isTruncated: false,
    });
  });

  it("returns the whole text when it fits both budgets", () => {
    expect(splitYouTubeReadMore("Hello world", 240, 3)).toEqual({
      visibleText: "Hello world",
      hiddenText: "",
      isTruncated: false,
    });
    expect(splitYouTubeReadMore("12345", 5, 1)).toEqual({
      visibleText: "12345",
      hiddenText: "",
      isTruncated: false,
    });
    expect(splitYouTubeReadMore("a\nb\nc", 100, 3)).toEqual({
      visibleText: "a\nb\nc",
      hiddenText: "",
      isTruncated: false,
    });
  });

  it("folds at the last whitespace within the character budget", () => {
    expect(splitYouTubeReadMore("one two three four five six seven", 15, 5)).toEqual({
      visibleText: "one two three",
      hiddenText: "four five six seven",
      isTruncated: true,
    });
  });

  it("accepts a word boundary at exactly half the character budget", () => {
    expect(splitYouTubeReadMore("abcde fghij klmno", 10, 5)).toEqual({
      visibleText: "abcde",
      hiddenText: "fghij klmno",
      isTruncated: true,
    });
  });

  it("hard-cuts mid-word when no usable whitespace exists", () => {
    const longWord = "a".repeat(50);
    expect(splitYouTubeReadMore(longWord, 10, 5)).toEqual({
      visibleText: "a".repeat(10),
      hiddenText: "a".repeat(40),
      isTruncated: true,
    });
    expect(splitYouTubeReadMore("abcdefghij klm", 8, 5)).toEqual({
      visibleText: "abcdefgh",
      hiddenText: "ij klm",
      isTruncated: true,
    });
  });

  it("folds at the line budget when lines run out first", () => {
    expect(splitYouTubeReadMore("line1\nline2\nline3\nline4\nline5", 1000, 3)).toEqual({
      visibleText: "line1\nline2\nline3",
      hiddenText: "line4\nline5",
      isTruncated: true,
    });
    expect(splitYouTubeReadMore("12345\n6", 100, 1)).toEqual({
      visibleText: "12345",
      hiddenText: "6",
      isTruncated: true,
    });
  });

  it("applies the character budget inside multi-line text", () => {
    expect(
      splitYouTubeReadMore("one two three four five\nsix seven eight nine ten", 15, 5),
    ).toEqual({
      visibleText: "one two three",
      hiddenText: "four five\nsix seven eight nine ten",
      isTruncated: true,
    });
    expect(splitYouTubeReadMore("aaaa bbbb\ncccc dddd\neeee ffff", 100, 1)).toEqual({
      visibleText: "aaaa bbbb",
      hiddenText: "cccc dddd\neeee ffff",
      isTruncated: true,
    });
  });

  it("hides everything when the character budget is zero", () => {
    expect(splitYouTubeReadMore("hello world", 0, 5)).toEqual({
      visibleText: "",
      hiddenText: "hello world",
      isTruncated: true,
    });
  });
});

/* ------------------------------------------------------------------ */
/* formatYouTubeCount                                                  */
/* ------------------------------------------------------------------ */

describe("formatYouTubeCount", () => {
  it("renders zero and invalid input as 0", () => {
    expect(formatYouTubeCount(0)).toBe("0");
    expect(formatYouTubeCount(-5)).toBe("0");
    expect(formatYouTubeCount(Number.NaN)).toBe("0");
    expect(formatYouTubeCount(Number.POSITIVE_INFINITY)).toBe("0");
  });

  it("renders counts under 1000 as-is", () => {
    expect(formatYouTubeCount(7)).toBe("7");
    expect(formatYouTubeCount(999)).toBe("999");
    expect(formatYouTubeCount(999.9)).toBe("999");
  });

  it("truncates (never rounds) to one decimal at K scale", () => {
    expect(formatYouTubeCount(1000)).toBe("1K");
    expect(formatYouTubeCount(1200)).toBe("1.2K");
    expect(formatYouTubeCount(1299)).toBe("1.2K");
    expect(formatYouTubeCount(14000)).toBe("14K");
    expect(formatYouTubeCount(14999)).toBe("14.9K");
    expect(formatYouTubeCount(999999)).toBe("999.9K");
  });

  it("scales up through M and B", () => {
    expect(formatYouTubeCount(1_000_000)).toBe("1M");
    expect(formatYouTubeCount(1_500_000)).toBe("1.5M");
    expect(formatYouTubeCount(1_999_999)).toBe("1.9M");
    expect(formatYouTubeCount(2_300_000_000)).toBe("2.3B");
  });
});
