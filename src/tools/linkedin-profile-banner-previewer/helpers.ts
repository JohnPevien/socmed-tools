import { platformSpecs } from "@/data/platform-specs";

export const LINKEDIN_BANNER_WIDTH = platformSpecs.linkedin.banner.width;

export const LINKEDIN_BANNER_HEIGHT = platformSpecs.linkedin.banner.height;

export const LINKEDIN_BANNER_ASPECT_RATIO = LINKEDIN_BANNER_WIDTH / LINKEDIN_BANNER_HEIGHT;

const BANNER_ASPECT_TOLERANCE = 0.02;

export const LINKEDIN_HEADSHOT_RECOMMENDED_SIZE = 400;

export type LinkedInBannerAuditStatus =
  "ideal" | "low-res" | "aspect-mismatch" | "low-res-and-aspect-mismatch" | "empty";

export interface LinkedInBannerAudit {
  width: number;
  height: number;
  aspectRatio: number;
  targetWidth: number;
  targetHeight: number;
  targetAspectRatio: number;
  isAtLeastTargetSize: boolean;
  hasCorrectAspect: boolean;
  isIdeal: boolean;
  status: LinkedInBannerAuditStatus;
  issues: string[];
}

function sanitizeDimension(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.round(value);
}

export function evaluateLinkedInBanner(
  width: number,
  height: number,
  hasImage = true,
): LinkedInBannerAudit {
  const safeWidth = hasImage ? sanitizeDimension(width) : 0;
  const safeHeight = hasImage ? sanitizeDimension(height) : 0;

  if (safeWidth === 0 || safeHeight === 0) {
    return {
      width: safeWidth,
      height: safeHeight,
      aspectRatio: 0,
      targetWidth: LINKEDIN_BANNER_WIDTH,
      targetHeight: LINKEDIN_BANNER_HEIGHT,
      targetAspectRatio: LINKEDIN_BANNER_ASPECT_RATIO,
      isAtLeastTargetSize: false,
      hasCorrectAspect: false,
      isIdeal: false,
      status: "empty",
      issues: [
        `Upload a banner to audit it against the recommended ${LINKEDIN_BANNER_WIDTH} × ${LINKEDIN_BANNER_HEIGHT} (4:1).`,
      ],
    };
  }

  const rawAspectRatio = safeWidth / safeHeight;
  const aspectRatio = Math.round(rawAspectRatio * 100) / 100;
  const isAtLeastTargetSize = safeWidth >= LINKEDIN_BANNER_WIDTH && safeHeight >= LINKEDIN_BANNER_HEIGHT;
  const hasCorrectAspect =
    Math.abs(rawAspectRatio - LINKEDIN_BANNER_ASPECT_RATIO) / LINKEDIN_BANNER_ASPECT_RATIO <= BANNER_ASPECT_TOLERANCE;
  const isIdeal = isAtLeastTargetSize && hasCorrectAspect;

  const issues: string[] = [];
  if (!isAtLeastTargetSize) {
    issues.push(
      `Below the recommended ${LINKEDIN_BANNER_WIDTH} × ${LINKEDIN_BANNER_HEIGHT} — LinkedIn will upscale a ${safeWidth} × ${safeHeight} banner and soften it.`
    );
  }
  if (!hasCorrectAspect) {
    issues.push(
      `Aspect ratio ${aspectRatio}:1 differs from the recommended 4:1 — LinkedIn will crop the edges, so keep text away from them.`
    );
  }

  let status: LinkedInBannerAuditStatus;
  if (isIdeal) {
    status = "ideal";
  } else if (!isAtLeastTargetSize && !hasCorrectAspect) {
    status = "low-res-and-aspect-mismatch";
  } else if (!isAtLeastTargetSize) {
    status = "low-res";
  } else {
    status = "aspect-mismatch";
  }

  return {
    width: safeWidth,
    height: safeHeight,
    aspectRatio,
    targetWidth: LINKEDIN_BANNER_WIDTH,
    targetHeight: LINKEDIN_BANNER_HEIGHT,
    targetAspectRatio: LINKEDIN_BANNER_ASPECT_RATIO,
    isAtLeastTargetSize,
    hasCorrectAspect,
    isIdeal,
    status,
    issues,
  };
}

