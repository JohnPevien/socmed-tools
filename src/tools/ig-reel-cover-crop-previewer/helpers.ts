export const REEL_MASTER_WIDTH = 1080;
export const REEL_MASTER_HEIGHT = 1920;

export interface ReelCropBox {
  topPct: number;
  heightPct: number;
  pixelHeight: number;
  pixelTop: number;
}

export interface ReelCropBoxes {
  reels: ReelCropBox;
  feed: ReelCropBox;
  grid3x4: ReelCropBox;
  grid1x1: ReelCropBox;
}

function clampOffsetPct(gridOffsetPct: number): number {
  if (!Number.isFinite(gridOffsetPct)) return 50;
  return Math.min(100, Math.max(0, gridOffsetPct));
}

function makeBox(pixelHeight: number, clampedOffsetPct: number): ReelCropBox {
  const slack = REEL_MASTER_HEIGHT - pixelHeight;
  const pixelTop = slack * (clampedOffsetPct / 100);
  return {
    topPct: (pixelTop / REEL_MASTER_HEIGHT) * 100,
    heightPct: (pixelHeight / REEL_MASTER_HEIGHT) * 100,
    pixelHeight,
    pixelTop,
  };
}

/**
 * Exact crop windows on a 1080x1920 master canvas, at a 1080px export width:
 * Reels 9:16 (1920px tall, unshifted), Home Feed 4:5 (1350px), profile grid
 * 3:4 (1440px), and classic square 1:1 (1080px). `gridOffsetPct` (0-100,
 * default 50 = centered) shifts the shorter crops within the master frame,
 * mirroring Instagram's "Edit Cover -> Profile Grid" drag.
 */
export function computeReelCropBoxes(gridOffsetPct = 50): ReelCropBoxes {
  const clamped = clampOffsetPct(gridOffsetPct);
  return {
    reels: {
      topPct: 0,
      heightPct: 100,
      pixelHeight: REEL_MASTER_HEIGHT,
      pixelTop: 0,
    },
    feed: makeBox(1350, clamped),
    grid3x4: makeBox(1440, clamped),
    grid1x1: makeBox(1080, clamped),
  };
}

export type ReelCoverResolutionStatus =
  | "ideal"
  | "acceptable"
  | "low-resolution"
  | "wrong-aspect"
  | "missing";

export interface ReelCoverResolution {
  width: number;
  height: number;
  status: ReelCoverResolutionStatus;
  isIdeal: boolean;
  isNineBySixteen: boolean;
  message: string;
}

const NINE_BY_SIXTEEN = 9 / 16;

export function evaluateReelCoverResolution(
  width: number,
  height: number,
  hasImage = true,
): ReelCoverResolution {
  if (
    !hasImage ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return {
      width: hasImage ? width : 0,
      height: hasImage ? height : 0,
      status: "missing",
      isIdeal: false,
      isNineBySixteen: false,
      message: "Upload a cover to check its resolution.",
    };
  }

  const ratio = width / height;
  const isNineBySixteen =
    Math.abs(ratio - NINE_BY_SIXTEEN) / NINE_BY_SIXTEEN <= 0.01;
  const isIdeal = width === REEL_MASTER_WIDTH && height === REEL_MASTER_HEIGHT;

  if (isIdeal) {
    return {
      width,
      height,
      status: "ideal",
      isIdeal,
      isNineBySixteen,
      message: "Ideal 1080x1920 (9:16) - matches Instagram exactly.",
    };
  }
  if (isNineBySixteen && width >= REEL_MASTER_WIDTH && height >= REEL_MASTER_HEIGHT) {
    return {
      width,
      height,
      status: "acceptable",
      isIdeal,
      isNineBySixteen,
      message: "9:16 at or above 1080x1920 - Instagram will downscale it cleanly.",
    };
  }
  if (isNineBySixteen) {
    return {
      width,
      height,
      status: "low-resolution",
      isIdeal,
      isNineBySixteen,
      message: "Correct 9:16 shape but below 1080x1920 - it may look soft at full size.",
    };
  }
  return {
    width,
    height,
    status: "wrong-aspect",
    isIdeal,
    isNineBySixteen,
    message: "Not 9:16 - Instagram will crop or pad this cover. Export a 1080x1920 frame.",
  };
}
