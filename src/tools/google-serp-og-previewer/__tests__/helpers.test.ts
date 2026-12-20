import { describe, expect, it } from "vitest";
import {
  escapeHtmlAttribute,
  escapeHtmlText,
  estimateTextPixelWidth,
  formatSerpBreadcrumb,
  splitHighlightedKeywords,
  truncateByPixelWidth,
} from "../helpers";

describe("estimateTextPixelWidth", () => {
  it("returns 0 for empty text", () => {
    expect(estimateTextPixelWidth("", 16)).toBe(0);
  });

  it("weighs wide glyphs far more than narrow ones at the same length", () => {
    // W = 0.94em, i = 0.28em at 20px font size.
    expect(estimateTextPixelWidth("WWWWW", 20)).toBe(94);
    expect(estimateTextPixelWidth("iiiii", 20)).toBe(28);
    expect(estimateTextPixelWidth("WWWWW", 20)).toBeGreaterThan(
      estimateTextPixelWidth("iiiii", 20),
    );
  });

  it("orders M/m above narrow letters and space at the bottom", () => {
    expect(estimateTextPixelWidth("M", 20)).toBe(17);
    expect(estimateTextPixelWidth("m", 20)).toBe(17);
    expect(estimateTextPixelWidth("l", 20)).toBe(6);
    expect(estimateTextPixelWidth(" ", 20)).toBe(5);
    expect(estimateTextPixelWidth("a", 20)).toBe(10);
  });

  it("scales linearly with font size", () => {
    expect(estimateTextPixelWidth("WW", 10)).toBe(19);
    expect(estimateTextPixelWidth("WW", 20)).toBe(38);
    expect(estimateTextPixelWidth("WW", 20)).toBeGreaterThan(
      estimateTextPixelWidth("WW", 10),
    );
  });

  it("counts digits wider than narrow punctuation", () => {
    expect(estimateTextPixelWidth("0", 20)).toBe(11);
    expect(estimateTextPixelWidth(".", 20)).toBe(6);
  });

  it("returns 0 for a non-positive font size", () => {
    expect(estimateTextPixelWidth("hello", 0)).toBe(0);
  });
});

describe("truncateByPixelWidth", () => {
  it("returns the text untouched when it fits", () => {
    expect(truncateByPixelWidth("short", 920, 14)).toEqual({
      display: "short",
      estimatedPx: estimateTextPixelWidth("short", 14),
      isTruncated: false,
    });
    expect(truncateByPixelWidth("short", 920, 14).isTruncated).toBe(false);
  });

  it("truncates by pixels, not characters, and ends with an ellipsis", () => {
    const wide = truncateByPixelWidth("WWWWWWWWWW", 50, 20);
    expect(wide.isTruncated).toBe(true);
    expect(wide.display.endsWith("\u2026")).toBe(true);
    // Ellipsis costs 0.85em = 17px at 20px, leaving 33px: one W (18.8px) fits.
    expect(wide.display).toBe("W\u2026");
    expect(wide.estimatedPx).toBeLessThanOrEqual(50);
    expect(wide.estimatedPx).toBe(36);
  });

  it("fits more narrow characters than wide ones in the same budget", () => {
    const narrow = truncateByPixelWidth("iiiiiiiiii", 50, 20);
    expect(narrow.isTruncated).toBe(true);
    expect(narrow.display).toBe("iiiii\u2026");
    expect(narrow.estimatedPx).toBeLessThanOrEqual(50);
  });

  it("handles empty text and non-positive budgets", () => {
    expect(truncateByPixelWidth("", 100, 14)).toEqual({
      display: "",
      estimatedPx: 0,
      isTruncated: false,
    });
    expect(truncateByPixelWidth("hello", 0, 14)).toEqual({
      display: "",
      estimatedPx: 0,
      isTruncated: true,
    });
    expect(truncateByPixelWidth("hello", -5, 14).isTruncated).toBe(true);
  });

  it("returns an empty display when even the ellipsis cannot fit", () => {
    // Ellipsis alone is 17px at a 20px font size.
    expect(truncateByPixelWidth("hello", 10, 20)).toEqual({
      display: "",
      estimatedPx: 0,
      isTruncated: true,
    });
  });

  it("strips trailing whitespace before the ellipsis", () => {
    const result = truncateByPixelWidth("ab cdefghij", 30, 20);
    expect(result.isTruncated).toBe(true);
    expect(result.display.endsWith(" \u2026")).toBe(false);
    expect(result.estimatedPx).toBeLessThanOrEqual(30);
  });
});

