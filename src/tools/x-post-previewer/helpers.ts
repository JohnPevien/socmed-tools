/**
 * Pure helpers for the X (Tweet) Post Previewer.
 *
 * `countXCharacters` applies X's t.co rule: every URL counts as a fixed
 * 23 characters regardless of its real length. `tokenizeXText` splits post
 * text into plain / hashtag / mention / URL tokens so the preview can
 * highlight entities with React nodes (never innerHTML).
 * `calculatePollPercentages` normalizes vote counts to integer percentages
 * that sum to exactly 100 (largest-remainder method), or all zeros when
 * there are no votes. `formatCompactCount` renders X-style counts
 * (999, 1.2K, 4.5M, 2.3B).
 */

export const X_URL_LENGTH = 23;

const URL_PATTERN = /https?:\/\/[^\s]+/g;
const TOKEN_PATTERN = /https?:\/\/[^\s]+|#[\p{L}\p{N}_]+|@[\p{L}\p{N}_]+/gu;

export type XTextTokenType = "text" | "hashtag" | "mention" | "url";

export interface XTextToken {
  type: XTextTokenType;
  value: string;
}

/** Strip trailing sentence punctuation X would not treat as part of a URL. */
function trimUrlPunctuation(url: string): string {
  let end = url.length;
  while (end > 0 && /[.!?,;:]/.test(url[end - 1])) end -= 1;
  // A trailing ")" closes surrounding prose, not the URL, unless the URL
  // itself opens a parenthesis.
  if (url[end - 1] === ")" && !url.slice(0, end).includes("(")) end -= 1;
  return url.slice(0, end);
}

/** Count characters the way X does: each URL counts as 23 characters. */
export function countXCharacters(text: string): number {
  if (!text) return 0;
  let count = 0;
  let lastIndex = 0;
  for (const match of text.matchAll(URL_PATTERN)) {
    const start = match.index ?? 0;
    const url = trimUrlPunctuation(match[0]);
    count += [...text.slice(lastIndex, start)].length;
    count += X_URL_LENGTH;
    lastIndex = start + url.length;
  }
  count += [...text.slice(lastIndex)].length;
  return count;
}

/**
 * Split post text into plain, hashtag, mention, and URL tokens.
 * URLs win over hashtags/mentions inside them (a `#fragment` in a URL
 * stays part of the URL token). Concatenating all token values always
 * reproduces the input exactly.
 */
export function tokenizeXText(text: string): XTextToken[] {
  if (!text) return [];
  const tokens: XTextToken[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(TOKEN_PATTERN)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      tokens.push({ type: "text", value: text.slice(lastIndex, start) });
    }
    const raw = match[0];
    const value = raw.startsWith("http") ? trimUrlPunctuation(raw) : raw;
    const type: XTextTokenType = value.startsWith("http")
      ? "url"
      : value.startsWith("#")
        ? "hashtag"
        : "mention";
    tokens.push({ type, value });
    lastIndex = start + value.length;
  }
  if (lastIndex < text.length) {
    tokens.push({ type: "text", value: text.slice(lastIndex) });
  }
  return tokens;
}

export interface PollVoteOption {
  votes: number;
}

/**
 * Normalize vote counts to integer percentages summing to exactly 100
 * (largest-remainder method so ties break deterministically toward the
 * earlier option). Returns all zeros when the total vote count is 0.
 * Accepts raw counts or `{ votes }` option objects.
 */
export function calculatePollPercentages(
  options: readonly (number | PollVoteOption)[],
): number[] {
  const votes = options.map((option) => {
    const raw = typeof option === "number" ? option : option.votes;
    return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
  });
  const total = votes.reduce((sum, value) => sum + value, 0);
  if (total === 0) return votes.map(() => 0);

  const exact = votes.map((value) => (value / total) * 100);
  const percentages = exact.map((value) => Math.floor(value));
  let remainder = 100 - percentages.reduce((sum, value) => sum + value, 0);
  const byFraction = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (const entry of byFraction) {
    if (remainder <= 0) break;
    percentages[entry.index] += 1;
    remainder -= 1;
  }
  return percentages;
}

/**
 * Format a count X-style: 999 -> "999", 1200 -> "1.2K", 4_500_000 ->
 * "4.5M", 2_300_000_000 -> "2.3B". Negative or non-finite input is "0".
 */
export function formatCompactCount(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0";
  const units = ["", "K", "M", "B", "T"];
  let value = Math.floor(n);
  let unitIndex = 0;
  while (value >= 1000 && unitIndex < units.length - 1) {
    value /= 1000;
    unitIndex += 1;
  }
  if (unitIndex === 0) return `${value}`;
  let rounded = Math.round(value * 10) / 10;
  if (rounded >= 1000 && unitIndex < units.length - 1) {
    unitIndex += 1;
    rounded = Math.round((rounded / 1000) * 10) / 10;
  }
  const text = Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
  return `${text}${units[unitIndex]}`;
}
