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
  format: boolean;
}

/** MIME types accepted by Apple Podcasts and Spotify for cover art. */
export const PODCAST_COVER_ACCEPTED_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

/** File extensions accepted as a fallback when the MIME type is missing. */
export const PODCAST_COVER_ACCEPTED_EXTENSIONS = [
  "png",
  "jpg",
  "jpeg",
  "webp",
] as const;

const ACCEPTED_MIME_SET = new Set<string>([
  ...PODCAST_COVER_ACCEPTED_MIME_TYPES,
  "image/jpg",
]);

const ACCEPTED_EXTENSION_SET = new Set<string>(
  PODCAST_COVER_ACCEPTED_EXTENSIONS,
);

function normalizeMimeType(mimeType: unknown): string {
  if (typeof mimeType !== "string") return "";
  return mimeType.split(";")[0].trim().toLowerCase();
}

function normalizeExtension(fileName: unknown): string {
  if (typeof fileName !== "string") return "";
  const trimmed = fileName.trim().toLowerCase();
  const dotIndex = trimmed.lastIndexOf(".");
  if (dotIndex < 0 || dotIndex === trimmed.length - 1) return "";
  return trimmed.slice(dotIndex + 1);
}

/**
 * Whether a cover file's format is publishable: PNG, JPG/JPEG, or WebP.
 * The MIME type is checked first; the filename extension (`.png`, `.jpg`,
 * `.jpeg`, `.webp`) is the fallback when the MIME type is missing or
 * unrecognised. GIF, SVG, and every other format are rejected.
 */
export function isAcceptedPodcastFormat(
  mimeType: string | null | undefined,
  fileName?: string | null,
): boolean {
  if (ACCEPTED_MIME_SET.has(normalizeMimeType(mimeType))) return true;
  return ACCEPTED_EXTENSION_SET.has(normalizeExtension(fileName));
}

/** Optional format input for {@link evaluatePodcastCoverSpecs}. */
export type PodcastCoverFormatOption =
  | boolean
  | {
      formatOk?: boolean;
      mimeType?: string | null;
      fileName?: string | null;
    };

function resolveFormatOk(formatOption?: PodcastCoverFormatOption): boolean {
  if (formatOption === undefined) return true;
  if (typeof formatOption === "boolean") return formatOption;
  if (typeof formatOption.formatOk === "boolean") return formatOption.formatOk;
  if (formatOption.mimeType !== undefined || formatOption.fileName !== undefined) {
    return isAcceptedPodcastFormat(formatOption.mimeType, formatOption.fileName);
  }
  return true;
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
 * ideal size, a 10 MB maximum file size, and a PNG/JPG/WebP format.
 *
 * The optional `formatOption` folds format validity into the verdict:
 * an unsupported format always yields `"invalid"` with an explicit
 * format issue, even when every dimensional check passes. Omitting it
 * preserves the format-agnostic dimensional verdict.
 */
export function evaluatePodcastCoverSpecs(
  width: number,
  height: number,
  fileSizeBytes: number,
  formatOption?: PodcastCoverFormatOption,
): PodcastCoverEvaluation {
  const formatOk = resolveFormatOk(formatOption);
  const square =
    Number.isFinite(width) && Number.isFinite(height) && width > 0 && width === height;
  const minResolution =
    Number.isFinite(width) &&
    Number.isFinite(height) &&
    width >= PODCAST_COVER_MIN_PX &&
    height >= PODCAST_COVER_MIN_PX;
  const idealResolution =
    Number.isFinite(width) &&
    Number.isFinite(height) &&
    width >= PODCAST_COVER_IDEAL_PX &&
    height >= PODCAST_COVER_IDEAL_PX;
  const finiteFileSize =
    Number.isFinite(fileSizeBytes) && fileSizeBytes >= 0;
  const fileSize =
    finiteFileSize && fileSizeBytes <= PODCAST_COVER_MAX_FILE_BYTES;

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
    issues.push(
      finiteFileSize
        ? "File exceeds the 10 MB maximum for podcast cover art."
        : "File size must be a finite, non-negative number of bytes.",
    );
  }
  if (!formatOk) {
    issues.push(
      "Cover format must be PNG, JPG, or WebP — GIF, SVG, and other formats are rejected by Apple Podcasts and Spotify.",
    );
  }

  let status: PodcastCoverStatus;
  if (!square || !minResolution || !fileSize || !formatOk) {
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
    checks: { square, minResolution, idealResolution, fileSize, format: formatOk },
  };
}

/**
 * Effective publishing audit for a dropped/uploaded cover: evaluates the
 * dimensional and file-size rules together with the file's format, so an
 * unsupported format (for example a GIF at 3000×3000) is always `"invalid"`.
 * Pass either a precomputed `formatOk` boolean or the file's MIME type and
 * filename, which are checked with {@link isAcceptedPodcastFormat}.
 */
export function computeEffectiveAudit(
  width: number,
  height: number,
  fileSizeBytes: number,
  mimeType?: string | boolean | null,
  fileName?: string | null,
): PodcastCoverEvaluation {
  if (typeof mimeType === "boolean") {
    return evaluatePodcastCoverSpecs(width, height, fileSizeBytes, mimeType);
  }
  if (mimeType === undefined && fileName === undefined) {
    return evaluatePodcastCoverSpecs(width, height, fileSizeBytes);
  }
  return evaluatePodcastCoverSpecs(
    width,
    height,
    fileSizeBytes,
    isAcceptedPodcastFormat(mimeType, fileName),
  );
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
