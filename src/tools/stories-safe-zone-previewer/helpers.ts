export const STORY_PLATFORMS = [
  "Instagram Stories",
  "Facebook Stories",
  "YouTube Shorts",
  "Snapchat",
] as const;

export type StoryPlatform = (typeof STORY_PLATFORMS)[number];

export interface StorySafeZoneSpec {
  platform: StoryPlatform;
  label: string;
  topPx: number;
  bottomPx: number;
  topDangerPct: number;
  bottomDangerPct: number;
  sideMarginPct: number;
}

export interface StickerRect {
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPct: number;
}

export type CollisionZone = "top" | "bottom" | "left" | "right";

export interface CollisionResult {
  isSafe: boolean;
  collidingZones: CollisionZone[];
}

const CANVAS_WIDTH_PX = 1080;
const CANVAS_HEIGHT_PX = 1920;

interface PlatformSpecInput {
  topPx: number;
  bottomPx: number;
  sideMarginPct: number;
}

const PLATFORM_INPUTS: Record<StoryPlatform, PlatformSpecInput> = {
  "Instagram Stories": { topPx: 250, bottomPx: 340, sideMarginPct: 5 },
  "Facebook Stories": { topPx: 250, bottomPx: 300, sideMarginPct: 5 },
  "YouTube Shorts": { topPx: 260, bottomPx: 380, sideMarginPct: 6 },
  Snapchat: { topPx: 300, bottomPx: 320, sideMarginPct: 5 },
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Safe-zone dimensions for a 1080x1920 story canvas. `topPx`/`bottomPx`
 * are the heights of the top progress-bar/header and bottom reply-bar
 * danger bands; the matching percentages are against canvas height.
 * `sideMarginPct` is each side's margin as a percentage of canvas width.
 * Unknown platforms fall back to Instagram Stories.
 */
export function getStorySafeZoneSpec(platform: string): StorySafeZoneSpec {
  const resolved: StoryPlatform = (STORY_PLATFORMS as readonly string[]).includes(
    platform,
  )
    ? (platform as StoryPlatform)
    : "Instagram Stories";
  const input = PLATFORM_INPUTS[resolved];
  return {
    platform: resolved,
    label: `${resolved} · ${CANVAS_WIDTH_PX}×${CANVAS_HEIGHT_PX}`,
    topPx: input.topPx,
    bottomPx: input.bottomPx,
    topDangerPct: round2((input.topPx / CANVAS_HEIGHT_PX) * 100),
    bottomDangerPct: round2((input.bottomPx / CANVAS_HEIGHT_PX) * 100),
    sideMarginPct: input.sideMarginPct,
  };
}

/**
 * Check whether a sticker rect (top-left corner plus size, all in
 * percentages of the canvas) intrudes on any danger band. A sticker
 * exactly touching a boundary is safe.
 */
export function checkStickerCollision(
  sticker: StickerRect,
  spec: StorySafeZoneSpec,
): CollisionResult {
  const collidingZones: CollisionZone[] = [];
  if (sticker.yPct < spec.topDangerPct) collidingZones.push("top");
  if (sticker.yPct + sticker.heightPct > 100 - spec.bottomDangerPct) {
    collidingZones.push("bottom");
  }
  if (sticker.xPct < spec.sideMarginPct) collidingZones.push("left");
  if (sticker.xPct + sticker.widthPct > 100 - spec.sideMarginPct) {
    collidingZones.push("right");
  }
  return { isSafe: collidingZones.length === 0, collidingZones };
}
