import { platformSpecs } from "@/data/platform-specs";

/**
 * Pure helpers for the LinkedIn post previewer: "…see more" fold
 * simulation, author headline truncation, post-body tokenization, and
 * reaction-count formatting. Thresholds mirror
 * `src/data/platform-specs.json` (`linkedin.post` / `linkedin.headline`).
 */

export type LinkedInViewport = "desktop" | "mobile";

export type LinkedInFoldReason = "none" | "char-limit" | "line-break" | "attachment";

export interface LinkedInFoldResult {
  /** Text visible before the fold (the full text when not truncated). */
  visibleText: string;
  isTruncated: boolean;
  foldReason: LinkedInFoldReason;
  /** Character fold threshold for the viewport (140 mobile / 210 desktop). */
  foldAt: number;
  /** Visible line limit (3 lines, tightening to 2 with an attachment). */
  lineLimit: number;
}

export interface HeadlineTruncationResult {
  display: string;
  isTruncated: boolean;
  /** Character limit applied for the viewport (120 desktop / 60 mobile). */
  limit: number;
}

export type LinkedInTokenKind = "text" | "hashtag" | "mention" | "url";

export interface LinkedInToken {
  kind: LinkedInTokenKind;
  value: string;
}

/** LinkedIn post character limit. */
export const LINKEDIN_MAX_CHARS = platformSpecs.linkedin.post.maxCharacters;

/** Character count at which the feed folds the post behind "…see more". */
export function linkedInCharFoldAt(viewport: LinkedInViewport): number {
  return viewport === "mobile"
    ? platformSpecs.linkedin.post.mobileFoldAt
    : platformSpecs.linkedin.post.desktopFoldAt;
}

/**
 * Visible line limit before the fold: 3 lines, tightening to 2 lines when
 * the post carries an attachment (document, image, or link card).
 */
export function linkedInLineLimit(hasAttachment: boolean): number {
  return hasAttachment ? 2 : 3;
}

export function computeLinkedInFold(
  text: string,
  viewport: LinkedInViewport,
  hasAttachment: boolean,
): LinkedInFoldResult {
  const foldAt = linkedInCharFoldAt(viewport);
  const lineLimit = linkedInLineLimit(hasAttachment);
  // Trailing line breaks are not visible lines; pasted text often ends with
  // one, and counting its empty segment would falsely fold the post.
  const effectiveText = text.replace(/[\r\n]+$/, "");
  const lines = effectiveText.split("\n");
  // Length of the first `lineLimit` lines (the whole text when it fits).
  const lineVisibleLength = lines.slice(0, lineLimit).join("\n").length;
  const foldIndex = Math.min(effectiveText.length, foldAt, lineVisibleLength);
  const isTruncated = foldIndex < effectiveText.length;

  let foldReason: LinkedInFoldReason = "none";
  if (isTruncated) {
    if (foldAt <= lineVisibleLength) {
      foldReason = "char-limit";
    } else if (hasAttachment) {
      foldReason = "attachment";
    } else {
      foldReason = "line-break";
    }
  }

  return {
    visibleText: isTruncated ? effectiveText.slice(0, foldIndex).trimEnd() : text,
    isTruncated,
    foldReason,
    foldAt,
    lineLimit,
  };
}

export function truncateHeadline(
  headline: string,
  viewport: LinkedInViewport,
): HeadlineTruncationResult {
  const limit =
    viewport === "mobile"
      ? platformSpecs.linkedin.headline.mobile
      : platformSpecs.linkedin.headline.desktop;
  const isTruncated = headline.length > limit;
  return {
    display: isTruncated ? headline.slice(0, limit).trimEnd() : headline,
    isTruncated,
    limit,
  };
}

const TOKEN_PATTERN = /(https?:\/\/[^\s]+|www\.[^\s]+|#\w+|@[\w.]+)/g;

/**
 * Split post body text into plain-text, hashtag, mention, and URL tokens so
 * the preview can style them without `dangerouslySetInnerHTML`.
 */
export function tokenizeLinkedInText(text: string): LinkedInToken[] {
  if (!text) return [];
  const tokens: LinkedInToken[] = [];
  let lastIndex = 0;
  TOKEN_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = TOKEN_PATTERN.exec(text)) !== null) {
    const value = match[0];
    if (match.index > lastIndex) {
      tokens.push({ kind: "text", value: text.slice(lastIndex, match.index) });
    }
    const kind: LinkedInTokenKind = value.startsWith("#")
      ? "hashtag"
      : value.startsWith("@")
        ? "mention"
        : "url";
    tokens.push({ kind, value });
    lastIndex = match.index + value.length;
  }
  if (lastIndex < text.length) {
    tokens.push({ kind: "text", value: text.slice(lastIndex) });
  }
  return tokens;
}

/** Format a non-negative count with comma grouping, e.g. 1247 -> "1,247". */
export function formatLinkedInCount(count: number): string {
  if (!Number.isFinite(count) || count < 0) return "0";
  return String(Math.floor(count)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** Maximum number of document carousel slides. */
export const MAX_SLIDES = 20;

/** Minimum committed slide count from the Pages field. */
export const MIN_SLIDES = 1;

/** Clamp a slide count to the inclusive range 1..MAX_SLIDES. */
export function clampSlideCount(count: number): number {
  if (!Number.isFinite(count)) return MIN_SLIDES;
  return Math.min(MAX_SLIDES, Math.max(MIN_SLIDES, Math.floor(count)));
}

/**
 * Parse the Pages number field. Empty or non-numeric input returns `null`
 * (ignored — clearing the field to retype must never delete slides);
 * valid numbers are floored and clamped to 1..MAX_SLIDES.
 */
export function parseSlideCountInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return null;
  return clampSlideCount(parsed);
}

/** Append slides, clamped so the result never exceeds MAX_SLIDES entries. */
export function appendSlides<T>(existing: readonly T[], additions: readonly T[]): T[] {
  return [...existing, ...additions].slice(0, MAX_SLIDES);
}
