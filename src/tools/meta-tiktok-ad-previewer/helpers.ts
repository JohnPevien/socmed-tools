export type AdPlacement =
  | "facebook-feed"
  | "instagram-feed"
  | "instagram-story"
  | "instagram-reel"
  | "tiktok-feed";

export type CtaStyle = "button" | "bar" | "pill";

export interface PlacementMeta {
  id: AdPlacement;
  label: string;
  platform: string;
  aspectRatio: string;
  recommendedWidth: number;
  recommendedHeight: number;
  recommendedDimensions: string;
  primaryTextLimit: number;
  headlineLimit: number;
  descriptionLimit: number;
  ctaStyle: CtaStyle;
  isVertical: boolean;
}

export const AD_PLACEMENTS: AdPlacement[] = [
  "facebook-feed",
  "instagram-feed",
  "instagram-story",
  "instagram-reel",
  "tiktok-feed",
];

export const CTA_OPTIONS = [
  "Learn More",
  "Shop Now",
  "Sign Up",
  "Download",
  "Book Now",
  "Get Offer",
  "Watch More",
  "Apply Now",
] as const;

export type CtaOption = (typeof CTA_OPTIONS)[number];

const PLACEMENT_META: Record<AdPlacement, PlacementMeta> = {
  "facebook-feed": {
    id: "facebook-feed",
    label: "Facebook Feed",
    platform: "Facebook",
    aspectRatio: "1:1 or 4:5",
    recommendedWidth: 1080,
    recommendedHeight: 1080,
    recommendedDimensions: "1080 × 1080 (1:1) · 1080 × 1350 (4:5)",
    primaryTextLimit: 125,
    headlineLimit: 40,
    descriptionLimit: 30,
    ctaStyle: "button",
    isVertical: false,
  },
  "instagram-feed": {
    id: "instagram-feed",
    label: "Instagram Feed",
    platform: "Instagram",
    aspectRatio: "1:1 or 4:5",
    recommendedWidth: 1080,
    recommendedHeight: 1080,
    recommendedDimensions: "1080 × 1080 (1:1) · 1080 × 1350 (4:5)",
    primaryTextLimit: 125,
    headlineLimit: 40,
    descriptionLimit: 30,
    ctaStyle: "bar",
    isVertical: false,
  },
  "instagram-story": {
    id: "instagram-story",
    label: "Instagram Story",
    platform: "Instagram",
    aspectRatio: "9:16",
    recommendedWidth: 1080,
    recommendedHeight: 1920,
    recommendedDimensions: "1080 × 1920 (9:16)",
    primaryTextLimit: 125,
    headlineLimit: 40,
    descriptionLimit: 30,
    ctaStyle: "pill",
    isVertical: true,
  },
  "instagram-reel": {
    id: "instagram-reel",
    label: "Instagram Reel",
    platform: "Instagram",
    aspectRatio: "9:16",
    recommendedWidth: 1080,
    recommendedHeight: 1920,
    recommendedDimensions: "1080 × 1920 (9:16)",
    primaryTextLimit: 125,
    headlineLimit: 40,
    descriptionLimit: 30,
    ctaStyle: "bar",
    isVertical: true,
  },
  "tiktok-feed": {
    id: "tiktok-feed",
    label: "TikTok In-Feed",
    platform: "TikTok",
    aspectRatio: "9:16",
    recommendedWidth: 1080,
    recommendedHeight: 1920,
    recommendedDimensions: "1080 × 1920 (9:16)",
    primaryTextLimit: 100,
    headlineLimit: 40,
    descriptionLimit: 30,
    ctaStyle: "bar",
    isVertical: true,
  },
};

/**
 * Placement specs (aspect ratio, recommended creative size, copy limits,
 * and CTA treatment) for one of the five ad placements. Unknown ids fall
 * back to the Facebook feed spec.
 */
