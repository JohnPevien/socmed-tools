import { platformSpecs } from "@/data/platform-specs";

/**
 * Facebook page covers are authored on an 820×360 master canvas, but
 * Facebook displays different center crops per viewport:
 * - Desktop shows 820×312 (the master minus ~24px top and bottom).
 * - Mobile shows 640×360 (the master minus ~90px left and right).
 * - The intersection, 640×312, is the universal safe zone: the only
 *   region guaranteed visible everywhere.
 */

export const FACEBOOK_MASTER_WIDTH = 820;
export const FACEBOOK_MASTER_HEIGHT = 360;

export const FACEBOOK_DESKTOP_WIDTH = platformSpecs.facebook.cover.desktop.width;
export const FACEBOOK_DESKTOP_HEIGHT = platformSpecs.facebook.cover.desktop.height;
export const FACEBOOK_MOBILE_WIDTH = platformSpecs.facebook.cover.mobile.width;
export const FACEBOOK_MOBILE_HEIGHT = platformSpecs.facebook.cover.mobile.height;

export const FACEBOOK_UNIVERSAL_WIDTH = FACEBOOK_MOBILE_WIDTH;
export const FACEBOOK_UNIVERSAL_HEIGHT = FACEBOOK_DESKTOP_HEIGHT;

export const FACEBOOK_DESKTOP_VERTICAL_CROP_PX =
  (FACEBOOK_MASTER_HEIGHT - FACEBOOK_DESKTOP_HEIGHT) / 2;
export const FACEBOOK_MOBILE_HORIZONTAL_CROP_PX =
  (FACEBOOK_MASTER_WIDTH - FACEBOOK_MOBILE_WIDTH) / 2;

export interface SafeZone {
  /** Left edge as a fraction of the master width (0..1). */
  left: number;
  /** Top edge as a fraction of the master height (0..1). */
  top: number;
  /** Width as a fraction of the master width (0..1). */
  width: number;
  /** Height as a fraction of the master height (0..1). */
  height: number;
  pixelWidth: number;
  pixelHeight: number;
}

export interface FacebookCoverSafeZones {
  masterWidth: number;
  masterHeight: number;
  /** Desktop-visible region of the master canvas (820×312). */
  desktop: SafeZone;
  /** Mobile-visible region of the master canvas (640×360). */
  mobile: SafeZone;
  /** Region visible on both viewports (640×312). */
  universal: SafeZone;
  desktopVerticalCropPx: number;
  mobileHorizontalCropPx: number;
}

/**
 * Exact normalized (0..1 fraction) rectangles for each visible region
 * inside the 820×360 master canvas. Multiply by 100 for CSS percentages.
 */
export function computeFacebookCoverSafeZones(): FacebookCoverSafeZones {
  const masterWidth = FACEBOOK_MASTER_WIDTH;
  const masterHeight = FACEBOOK_MASTER_HEIGHT;
  const desktopTopPx = FACEBOOK_DESKTOP_VERTICAL_CROP_PX;
  const mobileLeftPx = FACEBOOK_MOBILE_HORIZONTAL_CROP_PX;

  return {
    masterWidth,
    masterHeight,
    desktopVerticalCropPx: desktopTopPx,
    mobileHorizontalCropPx: mobileLeftPx,
    desktop: {
      left: 0,
      top: desktopTopPx / masterHeight,
      width: FACEBOOK_DESKTOP_WIDTH / masterWidth,
      height: FACEBOOK_DESKTOP_HEIGHT / masterHeight,
      pixelWidth: FACEBOOK_DESKTOP_WIDTH,
      pixelHeight: FACEBOOK_DESKTOP_HEIGHT,
    },
    mobile: {
      left: mobileLeftPx / masterWidth,
      top: 0,
      width: FACEBOOK_MOBILE_WIDTH / masterWidth,
      height: FACEBOOK_MOBILE_HEIGHT / masterHeight,
      pixelWidth: FACEBOOK_MOBILE_WIDTH,
      pixelHeight: FACEBOOK_MOBILE_HEIGHT,
    },
    universal: {
      left: mobileLeftPx / masterWidth,
      top: desktopTopPx / masterHeight,
      width: FACEBOOK_UNIVERSAL_WIDTH / masterWidth,
      height: FACEBOOK_UNIVERSAL_HEIGHT / masterHeight,
      pixelWidth: FACEBOOK_UNIVERSAL_WIDTH,
      pixelHeight: FACEBOOK_UNIVERSAL_HEIGHT,
    },
  };
}

export type FacebookCoverDimensionStatus =
  | "ideal"
  | "acceptable"
  | "needs-crop"
  | "needs-upscale"
  | "invalid";

export interface FacebookCoverDimensionEvaluation {
  status: FacebookCoverDimensionStatus;
  desktopCropNote: string;
  mobileCropNote: string;
}

