import { describe, expect, it } from "vitest";
import {
  evaluateVerticalMedia,
  getSafeZoneInsets,
  REFERENCE_HEIGHT,
  REFERENCE_WIDTH,
  type SafeZonePlatform,
} from "../helpers";

const PER_PLATFORM: SafeZonePlatform[] = ["tiktok", "reels", "shorts", "universal"];

describe("getSafeZoneInsets", () => {
  it("returns literal TikTok insets on the 1080x1920 frame", () => {
    const insets = getSafeZoneInsets("tiktok");
    expect(insets.topPx).toBe(160);
    expect(insets.bottomPx).toBe(480);
    expect(insets.rightPx).toBe(180);
    expect(insets.leftPx).toBe(60);
    expect(insets.safeWidthPx).toBe(840);
    expect(insets.safeHeightPx).toBe(1280);
  });

  it("returns literal Reels insets on the 1080x1920 frame", () => {
    const insets = getSafeZoneInsets("reels");
    expect(insets.topPx).toBe(200);
    expect(insets.bottomPx).toBe(440);
    expect(insets.rightPx).toBe(160);
    expect(insets.leftPx).toBe(50);
    expect(insets.safeWidthPx).toBe(870);
    expect(insets.safeHeightPx).toBe(1280);
  });

  it("returns literal Shorts insets on the 1080x1920 frame", () => {
    const insets = getSafeZoneInsets("shorts");
    expect(insets.topPx).toBe(140);
    expect(insets.bottomPx).toBe(380);
    expect(insets.rightPx).toBe(170);
    expect(insets.leftPx).toBe(45);
    expect(insets.safeWidthPx).toBe(865);
    expect(insets.safeHeightPx).toBe(1400);
  });

  it("universal equals the element-wise max of TikTok, Reels, and Shorts", () => {
    const tiktok = getSafeZoneInsets("tiktok");
    const reels = getSafeZoneInsets("reels");
    const shorts = getSafeZoneInsets("shorts");
    const universal = getSafeZoneInsets("universal");

    expect(universal.topPx).toBe(Math.max(tiktok.topPx, reels.topPx, shorts.topPx));
    expect(universal.bottomPx).toBe(
      Math.max(tiktok.bottomPx, reels.bottomPx, shorts.bottomPx),
    );
    expect(universal.rightPx).toBe(
      Math.max(tiktok.rightPx, reels.rightPx, shorts.rightPx),
    );
    expect(universal.leftPx).toBe(Math.max(tiktok.leftPx, reels.leftPx, shorts.leftPx));

    expect(universal.topPx).toBe(200);
    expect(universal.bottomPx).toBe(480);
    expect(universal.rightPx).toBe(180);
    expect(universal.leftPx).toBe(60);
    expect(universal.safeWidthPx).toBe(840);
    expect(universal.safeHeightPx).toBe(1240);
  });

  it("percentages are derived from the 1080x1920 reference frame", () => {
    for (const platform of PER_PLATFORM) {
      const insets = getSafeZoneInsets(platform);
      expect(insets.topPct).toBeCloseTo((insets.topPx / REFERENCE_HEIGHT) * 100, 6);
      expect(insets.bottomPct).toBeCloseTo((insets.bottomPx / REFERENCE_HEIGHT) * 100, 6);
      expect(insets.rightPct).toBeCloseTo((insets.rightPx / REFERENCE_WIDTH) * 100, 6);
      expect(insets.leftPct).toBeCloseTo((insets.leftPx / REFERENCE_WIDTH) * 100, 6);
      expect(insets.safeWidthPx).toBe(
        REFERENCE_WIDTH - insets.leftPx - insets.rightPx,
      );
      expect(insets.safeHeightPx).toBe(
        REFERENCE_HEIGHT - insets.topPx - insets.bottomPx,
      );
    }
    expect(getSafeZoneInsets("tiktok").bottomPct).toBe(25);
    expect(getSafeZoneInsets("universal").topPx).toBeGreaterThan(
      getSafeZoneInsets("shorts").topPx,
    );
  });

  it("keeps safe dimensions positive on every platform", () => {
    for (const platform of PER_PLATFORM) {
      const insets = getSafeZoneInsets(platform);
      expect(insets.safeWidthPx).toBeGreaterThan(0);
      expect(insets.safeHeightPx).toBeGreaterThan(0);
      expect(insets.topPx).toBeGreaterThan(0);
      expect(insets.bottomPx).toBeGreaterThan(0);
    }
  });
});

describe("evaluateVerticalMedia", () => {
  it("accepts the recommended 1080x1920 frame", () => {
    const result = evaluateVerticalMedia(1080, 1920);
    expect(result.isVertical).toBe(true);
    expect(result.is916).toBe(true);
    expect(result.is1080x1920).toBe(true);
    expect(result.matchesRecommended).toBe(true);
    expect(result.aspectRatio).toBeCloseTo(16 / 9, 6);
    expect(result.label).toContain("1080x1920");
  });

  it("accepts other 9:16 sizes without marking them recommended", () => {
    const result = evaluateVerticalMedia(720, 1280);
    expect(result.is916).toBe(true);
    expect(result.is1080x1920).toBe(false);
    expect(result.matchesRecommended).toBe(false);
    expect(result.label).toContain("9:16");
  });

  it("rejects landscape and square media", () => {
    const landscape = evaluateVerticalMedia(1920, 1080);
    expect(landscape.isVertical).toBe(false);
    expect(landscape.is916).toBe(false);
    expect(landscape.label).toContain("Landscape or square");

    const square = evaluateVerticalMedia(1080, 1080);
    expect(square.isVertical).toBe(false);
    expect(square.is916).toBe(false);
  });

  it("flags vertical media that is not 9:16", () => {
    const result = evaluateVerticalMedia(1080, 1350);
    expect(result.isVertical).toBe(true);
    expect(result.is916).toBe(false);
    expect(result.label).toContain("not 9:16");
  });

  it("handles missing or invalid dimensions", () => {
    const result = evaluateVerticalMedia(0, 0);
    expect(result.is916).toBe(false);
    expect(result.is1080x1920).toBe(false);
    expect(result.aspectRatio).toBe(0);
    expect(evaluateVerticalMedia(Number.NaN, 1920).is916).toBe(false);
  });
});
