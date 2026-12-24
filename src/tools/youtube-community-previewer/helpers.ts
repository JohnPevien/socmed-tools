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
  visibleText: string;
  hiddenText: string;
  isTruncated: boolean;
}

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
