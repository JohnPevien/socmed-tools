import { describe, expect, it } from "vitest";
import {
  buildBannerTransformStyle,
  countXBioChars,
  evaluateXBannerResolution,
  getXAvatarOverlapMetrics,
  X_BIO_MAX_LENGTH,
} from "../helpers";

/* ------------------------------------------------------------------ */
/* evaluateXBannerResolution                                           */
/* ------------------------------------------------------------------ */

describe("evaluateXBannerResolution", () => {
  it("grades exactly 1500x500 as ideal with zero aspect difference", () => {
    const result = evaluateXBannerResolution(1500, 500);
    expect(result.status).toBe("ideal");
    expect(result.aspectDiff).toBe(0);
    expect(result.message).toContain("Ideal");
    expect(result.message).toContain("1500x500");
  });

  it("grades larger 3:1 banners as ideal", () => {
    expect(evaluateXBannerResolution(3000, 1000).status).toBe("ideal");
    expect(evaluateXBannerResolution(3000, 1000).aspectDiff).toBe(0);
    expect(evaluateXBannerResolution(2400, 800).status).toBe("ideal");
  });

  it("grades below-ideal but >= half-size 3:1 banners as acceptable", () => {
    const result = evaluateXBannerResolution(1200, 400);
    expect(result.status).toBe("acceptable");
    expect(result.aspectDiff).toBe(0);
    expect(evaluateXBannerResolution(750, 250).status).toBe("acceptable");
    expect(evaluateXBannerResolution(1000, 333).status).toBe("acceptable");
  });

  it("detects aspect mismatch on a square image", () => {
    const result = evaluateXBannerResolution(800, 800);
    expect(result.aspectDiff).toBe(2);
    expect(result.status).toBe("acceptable");
    expect(result.message).toContain("Aspect mismatch");
    expect(result.message).toContain("1:1");
  });

  it("detects aspect mismatch on a tall image, independent of tier", () => {
    const result = evaluateXBannerResolution(1500, 1000);
    expect(result.aspectDiff).toBe(1.5);
    expect(result.status).toBe("acceptable");
    expect(result.message).toContain("Aspect mismatch");
    expect(result.message).toContain("1.5:1");
  });

  it("grades half-size-or-smaller widths as low-res", () => {
    expect(evaluateXBannerResolution(600, 200).status).toBe("low-res");
    expect(evaluateXBannerResolution(749, 250).status).toBe("low-res");
    expect(evaluateXBannerResolution(750, 249).status).toBe("low-res");
    expect(evaluateXBannerResolution(320, 160).status).toBe("low-res");
  });

  it("reports the aspect difference for low-res mismatches", () => {
    const result = evaluateXBannerResolution(600, 600);
    expect(result.status).toBe("low-res");
    expect(result.aspectDiff).toBe(2);
    expect(result.message).toContain("Low-res");
    expect(result.message).toContain("Aspect mismatch");
  });

  it("treats zero, negative, and non-finite dimensions as low-res", () => {
    for (const [width, height] of [
      [0, 0],
      [0, 500],
      [1500, 0],
      [-1500, 500],
      [Number.NaN, 500],
      [1500, Number.POSITIVE_INFINITY],
    ] as const) {
      const result = evaluateXBannerResolution(width, height);
      expect(result.status).toBe("low-res");
      expect(result.aspectDiff).toBe(3);
    }
  });

  it("tolerates a near-3:1 aspect at ideal size", () => {
    // 1900/640 = 2.969 -> diff 0.031, inside the 0.1 tolerance.
    const result = evaluateXBannerResolution(1900, 640);
    expect(result.aspectDiff).toBe(0.031);
    expect(result.status).toBe("ideal");
  });
});

/* ------------------------------------------------------------------ */
/* getXAvatarOverlapMetrics                                            */
/* ------------------------------------------------------------------ */

