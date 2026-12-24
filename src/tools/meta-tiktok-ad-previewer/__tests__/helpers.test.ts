import { describe, expect, it } from "vitest";
import {
  AD_PLACEMENTS,
  CTA_OPTIONS,
  auditAdCopy,
  getPlacementMeta,
  normalizeHandle,
  resolveCreativeForPlacement,
  truncateAdCopy,
} from "../helpers";

describe("CTA_OPTIONS", () => {
  it("lists the eight supported CTA labels in order", () => {
    expect(CTA_OPTIONS).toEqual([
      "Learn More",
      "Shop Now",
      "Sign Up",
      "Download",
      "Book Now",
      "Get Offer",
      "Watch More",
      "Apply Now",
    ]);
  });
});

describe("AD_PLACEMENTS", () => {
  it("lists all five placements", () => {
    expect(AD_PLACEMENTS).toEqual([
      "facebook-feed",
      "instagram-feed",
      "instagram-story",
      "instagram-reel",
      "tiktok-feed",
    ]);
  });
});

describe("getPlacementMeta", () => {
  it("reports the Facebook feed spec with a button CTA", () => {
    expect(getPlacementMeta("facebook-feed")).toEqual({
      id: "facebook-feed",
      label: "Facebook Feed",
      platform: "Facebook",
      aspectRatio: "1:1 or 4:5",
      recommendedWidth: 1080,
      recommendedHeight: 1080,
      recommendedDimensions: "1080 × 1080 (1:1) · 1080 × 1350 (4:5)",
      primaryTextLimit: 125,
      headlineLimit: 40,
      descriptionLimit: 30,
      ctaStyle: "button",
      isVertical: false,
    });
  });

  it("reports the Instagram feed spec with a bar CTA", () => {
    expect(getPlacementMeta("instagram-feed")).toEqual({
      id: "instagram-feed",
      label: "Instagram Feed",
      platform: "Instagram",
      aspectRatio: "1:1 or 4:5",
      recommendedWidth: 1080,
      recommendedHeight: 1080,
      recommendedDimensions: "1080 × 1080 (1:1) · 1080 × 1350 (4:5)",
      primaryTextLimit: 125,
      headlineLimit: 40,
      descriptionLimit: 30,
      ctaStyle: "bar",
      isVertical: false,
    });
  });

  it("reports the Instagram story spec as vertical 9:16 with a pill CTA", () => {
    expect(getPlacementMeta("instagram-story")).toEqual({
      id: "instagram-story",
      label: "Instagram Story",
      platform: "Instagram",
      aspectRatio: "9:16",
      recommendedWidth: 1080,
      recommendedHeight: 1920,
      recommendedDimensions: "1080 × 1920 (9:16)",
      primaryTextLimit: 125,
      headlineLimit: 40,
      descriptionLimit: 30,
      ctaStyle: "pill",
      isVertical: true,
    });
  });

  it("reports the Instagram reel spec as vertical 9:16 with a bar CTA", () => {
    expect(getPlacementMeta("instagram-reel")).toEqual({
      id: "instagram-reel",
      label: "Instagram Reel",
      platform: "Instagram",
      aspectRatio: "9:16",
      recommendedWidth: 1080,
      recommendedHeight: 1920,
      recommendedDimensions: "1080 × 1920 (9:16)",
      primaryTextLimit: 125,
      headlineLimit: 40,
      descriptionLimit: 30,
      ctaStyle: "bar",
      isVertical: true,
    });
  });

  it("reports the TikTok spec with a 100-character text limit", () => {
    expect(getPlacementMeta("tiktok-feed")).toEqual({
      id: "tiktok-feed",
      label: "TikTok In-Feed",
      platform: "TikTok",
      aspectRatio: "9:16",
      recommendedWidth: 1080,
      recommendedHeight: 1920,
      recommendedDimensions: "1080 × 1920 (9:16)",
      primaryTextLimit: 100,
      headlineLimit: 40,
      descriptionLimit: 30,
      ctaStyle: "bar",
      isVertical: true,
    });
  });
});

