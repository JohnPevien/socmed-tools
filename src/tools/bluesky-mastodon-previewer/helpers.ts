export type PreviewPlatform = "bluesky" | "mastodon";

export interface AltTextImage {
  altText?: string | null;
  alt?: string | null;
}

export interface AltTextAudit {
  total: number;
  withAlt: number;
  missingCount: number;
}

export function imagesWithSrc<T extends { src: string }>(images: readonly T[]): T[] {
  return images.filter((image) => image.src.length > 0);
}

export const BLUESKY_MAX_GRAPHEMES = 300;
export const MASTODON_MAX_CHARS = 500;
export const MASTODON_URL_CHAR_COUNT = 23;

const URL_PATTERN = /https?:\/\/[^\s]+/gi;
const TRAILING_URL_PUNCTUATION = /[.,!?;:)\]}>"']+$/;
const MASTODON_MENTION_PATTERN =
  /@([A-Za-z0-9_.-]+)@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)/g;

function countGraphemesFallback(text: string): number {
  return [...text].length;
}

interface SegmenterLike {
  segment: (text: string) => Iterable<unknown>;
}

function getGraphemeSegmenter(): SegmenterLike | null {
  const SegmenterCtor = (
    globalThis as { Intl?: { Segmenter?: new (...args: unknown[]) => SegmenterLike } }
  ).Intl?.Segmenter;
  if (typeof SegmenterCtor !== "function") return null;
  try {
    return new SegmenterCtor("en", { granularity: "grapheme" });
  } catch {
    return null;
  }
}

export function countBlueskyGraphemes(text: string): number {
  if (!text) return 0;
  const segmenter = getGraphemeSegmenter();
  if (!segmenter) return countGraphemesFallback(text);
  return [...segmenter.segment(text)].length;
}

function stripMastodonMentionDomains(text: string): string {
  return text.replace(MASTODON_MENTION_PATTERN, (_match, user: string) => `@${user}`);
}

export function countMastodonChars(text: string): number {
  if (!text) return 0;
  let urlCount = 0;
  const withoutUrls = text.replace(URL_PATTERN, (match) => {
    const trimmed = match.replace(TRAILING_URL_PUNCTUATION, "");
    urlCount += 1;
    const trailing = match.slice(trimmed.length);
    return trailing;
  });
  const withoutMentionDomains = stripMastodonMentionDomains(withoutUrls);
  return (
    countBlueskyGraphemes(withoutMentionDomains) + urlCount * MASTODON_URL_CHAR_COUNT
  );
}

export function auditAltText(
  images: readonly AltTextImage[],
): AltTextAudit {
  const total = images.length;
  let withAlt = 0;
  for (const image of images) {
    const candidate = image.altText ?? image.alt ?? "";
    if (candidate.trim().length > 0) withAlt += 1;
  }
  return { total, withAlt, missingCount: total - withAlt };
}

function cleanDomain(value: string | undefined | null): string {
  return (value ?? "")
    .trim()
    .replace(/^@+/, "")
    .replace(/^\.+/, "")
    .replace(/\/+$/, "")
    .toLowerCase();
}

function isBlueskyPlatform(platform: PreviewPlatform | string): boolean {
  return platform.trim().toLowerCase().startsWith("blue");
}

export function formatPlatformHandle(
  handle: string,
  platform: PreviewPlatform | string,
  instance?: string,
): string {
  const trimmed = handle.trim().replace(/^@+/, "");
  if (!trimmed) return "";
  if (isBlueskyPlatform(platform)) {
    if (trimmed.includes(".")) return trimmed;
    const domain = cleanDomain(instance) || "bsky.social";
    return `${trimmed}.${domain}`;
  }
  const parts = trimmed.split("@").filter((part) => part.length > 0);
  const user = parts[0] ?? trimmed;
  const embeddedDomain = parts[1] ? cleanDomain(parts[1]) : "";
  const domain = embeddedDomain || cleanDomain(instance) || "mastodon.social";
  return `@${user}@${domain}`;
}