export interface LinkedInHeadshotAudit {
  width: number;
  height: number;
  isSquare: boolean;
  isAtLeastRecommendedSize: boolean;
  issues: string[];
}

export function evaluateLinkedInHeadshot(
  width: number,
  height: number,
  hasImage = true,
): LinkedInHeadshotAudit {
  const safeWidth = hasImage ? sanitizeDimension(width) : 0;
  const safeHeight = hasImage ? sanitizeDimension(height) : 0;
  const isSquare = safeWidth > 0 && safeWidth === safeHeight;
  const isAtLeastRecommendedSize =
    safeWidth >= LINKEDIN_HEADSHOT_RECOMMENDED_SIZE && safeHeight >= LINKEDIN_HEADSHOT_RECOMMENDED_SIZE;

  const issues: string[] = [];
  if (safeWidth === 0 || safeHeight === 0) {
    issues.push(
      `Upload a headshot — a square ${LINKEDIN_HEADSHOT_RECOMMENDED_SIZE} × ${LINKEDIN_HEADSHOT_RECOMMENDED_SIZE} photo stays sharpest.`
    );
  } else {
    if (!isSquare) {
      issues.push(
        `Photo is ${safeWidth} × ${safeHeight}, not square — LinkedIn crops profile photos to a circle, so center the face.`
      );
    }
    if (!isAtLeastRecommendedSize) {
      issues.push(
        `Below the recommended ${LINKEDIN_HEADSHOT_RECOMMENDED_SIZE} × ${LINKEDIN_HEADSHOT_RECOMMENDED_SIZE} — small photos look soft at profile size.`
      );
    }
  }

  return {
    width: safeWidth,
    height: safeHeight,
    isSquare,
    isAtLeastRecommendedSize,
    issues,
  };
}

export interface LinkedInSafeZoneRect {
  left: number;
  top: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

function percentRect(left: number, top: number, width: number, height: number): LinkedInSafeZoneRect {
  return { left, top, width, height, right: left + width, bottom: top + height };
}

export const LINKEDIN_DESKTOP_BLOCKED_ZONE: LinkedInSafeZoneRect = percentRect(2, 50, 19, 50);

export const LINKEDIN_MOBILE_BLOCKED_ZONE: LinkedInSafeZoneRect = percentRect(4, 42, 30, 58);

export const LINKEDIN_CAMERA_ZONE: LinkedInSafeZoneRect = percentRect(93, 3, 5, 16);

export type LinkedInSafeZoneViewport = "desktop" | "mobile" | "universal";

export function getLinkedInSafeZoneRect(viewport: LinkedInSafeZoneViewport): LinkedInSafeZoneRect {
  switch (viewport) {
    case "desktop":
      return percentRect(22, 6, 69, 88);
    case "mobile":
      return percentRect(35, 6, 56, 88);
    case "universal":
      return percentRect(35, 20, 60, 74);
  }
}

export type LinkedInFrameRing = "none" | "open-to-work" | "hiring";

export interface LinkedInFrameRingStyle {
  frame: LinkedInFrameRing;
  label: string;
  hashtag: string;
  ringColor: string;
  ringWidthPx: number;
  badgeText: string;
  badgeBackground: string;
  badgeColor: string;
}

export function getFrameRingStyle(frame: LinkedInFrameRing): LinkedInFrameRingStyle {
  switch (frame) {
    case "open-to-work":
      return {
        frame: "open-to-work",
        label: "#OPENTOWORK",
        hashtag: "#OPENTOWORK",
        ringColor: "#057642",
        ringWidthPx: 5,
        badgeText: "#OPENTOWORK",
        badgeBackground: "#057642",
        badgeColor: "#ffffff",
      };
    case "hiring":
      return {
        frame: "hiring",
        label: "#HIRING",
        hashtag: "#HIRING",
        ringColor: "#7b2d8b",
        ringWidthPx: 5,
        badgeText: "#HIRING",
        badgeBackground: "#7b2d8b",
        badgeColor: "#ffffff",
      };
    case "none":
      return {
        frame: "none",
        label: "No frame",
        hashtag: "",
        ringColor: "transparent",
        ringWidthPx: 0,
        badgeText: "",
        badgeBackground: "transparent",
        badgeColor: "transparent",
      };
  }
}
