import { describe, expect, it } from "vitest";
import {
  YOUTUBE_BANNER_MAX_FILE_SIZE_BYTES,
  computeYouTubeSafeAreaBoxes,
  getDeviceBannerCropStyle,
  validateYouTubeBannerFile,
} from "../helpers";

const MB = 1024 * 1024;

describe("computeYouTubeSafeAreaBoxes", () => {
  it("returns the full 2560×1440 TV canvas at 100% × 100%", () => {
    const boxes = computeYouTubeSafeAreaBoxes();
    expect(boxes.tv).toEqual({ left: 0, top: 0, width: 100, height: 100 });
  });

  it("returns the desktop slice as 2560×423, vertically centered", () => {
    const boxes = computeYouTubeSafeAreaBoxes();
    expect(boxes.desktop.width).toBe(100);
    expect(boxes.desktop.left).toBe(0);
    expect(boxes.desktop.height).toBe(423 / 1440 * 100);
    expect(boxes.desktop.height).toBeCloseTo(29.375, 10);
    expect(boxes.desktop.top).toBe((100 - boxes.desktop.height) / 2);
    expect(boxes.desktop.top).toBeCloseTo(((1440 - 423) / 2 / 1440) * 100, 10);
  });

  it("returns the tablet slice as 1855×423, centered both ways", () => {
    const boxes = computeYouTubeSafeAreaBoxes();
    expect(boxes.tablet.width).toBe((1855 / 2560) * 100);
    expect(boxes.tablet.width).toBeCloseTo(72.4609375, 10);
    expect(boxes.tablet.height).toBe(423 / 1440 * 100);
    expect(boxes.tablet.left).toBe((100 - boxes.tablet.width) / 2);
    expect(boxes.tablet.left).toBeCloseTo(13.76953125, 10);
    expect(boxes.tablet.top).toBe(boxes.desktop.top);
  });

  it("returns the mobile safe area as 1546×423, centered both ways", () => {
    const boxes = computeYouTubeSafeAreaBoxes();
    expect(boxes.mobileSafe.width).toBe(1546 / 2560 * 100);
    expect(boxes.mobileSafe.width).toBeCloseTo(60.390625, 10);
    expect(boxes.mobileSafe.height).toBe(423 / 1440 * 100);
    expect(boxes.mobileSafe.height).toBeCloseTo(29.375, 10);
    expect(boxes.mobileSafe.left).toBe((100 - boxes.mobileSafe.width) / 2);
    expect(boxes.mobileSafe.left).toBeCloseTo(19.8046875, 10);
    expect(boxes.mobileSafe.top).toBe((100 - boxes.mobileSafe.height) / 2);
    expect(boxes.mobileSafe.top).toBeCloseTo(35.3125, 10);
  });

  it("nests the boxes: mobile inside tablet inside desktop inside TV", () => {
    const boxes = computeYouTubeSafeAreaBoxes();
    expect(boxes.mobileSafe.width).toBeLessThan(boxes.tablet.width);
    expect(boxes.tablet.width).toBeLessThan(boxes.desktop.width);
    expect(boxes.desktop.width).toBeLessThanOrEqual(boxes.tv.width);
    expect(boxes.mobileSafe.left).toBeGreaterThan(boxes.tablet.left);
    expect(boxes.tablet.left).toBeGreaterThan(boxes.desktop.left);
    expect(boxes.mobileSafe.top).toBeCloseTo(boxes.tablet.top, 10);
    expect(boxes.mobileSafe.height).toBeCloseTo(boxes.desktop.height, 10);
  });
});

describe("getDeviceBannerCropStyle", () => {
  it("returns the full canvas at 100% × 100% for TV (2560×1440)", () => {
    const crop = getDeviceBannerCropStyle("tv");
    expect(crop).toEqual({ widthPct: 100, heightPct: 100, aspectRatio: "2560 / 1440" });
  });

  it("returns full width and 340.4255% height for desktop (2560×423)", () => {
    const crop = getDeviceBannerCropStyle("desktop");
    expect(crop.widthPct).toBe(100);
    expect(crop.heightPct).toBe((1440 / 423) * 100);
    expect(crop.heightPct).toBeCloseTo(340.4255319148936, 10);
    expect(crop.aspectRatio).toBe("2560 / 423");
  });

  it("returns 165.5886% × 340.4255% for mobile (1546×423)", () => {
    const crop = getDeviceBannerCropStyle("mobile");
    expect(crop.widthPct).toBe((2560 / 1546) * 100);
    expect(crop.widthPct).toBeCloseTo(165.58861578266496, 10);
    expect(crop.heightPct).toBe((1440 / 423) * 100);
    expect(crop.heightPct).toBeCloseTo(340.4255319148936, 10);
    expect(crop.aspectRatio).toBe("1546 / 423");
  });

  it("crops mobile horizontally and shares the desktop vertical crop", () => {
    const mobile = getDeviceBannerCropStyle("mobile");
    const desktop = getDeviceBannerCropStyle("desktop");
    expect(mobile.widthPct).toBeGreaterThan(desktop.widthPct);
    expect(mobile.heightPct).toBe(desktop.heightPct);
    // Mobile slice is 1546/2560 of canvas width and 423/1440 of canvas height.
    expect((1546 / 2560) * 100 * (mobile.widthPct / 100)).toBeCloseTo(100, 10);
    expect((423 / 1440) * 100 * (mobile.heightPct / 100)).toBeCloseTo(100, 10);
  });
});

