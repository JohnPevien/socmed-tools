import { describe, expect, it } from "vitest";
import {
  countHashtags,
  getAspectClass,
  slideIndexAfterRemoval,
  splitInstagramCaption,
  tokenizeInstagramCaption,
} from "../helpers";

describe("splitInstagramCaption", () => {
  it("returns the caption whole when it fits within the fold", () => {
    expect(splitInstagramCaption("Golden hour over the bay.", 125)).toEqual({
      preview: "Golden hour over the bay.",
      isTruncated: false,
      remainder: "",
    });
  });

  it("returns the caption whole when it is exactly at the fold", () => {
    const caption = "a".repeat(125);
    expect(splitInstagramCaption(caption, 125)).toEqual({
      preview: caption,
      isTruncated: false,
      remainder: "",
    });
  });

  it("folds at the last word boundary before the limit", () => {
    const caption = `${"word ".repeat(30)}tail end`;
    const result = splitInstagramCaption(caption, 125);
    expect(result.isTruncated).toBe(true);
    expect(result.preview).toBe("word ".repeat(25).trimEnd());
    expect(result.preview.endsWith("word")).toBe(true);
    expect(result.preview.length).toBeLessThanOrEqual(125);
    expect(result.remainder.startsWith("word")).toBe(true);
    expect(`${result.preview} ${result.remainder}`).toBe(caption.trim());
  });

  it("folds at an early newline instead of filling the whole budget", () => {
    const caption = `Short intro line.\n${"A much longer second line that keeps going and going. ".repeat(4)}`;
    expect(splitInstagramCaption(caption, 125)).toEqual({
      preview: "Short intro line.",
      isTruncated: true,
      remainder: caption.slice("Short intro line.\n".length),
    });
  });

  it("keeps multiple short lines together when they fit before the fold", () => {
    const caption = `Line one.\nLine two.\n${"Extra detail follows here for the rest of the caption. ".repeat(4)}`;
    const result = splitInstagramCaption(caption, 125);
    expect(result.preview).toBe("Line one.\nLine two.");
    expect(result.isTruncated).toBe(true);
    expect(result.remainder.startsWith("Extra detail")).toBe(true);
  });

  it("hard-cuts a single word longer than the fold", () => {
    const caption = "a".repeat(200);
    expect(splitInstagramCaption(caption, 125)).toEqual({
      preview: "a".repeat(125),
      isTruncated: true,
      remainder: "a".repeat(75),
    });
  });

  it("handles an empty caption", () => {
    expect(splitInstagramCaption("", 125)).toEqual({
      preview: "",
      isTruncated: false,
      remainder: "",
    });
  });

  it("treats a non-positive fold as fully truncated", () => {
    expect(splitInstagramCaption("Hello there", 0)).toEqual({
      preview: "",
      isTruncated: true,
      remainder: "Hello there",
    });
  });
});

describe("getAspectClass", () => {
  it("maps each supported ratio to its Tailwind aspect class", () => {
    expect(getAspectClass("1:1")).toBe("aspect-square");
    expect(getAspectClass("4:5")).toBe("aspect-[4/5]");
    expect(getAspectClass("3:4")).toBe("aspect-[3/4]");
  });

  it("falls back to square for unknown ratios", () => {
    expect(getAspectClass("16:9")).toBe("aspect-square");
    expect(getAspectClass("")).toBe("aspect-square");
  });
});

describe("tokenizeInstagramCaption", () => {
  it("returns no tokens for empty text", () => {
    expect(tokenizeInstagramCaption("")).toEqual([]);
  });

  it("returns a single text token when there are no links", () => {
    expect(tokenizeInstagramCaption("Just a plain caption.")).toEqual([
      { type: "text", value: "Just a plain caption." },
    ]);
  });

  it("tokenizes hashtags and mentions in order", () => {
    expect(tokenizeInstagramCaption("Thanks @alex for #GoldenHour vibes")).toEqual([
      { type: "text", value: "Thanks " },
      { type: "mention", value: "@alex" },
      { type: "text", value: " for " },
      { type: "hashtag", value: "#GoldenHour" },
      { type: "text", value: " vibes" },
    ]);
  });

  it("keeps adjacent hashtags as separate tokens", () => {
    expect(tokenizeInstagramCaption("#one #two")).toEqual([
      { type: "hashtag", value: "#one" },
      { type: "text", value: " " },
      { type: "hashtag", value: "#two" },
    ]);
  });

  it("round-trips the original text", () => {
    const text = "Hi @sam.m, see #bay_area at noon! Bring #snacks.";
    const joined = tokenizeInstagramCaption(text)
      .map((token) => token.value)
      .join("");
    expect(joined).toBe(text);
  });
});

describe("countHashtags", () => {
  it("counts hashtags in a caption", () => {
    expect(countHashtags("Sunset #golden #bay views #GoldenHour")).toBe(3);
  });

  it("returns zero when there are no hashtags", () => {
    expect(countHashtags("A caption without tags.")).toBe(0);
    expect(countHashtags("")).toBe(0);
  });

  it("counts every hashtag past the 30 limit", () => {
    const caption = Array.from({ length: 31 }, (_, index) => `#tag${index + 1}`).join(" ");
    expect(countHashtags(caption)).toBe(31);
    expect(countHashtags(caption)).toBeGreaterThan(30);
  });

  it("ignores a bare hash sign without a tag", () => {
    expect(countHashtags("Price is #5 today only")).toBe(1);
    expect(countHashtags("No tags here #")).toBe(0);
  });
});

describe("slideIndexAfterRemoval", () => {
  it("shifts the active index down when an earlier slide is removed", () => {
    expect(slideIndexAfterRemoval(2, 0, 3)).toBe(1);
    expect(slideIndexAfterRemoval(1, 0, 2)).toBe(0);
  });

  it("keeps the index when the active or a later slide is removed", () => {
    expect(slideIndexAfterRemoval(1, 1, 2)).toBe(1);
    expect(slideIndexAfterRemoval(0, 2, 2)).toBe(0);
  });

  it("clamps to the new last slide and handles empty lists", () => {
    expect(slideIndexAfterRemoval(2, 2, 2)).toBe(1);
    expect(slideIndexAfterRemoval(0, 0, 0)).toBe(0);
    expect(slideIndexAfterRemoval(3, 1, 0)).toBe(0);
  });
});