describe("truncateAdCopy", () => {
  it("keeps short text fully visible", () => {
    expect(truncateAdCopy("Shop the new drop", 125)).toEqual({
      visible: "Shop the new drop",
      isTruncated: false,
    });
  });

  it("does not truncate text exactly at the limit", () => {
    expect(truncateAdCopy("0123456789", 10)).toEqual({
      visible: "0123456789",
      isTruncated: false,
    });
  });

  it("cuts longer text exactly at the limit", () => {
    expect(truncateAdCopy("0123456789ABCDEF", 10)).toEqual({
      visible: "0123456789",
      isTruncated: true,
    });
  });

  it("cuts at the Meta fold point of 125 characters", () => {
    const result = truncateAdCopy("a".repeat(140), 125);
    expect(result.visible).toBe("a".repeat(125));
    expect(result.isTruncated).toBe(true);
  });

  it("cuts at the TikTok limit of 100 characters", () => {
    const result = truncateAdCopy("b".repeat(101), 100);
    expect(result.visible).toBe("b".repeat(100));
    expect(result.isTruncated).toBe(true);
  });

  it("handles empty text", () => {
    expect(truncateAdCopy("", 125)).toEqual({ visible: "", isTruncated: false });
  });

  it("hides everything when the limit is zero or negative", () => {
    expect(truncateAdCopy("abc", 0)).toEqual({ visible: "", isTruncated: true });
    expect(truncateAdCopy("abc", -5)).toEqual({ visible: "", isTruncated: true });
    expect(truncateAdCopy("", 0)).toEqual({ visible: "", isTruncated: false });
  });
});

describe("auditAdCopy", () => {
  const clean = {
    primaryText: "New season, same slow mornings.",
    headline: "The New Collection Is Here",
    description: "Small-batch coastal prints",
  };

  it("returns no warnings for copy within every limit", () => {
    expect(auditAdCopy(clean, "facebook-feed")).toEqual([]);
    expect(auditAdCopy(clean, "instagram-feed")).toEqual([]);
    expect(auditAdCopy(clean, "instagram-story")).toEqual([]);
    expect(auditAdCopy(clean, "instagram-reel")).toEqual([]);
    expect(auditAdCopy(clean, "tiktok-feed")).toEqual([]);
  });

  it("accepts primary text of exactly 125 characters on Meta placements", () => {
    expect(
      auditAdCopy({ ...clean, primaryText: "a".repeat(125) }, "facebook-feed"),
    ).toEqual([]);
    expect(
      auditAdCopy({ ...clean, primaryText: "a".repeat(125) }, "instagram-reel"),
    ).toEqual([]);
  });

  it("warns when Meta primary text passes 125 characters", () => {
    expect(
      auditAdCopy({ ...clean, primaryText: "a".repeat(126) }, "facebook-feed"),
    ).toEqual([
      {
        code: "primary-text-over-125",
        field: "primaryText",
        limit: 125,
        length: 126,
        message:
          'Primary text is 126 characters — past the 125-character above-the-fold point it hides behind "See more" on Meta feeds.',
      },
    ]);
  });

  it("warns when a headline passes 40 characters", () => {
    expect(auditAdCopy({ ...clean, headline: "h".repeat(41) }, "instagram-feed")).toEqual([
      {
        code: "headline-over-40",
        field: "headline",
        limit: 40,
        length: 41,
        message: "Headline is 41 characters — over 40 it truncates on mobile feeds.",
      },
    ]);
    expect(auditAdCopy({ ...clean, headline: "h".repeat(40) }, "facebook-feed")).toEqual([]);
  });

  it("warns when a description passes 30 characters", () => {
    expect(auditAdCopy({ ...clean, description: "d".repeat(31) }, "facebook-feed")).toEqual([
      {
        code: "description-over-30",
        field: "description",
        limit: 30,
        length: 31,
        message: "Description is 31 characters — over 30 it is cut off in the link strip.",
      },
    ]);
  });

  it("warns when TikTok ad text passes 100 characters", () => {
    expect(auditAdCopy({ ...clean, primaryText: "t".repeat(101) }, "tiktok-feed")).toEqual([
      {
        code: "tiktok-text-over-100",
        field: "primaryText",
        limit: 100,
        length: 101,
        message:
          "TikTok ad text is 101 characters — keep it at 100 or fewer so it is not cut off in-feed.",
      },
    ]);
    expect(auditAdCopy({ ...clean, primaryText: "t".repeat(100) }, "tiktok-feed")).toEqual([]);
  });

  it("reports only the TikTok warning for long TikTok text, never the Meta fold warning", () => {
    const warnings = auditAdCopy({ ...clean, primaryText: "t".repeat(140) }, "tiktok-feed");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]?.code).toBe("tiktok-text-over-100");
  });

  it("orders multiple warnings primary text, headline, then description", () => {
    const warnings = auditAdCopy(
      { primaryText: "a".repeat(126), headline: "h".repeat(41), description: "d".repeat(31) },
      "instagram-story",
    );
    expect(warnings.map((warning) => warning.code)).toEqual([
      "primary-text-over-125",
      "headline-over-40",
      "description-over-30",
    ]);
  });
});

