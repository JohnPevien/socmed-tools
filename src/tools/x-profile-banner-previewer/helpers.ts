export const X_BANNER_WIDTH = 1500;
export const X_BANNER_HEIGHT = 500;
export const X_BANNER_ASPECT = 3;
export const X_AVATAR_RECOMMENDED_SIZE = 400;
export const X_BIO_MAX_LENGTH = 160;

export type XBannerResolutionStatus = "ideal" | "acceptable" | "low-res";

export interface XBannerResolution {
  status: XBannerResolutionStatus;
  aspectDiff: number;
  message: string;
}

const ASPECT_TOLERANCE = 0.1;
const ACCEPTABLE_MIN_WIDTH = 750;
const ACCEPTABLE_MIN_HEIGHT = 250;

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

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
  bannerWidthPx: number;
  bannerHeightPx: number;
  avatarDiameterPx: number;
  leftPx: number;
  overlapPx: number;
  avatarWidthPct: number;
  leftPct: number;
  bottomOverlapPct: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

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

export function countXBioChars(bio: string): number {
  if (!bio) return 0;
  return [...bio].length;
}

export interface XBannerTransformStyle {
  transform: string;
  transformOrigin: string;
  objectPosition: string;
}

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
