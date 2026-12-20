/**
 * Pure helpers for the exportable bio page generator.
 *
 * Security contract: every user-controlled string that lands in the
 * generated standalone `index.html` is HTML-escaped, every href passes
 * through `sanitizeHref` (http:, https:, mailto: only), every color is
 * validated as a hex value before it reaches inline CSS, and the avatar
 * is only embedded when it is an image data URL or an http(s) URL.
 */

export type ButtonRadius = "Sharp" | "Rounded" | "Pill";
export type ButtonStyle = "Solid" | "Outline" | "Soft Shadow";
export type ViewportMode = "mobile" | "desktop";

export interface BioLink {
  id: string;
  title: string;
  subtitle: string;
  url: string;
  enabled: boolean;
  featured: boolean;
  emoji: string;
}

export type SocialKey =
  | "x"
  | "instagram"
  | "youtube"
  | "tiktok"
  | "linkedin"
  | "github"
  | "threads"
  | "bluesky"
  | "email";

export interface BioSocial {
  key: SocialKey;
  enabled: boolean;
  url: string;
}

export type BioPageState = {
  displayName: string;
  handle: string;
  bio: string;
  badge: string;
  avatarDataUrl: string;
  themeId: string;
  backgroundColor: string;
  cardColor: string;
  textColor: string;
  buttonRadius: ButtonRadius;
  buttonStyle: ButtonStyle;
  viewport: ViewportMode;
  links: BioLink[];
  socials: BioSocial[];
};

export interface BioTheme {
  id: string;
  label: string;
  backgroundColor: string;
  cardColor: string;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  borderColor: string;
}

export const BIO_PAGE_THEMES: BioTheme[] = [
  {
    id: "minimal-light",
    label: "Minimal Light",
    backgroundColor: "#f7f7f4",
    cardColor: "#ffffff",
    textColor: "#141414",
    mutedColor: "#6d6d66",
    accentColor: "#141414",
    borderColor: "#e3e3dc",
  },
  {
    id: "midnight-ink",
    label: "Midnight Ink",
    backgroundColor: "#0b0e14",
    cardColor: "#1a2233",
    textColor: "#f2f4f8",
    mutedColor: "#9aa5b8",
    accentColor: "#8ab4ff",
    borderColor: "#2b3850",
  },
  {
    id: "warm-editorial",
    label: "Warm Editorial",
    backgroundColor: "#faf3e7",
    cardColor: "#fffdf7",
    textColor: "#2c2117",
    mutedColor: "#8a7965",
    accentColor: "#b45309",
    borderColor: "#e9dcc4",
  },
  {
    id: "ocean-glass",
    label: "Ocean Glass",
    backgroundColor: "#dceef2",
    cardColor: "#ffffff",
    textColor: "#07333f",
    mutedColor: "#52707a",
    accentColor: "#0e7490",
    borderColor: "#bcd9df",
  },
  {
    id: "forest-studio",
    label: "Forest Studio",
    backgroundColor: "#e7efe6",
    cardColor: "#ffffff",
    textColor: "#1a2e22",
    mutedColor: "#5f7263",
    accentColor: "#2f6b3c",
    borderColor: "#cfe0cb",
  },
];

export function getBioTheme(themeId: string): BioTheme {
  return BIO_PAGE_THEMES.find((theme) => theme.id === themeId) ?? BIO_PAGE_THEMES[0]!;
}

export const BIO_BUTTON_RADII: Record<ButtonRadius, string> = {
  Sharp: "6px",
  Rounded: "14px",
  Pill: "999px",
};

export interface SocialPlatformDef {
  key: SocialKey;
  label: string;
  placeholder: string;
}