describe("resolveCreativeForPlacement", () => {
  it("prefers the feed creative for feed placements and the vertical creative for vertical ones", () => {
    expect(resolveCreativeForPlacement("facebook-feed", "feed.jpg", "vertical.jpg")).toBe(
      "feed.jpg",
    );
    expect(resolveCreativeForPlacement("instagram-feed", "feed.jpg", "vertical.jpg")).toBe(
      "feed.jpg",
    );
    expect(resolveCreativeForPlacement("instagram-story", "feed.jpg", "vertical.jpg")).toBe(
      "vertical.jpg",
    );
    expect(resolveCreativeForPlacement("instagram-reel", "feed.jpg", "vertical.jpg")).toBe(
      "vertical.jpg",
    );
    expect(resolveCreativeForPlacement("tiktok-feed", "feed.jpg", "vertical.jpg")).toBe(
      "vertical.jpg",
    );
  });

  it("falls back to whichever single creative was uploaded", () => {
    expect(resolveCreativeForPlacement("tiktok-feed", "feed.jpg", "")).toBe("feed.jpg");
    expect(resolveCreativeForPlacement("instagram-story", "feed.jpg", "")).toBe("feed.jpg");
    expect(resolveCreativeForPlacement("facebook-feed", "", "vertical.jpg")).toBe("vertical.jpg");
    expect(resolveCreativeForPlacement("instagram-feed", "", "vertical.jpg")).toBe("vertical.jpg");
  });

  it("returns an empty string when nothing was uploaded", () => {
    expect(resolveCreativeForPlacement("facebook-feed", "", "")).toBe("");
    expect(resolveCreativeForPlacement("tiktok-feed", "", "")).toBe("");
  });
});

describe("normalizeHandle", () => {
  it("strips leading @ signs and surrounding whitespace", () => {
    expect(normalizeHandle("@goldenhour.studio")).toBe("goldenhour.studio");
    expect(normalizeHandle("@@brand")).toBe("brand");
    expect(normalizeHandle("  @brand  ")).toBe("brand");
    expect(normalizeHandle("brand")).toBe("brand");
  });

  it("drops anything after the first whitespace and handles empty input", () => {
    expect(normalizeHandle("brand extra words")).toBe("brand");
    expect(normalizeHandle("")).toBe("");
    expect(normalizeHandle("   ")).toBe("");
    expect(normalizeHandle("@")).toBe("");
  });
});
