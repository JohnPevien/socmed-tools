const NARROW = new Set([
  "i",
  "l",
  "j",
  ".",
  ",",
  ":",
  ";",
  "'",
  "!",
  "|",
  "(",
  ")",
  "[",
  "]",
  "{",
  "}",
  "`",
  "\u2018",
  "\u2019",
  "\u201C",
  "\u201D",
]);

const SEMI_NARROW = new Set(["f", "t", "r"]);

function charWidthFactor(char: string): number {
  if (char === " ") return 0.25;
  if (char === "\t") return 0.5;
  if (NARROW.has(char)) return 0.28;
  if (SEMI_NARROW.has(char)) return 0.35;
  if (char === "W") return 0.94;
  if (char === "M") return 0.86;
  if (char === "m") return 0.83;
  if (char === "w") return 0.78;
  if (char === "@" || char === "%") return 0.89;
  if (char === "\u2026") return 0.85;
  const code = char.codePointAt(0) ?? 0;
  if (code >= 0x1100) return 1;
  if (char >= "0" && char <= "9") return 0.56;
  if (char >= "A" && char <= "Z") return char === "I" ? 0.28 : 0.67;
  if (char >= "a" && char <= "z") return 0.5;
  return 0.5;
}

function rawPixelWidth(text: string, fontSizePx: number): number {
  const safeFontSize = fontSizePx > 0 ? fontSizePx : 0;
  let total = 0;
  for (const char of text) {
    total += charWidthFactor(char) * safeFontSize;
  }
  return total;
}

export function estimateTextPixelWidth(text: string, fontSizePx: number): number {
  return Math.round(rawPixelWidth(text, fontSizePx));
}

export interface PixelTruncation {
  display: string;
  estimatedPx: number;
  isTruncated: boolean;
}

export function truncateByPixelWidth(
  text: string,
  maxPx: number,
  fontSizePx: number,
): PixelTruncation {
  if (text.length === 0) {
    return { display: "", estimatedPx: 0, isTruncated: false };
  }
  if (maxPx <= 0 || fontSizePx <= 0) {
    return { display: "", estimatedPx: 0, isTruncated: true };
  }
  const total = rawPixelWidth(text, fontSizePx);
  if (total <= maxPx) {
    return { display: text, estimatedPx: Math.round(total), isTruncated: false };
  }
  const ellipsis = "\u2026";
  const ellipsisPx = charWidthFactor(ellipsis) * fontSizePx;
  if (maxPx < ellipsisPx) {
    return { display: "", estimatedPx: 0, isTruncated: true };
  }
  const budget = maxPx - ellipsisPx;
  let used = 0;
  let display = "";
  for (const char of text) {
    const width = charWidthFactor(char) * fontSizePx;
    if (used + width > budget) break;
    used += width;
    display += char;
  }
  display = display.replace(/\s+$/u, "");
  const estimatedPx = Math.round(rawPixelWidth(display, fontSizePx) + ellipsisPx);
  return { display: `${display}${ellipsis}`, estimatedPx, isTruncated: true };
}

export interface SerpBreadcrumb {
  origin: string;
  crumbs: string[];
}

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function formatSerpBreadcrumb(url: string): SerpBreadcrumb {
  const trimmed = url.trim();
  if (trimmed.length === 0) {
    return { origin: "", crumbs: [] };
  }
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//iu.test(trimmed);
  const parseTarget = hasScheme ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(parseTarget);
    const crumbs = parsed.pathname
      .split("/")
      .filter((segment) => segment.length > 0)
      .map(safeDecode);
    return { origin: parsed.origin, crumbs };
  } catch {
    const withoutScheme = trimmed.replace(/^[a-z][a-z0-9+.-]*:\/\//iu, "");
    const [hostPart = "", ...rest] = withoutScheme.split("/");
    const pathPart = rest.join("/").split(/[?#]/u)[0] ?? "";
    const crumbs = pathPart
      .split("/")
      .filter((segment) => segment.length > 0)
      .map(safeDecode);
    return { origin: hostPart.length > 0 ? `https://${hostPart}` : "", crumbs };
  }
}

export interface HighlightSegment {
  text: string;
  match: boolean;
}

export function splitHighlightedKeywords(
  text: string,
  query: string,
): HighlightSegment[] {
  if (text.length === 0) return [];
  const terms = query
    .trim()
    .split(/\s+/u)
    .filter((term) => term.length > 0)
    .map((term) => term.toLowerCase())
    .sort((a, b) => b.length - a.length);
  if (terms.length === 0) {
    return [{ text, match: false }];
  }

  const segments: HighlightSegment[] = [];
  const push = (segmentText: string, match: boolean) => {
    if (segmentText.length === 0) return;
    const last = segments[segments.length - 1];
    if (last && last.match === match) {
      last.text += segmentText;
    } else {
      segments.push({ text: segmentText, match });
    }
  };

  let index = 0;
  while (index < text.length) {
    let matchedTerm: string | null = null;
    for (const term of terms) {
      const slice = text.slice(index, index + term.length);
      if (slice.length === term.length && slice.toLowerCase() === term) {
        matchedTerm = slice;
        break;
      }
    }
    if (matchedTerm !== null) {
      push(matchedTerm, true);
      index += matchedTerm.length;
    } else {
      push(text[index] ?? "", false);
      index += 1;
    }
  }
  return segments;
}

export function escapeHtmlAttribute(value: string): string {
  return value
    .replace(/&/gu, "&amp;")
    .replace(/"/gu, "&quot;")
    .replace(/</gu, "&lt;")
    .replace(/>/gu, "&gt;");
}

export function escapeHtmlText(value: string): string {
  return value
    .replace(/&/gu, "&amp;")
    .replace(/</gu, "&lt;")
    .replace(/>/gu, "&gt;");
}