export const SOCIAL_PLATFORM_DEFS: SocialPlatformDef[] = [
  { key: "x", label: "X", placeholder: "https://x.com/you" },
  { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/you" },
  { key: "youtube", label: "YouTube", placeholder: "https://youtube.com/@you" },
  { key: "tiktok", label: "TikTok", placeholder: "https://tiktok.com/@you" },
  { key: "linkedin", label: "LinkedIn", placeholder: "https://linkedin.com/in/you" },
  { key: "github", label: "GitHub", placeholder: "https://github.com/you" },
  { key: "threads", label: "Threads", placeholder: "https://threads.net/@you" },
  { key: "bluesky", label: "Bluesky", placeholder: "https://bsky.app/profile/you.bsky.social" },
  { key: "email", label: "Email", placeholder: "you@example.com" },
];

/** Inline SVG inner markup (24x24) for each social platform, used in the export. */
export const SOCIAL_SVG_INNER: Record<SocialKey, string> = {
  x: '<path d="M18.9 2H22l-6.77 7.74L23.2 22h-6.24l-4.89-6.4L6.47 22H3.34l7.24-8.28L2.8 2h6.4l4.42 5.85L18.9 2zm-1.1 18.13h1.73L7.36 3.77H5.53l12.27 16.36z"/>',
  instagram:
    '<rect x="2.5" y="2.5" width="19" height="19" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.4" cy="6.6" r="1.3"/>',
  youtube:
    '<path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.5A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.88.5 9.38.5 9.38.5s7.5 0 9.38-.5a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81zM9.55 15.57V8.43L15.82 12l-6.27 3.57z"/>',
  tiktok:
    '<path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29-.06.58-.08.87-.06V9.01a6.33 6.33 0 0 0-1 .05A6.34 6.34 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.04-.1z"/>',
  linkedin:
    '<path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.55V9h3.57v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.55C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.72C24 .77 23.2 0 22.22 0z"/>',
  github:
    '<path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55v-2.15c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.72-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.7 5.38-5.26 1.28 1.01.54 2.12 0 1.53-.01 1.1-.01 2.5 0 .24.16.54.8.45A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/>',
  threads:
    '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8.8c2.4 0 4.2 1.5 4.2 3.7 0 2-1.4 3.5-3.3 3.5-1.6 0-2.9-1.2-2.9-2.8 0-1.7 1.3-3 3-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  bluesky:
    '<path d="M12 10.8C9.6 8.55 6.3 5.9 3.55 4.6 1.6 3.66.74 4.16.6 6.6c-.14 2.44.4 6 1.35 7.9 1.6 3.2 7.35 5.13 10.05 3.72 2.7 1.41 8.45-.52 10.05-3.72.95-1.9 1.49-5.46 1.35-7.9-.14-2.44-1-2.94-2.95-2-2.75 1.3-6.05 3.95-8.45 6.2zM12 20.6c-1.6-1.5-2.9-3.05-2.9-4.85 0-1.35 1.05-2.35 2.9-2.35s2.9 1 2.9 2.35c0 1.8-1.3 3.35-2.9 4.85z"/>',
  email:
    '<rect x="2.5" y="5" width="19" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 7.5 12 13l8.5-5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
};

let linkCounter = 0;

export function createBioLink(partial: Partial<BioLink> = {}): BioLink {
  linkCounter += 1;
  const uuid =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `link-${Date.now()}-${linkCounter}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    id: uuid,
    title: "",
    subtitle: "",
    url: "",
    enabled: true,
    featured: false,
    emoji: "",
    ...partial,
  };
}

export const DEFAULT_STATE: BioPageState = {
  displayName: "Alex Rivera",
  handle: "@alexrivera",
  bio: "Product designer and weekend photographer. I share notes on building calm, useful software.",
  badge: "Designer · Portland",
  avatarDataUrl: "",
  themeId: "minimal-light",
  backgroundColor: "#f7f7f4",
  cardColor: "#ffffff",
  textColor: "#141414",
  buttonRadius: "Rounded",
  buttonStyle: "Solid",
  viewport: "mobile",
  links: [
    {
      id: "link-website",
      title: "My website",
      subtitle: "Portfolio, writing, and talks",
      url: "https://example.com",
      enabled: true,
      featured: true,
      emoji: "",
    },
    {
      id: "link-video",
      title: "Latest video",
      subtitle: "Watch the new studio tour",
      url: "https://youtube.com/@example",
      enabled: true,
      featured: false,
      emoji: "",
    },
    {
      id: "link-email",
      title: "Book a call",
      subtitle: "Say hello — I reply within a day",
      url: "mailto:hello@example.com",
      enabled: true,
      featured: false,
      emoji: "",
    },
  ],
  socials: SOCIAL_PLATFORM_DEFS.map((def) => ({
    key: def.key,
    enabled: false,
    url: "",
  })),
};

/* ------------------------------------------------------------------ */
/* Escaping and URL sanitization                                       */
/* ------------------------------------------------------------------ */

/** Escape a string for safe interpolation into HTML text or attributes. */
export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const ALLOWED_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

/**
 * Validate and normalize a user-supplied href.
 *
 * Only `http:`, `https:`, and `mailto:` are allowed. Bare domains such
 * as `example.com` or `example.com/path` are normalized to `https://…`,
 * a bare email address becomes `mailto:…`, and protocol-relative
 * `//example.com` becomes `https://example.com`. Anything else —
 * `javascript:`, `vbscript:`, `data:`, `blob:`, whitespace/control
 * smuggling, relative paths, or non-domain text — returns `null`.
 */
export function sanitizeHref(url: string): string | null {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  // Reject embedded whitespace/control characters anywhere (smuggled schemes).
  const hasWhitespaceOrControl = [...trimmed].some((ch) => {
    const code = ch.charCodeAt(0);
    return /\s/.test(ch) || code < 32 || code === 127;
  });
  if (hasWhitespaceOrControl) return null;

  const schemeMatch = /^([a-z][a-z0-9+.-]*):/i.exec(trimmed);
  if (schemeMatch) {
    const scheme = `${schemeMatch[1]!.toLowerCase()}:`;
    if (!ALLOWED_PROTOCOLS.has(scheme)) return null;
    try {
      const parsed = new URL(trimmed);
      if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) return null;
      if (scheme === "mailto:" && !parsed.pathname) return null;
      if (scheme !== "mailto:" && !parsed.hostname) return null;
      return parsed.href;
    } catch {
      return null;
    }
  }

  if (trimmed.startsWith("//")) {
    try {
      const parsed = new URL(`https:${trimmed}`);
      return parsed.hostname ? parsed.href : null;
    } catch {
      return null;
    }
  }

  // Bare email address -> mailto:
  if (/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(trimmed)) {
    return `mailto:${trimmed}`;
  }

  // Bare domain (optionally with path/query/hash) -> https://…
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(trimmed) || /^localhost(:\d+)?([/?#].*)?$/i.test(trimmed)) {
    try {
      const parsed = new URL(`https://${trimmed}`);
      return parsed.hostname ? parsed.href : null;
    } catch {
      return null;
    }
  }

  return null;
}

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

/** Return `value` only when it is a safe hex color, else the fallback. */
export function safeColor(value: unknown, fallback: string): string {
  return typeof value === "string" && HEX_COLOR_RE.test(value.trim())
    ? value.trim()
    : fallback;
}

export interface ResolvedBioColors {
  backgroundColor: string;
  cardColor: string;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  borderColor: string;
}

/** Resolve theme + custom overrides into CSS-safe colors. */
export function resolveBioColors(state: BioPageState): ResolvedBioColors {
  const theme = getBioTheme(typeof state.themeId === "string" ? state.themeId : "");
  return {
    backgroundColor: safeColor(state.backgroundColor, theme.backgroundColor),
    cardColor: safeColor(state.cardColor, theme.cardColor),
    textColor: safeColor(state.textColor, theme.textColor),
    mutedColor: theme.mutedColor,
    accentColor: theme.accentColor,
    borderColor: theme.borderColor,
  };
}

/**
 * Return the avatar src when it is safe to embed: an `data:image/…`
 * URL or an http(s) URL. Everything else (including `data:text/html`
 * and `javascript:`) returns `""`.
 */
export function resolveAvatarSrc(state: BioPageState): string {
  const raw = typeof state.avatarDataUrl === "string" ? state.avatarDataUrl.trim() : "";
  if (!raw) return "";
  if (/^data:image\/(?:png|jpe?g|gif|webp|avif|svg\+xml)[;,]/i.test(raw)) return raw;
  if (/^data:image\/[a-z0-9.+-]+[;,]/i.test(raw)) return raw;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") return parsed.href;
  } catch {
    return "";
  }
  return "";
}

/** Normalize a handle for display: trimmed, with a single leading `@`. */
export function formatHandle(handle: string): string {
  const trimmed = handle.trim().replace(/^@+/, "");
  return trimmed ? `@${trimmed}` : "";
}

/** Exact UTF-8 byte length of a string (0 for empty input). */
export function estimateByteSize(str: string): number {
  return new TextEncoder().encode(str).length;
}

/* ------------------------------------------------------------------ */
/* Standalone HTML generation                                          */
/* ------------------------------------------------------------------ */

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function resolveRadius(state: BioPageState): string {
  const radius = text(state.buttonRadius);
  return radius in BIO_BUTTON_RADII
    ? BIO_BUTTON_RADII[radius as ButtonRadius]
    : BIO_BUTTON_RADII.Rounded;
}

function resolveButtonStyle(state: BioPageState): ButtonStyle {
  const style = text(state.buttonStyle);
  return style === "Outline" || style === "Soft Shadow" ? style : "Solid";
}

interface RenderableLink {
  title: string;
  subtitle: string;
  href: string;
  featured: boolean;
  emoji: string;
  external: boolean;
}

function renderableLinks(state: BioPageState): RenderableLink[] {
  const links = Array.isArray(state.links) ? state.links : [];
  const out: RenderableLink[] = [];
  for (const link of links) {
    if (!link || typeof link !== "object" || link.enabled !== true) continue;
    const url = text(link.url);
    const href = sanitizeHref(url);
    if (!href) continue;
    const fallbackTitle = href;
    out.push({
      title: text(link.title).trim() ? text(link.title) : fallbackTitle,
      subtitle: text(link.subtitle),
      href,
      featured: link.featured === true,
      emoji: text(link.emoji),
      external: href.startsWith("http://") || href.startsWith("https://"),
    });
  }
  return out;
}

interface RenderableSocial {
  key: SocialKey;
  label: string;
  href: string;
  external: boolean;
}

function renderableSocials(state: BioPageState): RenderableSocial[] {
  const socials = Array.isArray(state.socials) ? state.socials : [];
  const out: RenderableSocial[] = [];
  for (const def of SOCIAL_PLATFORM_DEFS) {
    const entry = socials.find(
      (social) => social && typeof social === "object" && social.key === def.key,
    );
    if (!entry || entry.enabled !== true) continue;
    const href = sanitizeHref(text(entry.url));
    if (!href) continue;
    out.push({
      key: def.key,
      label: def.label,
      href,
      external: href.startsWith("http://") || href.startsWith("https://"),
    });
  }
  return out;
}

function linkAttrs(link: { href: string; external: boolean }): string {
  const href = escapeHtml(link.href);
  return link.external
    ? `href="${href}" target="_blank" rel="noopener noreferrer"`
    : `href="${href}"`;
}

/**
 * Produce a complete, self-contained `index.html` for the bio page:
 * inline CSS, inline SVG social icons, Open Graph meta tags, escaped
 * content everywhere, safe links only, and only enabled valid links.
 * Zero external dependencies — no scripts, no webfonts, no requests.
 */
export function generateStandaloneBioHtml(state: BioPageState): string {
  const colors = resolveBioColors(state);
  const radius = resolveRadius(state);
  const buttonStyle = resolveButtonStyle(state);

  const name = text(state.displayName).trim();
  const handle = formatHandle(text(state.handle));
  const bio = text(state.bio).trim();
  const badge = text(state.badge).trim();
  const avatarSrc = resolveAvatarSrc(state);
  const titleText = name || handle || "Link in Bio";
  const description = bio || badge || titleText;

  const links = renderableLinks(state);
  const socials = renderableSocials(state);

  const buttonBackground =
    buttonStyle === "Outline" ? "transparent" : colors.cardColor;
  const buttonShadow = buttonStyle === "Soft Shadow" ? "0 10px 24px rgb(0 0 0 / 0.14)" : "none";
  const buttonBorder =
    buttonStyle === "Outline"
      ? `1.5px solid ${colors.accentColor}`
      : `1px solid ${colors.borderColor}`;

  const css = [
    ":root{color-scheme:light dark}",
    "*{box-sizing:border-box}",
    "html,body{margin:0;padding:0}",
    `body{background:${colors.backgroundColor};color:${colors.textColor};font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;line-height:1.5;-webkit-font-smoothing:antialiased}`,
    ".page{max-width:560px;margin:0 auto;padding:48px 20px 32px;text-align:center}",
    ".avatar{width:96px;height:96px;border-radius:50%;object-fit:cover;display:block;margin:0 auto 16px;border:1px solid var(--border)}",
    ".avatar-fallback{width:96px;height:96px;border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto 16px;font-size:32px;font-weight:700}",
    "h1{font-size:24px;line-height:1.2;margin:0 0 4px;font-weight:700}",
    ".handle{margin:0;color:var(--muted);font-size:15px}",
    ".badge{display:inline-block;margin-top:10px;padding:3px 12px;border:1px solid var(--border);border-radius:999px;font-size:13px;color:var(--muted)}",
    ".bio{margin:14px auto 0;max-width:420px;font-size:15px;white-space:pre-wrap}",
    ".socials{list-style:none;display:flex;flex-wrap:wrap;gap:10px;justify-content:center;padding:0;margin:22px 0 0}",
    `.socials a{display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:50%;border:1px solid ${colors.borderColor};background:${colors.cardColor};color:${colors.textColor};text-decoration:none}`,
    ".socials a:hover{opacity:.8}",
    ".socials svg{width:19px;height:19px;display:block}",
    ".links{list-style:none;display:flex;flex-direction:column;gap:12px;padding:0;margin:26px 0 0;text-align:left}",
    `.links a{display:flex;flex-direction:column;gap:2px;padding:14px 18px;border-radius:${radius};background:${buttonBackground};color:${colors.textColor};border:${buttonBorder};box-shadow:${buttonShadow};text-decoration:none;transition:transform .15s ease,opacity .15s ease}`,
    ".links a:hover{transform:translateY(-1px);opacity:.94}",
    ".links a:focus-visible{outline:3px solid var(--accent);outline-offset:2px}",
    ".link-title{font-weight:600;font-size:16px}",
    ".link-sub{font-size:13px;color:var(--muted)}",
    ".links li.featured a{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}",
    ".featured-tag{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--accent)}",
    ".foot{margin-top:30px;font-size:12px;color:var(--muted)}",
    ".empty{margin-top:26px;padding:18px;border:1px dashed var(--border);border-radius:14px;color:var(--muted);font-size:14px}",
    "@media (prefers-reduced-motion:reduce){*{transition:none!important}}",
    `:root{--muted:${colors.mutedColor};--accent:${colors.accentColor};--border:${colors.borderColor}}`,
  ].join("\n");

  const initials = name
    ? name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("")
    : "?";

  const avatarHtml = avatarSrc
    ? `<img class="avatar" src="${escapeHtml(avatarSrc)}" alt="${escapeHtml(name ? `${name} avatar` : "Profile avatar")}" width="96" height="96">`
    : `<div class="avatar-fallback" aria-hidden="true" style="background:${colors.accentColor};color:${colors.backgroundColor}">${escapeHtml(initials)}</div>`;

  const headerParts = [
    avatarHtml,
    `<h1>${escapeHtml(name || titleText)}</h1>`,
  ];
  if (handle) headerParts.push(`<p class="handle">${escapeHtml(handle)}</p>`);
  if (badge) headerParts.push(`<span class="badge">${escapeHtml(badge)}</span>`);
  if (bio) headerParts.push(`<p class="bio">${escapeHtml(bio)}</p>`);

  const socialsHtml =
    socials.length > 0
      ? `<nav aria-label="Social links"><ul class="socials">${socials
          .map(
            (social) =>
              `<li><a ${linkAttrs(social)} aria-label="${escapeHtml(social.label)}"><svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" focusable="false">${SOCIAL_SVG_INNER[social.key]}</svg></a></li>`,
          )
          .join("")}</ul></nav>`
      : "";

  const linksHtml =
    links.length > 0
      ? `<ul class="links">${links
          .map((link) => {
            const emojiHtml = link.emoji.trim()
              ? `<span aria-hidden="true">${escapeHtml(link.emoji)}</span> `
              : "";
            const featuredHtml = link.featured ? `<span class="featured-tag">Featured</span>` : "";
            const subtitleHtml = link.subtitle.trim()
              ? `<span class="link-sub">${escapeHtml(link.subtitle)}</span>`
              : "";
            return `<li${link.featured ? ' class="featured"' : ""}><a ${linkAttrs(link)}>${emojiHtml}<span class="link-title">${escapeHtml(link.title)}</span> ${featuredHtml}${subtitleHtml}</a></li>`;
          })
          .join("")}</ul>`
      : `<p class="empty">No links yet. Add an enabled link with a valid URL to publish it here.</p>`;

  const ogImage =
    avatarSrc.startsWith("http://") || avatarSrc.startsWith("https://")
      ? `<meta property="og:image" content="${escapeHtml(avatarSrc)}">\n`
      : "";

  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(titleText)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}">`,
    `<meta property="og:title" content="${escapeHtml(titleText)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    '<meta property="og:type" content="website">',
    ogImage.trimEnd(),
    "<style>",
    css,
    "</style>",
    "</head>",
    "<body>",
    '<main class="page">',
    "<header>",
    headerParts.join("\n"),
    "</header>",
    socialsHtml,
    `<nav aria-label="Links">${linksHtml}</nav>`,
    '<footer class="foot"><p>Single-file HTML — no database, host it anywhere.</p></footer>',
    "</main>",
    "</body>",
    "</html>",
    "",
  ]
    .filter((line) => line.length > 0)
    .join("\n");
}
