export const THREADS_BIO_LIMIT = 150;
export const BLUESKY_BIO_LIMIT = 256;

export interface BioMetrics {
  threadsChars: number;
  threadsOver: boolean;
  blueskyGraphemes: number;
  blueskyOver: boolean;
  lineCount: number;
}

type GraphemeSegmenterCtor = new (
  locale: string | undefined,
  options: { granularity: string },
) => { segment(input: string): Iterable<unknown> };

function countGraphemes(text: string): number {
  const SegmenterCtor = (Intl as unknown as { Segmenter?: GraphemeSegmenterCtor }).Segmenter;
  if (typeof SegmenterCtor === "function") {
    return [...new SegmenterCtor(undefined, { granularity: "grapheme" }).segment(text)].length;
  }
  return [...text].length;
}

export function countBioMetrics(bio: string): BioMetrics {
  const text = bio ?? "";
  const threadsChars = [...text].length;
  const blueskyGraphemes = countGraphemes(text);
  return {
    threadsChars,
    threadsOver: threadsChars > THREADS_BIO_LIMIT,
    blueskyGraphemes,
    blueskyOver: blueskyGraphemes > BLUESKY_BIO_LIMIT,
    lineCount: text === "" ? 0 : text.split(/\r\n|\r|\n/).length,
  };
}

export function formatBlueskyHandle(raw: string): string {
  const cleaned = (raw ?? "")
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/^@+/, "")
    .replace(/\s+/g, "")
    .toLowerCase()
    .replace(/\/+$/, "")
    .replace(/\.+$/, "");
  if (!cleaned) return "";
  if (cleaned.includes(".")) return cleaned;
  return `${cleaned}.bsky.social`;
}

export function formatThreadsHandle(raw: string): string {
  return (raw ?? "").trim().replace(/^@+/, "").replace(/\s+/g, "");
}

export function formatProfileDomain(url: string): string {
  const trimmed = (url ?? "").trim();
  if (!trimmed) return "";
  return trimmed.replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/+$/, "");
}
