export interface UtmInput {
  baseUrl: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmTerm: string;
  utmContent: string;
  normalizeSlug: boolean;
}

export interface BuildUtmResult {
  url: string | null;
  error: string | null;
  params: Record<string, string>;
}

export interface ParsedUtmUrl {
  baseUrl: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmTerm: string;
  utmContent: string;
  error: string | null;
}

export interface PlatformPreset {
  id: string;
  label: string;
  utmSource: string;
  utmMedium: string;
  apply: (state: UtmInput) => UtmInput;
}

export const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
] as const;

export type UtmKey = (typeof UTM_KEYS)[number];

type UtmFieldName = "utmSource" | "utmMedium" | "utmCampaign" | "utmTerm" | "utmContent";

const UTM_FIELD_BY_KEY: Record<UtmKey, UtmFieldName> = {
  utm_source: "utmSource",
  utm_medium: "utmMedium",
  utm_campaign: "utmCampaign",
  utm_term: "utmTerm",
  utm_content: "utmContent",
};

function preset(
  id: string,
  label: string,
  utmSource: string,
  utmMedium: string,
): PlatformPreset {
  return {
    id,
    label,
    utmSource,
    utmMedium,
    apply: (state) => ({ ...state, utmSource, utmMedium }),
  };
}

export const PLATFORM_PRESETS: PlatformPreset[] = [
  preset("instagram-bio", "Instagram Bio", "instagram", "social-bio"),
  preset("tiktok-bio", "TikTok Bio", "tiktok", "social-bio"),
  preset("linkedin-post", "LinkedIn Post", "linkedin", "social-post"),
  preset("x-post", "X Post", "x", "social-post"),
  preset("youtube-description", "YouTube Description", "youtube", "video-description"),
  preset("email-newsletter", "Email Newsletter", "email", "newsletter"),
  preset("print-flyer-qr", "Print / Flyer QR", "print-qr", "qr-code"),
];

/**
 * Trim a UTM value. When `normalizeSlug` is true, also lowercase it and
 * convert runs of whitespace to single hyphens so `Instagram` and
 * `instagram` (or `Spring Sale` and `spring-sale`) collapse to one slug
 * in GA4 instead of fragmenting into separate dimensions.
 */
export function normalizeUtmValue(value: string, normalizeSlug: boolean): string {
  const trimmed = value.trim();
  if (!normalizeSlug) return trimmed;
  return trimmed.toLowerCase().replace(/\s+/g, "-");
}

function parseHttpUrl(raw: string): { url: URL | null; error: string | null } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { url: null, error: "Enter a destination URL to build your campaign link." };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { url: null, error: "That destination URL is not valid. Include https:// and a domain." };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { url: null, error: "Destination URL must start with http:// or https://." };
  }
  return { url: parsed, error: null };
}

/**
 * Build a full UTM URL from a base URL and UTM field values. Existing
 * non-UTM query params and the `#hash` fragment on the base URL are
 * preserved; non-empty normalized UTM values overwrite any UTM params
 * already present, and empty UTM fields remove them.
 */
export function buildUtmUrl(input: UtmInput): BuildUtmResult {
  const { url, error } = parseHttpUrl(input.baseUrl);
  if (!url || error) {
    return { url: null, error, params: {} };
  }
  const params: Record<string, string> = {};
  for (const key of UTM_KEYS) {
    const field = UTM_FIELD_BY_KEY[key];
    const value = normalizeUtmValue(String(input[field] ?? ""), input.normalizeSlug);
    if (value) {
      url.searchParams.set(key, value);
      params[key] = value;
    } else {
      url.searchParams.delete(key);
    }
  }
  return { url: url.toString(), error: null, params };
}

/**
 * Decode an existing UTM URL into its base URL (UTM params stripped,
 * other query params and hash preserved) and its five UTM fields.
 */
export function parseUtmUrl(rawUrl: string): ParsedUtmUrl {
  const empty: ParsedUtmUrl = {
    baseUrl: "",
    utmSource: "",
    utmMedium: "",
    utmCampaign: "",
    utmTerm: "",
    utmContent: "",
    error: null,
  };
  const { url, error } = parseHttpUrl(rawUrl);
  if (!url || error) {
    return { ...empty, error };
  }
  const parsed: ParsedUtmUrl = { ...empty, error: null };
  for (const key of UTM_KEYS) {
    const value = url.searchParams.get(key) ?? "";
    parsed[UTM_FIELD_BY_KEY[key]] = value;
    url.searchParams.delete(key);
  }
  parsed.baseUrl = url.toString();
  return parsed;
}

function hexToRgb(hex: string): [number, number, number] | null {
  const cleaned = hex.trim().replace(/^#/, "");
  const expanded =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : cleaned;
  if (expanded.length !== 6 && expanded.length !== 8) return null;
  if (!/^[0-9a-fA-F]+$/.test(expanded)) return null;
  const r = Number.parseInt(expanded.slice(0, 2), 16);
  const g = Number.parseInt(expanded.slice(2, 4), 16);
  const b = Number.parseInt(expanded.slice(4, 6), 16);
  return [r, g, b];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const linear = [r, g, b].map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

/**
 * WCAG contrast ratio between two hex colors (`#rgb`, `#rrggbb`, or
 * `#rrggbbaa`), rounded to two decimals. `#000000` vs `#ffffff` is 21.
 * Invalid input returns 1 (no contrast).
 */
export function computeHexContrastRatio(fgHex: string, bgHex: string): number {
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);
  if (!fg || !bg) return 1;
  const fgLum = relativeLuminance(fg);
  const bgLum = relativeLuminance(bg);
  const lighter = Math.max(fgLum, bgLum);
  const darker = Math.min(fgLum, bgLum);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}
