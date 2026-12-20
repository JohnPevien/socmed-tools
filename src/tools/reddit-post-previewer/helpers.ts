export interface FlairPreset {
  id: string;
  label: string;
  background: string;
  darkTextRecommended: boolean;
}

export const FLAIR_PRESETS: FlairPreset[] = [
  { id: "blue", label: "Blue", background: "#0079d3", darkTextRecommended: false },
  { id: "orange", label: "Orange", background: "#ff4500", darkTextRecommended: false },
  { id: "green", label: "Green", background: "#46d160", darkTextRecommended: true },
  { id: "purple", label: "Purple", background: "#8b5cf6", darkTextRecommended: false },
  { id: "red", label: "Red", background: "#c92a2a", darkTextRecommended: false },
  { id: "neutral", label: "Neutral", background: "#edeff1", darkTextRecommended: true },
];

export function getFlairPreset(id: string): FlairPreset {
  return FLAIR_PRESETS.find((preset) => preset.id === id) ?? FLAIR_PRESETS[0];
}

function segmentAfter(input: string, marker: string): string | null {
  try {
    const segments = new URL(input).pathname.split("/").filter(Boolean);
    const markerIndex = segments.findIndex(
      (segment) => segment.toLowerCase() === marker,
    );
    return markerIndex >= 0 ? (segments[markerIndex + 1] ?? null) : null;
  } catch {
    return null;
  }
}

/** Strip `r/`, `/r/…/`, `#`, whitespace, or a full reddit.com URL to the bare subreddit name. */
export function normalizeSubreddit(input: string): string {
  const trimmed = input.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return segmentAfter(trimmed, "r") ?? "";
  }
  const withoutPrefix = trimmed
    .replace(/^\/+/, "")
    .replace(/^#/, "")
    .replace(/^r\//i, "");
  return withoutPrefix.split("/")[0].trim().replace(/\s+/g, "");
}

/** Strip `u/`, `/u/…/`, leading `@`/`#`, whitespace, or a full reddit.com URL to the bare username. */
export function normalizeRedditUser(input: string): string {
  const trimmed = input.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return segmentAfter(trimmed, "user") ?? segmentAfter(trimmed, "u") ?? "";
  }
  const withoutPrefix = trimmed
    .replace(/^\/+/, "")
    .replace(/^[@#]/, "")
    .replace(/^u\//i, "");
  return withoutPrefix.split("/")[0].trim().replace(/\s+/g, "");
}

function formatScaled(value: number): string {
  const rounded = Math.floor(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/** Reddit-style compact score: 950 -> "950", 1400 -> "1.4k", 2_340_000 -> "2.3m". */
export function formatRedditScore(value: number): string {
  if (!Number.isFinite(value)) return "0";
  const truncated = Math.trunc(value);
  const sign = truncated < 0 ? "-" : "";
  const absolute = Math.abs(truncated);
  if (absolute < 1_000) return `${sign}${absolute}`;
  if (absolute < 1_000_000) return `${sign}${formatScaled(absolute / 1_000)}k`;
  return `${sign}${formatScaled(absolute / 1_000_000)}m`;
}

/** Hostname for display (e.g. a link-post domain pill); "" when unparsable. */
export function getLinkDomain(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "mailto:") return "Email";
    return parsed.hostname.replace(/^www\./i, "");
  } catch {
    return "";
  }
}
