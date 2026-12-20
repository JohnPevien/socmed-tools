import { describe, expect, it } from "vitest";
import {
  formatDomainLabel,
  formatEngagementCount,
  getCollageSummary,
  isEligibleForColoredBackground,
  parseEngagementCount,
  splitFacebookCaption,
} from "../helpers";

describe("splitFacebookCaption", () => {
  it("keeps short text fully visible", () => {
    expect(splitFacebookCaption("Hello Facebook", 480)).toEqual({
      visible: "Hello Facebook",
      hidden: "",
      isTruncated: false,
    });
  });

  it("does not truncate text exactly at the fold point", () => {
    expect(splitFacebookCaption("0123456789", 10)).toEqual({
      visible: "0123456789",
      hidden: "",
      isTruncated: false,
    });
  });

  it("splits text longer than the fold point at exactly foldAt characters", () => {
    expect(splitFacebookCaption("0123456789ABCDEF", 10)).toEqual({
      visible: "0123456789",
      hidden: "ABCDEF",
      isTruncated: true,
    });
  });

  it("splits at the Facebook fold point of 480 characters", () => {
    const text = "a".repeat(500);
    const result = splitFacebookCaption(text, 480);
    expect(result.visible).toBe("a".repeat(480));
    expect(result.hidden).toBe("a".repeat(20));
    expect(result.isTruncated).toBe(true);
  });

  it("handles empty text", () => {
    expect(splitFacebookCaption("", 480)).toEqual({
      visible: "",
      hidden: "",
      isTruncated: false,
    });
  });

  it("hides everything when the fold point is zero or negative", () => {
    expect(splitFacebookCaption("abc", 0)).toEqual({
      visible: "",
      hidden: "abc",
      isTruncated: true,
    });
    expect(splitFacebookCaption("abc", -5)).toEqual({
      visible: "",
      hidden: "abc",
      isTruncated: true,
    });
    expect(splitFacebookCaption("", 0)).toEqual({
      visible: "",
      hidden: "",
      isTruncated: false,
    });
  });
});

describe("getCollageSummary", () => {
  it("reports no layout for zero photos", () => {
    expect(getCollageSummary(0)).toEqual({
      visibleCount: 0,
      overflowCount: 0,
      layout: "none",
    });
  });

  it("reports single, double, triple, and quad layouts for 1-4 photos", () => {
    expect(getCollageSummary(1)).toEqual({
      visibleCount: 1,
      overflowCount: 0,
      layout: "single",
    });
    expect(getCollageSummary(2)).toEqual({
      visibleCount: 2,
      overflowCount: 0,
      layout: "double",
    });
    expect(getCollageSummary(3)).toEqual({
      visibleCount: 3,
      overflowCount: 0,
      layout: "triple",
    });
    expect(getCollageSummary(4)).toEqual({
      visibleCount: 4,
      overflowCount: 0,
      layout: "quad",
    });
  });

  it("shows five tiles with no overflow at exactly five photos", () => {
    expect(getCollageSummary(5)).toEqual({
      visibleCount: 5,
      overflowCount: 0,
      layout: "five-plus",
    });
  });

  it("collapses photos beyond five into the overflow counter", () => {
    expect(getCollageSummary(6)).toEqual({
      visibleCount: 5,
      overflowCount: 1,
      layout: "five-plus",
    });
    expect(getCollageSummary(8)).toEqual({
      visibleCount: 5,
      overflowCount: 3,
      layout: "five-plus",
    });
  });

  it("clamps negative and fractional counts", () => {
    expect(getCollageSummary(-3)).toEqual({
      visibleCount: 0,
      overflowCount: 0,
      layout: "none",
    });
    expect(getCollageSummary(2.9)).toEqual({
      visibleCount: 2,
      overflowCount: 0,
      layout: "double",
    });
    expect(getCollageSummary(Number.NaN)).toEqual({
      visibleCount: 0,
      overflowCount: 0,
      layout: "none",
    });
  });
});