describe("validateYouTubeBannerFile", () => {
  it("accepts the recommended 2560×1440 at exactly 6 MB", () => {
    const result = validateYouTubeBannerFile(2560, 1440, 6 * MB);
    expect(result.valid).toBe(true);
    expect(result.isValid).toBe(true);
    expect(result.meetsMinimum).toBe(true);
    expect(result.meetsIdeal).toBe(true);
    expect(result.meetsRecommendedSize).toBe(true);
    expect(result.has16x9Aspect).toBe(true);
    expect(result.is16x9).toBe(true);
    expect(result.withinSizeLimit).toBe(true);
    expect(result.aspectRatio).toBeCloseTo(16 / 9, 10);
    expect(result.issues).toEqual([]);
    expect(result.warnings).toEqual([]);
  });

  it("accepts the 2048×1152 minimum with only an ideal-size warning", () => {
    const result = validateYouTubeBannerFile(2048, 1152, 2 * MB);
    expect(result.valid).toBe(true);
    expect(result.meetsMinimum).toBe(true);
    expect(result.meetsMinimumSize).toBe(true);
    expect(result.meetsIdeal).toBe(false);
    expect(result.meetsIdealSize).toBe(false);
    expect(result.has16x9Aspect).toBe(true);
    expect(result.issues).toEqual([]);
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toContain("2560×1440");
  });

  it("rejects images below the 2048×1152 minimum", () => {
    const result = validateYouTubeBannerFile(1920, 1080, 1 * MB);
    expect(result.valid).toBe(false);
    expect(result.meetsMinimum).toBe(false);
    expect(result.meetsIdeal).toBe(false);
    expect(result.has16x9Aspect).toBe(true);
    expect(result.issues.some((issue) => issue.includes("2048×1152"))).toBe(true);
  });

  it("rejects images that are wide enough but too short", () => {
    const result = validateYouTubeBannerFile(2560, 1000, 1 * MB);
    expect(result.meetsMinimum).toBe(false);
    expect(result.valid).toBe(false);
  });

  it("rejects non-16:9 aspect ratios", () => {
    const result = validateYouTubeBannerFile(2560, 1200, 1 * MB);
    expect(result.has16x9Aspect).toBe(false);
    expect(result.is16x9).toBe(false);
    expect(result.valid).toBe(false);
    expect(result.issues.some((issue) => issue.includes("16:9"))).toBe(true);
  });

  it("tolerates rounding-level aspect drift but not real drift", () => {
    expect(validateYouTubeBannerFile(2560, 1441, 1 * MB).has16x9Aspect).toBe(true);
    expect(validateYouTubeBannerFile(2560, 1500, 1 * MB).has16x9Aspect).toBe(false);
  });

  it("rejects files larger than 6 MB", () => {
    const result = validateYouTubeBannerFile(2560, 1440, YOUTUBE_BANNER_MAX_FILE_SIZE_BYTES + 1);
    expect(result.withinSizeLimit).toBe(false);
    expect(result.isWithinSizeLimit).toBe(false);
    expect(result.meetsIdeal).toBe(true);
    expect(result.valid).toBe(false);
    expect(result.issues.some((issue) => issue.includes("6 MB"))).toBe(true);
  });

  it("rejects negative file sizes", () => {
    const result = validateYouTubeBannerFile(2560, 1440, -1);
    expect(result.withinSizeLimit).toBe(false);
    expect(result.isWithinSizeLimit).toBe(false);
    expect(result.valid).toBe(false);
    expect(result.issues.some((issue) => issue.includes("6 MB"))).toBe(true);
  });

  it("rejects missing or zero dimensions", () => {
    const result = validateYouTubeBannerFile(0, 0, 0);
    expect(result.valid).toBe(false);
    expect(result.meetsMinimum).toBe(false);
    expect(result.has16x9Aspect).toBe(false);
    expect(result.aspectRatio).toBe(0);
    expect(result.issues.length).toBeGreaterThan(0);
  });
});