describe("getXAvatarOverlapMetrics", () => {
  it("returns desktop geometry: 600px column, 134px avatar, 16px inset", () => {
    const metrics = getXAvatarOverlapMetrics("desktop");
    expect(metrics.viewport).toBe("desktop");
    expect(metrics.bannerWidthPx).toBe(600);
    expect(metrics.bannerHeightPx).toBe(200);
    expect(metrics.avatarDiameterPx).toBe(134);
    expect(metrics.leftPx).toBe(16);
    expect(metrics.overlapPx).toBe(67);
    expect(metrics.avatarWidthPct).toBe(22.33);
    expect(metrics.leftPct).toBe(2.67);
    expect(metrics.bottomOverlapPct).toBe(33.5);
  });

  it("returns mobile geometry: 375px column, 80px avatar, 16px inset", () => {
    const metrics = getXAvatarOverlapMetrics("mobile");
    expect(metrics.viewport).toBe("mobile");
    expect(metrics.bannerWidthPx).toBe(375);
    expect(metrics.bannerHeightPx).toBe(125);
    expect(metrics.avatarDiameterPx).toBe(80);
    expect(metrics.leftPx).toBe(16);
    expect(metrics.overlapPx).toBe(40);
    expect(metrics.avatarWidthPct).toBe(21.33);
    expect(metrics.leftPct).toBe(4.27);
    expect(metrics.bottomOverlapPct).toBe(32);
  });

  it("differs between viewports: same inset covers more width on mobile", () => {
    const desktop = getXAvatarOverlapMetrics("desktop");
    const mobile = getXAvatarOverlapMetrics("mobile");
    expect(mobile.leftPct).toBeGreaterThan(desktop.leftPct);
    expect(desktop.avatarWidthPct).toBeGreaterThan(mobile.avatarWidthPct);
    expect(desktop.bottomOverlapPct).not.toBe(mobile.bottomOverlapPct);
    expect(desktop.avatarDiameterPx).not.toBe(mobile.avatarDiameterPx);
  });
});

/* ------------------------------------------------------------------ */
/* countXBioChars                                                      */
/* ------------------------------------------------------------------ */

describe("countXBioChars", () => {
  it("counts plain text one char at a time", () => {
    expect(countXBioChars("")).toBe(0);
    expect(countXBioChars("Hello world")).toBe(11);
    expect(countXBioChars("Building tools for creators")).toBe(27);
  });

  it("counts the 160-character limit boundary", () => {
    expect(X_BIO_MAX_LENGTH).toBe(160);
    expect(countXBioChars("a".repeat(160))).toBe(160);
    expect(countXBioChars("a".repeat(161))).toBe(161);
    expect(countXBioChars("a".repeat(200))).toBe(200);
  });

  it("counts unicode by code point, not UTF-16 unit", () => {
    expect(countXBioChars("hi \u{1F680}\u{1F680}")).toBe(5);
    expect(countXBioChars("caf\u00e9")).toBe(4);
  });

  it("counts newlines and spaces as characters", () => {
    expect(countXBioChars("line one\nline two")).toBe(17);
  });
});

/* ------------------------------------------------------------------ */
/* buildBannerTransformStyle                                           */
/* ------------------------------------------------------------------ */

describe("buildBannerTransformStyle", () => {
  it("anchors the zoom at the center focal point by default", () => {
    const style = buildBannerTransformStyle(50, 50, 1);
    expect(style.transform).toBe("scale(1)");
    expect(style.transformOrigin).toBe("50% 50%");
    expect(style.objectPosition).toBe("50% 50%");
  });

  it("applies transformOrigin so focal sliders pan a zoomed exact-fit banner", () => {
    const style = buildBannerTransformStyle(25, 75, 1.25);
    expect(style.transform).toBe("scale(1.25)");
    expect(style.transformOrigin).toBe("25% 75%");
    expect(style.objectPosition).toBe("25% 75%");
  });

  it("handles focal corners at maximum zoom", () => {
    const style = buildBannerTransformStyle(0, 100, 1.6);
    expect(style.transform).toBe("scale(1.6)");
    expect(style.transformOrigin).toBe("0% 100%");
    expect(style.objectPosition).toBe("0% 100%");
  });

  it("handles the opposite corner at minimum zoom", () => {
    const style = buildBannerTransformStyle(100, 0, 1);
    expect(style.transform).toBe("scale(1)");
    expect(style.transformOrigin).toBe("100% 0%");
    expect(style.objectPosition).toBe("100% 0%");
  });
});
