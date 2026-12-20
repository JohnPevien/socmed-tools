import { platformSpecs } from "@/data/platform-specs";

export interface SafeAreaBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface YouTubeSafeAreaBoxes {
  tv: SafeAreaBox;
  desktop: SafeAreaBox;
  tablet: SafeAreaBox;
  mobileSafe: SafeAreaBox;
}

export const YOUTUBE_BANNER_RECOMMENDED_WIDTH = 2560;
export const YOUTUBE_BANNER_RECOMMENDED_HEIGHT = 1440;
export const YOUTUBE_BANNER_MIN_WIDTH = 2048;
export const YOUTUBE_BANNER_MIN_HEIGHT = 1152;
export const YOUTUBE_BANNER_MAX_FILE_SIZE_BYTES = 6 * 1024 * 1024;
export const YOUTUBE_BANNER_ASPECT_RATIO = 16 / 9;
export const YOUTUBE_BANNER_ASPECT_TOLERANCE = 0.01;

function centeredBox(
  widthPx: number,
  heightPx: number,
  canvasWidthPx: number,
  canvasHeightPx: number,
): SafeAreaBox {
  const width = (widthPx / canvasWidthPx) * 100;
  const height = (heightPx / canvasHeightPx) * 100;
  return {
    left: (100 - width) / 2,
    top: (100 - height) / 2,
    width,
    height,
  };
}

/**
 * Exact percentage boxes (relative to the 2560×1440 TV canvas) for every
 * YouTube crop zone, derived from `platformSpecs.youtube.channelBanner`.
 * Desktop, tablet, and the mobile/all-device safe area are vertically
 * centered slices of the full canvas.
 */
export function computeYouTubeSafeAreaBoxes(): YouTubeSafeAreaBoxes {
  const { tv, desktop, tablet, mobileSafe } = platformSpecs.youtube.channelBanner;
  return {
    tv: centeredBox(tv.width, tv.height, tv.width, tv.height),
    desktop: centeredBox(desktop.width, desktop.height, tv.width, tv.height),
    tablet: centeredBox(tablet.width, tablet.height, tv.width, tv.height),
    mobileSafe: centeredBox(mobileSafe.width, mobileSafe.height, tv.width, tv.height),
  };
}

export type DeviceBannerKind = "tv" | "desktop" | "mobile";

export interface DeviceBannerCropStyle {
  widthPct: number;
  heightPct: number;
  aspectRatio: string;
}

/**
 * Geometry for rendering the full 2560×1440 canvas inside a device frame.
 * `aspectRatio` is the frame's crop slice (TV 2560×1440, desktop 2560×423,
 * mobile 1546×423); `widthPct`/`heightPct` size the inner full-canvas layer
 * relative to that frame, so centering it crops exactly to the slice.
 * E.g. mobile: widthPct = (2560 / 1546) * 100 ≈ 165.5886 and
 * heightPct = (1440 / 423) * 100 ≈ 340.4255.
 */
export function getDeviceBannerCropStyle(device: DeviceBannerKind): DeviceBannerCropStyle {
  const { tv, desktop, mobileSafe } = platformSpecs.youtube.channelBanner;
  const slice = device === "tv" ? tv : device === "desktop" ? desktop : mobileSafe;
  return {
    widthPct: (tv.width / slice.width) * 100,
    heightPct: (tv.height / slice.height) * 100,
    aspectRatio: `${slice.width} / ${slice.height}`,
  };
}

export interface YouTubeBannerValidation {
  valid: boolean;
  isValid: boolean;
  meetsMinimum: boolean;
  meetsMinimumSize: boolean;
  meetsIdeal: boolean;
  meetsIdealSize: boolean;
  meetsRecommendedSize: boolean;
  has16x9Aspect: boolean;
  is16x9: boolean;
  withinSizeLimit: boolean;
  isWithinSizeLimit: boolean;
  aspectRatio: number;
  issues: string[];
  warnings: string[];
}

/**
 * Validate a candidate banner against YouTube's channel-art rules:
 * at least 2048×1152 (2560×1440 recommended), 16:9 aspect within a 1%
 * relative tolerance, and at most 6 MB. Falling short of the recommended
 * size is a warning; the minimum, aspect, and file-size rules are issues.
 */
export function validateYouTubeBannerFile(
  width: number,
  height: number,
  fileSizeBytes: number,
): YouTubeBannerValidation {
  const issues: string[] = [];
  const warnings: string[] = [];

  const hasDimensions =
    Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0;
  const aspectRatio = hasDimensions ? width / height : 0;
  const relativeError = hasDimensions
    ? Math.abs(aspectRatio - YOUTUBE_BANNER_ASPECT_RATIO) / YOUTUBE_BANNER_ASPECT_RATIO
    : Number.POSITIVE_INFINITY;
  const has16x9Aspect = hasDimensions && relativeError <= YOUTUBE_BANNER_ASPECT_TOLERANCE;

  const meetsMinimum =
    hasDimensions && width >= YOUTUBE_BANNER_MIN_WIDTH && height >= YOUTUBE_BANNER_MIN_HEIGHT;
  const meetsIdeal =
    hasDimensions &&
    width >= YOUTUBE_BANNER_RECOMMENDED_WIDTH &&
    height >= YOUTUBE_BANNER_RECOMMENDED_HEIGHT;
  const withinSizeLimit =
    Number.isFinite(fileSizeBytes) &&
    fileSizeBytes >= 0 &&
    fileSizeBytes <= YOUTUBE_BANNER_MAX_FILE_SIZE_BYTES;

  if (!hasDimensions) {
    issues.push("Could not read the image dimensions.");
  } else if (!meetsMinimum) {
    issues.push(
      `Image is ${width}×${height}px — YouTube requires at least ${YOUTUBE_BANNER_MIN_WIDTH}×${YOUTUBE_BANNER_MIN_HEIGHT}px.`,
    );
  }
  if (hasDimensions && meetsMinimum && !meetsIdeal) {
    warnings.push(
      `Image is ${width}×${height}px — ${YOUTUBE_BANNER_RECOMMENDED_WIDTH}×${YOUTUBE_BANNER_RECOMMENDED_HEIGHT}px is recommended for the best quality on TV.`,
    );
  }
  if (hasDimensions && !has16x9Aspect) {
    issues.push(
      `Aspect ratio is ${aspectRatio.toFixed(2)}:1 — YouTube channel art must be 16:9.`,
    );
  }
  if (!withinSizeLimit) {
    issues.push(
      `File is ${(fileSizeBytes / (1024 * 1024)).toFixed(1)} MB — YouTube allows at most 6 MB.`,
    );
  }

  const valid = issues.length === 0;
  return {
    valid,
    isValid: valid,
    meetsMinimum,
    meetsMinimumSize: meetsMinimum,
    meetsIdeal,
    meetsIdealSize: meetsIdeal,
    meetsRecommendedSize: meetsIdeal,
    has16x9Aspect,
    is16x9: has16x9Aspect,
    withinSizeLimit,
    isWithinSizeLimit: withinSizeLimit,
    aspectRatio,
    issues,
    warnings,
  };
}
