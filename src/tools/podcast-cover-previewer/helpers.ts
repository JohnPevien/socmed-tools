import { platformSpecs } from "@/data/platform-specs";

export const PODCAST_COVER_MIN_PX = 1400;
export const PODCAST_COVER_IDEAL_PX = 3000;
export const PODCAST_COVER_MAX_FILE_BYTES = 10 * 1024 * 1024;

export type PodcastCoverStatus = "ideal" | "acceptable" | "invalid";

export interface PodcastCoverChecks {
  square: boolean;
  minResolution: boolean;
  idealResolution: boolean;
  fileSize: boolean;
}

export interface PodcastCoverEvaluation {
  status: PodcastCoverStatus;
  issues: string[];
  checks: PodcastCoverChecks;
}

export interface PreviewSizeLabel {
  size: number;
  label: string;
  context: string;
  dimensionLabel: string;
}

const PREVIEW_SIZE_LABELS: Record<number, { label: string; context: string }> = {
  300: { label: "Full", context: "Detail / Now Playing" },
  160: { label: "Card", context: "Browse / Top Charts grid" },
  64: { label: "List", context: "Up Next / Episode list" },
  40: { label: "Mini-Player", context: "Sticky bottom player bar & CarPlay/watchOS" },
};

/**
 * Check a podcast cover against the Apple Podcasts / Spotify rules:
 * exact 1:1 squareness, a 1400×1400 minimum, the recommended 3000×3000
 * ideal size, and a 10 MB maximum file size.
 */
export function evaluatePodcastCoverSpecs(
  width: number,
  height: number,
  fileSizeBytes: number,
): PodcastCoverEvaluation {
  const square = width > 0 && width === height;
  const minResolution =
    width >= PODCAST_COVER_MIN_PX && height >= PODCAST_COVER_MIN_PX;
  const idealResolution =
    width >= PODCAST_COVER_IDEAL_PX && height >= PODCAST_COVER_IDEAL_PX;
  const fileSize = fileSizeBytes >= 0 && fileSizeBytes <= PODCAST_COVER_MAX_FILE_BYTES;

  const issues: string[] = [];
  if (!square) {
    issues.push("Cover must be square (1:1) — width and height must match exactly.");
  }
  if (!minResolution) {
    issues.push(
      "Cover is below the 1400×1400 minimum required by Apple Podcasts and Spotify.",
    );
  }
  if (!fileSize) {
    issues.push("File exceeds the 10 MB maximum for podcast cover art.");
  }

  let status: PodcastCoverStatus;
  if (!square || !minResolution || !fileSize) {
    status = "invalid";
  } else if (idealResolution) {
    status = "ideal";
  } else {
    status = "acceptable";
    issues.push(
      "Meets the 1400×1400 minimum. Use 3000×3000 for the recommended size so the art stays crisp on large displays.",
    );
  }

  return {
    status,
    issues,
    checks: { square, minResolution, idealResolution, fileSize },
  };
}

/** Labels for every size in the legibility ladder, in ladder order. */
export function getPreviewSizeScaleLabels(): PreviewSizeLabel[] {
  return platformSpecs.podcast.cover.previewSizes.map((size) => {
    const known = PREVIEW_SIZE_LABELS[size];
    return {
      size,
      label: known?.label ?? `${size}px`,
      context: known?.context ?? `${size}×${size} render`,
      dimensionLabel: `${size}×${size}`,
    };
  });
}

/** Human-readable byte size, e.g. `1.5 MB`. */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024)),
  );
  const value = bytes / 1024 ** exponent;
  return exponent === 0
    ? `${Math.round(value)} B`
    : `${value.toFixed(1)} ${units[exponent]}`;
}
