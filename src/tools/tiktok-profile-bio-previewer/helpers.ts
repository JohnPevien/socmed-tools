/**
 * Pure helpers for the TikTok Profile & Bio Previewer.
 *
 * `analyzeTikTokBio` audits a bio against TikTok's 80-character /
 * 5-line profile limits. `formatTikTokLinkDisplay` reduces a pasted
 * URL to the short, truncated label TikTok renders under the bio.
 * `enforceMaxPinned` toggles a video's pinned state while never
 * letting more than `maxPinned` (3 on TikTok) videos stay pinned.
 */

export const TIKTOK_BIO_MAX_CHARS = 80;
export const TIKTOK_BIO_MAX_LINES = 5;
export const TIKTOK_MAX_PINNED = 3;
/** Max length of the display label rendered for the bio link. */
export const TIKTOK_LINK_DISPLAY_MAX = 30;

export interface TikTokBioAnalysis {
  charCount: number;
  lineCount: number;
  isOverChars: boolean;
  isOverLines: boolean;
  maxChars: number;
  maxLines: number;
}

/**
 * Audit a TikTok bio. Characters are counted by code point (so an
 * emoji counts once) and include newlines; lines are split on
 * `\n`, `\r\n`, or `\r`. An empty bio has 0 characters and 0 lines.
 * A trailing newline counts as starting a new (empty) line, matching
 * what the profile renders.
 */
export function analyzeTikTokBio(
  bio: string,
  maxChars: number = TIKTOK_BIO_MAX_CHARS,
  maxLines: number = TIKTOK_BIO_MAX_LINES,
): TikTokBioAnalysis {
  const charCount = bio ? [...bio].length : 0;
  const lineCount = bio ? bio.split(/\r\n|\r|\n/).length : 0;
  return {
    charCount,
    lineCount,
    isOverChars: charCount > maxChars,
    isOverLines: lineCount > maxLines,
    maxChars,
    maxLines,
  };
}

/**
 * Reduce a URL to the label TikTok shows in the bio: scheme and a
 * leading `www.` are stripped, trailing slashes are removed, and
 * anything longer than `maxLength` is truncated with an ellipsis so
 * the result is at most `maxLength` characters. Empty or
 * whitespace-only input yields an empty string.
 */
export function formatTikTokLinkDisplay(
  url: string,
  maxLength: number = TIKTOK_LINK_DISPLAY_MAX,
): string {
  const cleaned = url
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/+$/, "");
  if (!cleaned) return "";
  if (cleaned.length <= maxLength) return cleaned;
  return `${cleaned.slice(0, Math.max(0, maxLength - 1))}…`;
}

/** Minimum shape `enforceMaxPinned` needs from a video tile. */
export interface PinnableVideo {
  id: string;
  pinned: boolean;
}

/**
 * Toggle `targetId`'s pinned flag under TikTok's pinned-video cap.
 *
 * Pinning a video succeeds only while fewer than `maxPinned` videos
 * are pinned; an attempt to pin a fourth leaves the list unchanged
 * (TikTok makes you unpin one first). Unpinning always succeeds.
 * After the toggle, any pre-existing excess pins beyond the first
 * `maxPinned` pinned videos (in list order) are cleared, so the
 * result never exceeds the cap. The input is not mutated; an
 * unknown `targetId` returns a copy of the list unchanged (apart
 * from that same excess clearing).
 */
export function enforceMaxPinned<T extends PinnableVideo>(
  videos: readonly T[],
  targetId: string,
  maxPinned: number = TIKTOK_MAX_PINNED,
): T[] {
  const limit = Number.isFinite(maxPinned)
    ? Math.max(0, Math.floor(maxPinned))
    : TIKTOK_MAX_PINNED;
  const target = videos.find((video) => video.id === targetId);
  const pinnedCount = videos.filter((video) => video.pinned).length;
  const canPin = Boolean(target) && !target?.pinned && pinnedCount < limit;

  const toggled = videos.map((video) => {
    if (video.id !== targetId || !target) return { ...video };
    return { ...video, pinned: target.pinned ? false : canPin };
  });

  let kept = 0;
  return toggled.map((video) => {
    if (!video.pinned) return video;
    kept += 1;
    return kept <= limit ? video : { ...video, pinned: false };
  });
}
