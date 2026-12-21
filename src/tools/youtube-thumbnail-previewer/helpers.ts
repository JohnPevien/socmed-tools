/**
 * Pure helpers for the YouTube thumbnail & title previewer.
 * No DOM/React access — everything here is literal and unit-tested.
 */

export type YouTubeSurface = "home" | "sidebar" | "mobile" | "search";

/** Approximate character budgets before each surface truncates a title. */
export const YOUTUBE_SURFACE_TITLE_LIMITS: Record<YouTubeSurface, number> = {
  home: 65,
  sidebar: 50,
  mobile: 58,
  search: 70,
};

/** YouTube's own title limit for uploaded videos. */
export const YOUTUBE_TITLE_MAX_CHARS = 100;

/**
 * Titles longer than this are at risk on mobile/sidebar even when they fit
 * the upload limit, so the studio warns well before the hard cap.
 */
export const YOUTUBE_TITLE_TRUNCATION_WARNING_CHARS = 60;

export const YOUTUBE_THUMBNAIL_IDEAL_WIDTH = 1280;
export const YOUTUBE_THUMBNAIL_IDEAL_HEIGHT = 720;
export const YOUTUBE_THUMBNAIL_MIN_WIDTH = 640;
export const YOUTUBE_THUMBNAIL_MAX_BYTES = 2 * 1024 * 1024;

export interface TruncatedYouTubeTitle {
  text: string;
  isTruncated: boolean;
  limit: number;
}

/**
 * Truncate a title the way a given surface would, appending "...".
 * Titles at or under the surface budget come back untouched.
 */
export function truncateYouTubeTitle(
  title: string,
  surface: YouTubeSurface,
): TruncatedYouTubeTitle {
  const limit = YOUTUBE_SURFACE_TITLE_LIMITS[surface];
  if (title.length <= limit) {
    return { text: title, isTruncated: false, limit };
  }
  const text = `${title.slice(0, limit - 3).trimEnd()}...`;
  return { text, isTruncated: true, limit };
}

export interface YouTubeThumbnailEvaluation {
  width: number;
  height: number;
  fileSizeBytes: number;
  isIdealSize: boolean;
  isSixteenByNine: boolean;
  meetsMinimumWidth: boolean;
  withinSizeLimit: boolean;
  /** "ideal" = 1280x720; "acceptable" = usable but not ideal; "needs-work" = fix before upload. */
  status: "ideal" | "acceptable" | "needs-work";
  issues: string[];
}

/**
 * Audit thumbnail dimensions/size against YouTube's requirements:
 * 1280x720 ideal, at least 640px wide, 16:9 ratio, at most 2 MB.
 */
export function evaluateYouTubeThumbnail(
  width: number,
  height: number,
  fileSizeBytes: number,
  hasImage = true,
): YouTubeThumbnailEvaluation {
  const issues: string[] = [];

  // Draft/share persistence strips large thumbnail data URLs but keeps the
  // dimensions, so a missing image must never audit on its stale numbers.
  const hasDimensions = hasImage && width > 0 && height > 0;
  if (!hasImage) {
    issues.push("No thumbnail uploaded — upload an image to audit it.");
  } else if (!hasDimensions) {
    issues.push("Missing thumbnail dimensions — upload an image to audit it.");
  }

  const isIdealSize =
    hasImage &&
    width === YOUTUBE_THUMBNAIL_IDEAL_WIDTH &&
    height === YOUTUBE_THUMBNAIL_IDEAL_HEIGHT;

  const isSixteenByNine =
    hasDimensions && Math.abs(width / height - 16 / 9) <= 0.01;
  if (hasDimensions && !isSixteenByNine) {
    issues.push(
      `Not 16:9 — ${width}×${height} will be cropped or letterboxed. Use 1280×720.`,
    );
  }

  const meetsMinimumWidth = hasImage && width >= YOUTUBE_THUMBNAIL_MIN_WIDTH;
  if (hasDimensions && !meetsMinimumWidth) {
    issues.push(
      `Too narrow — ${width}px wide. YouTube recommends at least ${YOUTUBE_THUMBNAIL_MIN_WIDTH}px (1280×720 ideal).`,
    );
  }

  const withinSizeLimit = !hasImage || fileSizeBytes <= YOUTUBE_THUMBNAIL_MAX_BYTES;
  if (!withinSizeLimit) {
    issues.push(
      `Over the 2 MB size limit (${formatMegabytes(fileSizeBytes)}). Compress the thumbnail before uploading.`,
    );
  }

  if (hasDimensions && !isIdealSize && isSixteenByNine && meetsMinimumWidth && withinSizeLimit) {
    issues.push(
      `Usable, but not the ideal 1280×720 — larger thumbnails stay sharp on TV and retina screens.`,
    );
  }

  const status: YouTubeThumbnailEvaluation["status"] = !hasDimensions
    ? "needs-work"
    : isIdealSize && withinSizeLimit
      ? "ideal"
      : isSixteenByNine && meetsMinimumWidth && withinSizeLimit
        ? "acceptable"
        : "needs-work";

  return {
    width,
    height,
    fileSizeBytes,
    isIdealSize,
    isSixteenByNine,
    meetsMinimumWidth,
    withinSizeLimit,
    status,
    issues,
  };
}

function formatMegabytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Normalize a free-form duration ("12:34", "1:02:03", "12:5", "90") into the
 * badge YouTube renders (m:ss or h:mm:ss). Returns "" for unparseable input.
 */
export function normalizeDurationBadge(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (!/^\d+(:\d+)*$/.test(trimmed)) return "";

  const parts = trimmed.split(":").map((part) => Number.parseInt(part, 10));
  if (parts.length > 3 || parts.some((part) => Number.isNaN(part))) return "";

  let totalSeconds: number;
  if (parts.length === 1) {
    totalSeconds = parts[0];
  } else if (parts.length === 2) {
    const [minutes, seconds] = parts;
    if (seconds >= 60) return "";
    totalSeconds = minutes * 60 + seconds;
  } else {
    const [hours, minutes, seconds] = parts;
    if (minutes >= 60 || seconds >= 60) return "";
    totalSeconds = hours * 3600 + minutes * 60 + seconds;
  }

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, "0");

  if (hours > 0) return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  return `${minutes}:${pad(seconds)}`;
}
