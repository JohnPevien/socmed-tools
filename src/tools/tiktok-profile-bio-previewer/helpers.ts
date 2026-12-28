export const TIKTOK_BIO_MAX_CHARS = 80;
export const TIKTOK_BIO_MAX_LINES = 5;
export const TIKTOK_MAX_PINNED = 3;
export const TIKTOK_LINK_DISPLAY_MAX = 30;

export interface TikTokBioAnalysis {
  charCount: number;
  lineCount: number;
  isOverChars: boolean;
  isOverLines: boolean;
  maxChars: number;
  maxLines: number;
}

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

export interface PinnableVideo {
  id: string;
  pinned: boolean;
}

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
