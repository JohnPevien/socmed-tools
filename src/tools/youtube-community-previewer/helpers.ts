/**
 * Pure helpers for the YouTube Community Post Previewer.
 *
 * `computeVotePercentages` normalizes poll vote weights to integer
 * percentages that sum to exactly 100 (largest-remainder method, ties
 * break toward the earlier option), or all zeros when there are no
 * votes. `splitYouTubeReadMore` splits post text into the visible fold
 * and the hidden remainder behind a "Read more" expansion, bounded by
 * both a character budget and a line budget. `formatYouTubeCount`
 * renders YouTube-style compact counts (999, 1.2K, 14K, 1.5M) by
 * truncating — never rounding up — to one decimal place.
 */

/**
 * Normalize vote weights to integer percentages summing to exactly 100
 * when the total is positive; returns all zeros when the total is 0.
 * Negative, non-finite, and fractional weights are sanitized first
 * (clamped to 0 / floored), so the result length always matches the
 * input length.
 */
export function computeVotePercentages(weights: readonly number[]): number[] {
  const votes = weights.map((weight) =>
    Number.isFinite(weight) && weight > 0 ? Math.floor(weight) : 0,
  );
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

export interface ReadMoreSplit {
  /** Text shown in the collapsed fold ("" when nothing is visible). */
  visibleText: string;
  /** Text hidden behind "Read more" ("" when the text is not truncated). */
  hiddenText: string;
  /** True when any text is hidden behind the fold. */
  isTruncated: boolean;
}

/**
 * Split `text` at the "Read more" fold: the visible part must fit both
 * `maxChars` characters and `maxLines` lines. When the text fits both
 * budgets it is returned whole with `isTruncated: false`. Otherwise
 * the cut prefers the line budget, then backs the character budget off
 * to the last whitespace (unless that would keep less than half the
 * budget, in which case it hard-cuts). Surrounding whitespace at the
 * fold is trimmed so collapsed and expanded renders join cleanly.
 */
export function splitYouTubeReadMore(
  text: string,
  maxChars: number,
  maxLines: number,
): ReadMoreSplit {
  if (!text) return { visibleText: "", hiddenText: "", isTruncated: false };

  const safeMaxChars =
    Number.isFinite(maxChars) && maxChars > 0 ? Math.floor(maxChars) : 0;
  const safeMaxLines =
    Number.isFinite(maxLines) && maxLines > 0 ? Math.floor(maxLines) : 0;

  const overChars = text.length > safeMaxChars;
  const overLines = text.split("\n").length > safeMaxLines;
  if (!overChars && !overLines) {
    return { visibleText: text, hiddenText: "", isTruncated: false };
  }

  let cut = text.length;
  if (overLines) {
    let index = 0;
    for (let line = 0; line < safeMaxLines; line += 1) {
      const newline = text.indexOf("\n", index);
      if (newline === -1) {
        index = text.length;
        break;
      }
      index = newline + 1;
    }
    cut = Math.min(cut, index);
  }
  if (overChars && safeMaxChars < cut) {
    let boundary = -1;
    for (let i = safeMaxChars; i > 0; i -= 1) {
      if (/\s/.test(text[i - 1])) {
        boundary = i - 1;
        break;
      }
    }
    cut = boundary >= Math.floor(safeMaxChars / 2) ? boundary : safeMaxChars;
  }

  const visibleText = text.slice(0, cut).trimEnd();
  const hiddenText = text.slice(cut).replace(/^\s+/, "");
  return { visibleText, hiddenText, isTruncated: hiddenText.length > 0 };
}

/**
 * Format a count YouTube-style: values under 1000 render as-is
 * (999 -> "999"), larger values are scaled by K/M/B/T and truncated
 * (not rounded) to one decimal, dropping a trailing ".0"
 * (1200 -> "1.2K", 14000 -> "14K", 1_500_000 -> "1.5M").
 * Negative or non-finite input is "0".
 */
export function formatYouTubeCount(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0";
  const value = Math.floor(n);
  if (value < 1000) return `${value}`;

  const units = ["K", "M", "B", "T"];
  let scaled = value;
  let unitIndex = -1;
  while (scaled >= 1000 && unitIndex < units.length - 1) {
    scaled /= 1000;
    unitIndex += 1;
  }
  const truncated = Math.floor(scaled * 10) / 10;
  const text = Number.isInteger(truncated) ? `${truncated}` : truncated.toFixed(1);
  return `${text}${units[unitIndex]}`;
}