export function getPlacementMeta(placement: AdPlacement): PlacementMeta {
  const meta: PlacementMeta | undefined = PLACEMENT_META[placement];
  return meta ?? PLACEMENT_META["facebook-feed"];
}

export interface TruncateAdCopyResult {
  visible: string;
  isTruncated: boolean;
}

/**
 * Cut ad copy at `maxChars`. Text at or under the limit stays fully
 * visible; longer text is cut exactly at the limit (no ellipsis is
 * added, so callers can render their own "See more" affordance).
 */
export function truncateAdCopy(text: string, maxChars: number): TruncateAdCopyResult {
  const limit = Number.isFinite(maxChars) ? Math.floor(maxChars) : text.length;
  if (limit <= 0) {
    return { visible: "", isTruncated: text.length > 0 };
  }
  if (text.length <= limit) {
    return { visible: text, isTruncated: false };
  }
  return { visible: text.slice(0, limit), isTruncated: true };
}

export interface AdCopyInput {
  primaryText: string;
  headline: string;
  description: string;
}

export type AdCopyField = "primaryText" | "headline" | "description";

export interface AdCopyWarning {
  code: string;
  field: AdCopyField;
  limit: number;
  length: number;
  message: string;
}

/**
 * Gentle compliance hints for ad copy: Meta primary text past the
 * 125-character fold, TikTok ad text past 100 characters, headlines
 * past 40, and descriptions past 30. Warnings are ordered primary
 * text, headline, then description.
 */
export function auditAdCopy(input: AdCopyInput, placement: AdPlacement): AdCopyWarning[] {
  const meta = getPlacementMeta(placement);
  const primaryText = input.primaryText ?? "";
  const headline = input.headline ?? "";
  const description = input.description ?? "";
  const warnings: AdCopyWarning[] = [];

  if (placement === "tiktok-feed") {
    if (primaryText.length > 100) {
      warnings.push({
        code: "tiktok-text-over-100",
        field: "primaryText",
        limit: 100,
        length: primaryText.length,
        message: `TikTok ad text is ${primaryText.length} characters — keep it at 100 or fewer so it is not cut off in-feed.`,
      });
    }
  } else if (primaryText.length > meta.primaryTextLimit) {
    warnings.push({
      code: "primary-text-over-125",
      field: "primaryText",
      limit: meta.primaryTextLimit,
      length: primaryText.length,
      message: `Primary text is ${primaryText.length} characters — past the 125-character above-the-fold point it hides behind "See more" on Meta feeds.`,
    });
  }

  if (headline.length > meta.headlineLimit) {
    warnings.push({
      code: "headline-over-40",
      field: "headline",
      limit: meta.headlineLimit,
      length: headline.length,
      message: `Headline is ${headline.length} characters — over 40 it truncates on mobile feeds.`,
    });
  }

  if (description.length > meta.descriptionLimit) {
    warnings.push({
      code: "description-over-30",
      field: "description",
      limit: meta.descriptionLimit,
      length: description.length,
      message: `Description is ${description.length} characters — over 30 it is cut off in the link strip.`,
    });
  }

  return warnings;
}

/**
 * Pick the creative for a placement: vertical placements prefer the
 * 9:16 upload and feed placements prefer the 1:1 / 4:5 upload, each
 * falling back to the other upload when only one is provided.
 */
export function resolveCreativeForPlacement(
  placement: AdPlacement,
  feedCreativeDataUrl: string,
  verticalCreativeDataUrl: string,
): string {
  const meta = getPlacementMeta(placement);
  const preferred = meta.isVertical ? verticalCreativeDataUrl : feedCreativeDataUrl;
  const fallback = meta.isVertical ? feedCreativeDataUrl : verticalCreativeDataUrl;
  return preferred || fallback || "";
}

/** Normalize a typed handle to the bare form stored in state (no `@`). */
export function normalizeHandle(handle: string): string {
  const trimmed = handle.trim().replace(/^@+/, "");
  return trimmed.split(/\s+/)[0] ?? "";
}
