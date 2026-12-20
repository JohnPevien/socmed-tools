export type SafeZonePlatform = "tiktok" | "reels" | "shorts" | "universal";

export interface SafeZoneInsets {
  topPx: number;
  bottomPx: number;
  rightPx: number;
  leftPx: number;
  topPct: number;
  bottomPct: number;
  rightPct: number;
  leftPct: number;
  safeWidthPx: number;
  safeHeightPx: number;
}

export const REFERENCE_WIDTH = 1080;
export const REFERENCE_HEIGHT = 1920;

interface RawInsets {
  topPx: number;
  bottomPx: number;
  rightPx: number;
  leftPx: number;
}

const PER_PLATFORM: Record<Exclude<SafeZonePlatform, "universal">, RawInsets> = {
  tiktok: { topPx: 160, bottomPx: 480, rightPx: 180, leftPx: 60 },
  reels: { topPx: 200, bottomPx: 440, rightPx: 160, leftPx: 50 },
  shorts: { topPx: 140, bottomPx: 380, rightPx: 170, leftPx: 45 },
};

function buildInsets(raw: RawInsets): SafeZoneInsets {
  return {
    topPx: raw.topPx,
    bottomPx: raw.bottomPx,
    rightPx: raw.rightPx,
    leftPx: raw.leftPx,
    topPct: (raw.topPx / REFERENCE_HEIGHT) * 100,
    bottomPct: (raw.bottomPx / REFERENCE_HEIGHT) * 100,
    rightPct: (raw.rightPx / REFERENCE_WIDTH) * 100,
    leftPct: (raw.leftPx / REFERENCE_WIDTH) * 100,
    safeWidthPx: REFERENCE_WIDTH - raw.leftPx - raw.rightPx,
    safeHeightPx: REFERENCE_HEIGHT - raw.topPx - raw.bottomPx,
  };
}

/**
 * Danger-zone insets on a 1080x1920 reference frame. `universal` takes the
 * maximum inset on every edge across TikTok, Reels, and Shorts, so content
 * inside the universal safe zone stays clear of every platform's UI.
 */
export function getSafeZoneInsets(platform: SafeZonePlatform): SafeZoneInsets {
  if (platform === "universal") {
    const all = Object.values(PER_PLATFORM);
    return buildInsets({
      topPx: Math.max(...all.map((entry) => entry.topPx)),
      bottomPx: Math.max(...all.map((entry) => entry.bottomPx)),
      rightPx: Math.max(...all.map((entry) => entry.rightPx)),
      leftPx: Math.max(...all.map((entry) => entry.leftPx)),
    });
  }
  return buildInsets(PER_PLATFORM[platform]);
}

export interface VerticalMediaEvaluation {
  width: number;
  height: number;
  aspectRatio: number;
  isVertical: boolean;
  is916: boolean;
  is1080x1920: boolean;
  matchesRecommended: boolean;
  label: string;
}

/** Checks whether media matches the 9:16 vertical aspect and 1080x1920 size. */
export function evaluateVerticalMedia(width: number, height: number): VerticalMediaEvaluation {
  const safeWidth = Number.isFinite(width) && width > 0 ? width : 0;
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 0;
  const aspectRatio = safeWidth > 0 ? safeHeight / safeWidth : 0;
  const isVertical = safeHeight > safeWidth;
  const is916 =
    safeWidth > 0 &&
    safeHeight > 0 &&
    Math.abs(aspectRatio - 16 / 9) / (16 / 9) <= 0.01;
  const is1080x1920 = safeWidth === REFERENCE_WIDTH && safeHeight === REFERENCE_HEIGHT;

  let label = "Not 9:16 vertical - resize or crop to 1080x1920.";
  if (is1080x1920) {
    label = "1080x1920 - recommended 9:16 size.";
  } else if (is916) {
    label = "9:16 vertical - good aspect, consider exporting at 1080x1920.";
  } else if (isVertical) {
    label = "Vertical, but not 9:16 - top/bottom may be cropped by platforms.";
  } else if (safeWidth > 0) {
    label = "Landscape or square - platforms will crop heavily to 9:16.";
  }

  return {
    width: safeWidth,
    height: safeHeight,
    aspectRatio,
    isVertical,
    is916,
    is1080x1920,
    matchesRecommended: is1080x1920,
    label,
  };
}
