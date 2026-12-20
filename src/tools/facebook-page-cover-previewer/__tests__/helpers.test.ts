import { describe, expect, it } from "vitest";
import {
  computeFacebookCoverSafeZones,
  evaluateFacebookCoverDimensions,
  FACEBOOK_DESKTOP_HEIGHT,
  FACEBOOK_DESKTOP_VERTICAL_CROP_PX,
  FACEBOOK_DESKTOP_WIDTH,
  FACEBOOK_MASTER_HEIGHT,
  FACEBOOK_MASTER_WIDTH,
  FACEBOOK_MOBILE_HEIGHT,
  FACEBOOK_MOBILE_HORIZONTAL_CROP_PX,
  FACEBOOK_MOBILE_WIDTH,
  FACEBOOK_UNIVERSAL_HEIGHT,
  FACEBOOK_UNIVERSAL_WIDTH,
} from "../helpers";

describe("computeFacebookCoverSafeZones", () => {
  it("uses the 820×360 master canvas", () => {
    const zones = computeFacebookCoverSafeZones();
    expect(zones.masterWidth).toBe(820);
    expect(zones.masterHeight).toBe(360);
    expect(FACEBOOK_MASTER_WIDTH).toBe(820);
    expect(FACEBOOK_MASTER_HEIGHT).toBe(360);
  });

  it("matches platform cover sizes", () => {
    expect(FACEBOOK_DESKTOP_WIDTH).toBe(820);
    expect(FACEBOOK_DESKTOP_HEIGHT).toBe(312);
    expect(FACEBOOK_MOBILE_WIDTH).toBe(640);
    expect(FACEBOOK_MOBILE_HEIGHT).toBe(360);
    expect(FACEBOOK_UNIVERSAL_WIDTH).toBe(640);
    expect(FACEBOOK_UNIVERSAL_HEIGHT).toBe(312);
  });

  it("crops 24px top/bottom for desktop and 90px left/right for mobile", () => {
    const zones = computeFacebookCoverSafeZones();
    expect(zones.desktopVerticalCropPx).toBe(24);
    expect(zones.mobileHorizontalCropPx).toBe(90);
    expect(FACEBOOK_DESKTOP_VERTICAL_CROP_PX).toBe(24);
    expect(FACEBOOK_MOBILE_HORIZONTAL_CROP_PX).toBe(90);
  });

  it("desktop zone spans full width and 312/360 of master height", () => {
    const zones = computeFacebookCoverSafeZones();
    expect(zones.desktop.left).toBe(0);
    expect(zones.desktop.top).toBe(24 / 360);
    expect(zones.desktop.width).toBe(820 / 820);
    expect(zones.desktop.height).toBe(312 / 360);
    expect(zones.desktop.pixelWidth).toBe(820);
    expect(zones.desktop.pixelHeight).toBe(312);
  });

  it("mobile zone spans 640/820 of master width and full height", () => {
    const zones = computeFacebookCoverSafeZones();
    expect(zones.mobile.left).toBe(90 / 820);
    expect(zones.mobile.top).toBe(0);
    expect(zones.mobile.width).toBe(640 / 820);
    expect(zones.mobile.height).toBe(360 / 360);
    expect(zones.mobile.pixelWidth).toBe(640);
    expect(zones.mobile.pixelHeight).toBe(360);
  });

  it("universal safe zone is the 640×312 intersection", () => {
    const zones = computeFacebookCoverSafeZones();
    expect(zones.universal.left).toBe(90 / 820);
    expect(zones.universal.top).toBe(24 / 360);
    expect(zones.universal.width).toBe(640 / 820);
    expect(zones.universal.height).toBe(312 / 360);
    expect(zones.universal.pixelWidth).toBe(640);
    expect(zones.universal.pixelHeight).toBe(312);
  });
});

describe("evaluateFacebookCoverDimensions", () => {
  it("marks the exact 820×360 master as ideal", () => {
    const result = evaluateFacebookCoverDimensions(820, 360);
    expect(result.status).toBe("ideal");
    expect(result.desktopCropNote).toContain("820×312");
    expect(result.desktopCropNote).toContain("24px");
    expect(result.mobileCropNote).toContain("640×360");
    expect(result.mobileCropNote).toContain("90px");
    expect(result.mobileCropNote).toContain("640×312");
  });

  it("marks exact desktop and mobile sizes as acceptable", () => {
    expect(evaluateFacebookCoverDimensions(820, 312).status).toBe("acceptable");
    expect(evaluateFacebookCoverDimensions(640, 360).status).toBe("acceptable");
  });

  it("marks a 2x master export as acceptable", () => {
    const result = evaluateFacebookCoverDimensions(1640, 720);
    expect(result.status).toBe("acceptable");
    expect(result.mobileCropNote).toContain("640×312");
  });

  it("marks an off-aspect image as needs-crop", () => {
    const result = evaluateFacebookCoverDimensions(1000, 1000);
    expect(result.status).toBe("needs-crop");
    expect(result.desktopCropNote).toContain("820×312");
    expect(result.mobileCropNote).toContain("640×360");
  });

  it("marks a small image as needs-upscale", () => {
    const result = evaluateFacebookCoverDimensions(320, 180);
    expect(result.status).toBe("needs-upscale");
    expect(result.desktopCropNote).toContain("820×312");
    expect(result.mobileCropNote).toContain("640×360");
  });

  it("marks zero or negative sizes as invalid", () => {
    expect(evaluateFacebookCoverDimensions(0, 360).status).toBe("invalid");
    expect(evaluateFacebookCoverDimensions(820, 0).status).toBe("invalid");
    expect(evaluateFacebookCoverDimensions(-5, 100).status).toBe("invalid");
  });
});
