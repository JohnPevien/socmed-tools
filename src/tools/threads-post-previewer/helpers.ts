export type ThreadsTokenType = "text" | "mention" | "topic";

export interface ThreadsToken {
  type: ThreadsTokenType;
  value: string;
}

export function countThreadsCharacters(text: string): number {
  if (!text) return 0;
  return Array.from(text).length;
}

export function tokenizeThreadsText(text: string): ThreadsToken[] {
  if (!text) return [];

  const tokens: ThreadsToken[] = [];
  const pattern = /@[\w.]+|#[\w]+/g;
  let lastIndex = 0;

  for (const match of text.matchAll(pattern)) {
    const raw = match[0];
    const start = match.index;
    const prevChar = start > 0 ? text[start - 1] : "";
    const atBoundary = start === 0 || /\s/.test(prevChar);
    if (!atBoundary) continue;

    let value = raw;
    let end = start + raw.length;
    if (raw.startsWith("@")) {
      while (value.length > 1 && value.endsWith(".")) {
        value = value.slice(0, -1);
        end -= 1;
      }
      if (value.length < 2 || !/[\w]/.test(value.slice(1))) continue;
    }
    if (end <= lastIndex) continue;

    if (start > lastIndex) {
      tokens.push({ type: "text", value: text.slice(lastIndex, start) });
    }
    tokens.push({
      type: raw.startsWith("@") ? "mention" : "topic",
      value,
    });
    lastIndex = end;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: "text", value: text.slice(lastIndex) });
  }
  if (tokens.length === 0) {
    tokens.push({ type: "text", value: text });
  }
  return tokens;
}

export function clampCarouselIndex(index: number, total: number): number {
  if (!Number.isFinite(total) || Math.floor(total) < 1) return 0;
  const maxIndex = Math.floor(total) - 1;
  if (Number.isNaN(index)) return 0;
  return Math.min(maxIndex, Math.max(0, Math.floor(index)));
}

export function formatThreadsCount(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0";
  const value = Math.floor(n);
  if (value < 1000) return String(value);

  const units: Array<[number, string]> = [
    [1_000_000_000, "B"],
    [1_000_000, "M"],
    [1_000, "K"],
  ];
  for (const [threshold, suffix] of units) {
    if (value >= threshold) {
      const scaled = Math.floor((value / threshold) * 10) / 10;
      const text = Number.isInteger(scaled) ? String(scaled) : scaled.toFixed(1);
      return `${text}${suffix}`;
    }
  }
  return String(value);
}