describe("isEligibleForColoredBackground", () => {
  it("allows short text-only posts", () => {
    expect(isEligibleForColoredBackground("Hello world", "none")).toBe(true);
  });

  it("allows text of exactly 130 characters", () => {
    expect(isEligibleForColoredBackground("a".repeat(130), "none")).toBe(true);
  });

  it("rejects text longer than 130 characters", () => {
    expect(isEligibleForColoredBackground("a".repeat(131), "none")).toBe(false);
  });

  it("rejects empty and whitespace-only text", () => {
    expect(isEligibleForColoredBackground("", "none")).toBe(false);
    expect(isEligibleForColoredBackground("   ", "none")).toBe(false);
  });

  it("allows short text with surrounding whitespace", () => {
    expect(isEligibleForColoredBackground("  hi there  ", "none")).toBe(true);
  });

  it("rejects posts with a photo or link attachment", () => {
    expect(isEligibleForColoredBackground("Hello world", "photos")).toBe(false);
    expect(isEligibleForColoredBackground("Hello world", "link-card")).toBe(false);
  });
});

describe("formatDomainLabel", () => {
  it("strips the scheme, www prefix, path, and query from a full URL", () => {
    expect(formatDomainLabel("https://www.example.com/path/to/article?q=1")).toBe(
      "EXAMPLE.COM",
    );
  });

  it("keeps subdomains and uppercases the host", () => {
    expect(formatDomainLabel("https://blog.example.co.uk/a")).toBe("BLOG.EXAMPLE.CO.UK");
  });

  it("handles bare domains with and without a path", () => {
    expect(formatDomainLabel("example.com/article")).toBe("EXAMPLE.COM");
    expect(formatDomainLabel("www.Example.com")).toBe("EXAMPLE.COM");
    expect(formatDomainLabel("EXAMPLE.COM")).toBe("EXAMPLE.COM");
  });

  it("strips ports from the host", () => {
    expect(formatDomainLabel("https://example.com:8443/x")).toBe("EXAMPLE.COM");
  });

  it("trims surrounding whitespace", () => {
    expect(formatDomainLabel("  https://www.example.com  ")).toBe("EXAMPLE.COM");
  });

  it("returns an empty string for empty input", () => {
    expect(formatDomainLabel("")).toBe("");
    expect(formatDomainLabel("   ")).toBe("");
  });

  it("falls back to manual host extraction when URL parsing throws", () => {
    expect(formatDomainLabel("https://example.com:99999/path")).toBe("EXAMPLE.COM");
    expect(formatDomainLabel("https://www.example.com:99999/path")).toBe("EXAMPLE.COM");
  });
});

describe("parseEngagementCount", () => {
  it("parses plain counts", () => {
    expect(parseEngagementCount("128")).toBe(128);
    expect(parseEngagementCount("0")).toBe(0);
  });

  it("strips commas from grouped counts", () => {
    expect(parseEngagementCount("1,000")).toBe(1000);
    expect(parseEngagementCount("1,234,567")).toBe(1234567);
  });

  it("returns 0 for empty and invalid strings", () => {
    expect(parseEngagementCount("")).toBe(0);
    expect(parseEngagementCount("abc")).toBe(0);
    expect(parseEngagementCount("12a34")).toBe(0);
    expect(parseEngagementCount("Infinity")).toBe(0);
  });
});

describe("formatEngagementCount", () => {
  it("formats comma-grouped counts in compact style", () => {
    expect(formatEngagementCount("1,000")).toBe("1K");
    expect(formatEngagementCount("1200")).toBe("1.2K");
    expect(formatEngagementCount("128")).toBe("128");
  });

  it("renders 0 for zero and invalid input", () => {
    expect(formatEngagementCount("0")).toBe("0");
    expect(formatEngagementCount("")).toBe("0");
    expect(formatEngagementCount("abc")).toBe("0");
  });
});