describe("formatSerpBreadcrumb", () => {
  it("parses origin and crumbs from a full URL", () => {
    expect(formatSerpBreadcrumb("https://example.com/blog/social-previewers")).toEqual({
      origin: "https://example.com",
      crumbs: ["blog", "social-previewers"],
    });
  });

  it("treats a bare host/path as HTTPS", () => {
    expect(formatSerpBreadcrumb("example.com/blog/post")).toEqual({
      origin: "https://example.com",
      crumbs: ["blog", "post"],
    });
  });

  it("returns no crumbs for a bare domain and ignores trailing slashes", () => {
    expect(formatSerpBreadcrumb("https://www.example.com/")).toEqual({
      origin: "https://www.example.com",
      crumbs: [],
    });
    expect(formatSerpBreadcrumb("https://example.com/blog/")).toEqual({
      origin: "https://example.com",
      crumbs: ["blog"],
    });
  });

  it("decodes percent-encoded segments", () => {
    expect(formatSerpBreadcrumb("https://example.com/a%20b/%C3%A9").crumbs).toEqual([
      "a b",
      "\u00e9",
    ]);
  });

  it("ignores query strings and fragments", () => {
    expect(formatSerpBreadcrumb("https://example.com/blog?x=1#top")).toEqual({
      origin: "https://example.com",
      crumbs: ["blog"],
    });
  });

  it("keeps a non-default port in the origin", () => {
    expect(formatSerpBreadcrumb("http://localhost:3000/preview").origin).toBe(
      "http://localhost:3000",
    );
  });

  it("returns an empty result for blank input", () => {
    expect(formatSerpBreadcrumb("")).toEqual({ origin: "", crumbs: [] });
    expect(formatSerpBreadcrumb("   ")).toEqual({ origin: "", crumbs: [] });
  });
});

describe("splitHighlightedKeywords", () => {
  it("bolds each query term like Google does", () => {
    expect(splitHighlightedKeywords("Best social previewer tools", "social previewer")).toEqual([
      { text: "Best ", match: false },
      { text: "social", match: true },
      { text: " ", match: false },
      { text: "previewer", match: true },
      { text: " tools", match: false },
    ]);
  });

  it("matches case-insensitively while preserving the original text", () => {
    expect(splitHighlightedKeywords("Social Tools for SOCIAL teams", "social")).toEqual([
      { text: "Social", match: true },
      { text: " Tools for ", match: false },
      { text: "SOCIAL", match: true },
      { text: " teams", match: false },
    ]);
  });

  it("treats regex metacharacters literally (C++)", () => {
    expect(splitHighlightedKeywords("Learn C++ today", "C++")).toEqual([
      { text: "Learn ", match: false },
      { text: "C++", match: true },
      { text: " today", match: false },
    ]);
  });

  it("treats parentheses literally ((test))", () => {
    expect(splitHighlightedKeywords("run (test) now", "(test)")).toEqual([
      { text: "run ", match: false },
      { text: "(test)", match: true },
      { text: " now", match: false },
    ]);
  });

  it("prefers the longest term at a position", () => {
    expect(splitHighlightedKeywords("previewers", "previewer previewers")).toEqual([
      { text: "previewers", match: true },
    ]);
  });

  it("returns a single unmatched segment for an empty query or no hit", () => {
    expect(splitHighlightedKeywords("Hello world", "")).toEqual([
      { text: "Hello world", match: false },
    ]);
    expect(splitHighlightedKeywords("Hello world", "   ")).toEqual([
      { text: "Hello world", match: false },
    ]);
    expect(splitHighlightedKeywords("Hello world", "missing")).toEqual([
      { text: "Hello world", match: false },
    ]);
  });

  it("returns no segments for empty text", () => {
    expect(splitHighlightedKeywords("", "social")).toEqual([]);
  });
});

describe("head tag escaping", () => {
  it("escapes attributes including quotes", () => {
    expect(escapeHtmlAttribute('A "quoted" <tag> & more')).toBe(
      "A &quot;quoted&quot; &lt;tag&gt; &amp; more",
    );
  });

  it("escapes title text but leaves quotes literal", () => {
    expect(escapeHtmlText('A "quoted" <tag>')).toBe('A "quoted" &lt;tag&gt;');
  });
});
