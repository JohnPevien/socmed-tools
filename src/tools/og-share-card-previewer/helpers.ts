export type TwitterCardType = "summary_large_image" | "summary";

export interface MetaTagData {
  title?: string;
  description?: string;
  url?: string;
  siteName?: string;
  image?: string;
  twitterCard?: string;
}

export interface OgData {
  title: string;
  description: string;
  url: string;
  siteName: string;
  image: string;
  twitterCard: TwitterCardType;
}

export type ParsedMetaTags = Omit<OgData, "twitterCard"> & {
  twitterCard?: TwitterCardType;
};

export interface ImageDimensions {
  width: number;
  height: number;
}

export type AuditStatus = "pass" | "warn" | "fail";

export interface AuditItem {
  id: string;
  label: string;
  status: AuditStatus;
  detail: string;
}

export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const OG_IMAGE_ASPECT = OG_IMAGE_WIDTH / OG_IMAGE_HEIGHT;
export const OG_TITLE_MAX_LENGTH = 70;
export const OG_DESCRIPTION_MAX_LENGTH = 160;

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  copy: "©",
  reg: "®",
  trade: "™",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  laquo: "«",
  raquo: "»",
  middot: "·",
  bull: "•",
  deg: "°",
  times: "×",
  divide: "÷",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  eacute: "é",
};

function isValidCodePoint(code: number): boolean {
  return Number.isInteger(code) && code >= 0 && code <= 0x10ffff;
}

/**
 * Decode basic HTML entities in a single pass, so `&amp;lt;` becomes
 * `&lt;` (not `<`). Unknown or invalid entities are left untouched.
 */
