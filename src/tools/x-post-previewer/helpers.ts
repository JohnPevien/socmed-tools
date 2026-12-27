export const X_URL_LENGTH = 23;

const URL_PATTERN = /https?:\/\/[^\s]+/g;
const TOKEN_PATTERN = /https?:\/\/[^\s]+|#[\p{L}\p{N}_]+|@[\p{L}\p{N}_]+/gu;

export type XTextTokenType = "text" | "hashtag" | "mention" | "url";

export interface XTextToken {
  type: XTextTokenType;
  value: string;
}

function trimUrlPunctuation(url: string): string {
  let end = url.length;
  while (end > 0 && /[.!?,;:]/.test(url[end - 1])) end -= 1;
  if (url[end - 1] === ")" && !url.slice(0, end).includes("(")) end -= 1;
  return url.slice(0, end);
}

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
