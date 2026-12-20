/**
 * Pure helpers for the X Profile & Header Banner Previewer.
 *
 * `evaluateXBannerResolution` grades an uploaded banner against X's
 * 1500x500 (3:1) header size. `getXAvatarOverlapMetrics` returns the
 * avatar geometry (as percentages of the banner box, plus the raw
 * preview pixels it derives from) for the desktop and mobile profile
 * layouts, so the safe-zone overlay can be drawn exactly where the
 * avatar will cover the banner. `countXBioChars` counts bio text by
 * code point against the 160-character profile bio limit.
 */

export const X_BANNER_WIDTH = 1500;
export const X_BANNER_HEIGHT = 500;
export const X_BANNER_ASPECT = 3;
export const X_AVATAR_RECOMMENDED_SIZE = 400;
export const X_BIO_MAX_LENGTH = 160;

/** Tiers for a banner's resolution, worst to best. */
export type XBannerResolutionStatus = "ideal" | "acceptable" | "low-res";

export interface XBannerResolution {
  status: XBannerResolutionStatus;
  /** Absolute difference between the image aspect ratio and 3:1. */
  aspectDiff: number;
  message: string;
}

const ASPECT_TOLERANCE = 0.1;
/** Half the ideal size: below this X visibly upscales and softens the image. */
const ACCEPTABLE_MIN_WIDTH = 750;
const ACCEPTABLE_MIN_HEIGHT = 250;

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/**
 * Grade a banner image against X's 1500x500 (3:1) header.
 *
 * `ideal` needs at least 1500x500 at (near) 3:1. `acceptable` is at
 * least half that (750x250) but smaller than ideal or off-aspect, so
 * X will crop or slightly soften it. Anything smaller is `low-res`.
 * Non-positive or non-finite dimensions are `low-res` with the maximum
 * aspect difference (3), since no-ratio images cannot match 3:1.
 * The message always names the measured size when one exists and
 * calls out an aspect mismatch separately from the resolution tier.
 */
export function evaluateXBannerResolution(
  width: number,
  height: number,
): XBannerResolution {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return {
      status: "low-res",
      aspectDiff: X_BANNER_ASPECT,
      message: `No usable banner size yet - X recommends ${X_BANNER_WIDTH}x${X_BANNER_HEIGHT} (3:1).`,
    };
  }

  const aspect = width / height;
  const aspectDiff = round3(Math.abs(aspect - X_BANNER_ASPECT));
  const sizeLabel = `${Math.round(width)}x${Math.round(height)}`;
  const mismatch =
    aspectDiff > ASPECT_TOLERANCE
      ? ` Aspect mismatch: ${sizeLabel} is ${round3(aspect)}:1, not 3:1 - X will center-crop it.`
      : "";

  if (
    width >= X_BANNER_WIDTH &&
    height >= X_BANNER_HEIGHT &&
    aspectDiff <= ASPECT_TOLERANCE
  ) {
    return {
      status: "ideal",
      aspectDiff,
      message: `Ideal - ${sizeLabel} meets or exceeds ${X_BANNER_WIDTH}x${X_BANNER_HEIGHT} at 3:1.${mismatch}`,
    };
  }

  if (width >= ACCEPTABLE_MIN_WIDTH && height >= ACCEPTABLE_MIN_HEIGHT) {
    return {
      status: "acceptable",
      aspectDiff,
      message: `Usable - ${sizeLabel} is below the ideal ${X_BANNER_WIDTH}x${X_BANNER_HEIGHT}; X may soften or crop it.${mismatch}`,
    };
  }

  return {
    status: "low-res",
    aspectDiff,
    message: `Low-res - ${sizeLabel} is well below ${X_BANNER_WIDTH}x${X_BANNER_HEIGHT} and will look blurry on X.${mismatch}`,
  };
}

export type XProfileViewport = "desktop" | "mobile";

export interface XAvatarOverlapMetrics {
  viewport: XProfileViewport;
  /** Preview column width in px (600 desktop, 375 mobile). */
  bannerWidthPx: number;
  /** Banner box height in px: width / 3, following the 1500x500 ratio. */
  bannerHeightPx: number;
  /** Avatar diameter in px as rendered on the profile (134 desktop, 80 mobile). */
  avatarDiameterPx: number;
  /** Avatar left offset in px from the banner's left edge. */
  leftPx: number;
  /** Portion of the avatar diameter that overlaps (covers) the banner, in px. */
  overlapPx: number;
  /** Avatar diameter as a percentage of the banner width. */
  avatarWidthPct: number;
  /** Avatar left offset as a percentage of the banner width. */
  leftPct: number;
  /**
   * Banner-covered portion of the avatar as a percentage of the banner
   * height: a 50%-overlapping avatar covers a third of the banner's
   * height on desktop, where the banner box is taller per pixel.
   */
  bottomOverlapPct: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Avatar geometry for a profile viewport, normalized to the banner box.
 *
 * Desktop renders a 600px-wide column: a 134px circular avatar inset
 * 16px from the left, overlapping the banner's bottom edge by half its
 * diameter (67px of the 200px-tall box). Mobile renders at 375px: an
 * 80px avatar at the same 16px inset, overlapping by 40px of the
 * 125px-tall box - so the same left inset and a similar overlap cover
 * noticeably different shares of the banner on each viewport.
 */
export function getXAvatarOverlapMetrics(
  viewport: XProfileViewport,
): XAvatarOverlapMetrics {
  const isDesktop = viewport === "desktop";
  const bannerWidthPx = isDesktop ? 600 : 375;
  const bannerHeightPx = bannerWidthPx / X_BANNER_ASPECT;
  const avatarDiameterPx = isDesktop ? 134 : 80;
  const leftPx = 16;
  const overlapPx = avatarDiameterPx / 2;

  return {
    viewport,
    bannerWidthPx,
    bannerHeightPx,
    avatarDiameterPx,
    leftPx,
    overlapPx,
    avatarWidthPct: round2((avatarDiameterPx / bannerWidthPx) * 100),
    leftPct: round2((leftPx / bannerWidthPx) * 100),
    bottomOverlapPct: round2((overlapPx / bannerHeightPx) * 100),
  };
}

/** Count bio characters by code point, matching the 160-char X bio limit. */
export function countXBioChars(bio: string): number {
  if (!bio) return 0;
  return [...bio].length;
}

export interface XBannerTransformStyle {
  transform: string;
  transformOrigin: string;
  objectPosition: string;
}

/**
 * Banner framing style for a focal point and zoom.
 *
 * `objectPosition` alone is a no-op on an exact-fit 1500x500 banner,
 * so the focal point is also applied as `transformOrigin` for the
 * zoom `scale(...)`: zooming then stays anchored at the focal point
 * and moving Focal X/Y visibly pans the zoomed banner. Keeping
 * `objectPosition` synced covers mismatched-aspect banners, where
 * `object-cover` cropping pans with the focal point too.
 */
export function buildBannerTransformStyle(
  focalX: number,
  focalY: number,
  zoom: number,
): XBannerTransformStyle {
  return {
    transform: `scale(${zoom})`,
    transformOrigin: `${focalX}% ${focalY}%`,
    objectPosition: `${focalX}% ${focalY}%`,
  };
}
