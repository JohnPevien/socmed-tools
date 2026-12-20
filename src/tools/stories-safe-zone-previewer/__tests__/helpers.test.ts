import { describe, expect, it } from "vitest";
import { checkStickerCollision, getStorySafeZoneSpec } from "../helpers";

describe("getStorySafeZoneSpec", () => {
  it("returns the Instagram Stories spec on a 1080x1920 canvas", () => {
    const spec = getStorySafeZoneSpec("Instagram Stories");
    expect(spec.platform).toBe("Instagram Stories");
    expect(spec.label).toBe("Instagram Stories · 1080×1920");
    expect(spec.topPx).toBe(250);
    expect(spec.bottomPx).toBe(340);
    expect(spec.topDangerPct).toBe(13.02);
    expect(spec.bottomDangerPct).toBe(17.71);
    expect(spec.sideMarginPct).toBe(5);
  });

  it("returns the Facebook Stories spec", () => {
    const spec = getStorySafeZoneSpec("Facebook Stories");
    expect(spec.platform).toBe("Facebook Stories");
    expect(spec.label).toBe("Facebook Stories · 1080×1920");
    expect(spec.topPx).toBe(250);
    expect(spec.bottomPx).toBe(300);
    expect(spec.topDangerPct).toBe(13.02);
    expect(spec.bottomDangerPct).toBe(15.63);
    expect(spec.sideMarginPct).toBe(5);
  });

  it("returns the YouTube Shorts spec with a taller bottom band", () => {
    const spec = getStorySafeZoneSpec("YouTube Shorts");
    expect(spec.platform).toBe("YouTube Shorts");
    expect(spec.label).toBe("YouTube Shorts · 1080×1920");
    expect(spec.topPx).toBe(260);
    expect(spec.bottomPx).toBe(380);
    expect(spec.topDangerPct).toBe(13.54);
    expect(spec.bottomDangerPct).toBe(19.79);
    expect(spec.sideMarginPct).toBe(6);
  });

  it("returns the Snapchat spec", () => {
    const spec = getStorySafeZoneSpec("Snapchat");
    expect(spec.platform).toBe("Snapchat");
    expect(spec.label).toBe("Snapchat · 1080×1920");
    expect(spec.topPx).toBe(300);
    expect(spec.bottomPx).toBe(320);
    expect(spec.topDangerPct).toBe(15.63);
    expect(spec.bottomDangerPct).toBe(16.67);
    expect(spec.sideMarginPct).toBe(5);
  });

  it("falls back to Instagram Stories for an unknown platform", () => {
    const spec = getStorySafeZoneSpec("TikTok");
    expect(spec.platform).toBe("Instagram Stories");
    expect(spec.topPx).toBe(250);
    expect(spec.bottomPx).toBe(340);
  });
});

describe("checkStickerCollision", () => {
  const instagramSpec = getStorySafeZoneSpec("Instagram Stories");

  it("marks a centered sticker as safe", () => {
    const result = checkStickerCollision(
      { xPct: 30, yPct: 40, widthPct: 40, heightPct: 10 },
      instagramSpec,
    );
    expect(result.isSafe).toBe(true);
    expect(result.collidingZones).toEqual([]);
  });

  it("flags a sticker that overlaps the top progress bar band", () => {
    const result = checkStickerCollision(
      { xPct: 30, yPct: 5, widthPct: 40, heightPct: 10 },
      instagramSpec,
    );
    expect(result.isSafe).toBe(false);
    expect(result.collidingZones).toEqual(["top"]);
  });

  it("flags a sticker that overlaps the bottom reply bar band", () => {
    const result = checkStickerCollision(
      { xPct: 30, yPct: 88, widthPct: 40, heightPct: 10 },
      instagramSpec,
    );
    expect(result.isSafe).toBe(false);
    expect(result.collidingZones).toEqual(["bottom"]);
  });

  it("flags stickers that cross the left and right side margins", () => {
    const left = checkStickerCollision(
      { xPct: 2, yPct: 40, widthPct: 40, heightPct: 10 },
      instagramSpec,
    );
    expect(left.isSafe).toBe(false);
    expect(left.collidingZones).toEqual(["left"]);

    const right = checkStickerCollision(
      { xPct: 60, yPct: 40, widthPct: 40, heightPct: 10 },
      instagramSpec,
    );
    expect(right.isSafe).toBe(false);
    expect(right.collidingZones).toEqual(["right"]);
  });

  it("reports every colliding zone for a corner sticker", () => {
    const result = checkStickerCollision(
      { xPct: 1, yPct: 2, widthPct: 30, heightPct: 8 },
      instagramSpec,
    );
    expect(result.isSafe).toBe(false);
    expect(result.collidingZones).toEqual(["top", "left"]);
  });

  it("treats a sticker exactly on the boundary as safe", () => {
    const result = checkStickerCollision(
      { xPct: 5, yPct: 13.02, widthPct: 90, heightPct: 8 },
      instagramSpec,
    );
    expect(result.isSafe).toBe(true);
    expect(result.collidingZones).toEqual([]);
  });

  it("applies each platform's own bottom band", () => {
    const sticker = { xPct: 30, yPct: 71, widthPct: 40, heightPct: 10 };
    const instagram = checkStickerCollision(
      sticker,
      getStorySafeZoneSpec("Instagram Stories"),
    );
    const shorts = checkStickerCollision(
      sticker,
      getStorySafeZoneSpec("YouTube Shorts"),
    );
    expect(instagram.isSafe).toBe(true);
    expect(instagram.collidingZones).toEqual([]);
    expect(shorts.isSafe).toBe(false);
    expect(shorts.collidingZones).toEqual(["bottom"]);
  });
});