const ASPECT_TOLERANCE = 0.02;

function aspectClose(width: number, height: number): boolean {
  const aspect = width / height;
  const targets = [
    FACEBOOK_MASTER_WIDTH / FACEBOOK_MASTER_HEIGHT,
    FACEBOOK_DESKTOP_WIDTH / FACEBOOK_DESKTOP_HEIGHT,
    FACEBOOK_MOBILE_WIDTH / FACEBOOK_MOBILE_HEIGHT,
  ];
  return targets.some(
    (target) => Math.abs(aspect - target) / target <= ASPECT_TOLERANCE,
  );
}

/**
 * Evaluate an uploaded cover image against the Facebook desktop
 * (820×312), mobile (640×360), and 820×360 master sizes.
 */
export function evaluateFacebookCoverDimensions(
  width: number,
  height: number,
): FacebookCoverDimensionEvaluation {
  const desktopSize = `${FACEBOOK_DESKTOP_WIDTH}×${FACEBOOK_DESKTOP_HEIGHT}`;
  const mobileSize = `${FACEBOOK_MOBILE_WIDTH}×${FACEBOOK_MOBILE_HEIGHT}`;
  const universalSize = `${FACEBOOK_UNIVERSAL_WIDTH}×${FACEBOOK_UNIVERSAL_HEIGHT}`;
  const masterSize = `${FACEBOOK_MASTER_WIDTH}×${FACEBOOK_MASTER_HEIGHT}`;

  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return {
      status: "invalid",
      desktopCropNote: `No usable image size — upload a cover at least ${desktopSize} for desktop.`,
      mobileCropNote: `No usable image size — upload a cover at least ${mobileSize} for mobile.`,
    };
  }

  if (width === FACEBOOK_MASTER_WIDTH && height === FACEBOOK_MASTER_HEIGHT) {
    return {
      status: "ideal",
      desktopCropNote: `Exact ${masterSize} master — desktop shows the middle ${desktopSize}, cropping ${FACEBOOK_DESKTOP_VERTICAL_CROP_PX}px top and bottom.`,
      mobileCropNote: `Exact ${masterSize} master — mobile shows the middle ${mobileSize}, cropping ${FACEBOOK_MOBILE_HORIZONTAL_CROP_PX}px left and right. Keep key content inside ${universalSize}.`,
    };
  }

  const isDesktopExact =
    width === FACEBOOK_DESKTOP_WIDTH && height === FACEBOOK_DESKTOP_HEIGHT;
  const isMobileExact =
    width === FACEBOOK_MOBILE_WIDTH && height === FACEBOOK_MOBILE_HEIGHT;
  const meetsDesktop =
    width >= FACEBOOK_DESKTOP_WIDTH && height >= FACEBOOK_DESKTOP_HEIGHT;
  const meetsMobile =
    width >= FACEBOOK_MOBILE_WIDTH && height >= FACEBOOK_MOBILE_HEIGHT;

  if (!meetsDesktop && !meetsMobile) {
    return {
      status: "needs-upscale",
      desktopCropNote: `${width}×${height} is below the ${desktopSize} desktop size — Facebook will upscale it and soften details. Export at least ${masterSize}.`,
      mobileCropNote: `${width}×${height} is below the ${mobileSize} mobile size — Facebook will upscale it and soften details. Export at least ${masterSize}.`,
    };
  }

  if (isDesktopExact || isMobileExact || aspectClose(width, height)) {
    const exactNote = isDesktopExact
      ? `Exact ${desktopSize} desktop size.`
      : isMobileExact
        ? `Exact ${mobileSize} mobile size.`
        : `Aspect matches a Facebook cover size; no surprise crops beyond Facebook's own.`;
    return {
      status: "acceptable",
      desktopCropNote: `${exactNote} Desktop shows ${desktopSize} (center-cropped from ${masterSize}, ${FACEBOOK_DESKTOP_VERTICAL_CROP_PX}px top/bottom).`,
      mobileCropNote: `${exactNote} Mobile shows ${mobileSize} (center-cropped from ${masterSize}, ${FACEBOOK_MOBILE_HORIZONTAL_CROP_PX}px left/right). Keep logos and text inside ${universalSize}.`,
    };
  }

  return {
    status: "needs-crop",
    desktopCropNote: `Aspect differs from ${desktopSize} — Facebook center-crops to ${desktopSize} on desktop, so edges of your ${width}×${height} image may be cut. Export ${masterSize} instead.`,
    mobileCropNote: `Aspect differs from ${mobileSize} — Facebook center-crops to ${mobileSize} on mobile, so edges of your ${width}×${height} image may be cut. Keep key content inside ${universalSize}.`,
  };
}
