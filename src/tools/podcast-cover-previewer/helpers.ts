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

export const PODCAST_COVER_ACCEPTED_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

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

export function isAcceptedPodcastFormat(
  mimeType: string | null | undefined,
  fileName?: string | null,
): boolean {
  if (ACCEPTED_MIME_SET.has(normalizeMimeType(mimeType))) return true;
  return ACCEPTED_EXTENSION_SET.has(normalizeExtension(fileName));
}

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
