export type InstagramAspectRatio = "1:1" | "4:5" | "3:4";

export interface SplitCaptionResult {
  preview: string;
  isTruncated: boolean;
  remainder: string;
}

export type CaptionTokenType = "text" | "hashtag" | "mention";

export interface CaptionToken {
  type: CaptionTokenType;
  value: string;
}

/** Instagram allows at most 30 hashtags per caption. */
export const MAX_HASHTAGS = 30;

/**
 * Active slide index after removing the slide at `removedIndex` from a list
 * that now has `keptLength` slides. Removing an earlier slide shifts the
 * active slide down one so the same slide stays selected; removing the
 * active or a later slide keeps the index, clamped to the new last slide.
 */
export function slideIndexAfterRemoval(
  activeSlide: number,
  removedIndex: number,
  keptLength: number,
): number {
  if (keptLength <= 0) return 0;
  if (removedIndex < activeSlide) return activeSlide - 1;
  return Math.min(Math.max(activeSlide, 0), keptLength - 1);
}

const HASHTAG_PATTERN = /#[\p{L}\p{N}_]+/gu;
const TOKEN_SPLIT_PATTERN = /(#[A-Za-z0-9_]+|@[A-Za-z0-9_.]+)/g;

/**
 * Split a caption at the Instagram "... more" fold point.
 *
 * When the caption fits within `foldAt` characters it is returned whole.
 * Otherwise the fold prefers an early newline at or before `foldAt`, then
 * the last whitespace boundary at or before `foldAt`, then a hard cut at
 * `foldAt` (a single word longer than the limit).
 */
export function splitInstagramCaption(caption: string, foldAt: number): SplitCaptionResult {
  if (foldAt <= 0) {
    return {
      preview: "",
      isTruncated: caption.length > 0,
      remainder: caption,
    };
  }

  if (caption.length <= foldAt) {
    return { preview: caption, isTruncated: false, remainder: "" };
  }

  const head = caption.slice(0, foldAt);
  const newlineIndex = head.lastIndexOf("\n");
  let cut: number;

  if (newlineIndex > 0) {
    cut = newlineIndex;
  } else {
    const boundary = Math.max(head.lastIndexOf(" "), head.lastIndexOf("\n"), head.lastIndexOf("\t"));
    cut = boundary > 0 ? boundary : foldAt;
  }

  return {
    preview: caption.slice(0, cut).trimEnd(),
    isTruncated: true,
    remainder: caption.slice(cut).trimStart(),
  };
}

/** Map an Instagram feed aspect ratio to its Tailwind aspect class. */
export function getAspectClass(ratio: string): string {
  switch (ratio) {
    case "4:5":
      return "aspect-[4/5]";
    case "3:4":
      return "aspect-[3/4]";
    case "1:1":
    default:
      return "aspect-square";
  }
}

/**
 * Tokenize caption text into plain text, `#hashtag`, and `@mention`
 * runs so the preview can style links without injecting raw HTML.
 */
export function tokenizeInstagramCaption(text: string): CaptionToken[] {
  if (text.length === 0) return [];

  const parts = text.split(TOKEN_SPLIT_PATTERN).filter((part) => part !== undefined && part !== "");
  const tokens: CaptionToken[] = [];

  for (const part of parts) {
    if (part.startsWith("#") && /^#[A-Za-z0-9_]+$/.test(part)) {
      tokens.push({ type: "hashtag", value: part });
    } else if (part.startsWith("@") && /^@[A-Za-z0-9_.]+$/.test(part)) {
      tokens.push({ type: "mention", value: part });
    } else {
      tokens.push({ type: "text", value: part });
    }
  }

  return tokens;
}

/** Count `#hashtags` in a caption. Instagram caps captions at 30. */
export function countHashtags(text: string): number {
  const matches = text.match(HASHTAG_PATTERN);
  return matches ? matches.length : 0;
}
