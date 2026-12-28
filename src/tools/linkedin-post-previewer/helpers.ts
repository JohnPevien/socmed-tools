import { platformSpecs } from "@/data/platform-specs";

export type LinkedInViewport = "desktop" | "mobile";

export type LinkedInFoldReason = "none" | "char-limit" | "line-break" | "attachment";

export interface LinkedInFoldResult {
  visibleText: string;
  isTruncated: boolean;
  foldReason: LinkedInFoldReason;
  foldAt: number;
  lineLimit: number;
}

export interface HeadlineTruncationResult {
  display: string;
  isTruncated: boolean;
  limit: number;
}

export type LinkedInTokenKind = "text" | "hashtag" | "mention" | "url";

export interface LinkedInToken {
  kind: LinkedInTokenKind;
  value: string;
}

export const LINKEDIN_MAX_CHARS = platformSpecs.linkedin.post.maxCharacters;

export function linkedInCharFoldAt(viewport: LinkedInViewport): number {
  return viewport === "mobile"
    ? platformSpecs.linkedin.post.mobileFoldAt
    : platformSpecs.linkedin.post.desktopFoldAt;
}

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
  const effectiveText = text.replace(/[\r\n]+$/, "");
  const lines = effectiveText.split("\n");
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

export function formatLinkedInCount(count: number): string {
  if (!Number.isFinite(count) || count < 0) return "0";
  return String(Math.floor(count)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export const MAX_SLIDES = 20;

export const MIN_SLIDES = 1;

export function clampSlideCount(count: number): number {
  if (!Number.isFinite(count)) return MIN_SLIDES;
  return Math.min(MAX_SLIDES, Math.max(MIN_SLIDES, Math.floor(count)));
}

export function parseSlideCountInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return null;
  return clampSlideCount(parsed);
}

export function appendSlides<T>(existing: readonly T[], additions: readonly T[]): T[] {
  return [...existing, ...additions].slice(0, MAX_SLIDES);
}