export function decodeHtmlEntities(value: string): string {
  return value.replace(
    /&(#x[0-9a-fA-F]+|#X[0-9a-fA-F]+|#\d+|[A-Za-z][A-Za-z0-9]+);/g,
    (match, body: string) => {
      if (body.startsWith("#x") || body.startsWith("#X")) {
        const code = Number.parseInt(body.slice(2), 16);
        return isValidCodePoint(code) ? String.fromCodePoint(code) : match;
      }
      if (body.startsWith("#")) {
        const code = Number.parseInt(body.slice(1), 10);
        return isValidCodePoint(code) ? String.fromCodePoint(code) : match;
      }
      return NAMED_ENTITIES[body.toLowerCase()] ?? match;
    },
  );
}

/** Escape a value for safe inclusion inside a double-quoted HTML attribute. */
export function escapeHtmlAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Extract the display domain for a URL: lowercased hostname with any
 * leading `www.` removed. Handles scheme-less input such as
 * `example.com/blog`. Returns "" when no domain can be found.
 */
export function extractDomain(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return "";
  const isHostPort = /^[^/?#\s:]+:\d+(?:[/?#]|$)/.test(trimmed);
  const withScheme = trimmed.startsWith("//")
    ? `https:${trimmed}`
    : /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)
      ? trimmed
      : isHostPort
        ? `https://${trimmed}`
        : /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
          ? trimmed
          : `https://${trimmed}`;
  try {
    const hostname = new URL(withScheme).hostname.toLowerCase();
    if (hostname) {
      return hostname.replace(/^www\./, "").replace(/\.$/, "");
    }
    if (!isHostPort) return "";
  } catch {
    // Fall through to manual host parsing below.
  }
  const withoutScheme = trimmed
    .replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//, "")
    .replace(/^\/\//, "");
  const host = withoutScheme.split(/[/?#]/)[0]?.split(":")[0] ?? "";
  const cleaned = host
    .toLowerCase()
    .replace(/^www\./, "")
    .replace(/\.$/, "");
  return /\s/.test(cleaned) ? "" : cleaned;
}

/** Normalize a hex color (`#rgb`, `#rrggbb`, with or without `#`) to lowercase `#rrggbb`. */
export function normalizeHexColor(value: string): string | null {
  const match = /^#?([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.exec(value.trim());
  if (!match) return null;
  let hex = match[1].toLowerCase();
  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((char) => char + char)
      .join("");
  }
  return `#${hex}`;
}

function readTagAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrPattern =
    /([A-Za-z_:][A-Za-z0-9_.:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'`>]+))/g;
  let match: RegExpExecArray | null;
  while ((match = attrPattern.exec(tag)) !== null) {
    const name = match[1].toLowerCase();
    attrs[name] = decodeHtmlEntities(match[2] ?? match[3] ?? match[4] ?? "");
  }
  return attrs;
}

function readDocumentTitle(html: string): string {
  const match =
    /<title\b(?:[^>"']|"[^"]*"|'[^']*')*>([\s\S]*?)<\/title>/i.exec(html);
  if (!match) return "";
  return decodeHtmlEntities(match[1].replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeTwitterCard(value: string | undefined): TwitterCardType {
  return value?.trim().toLowerCase() === "summary"
    ? "summary"
    : "summary_large_image";
}

/**
 * Parse pasted `<head>` HTML with pure string/regex parsing (never
 * `innerHTML`). Extracts `og:title`, `og:description`, `og:image`,
 * `og:url`, `og:site_name`, and `twitter:card`, with `twitter:*`,
 * `<meta name="description">`, and `<title>` fallbacks. Handles both
 * attribute orders and single/double quotes, and decodes HTML entities.
 */
export function parseHtmlMetaTags(html: string): ParsedMetaTags {
  const found: Record<string, string> = {};
  const metaPattern = /<meta\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  let tagMatch: RegExpExecArray | null;
  while ((tagMatch = metaPattern.exec(html)) !== null) {
    const attrs = readTagAttributes(tagMatch[0]);
    const key = (attrs.property ?? attrs.name ?? "").trim().toLowerCase();
    const content = (attrs.content ?? "").trim();
    if (!key || !content) continue;
    if (!(key in found)) found[key] = content;
  }
  return {
    title: found["og:title"] || found["twitter:title"] || readDocumentTitle(html),
    description:
      found["og:description"] ||
      found["twitter:description"] ||
      found["description"] ||
      "",
    url: found["og:url"] || "",
    siteName: found["og:site_name"] || "",
    image:
      found["og:image"] ||
      found["og:image:url"] ||
      found["og:image:secure_url"] ||
      found["twitter:image"] ||
      "",
    twitterCard: found["twitter:card"]
      ? normalizeTwitterCard(found["twitter:card"])
      : undefined,
  };
}

/**
 * Generate a copy-pasteable `<meta>` snippet with properly escaped
 * attribute values. Empty fields are omitted; `twitter:card` is always
 * emitted (`summary_large_image` unless `summary` was requested).
 */
export function generateMetaTagsHtml(data: MetaTagData): string {
  const lines: string[] = [];
  const push = (attr: "property" | "name", key: string, value?: string) => {
    const trimmed = value?.trim() ?? "";
    if (trimmed) {
      lines.push(
        `<meta ${attr}="${key}" content="${escapeHtmlAttribute(trimmed)}" />`,
      );
    }
  };
  push("property", "og:title", data.title);
  push("property", "og:description", data.description);
  push("property", "og:image", data.image);
  push("property", "og:url", data.url);
  push("property", "og:site_name", data.siteName);
  lines.push(
    `<meta name="twitter:card" content="${normalizeTwitterCard(data.twitterCard)}" />`,
  );
  push("name", "twitter:title", data.title);
  push("name", "twitter:description", data.description);
  push("name", "twitter:image", data.image);
  return lines.join("\n");
}

/**
 * Audit OG data against share best practices: title length (aim for
 * 60–70 characters or fewer), description length (160 or fewer), image
 * aspect ratio (~1.91:1 at 1200 × 630), an HTTPS canonical URL, and a
 * site name. `imageDims` is the measured OG image size when known.
 */
export function auditOgData(
  data: MetaTagData,
  imageDims?: ImageDimensions | null,
): AuditItem[] {
  const items: AuditItem[] = [];

  const title = (data.title ?? "").trim();
  if (!title) {
    items.push({
      id: "title",
      label: "Title length",
      status: "fail",
      detail: "Missing — add an og:title of 60–70 characters or fewer.",
    });
  } else if (title.length <= OG_TITLE_MAX_LENGTH) {
    items.push({
      id: "title",
      label: "Title length",
      status: "pass",
      detail: `${title.length} characters — within the recommended range.`,
    });
  } else {
    items.push({
      id: "title",
      label: "Title length",
      status: "warn",
      detail: `${title.length} characters — titles over ~70 characters are often truncated.`,
    });
  }

  const description = (data.description ?? "").trim();
  if (!description) {
    items.push({
      id: "description",
      label: "Description length",
      status: "fail",
      detail: "Missing — add an og:description of 160 characters or fewer.",
    });
  } else if (description.length <= OG_DESCRIPTION_MAX_LENGTH) {
    items.push({
      id: "description",
      label: "Description length",
      status: "pass",
      detail: `${description.length} characters — within the 160-character budget.`,
    });
  } else {
    items.push({
      id: "description",
      label: "Description length",
      status: "warn",
      detail: `${description.length} characters — descriptions over 160 characters are often truncated.`,
    });
  }

  const hasImage = Boolean((data.image ?? "").trim());
  const dims =
    imageDims && imageDims.width > 0 && imageDims.height > 0 ? imageDims : null;
  if (dims) {
    const ratio = dims.width / dims.height;
    const sizeLabel = `${dims.width} × ${dims.height}px (${ratio.toFixed(2)}:1)`;
    if (Math.abs(ratio - OG_IMAGE_ASPECT) > 0.06) {
      items.push({
        id: "image-aspect",
        label: "Image aspect ratio",
        status: "warn",
        detail: `${sizeLabel} — aim for ~1.91:1 (1200 × 630) so platforms do not crop heavily.`,
      });
    } else if (dims.width < 600) {
      items.push({
        id: "image-aspect",
        label: "Image aspect ratio",
        status: "warn",
        detail: `${sizeLabel} — aspect is right but the image is small; aim for at least 600px wide (1200 × 630 ideal).`,
      });
    } else {
      items.push({
        id: "image-aspect",
        label: "Image aspect ratio",
        status: "pass",
        detail: `${sizeLabel} — close to the recommended 1.91:1 (1200 × 630).`,
      });
    }
  } else if (hasImage) {
    items.push({
      id: "image-aspect",
      label: "Image aspect ratio",
      status: "warn",
      detail:
        "Image is set but its dimensions could not be measured — aim for 1200 × 630 (1.91:1).",
    });
  } else {
    items.push({
      id: "image-aspect",
      label: "Image aspect ratio",
      status: "fail",
      detail:
        "No OG image — upload one or set og:image to a 1200 × 630 (1.91:1) image.",
    });
  }

  const url = (data.url ?? "").trim();
  if (!url) {
    items.push({
      id: "https-url",
      label: "HTTPS URL",
      status: "fail",
      detail: "Missing — set the canonical og:url.",
    });
  } else if (url.toLowerCase().startsWith("https://")) {
    items.push({
      id: "https-url",
      label: "HTTPS URL",
      status: "pass",
      detail: "Canonical URL uses HTTPS.",
    });
  } else if (url.toLowerCase().startsWith("http://")) {
    items.push({
      id: "https-url",
      label: "HTTPS URL",
      status: "warn",
      detail: "Canonical URL uses HTTP — switch to HTTPS.",
    });
  } else {
    items.push({
      id: "https-url",
      label: "HTTPS URL",
      status: "warn",
      detail: "Canonical URL has no HTTPS scheme — use an absolute https:// URL.",
    });
  }

  if ((data.siteName ?? "").trim()) {
    items.push({
      id: "site-name",
      label: "Site name",
      status: "pass",
      detail: "og:site_name is set.",
    });
  } else {
    items.push({
      id: "site-name",
      label: "Site name",
      status: "warn",
      detail: "Missing — og:site_name helps platforms label the source.",
    });
  }

  return items;
}

