import { platformSpecs } from "@/data/platform-specs";

/**
 * Pure helpers for the LinkedIn Profile Banner & Headshot Previewer:
 * banner resolution/aspect audits against the recommended 1584×396 (4:1)
 * size, safe-zone rectangle math (percentages of the banner), and
 * #OPENTOWORK / #HIRING frame-ring metadata. Thresholds mirror
 * `src/data/platform-specs.json` (`linkedin.banner`).
 */

/** Recommended LinkedIn banner width in px (1584). */
export const LINKEDIN_BANNER_WIDTH = platformSpecs.linkedin.banner.width;

/** Recommended LinkedIn banner height in px (396). */
export const LINKEDIN_BANNER_HEIGHT = platformSpecs.linkedin.banner.height;

/** Recommended banner aspect ratio, width / height (4:1). */
export const LINKEDIN_BANNER_ASPECT_RATIO = LINKEDIN_BANNER_WIDTH / LINKEDIN_BANNER_HEIGHT;

/** Aspect ratios within this relative distance of 4:1 count as correct. */
const BANNER_ASPECT_TOLERANCE = 0.02;

/** Recommended headshot edge length in px (400×400). */
export const LINKEDIN_HEADSHOT_RECOMMENDED_SIZE = 400;

export type LinkedInBannerAuditStatus =
  "ideal" | "low-res" | "aspect-mismatch" | "low-res-and-aspect-mismatch" | "empty";

export interface LinkedInBannerAudit {
  width: number;
  height: number;
  /** Width / height rounded to two decimals (0 when no image). */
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

/**
 * Audit a banner against the recommended 1584×396 (4:1). "Ideal" means at
 * least the target size with an aspect ratio within 2% of 4:1; smaller
 * uploads are flagged low-res and off-ratio uploads are flagged because
 * LinkedIn center-crops them.
 */
export function evaluateLinkedInBanner(
  width: number,
  height: number,
  hasImage = true,
): LinkedInBannerAudit {
  // Draft/share persistence strips large data URLs but keeps dimensions, so
  // a missing image must audit as empty, never on its stale dimensions.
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

/** Audit a headshot against the recommended square 400×400 upload. */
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

/* ------------------------------------------------------------------ */
/* Safe zones (percentages of the 1584×396 banner)                     */
/* ------------------------------------------------------------------ */

export interface LinkedInSafeZoneRect {
  /** Distance from the banner's left edge, in percent. */
  left: number;
  /** Distance from the banner's top edge, in percent. */
  top: number;
  width: number;
  height: number;
  /** left + width. */
  right: number;
  /** top + height. */
  bottom: number;
}

function percentRect(left: number, top: number, width: number, height: number): LinkedInSafeZoneRect {
  return { left, top, width, height, right: left + width, bottom: top + height };
}

/**
 * Desktop profile-circle blocked zone: the circle overlaps the
 * bottom-left of the banner, roughly 2%–21% across and the bottom half
 * down (the rest of the circle hangs below the banner onto the card).
 */
export const LINKEDIN_DESKTOP_BLOCKED_ZONE: LinkedInSafeZoneRect = percentRect(2, 50, 19, 50);

/**
 * Mobile profile-circle blocked zone: on mobile the photo sits further
 * right and covers more of the banner — roughly 4%–34% across and the
 * bottom ~58% down.
 */
export const LINKEDIN_MOBILE_BLOCKED_ZONE: LinkedInSafeZoneRect = percentRect(4, 42, 30, 58);

/**
 * Top-right camera/edit button zone that sits on the banner's corner.
 */
export const LINKEDIN_CAMERA_ZONE: LinkedInSafeZoneRect = percentRect(93, 3, 5, 16);

/** Viewport whose constraints a safe rectangle must satisfy. */
export type LinkedInSafeZoneViewport = "desktop" | "mobile" | "universal";

/**
 * Rectangle (in banner percentages) whose content stays visible:
 * - `desktop` clears the desktop circle (left edge 22%) and stops before
 *   the edit-button column (right edge 91%).
 * - `mobile` clears the wider mobile circle (left edge 35%) with the same
 *   right edge.
 * - `universal` is visible on BOTH viewports: it starts after the wider
 *   mobile circle, drops below the edit button (top 20%, under the camera
 *   zone's 19% bottom) so it may extend to 95% across, and ends at 94% down.
 */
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

/* ------------------------------------------------------------------ */
/* Headshot frame rings                                                */
/* ------------------------------------------------------------------ */

export type LinkedInFrameRing = "none" | "open-to-work" | "hiring";

export interface LinkedInFrameRingStyle {
  frame: LinkedInFrameRing;
  /** Picker label, e.g. "#OPENTOWORK". */
  label: string;
  /** Hashtag shown in the photo badge ("" when no frame). */
  hashtag: string;
  ringColor: string;
  /** Ring thickness at the 152px desktop photo size. */
  ringWidthPx: number;
  /** Text inside the pill badge at the photo's bottom edge. */
  badgeText: string;
  badgeBackground: string;
  badgeColor: string;
}

/**
 * Frame-ring metadata for the headshot. LinkedIn's #OPENTOWORK frame is
 * green and #HIRING is purple; both add a matching pill badge under the
 * photo. Colors approximate LinkedIn's own frame colors.
 */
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
