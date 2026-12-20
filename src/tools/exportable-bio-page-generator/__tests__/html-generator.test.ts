import { describe, expect, it } from "vitest";
import {
  BIO_PAGE_THEMES,
  DEFAULT_STATE,
  SOCIAL_PLATFORM_DEFS,
  createBioLink,
  escapeHtml,
  estimateByteSize,
  formatHandle,
  generateStandaloneBioHtml,
  resolveAvatarSrc,
  safeColor,
  sanitizeHref,
  type BioLink,
  type BioPageState,
  type BioSocial,
  type SocialKey,
} from "../html-generator";

function socialsWith(
  overrides: Partial<Record<SocialKey, { enabled: boolean; url: string }>>,
): BioSocial[] {
  return SOCIAL_PLATFORM_DEFS.map((def) => ({
    key: def.key,
    enabled: overrides[def.key]?.enabled ?? false,
    url: overrides[def.key]?.url ?? "",
  }));
}

function makeState(overrides: Partial<BioPageState> = {}): BioPageState {
  return {
    ...DEFAULT_STATE,
    displayName: "Ada Lovelace",
    handle: "@ada",
    bio: "Mathematician and writer.",
    badge: "London",
    avatarDataUrl: "",
    links: [],
    socials: socialsWith({}),
    ...overrides,
  };
}

function link(overrides: Partial<BioLink>): BioLink {
  return {
    id: "test-link",
    title: "Test link",
    subtitle: "",
    url: "https://example.com",
    enabled: true,
    featured: false,
    emoji: "",
    ...overrides,
  };
}

describe("escapeHtml", () => {
  it("escapes script tags and double quotes", () => {
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;",
    );
  });

  it("escapes ampersands and single quotes", () => {
    expect(escapeHtml("Tom & Jerry's \"show\"")).toBe(
      "Tom &amp; Jerry&#39;s &quot;show&quot;",
    );
  });

  it("escapes angle brackets in text", () => {
    expect(escapeHtml("a < b > c")).toBe("a &lt; b &gt; c");
  });

  it("leaves plain text and empty strings unchanged", () => {
    expect(escapeHtml("plain text")).toBe("plain text");
    expect(escapeHtml("")).toBe("");
  });
});

describe("sanitizeHref", () => {
  it("rejects javascript: URLs in any casing or padding", () => {
    expect(sanitizeHref("javascript:alert(1)")).toBeNull();
    expect(sanitizeHref("JaVaScRiPt:alert(1)")).toBeNull();
    expect(sanitizeHref("  javascript:alert(1)  ")).toBeNull();
    expect(sanitizeHref("java\tscript:alert(1)")).toBeNull();
  });

  it("rejects data:, vbscript:, blob:, file:, and ftp: URLs", () => {
    expect(sanitizeHref("data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==")).toBeNull();
    expect(sanitizeHref("vbscript:msgbox(1)")).toBeNull();
    expect(sanitizeHref("blob:https://example.com/550e8400-e29b-41d4-a716-446655440000")).toBeNull();
    expect(sanitizeHref("file:///etc/passwd")).toBeNull();
    expect(sanitizeHref("ftp://example.com/file.txt")).toBeNull();
  });

  it("allows http: and https: URLs and normalizes them", () => {
    expect(sanitizeHref("https://example.com")).toBe("https://example.com/");
    expect(sanitizeHref("http://example.com/path?a=1&b=2")).toBe(
      "http://example.com/path?a=1&b=2",
    );
    expect(sanitizeHref("HTTPS://Example.COM/Path")).toBe("https://example.com/Path");
  });

  it("allows mailto: URLs", () => {
    expect(sanitizeHref("mailto:hello@example.com")).toBe("mailto:hello@example.com");
    expect(sanitizeHref("mailto:hello@example.com?subject=Hi%20there")).toBe(
      "mailto:hello@example.com?subject=Hi%20there",
    );
  });

  it("normalizes bare domains to https:// URLs", () => {
    expect(sanitizeHref("example.com")).toBe("https://example.com/");
    expect(sanitizeHref("example.com/about")).toBe("https://example.com/about");
    expect(sanitizeHref("www.example.com/path?q=1")).toBe(
      "https://www.example.com/path?q=1",
    );
    expect(sanitizeHref("//example.com/x")).toBe("https://example.com/x");
  });

  it("normalizes a bare email address to mailto:", () => {
    expect(sanitizeHref("hello@example.com")).toBe("mailto:hello@example.com");
  });

  it("rejects empty, relative, and non-domain input", () => {
    expect(sanitizeHref("")).toBeNull();
    expect(sanitizeHref("   ")).toBeNull();
    expect(sanitizeHref("/about")).toBeNull();
    expect(sanitizeHref("#top")).toBeNull();
    expect(sanitizeHref("justaword")).toBeNull();
    expect(sanitizeHref("not a url")).toBeNull();
    expect(sanitizeHref("https://")).toBeNull();
  });
});

describe("formatHandle / safeColor / resolveAvatarSrc", () => {
  it("normalizes handles to a single leading @", () => {
    expect(formatHandle("ada")).toBe("@ada");
    expect(formatHandle("@@ada")).toBe("@ada");
    expect(formatHandle("  @ada  ")).toBe("@ada");
    expect(formatHandle("")).toBe("");
  });

  it("accepts hex colors and falls back otherwise", () => {
    expect(safeColor("#0af", "#000000")).toBe("#0af");
    expect(safeColor("#00aaff", "#000000")).toBe("#00aaff");
    expect(safeColor("red", "#000000")).toBe("#000000");
    expect(safeColor("#fff}</style><script>alert(1)</script>", "#000000")).toBe("#000000");
  });

  it("embeds only image data URLs and http(s) avatars", () => {
    const png = "data:image/png;base64,iVBORw0KGgo=";
    expect(resolveAvatarSrc(makeState({ avatarDataUrl: png }))).toBe(png);
    expect(resolveAvatarSrc(makeState({ avatarDataUrl: "https://example.com/me.jpg" }))).toBe(
      "https://example.com/me.jpg",
    );
    expect(resolveAvatarSrc(makeState({ avatarDataUrl: "data:text/html,<script>x</script>" }))).toBe("");
    expect(resolveAvatarSrc(makeState({ avatarDataUrl: "javascript:alert(1)" }))).toBe("");
    expect(resolveAvatarSrc(makeState({ avatarDataUrl: "" }))).toBe("");
  });
});

describe("generateStandaloneBioHtml structure", () => {
  it("produces a complete single-file document with meta and OG tags", () => {
    const html = generateStandaloneBioHtml(makeState());
    expect(html.startsWith("<!doctype html>")).toBe(true);
    expect(html).toContain('<meta charset="utf-8">');
    expect(html).toContain('<meta name="viewport" content="width=device-width, initial-scale=1">');
    expect(html).toContain('<meta property="og:title" content="Ada Lovelace">');
    expect(html).toContain(
      '<meta property="og:description" content="Mathematician and writer.">',
    );
    expect(html).toContain('<meta property="og:type" content="website">');
    expect(html).toContain("<title>Ada Lovelace</title>");
    expect(html).toContain("<style>");
    expect(html).toContain("<main");
    expect(html).toContain("</html>");
  });

  it("has zero external dependencies (no scripts, no stylesheet links)", () => {
    const html = generateStandaloneBioHtml(makeState());
    expect(html).not.toContain("<script");
    expect(html).not.toContain("<link");
    expect(html).not.toContain("fonts.googleapis.com");
  });

  it("renders profile fields with a normalized handle", () => {
    const html = generateStandaloneBioHtml(makeState({ handle: "ada" }));
    expect(html).toContain("<h1>Ada Lovelace</h1>");
    expect(html).toContain("@ada");
    expect(html).toContain("London");
    expect(html).toContain("Mathematician and writer.");
  });
});

describe("generateStandaloneBioHtml escaping", () => {
  it("escapes a script payload in the display name", () => {
    const html = generateStandaloneBioHtml(
      makeState({ displayName: "<script>alert(1)</script>" }),
    );
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).not.toContain("<script>alert");
    expect(html).not.toContain("<script");
  });

  it("escapes ampersands and quotes in the bio everywhere it appears", () => {
    const html = generateStandaloneBioHtml(
      makeState({ bio: 'Fish & "chips" <tasty>' }),
    );
    expect(html).toContain("Fish &amp; &quot;chips&quot; &lt;tasty&gt;");
    expect(html).not.toContain('Fish & "chips"');
  });

  it("escapes link titles, subtitles, and emoji prefixes", () => {
    const html = generateStandaloneBioHtml(
      makeState({
        links: [
          link({
            title: "<img src=x onerror=alert(1)>",
            subtitle: "<b>hi</b> & bye",
            emoji: "<svg onload=alert(1)>",
          }),
        ],
      }),
    );
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(html).toContain("&lt;b&gt;hi&lt;/b&gt; &amp; bye");
    expect(html).toContain("&lt;svg onload=alert(1)&gt;");
    expect(html).not.toContain("<img src=x");
  });

  it("neutralizes CSS injection through a custom color value", () => {
    const html = generateStandaloneBioHtml(
      makeState({
        backgroundColor: "red}</style><script>alert(1)</script>",
      }),
    );
    expect(html).not.toContain("<script");
    expect(html).not.toContain("red}</style>");
    // Falls back to the Minimal Light preset background.
    expect(html).toContain("background:#f7f7f4");
  });
});

describe("generateStandaloneBioHtml links", () => {
  it("omits disabled links from the export", () => {
    const html = generateStandaloneBioHtml(
      makeState({
        links: [
          link({ id: "a", title: "VisibleLink", url: "https://example.com" }),
          link({
            id: "b",
            title: "DisabledLink",
            url: "https://example.com/secret",
            enabled: false,
          }),
        ],
      }),
    );
    expect(html).toContain("VisibleLink");
    expect(html).not.toContain("DisabledLink");
    expect(html).not.toContain("https://example.com/secret");
  });

  it("omits links with unsafe URLs entirely", () => {
    const html = generateStandaloneBioHtml(
      makeState({
        links: [
          link({ id: "a", title: "EvilLink", url: "javascript:alert(1)" }),
          link({ id: "b", title: "DataLink", url: "data:text/html,<script>x</script>" }),
        ],
      }),
    );
    expect(html).not.toContain("EvilLink");
    expect(html).not.toContain("DataLink");
    expect(html).not.toContain("javascript:");
    expect(html).toContain("No links yet");
  });

  it("normalizes bare domains and keeps mailto: links", () => {
    const html = generateStandaloneBioHtml(
      makeState({
        links: [
          link({ id: "a", title: "About", url: "example.com/about" }),
          link({ id: "b", title: "Email me", url: "mailto:hello@example.com" }),
        ],
      }),
    );
    expect(html).toContain('href="https://example.com/about"');
    expect(html).toContain('href="mailto:hello@example.com"');
  });

  it("opens external links safely in a new tab", () => {
    const html = generateStandaloneBioHtml(
      makeState({ links: [link({ title: "Site" })] }),
    );
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("marks featured links and renders subtitles", () => {
    const html = generateStandaloneBioHtml(
      makeState({
        links: [
          link({
            title: "Main project",
            subtitle: "Start here",
            featured: true,
            emoji: "🚀",
          }),
        ],
      }),
    );
    expect(html).toContain('class="featured"');
    expect(html).toContain("Featured");
    expect(html).toContain("Start here");
    expect(html).toContain("🚀");
  });

  it("falls back to the normalized URL when a link title is empty", () => {
    const html = generateStandaloneBioHtml(
      makeState({ links: [link({ title: "", url: "https://example.com" })] }),
    );
    expect(html).toContain(">https://example.com/</span>");
  });
});

describe("generateStandaloneBioHtml socials, avatar, and theme", () => {
  it("renders enabled socials as inline SVG icons with labels", () => {
    const html = generateStandaloneBioHtml(
      makeState({
        socials: socialsWith({
          github: { enabled: true, url: "https://github.com/octocat" },
          x: { enabled: false, url: "https://x.com/nope" },
          email: { enabled: true, url: "hello@example.com" },
        }),
      }),
    );
    expect(html).toContain('href="https://github.com/octocat"');
    expect(html).toContain('aria-label="GitHub"');
    expect(html).toContain("<svg");
    expect(html).toContain('href="mailto:hello@example.com"');
    expect(html).not.toContain("https://x.com/nope");
  });

  it("embeds an uploaded avatar data URL in the page", () => {
    const dataUrl = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==";
    const html = generateStandaloneBioHtml(makeState({ avatarDataUrl: dataUrl }));
    expect(html).toContain(`src="${dataUrl}"`);
    expect(html).toContain('alt="Ada Lovelace avatar"');
  });

  it("falls back to initials and never embeds an unsafe avatar", () => {
    const html = generateStandaloneBioHtml(
      makeState({ avatarDataUrl: "javascript:alert(1)" }),
    );
    expect(html).not.toContain("javascript:");
    expect(html).toContain('class="avatar-fallback"');
    expect(html).toContain(">AL<");
  });

  it("applies button radius and style choices to the CSS", () => {
    const pill = generateStandaloneBioHtml(makeState({ buttonRadius: "Pill" }));
    expect(pill).toContain("border-radius:999px");
    const sharp = generateStandaloneBioHtml(makeState({ buttonRadius: "Sharp" }));
    expect(sharp).toContain("border-radius:6px");
    const outline = generateStandaloneBioHtml(
      makeState({ buttonStyle: "Outline" }),
    );
    expect(outline).toContain("background:transparent");
    const shadowed = generateStandaloneBioHtml(
      makeState({ buttonStyle: "Soft Shadow" }),
    );
    expect(shadowed).toContain("box-shadow:0 10px 24px rgb(0 0 0 / 0.14)");
  });

  it("uses custom colors when they are valid hex values", () => {
    const html = generateStandaloneBioHtml(makeState({ backgroundColor: "#123abc" }));
    expect(html).toContain("background:#123abc");
  });
});

describe("estimateByteSize", () => {
  it("counts exact UTF-8 bytes", () => {
    expect(estimateByteSize("")).toBe(0);
    expect(estimateByteSize("abc")).toBe(3);
    expect(estimateByteSize("é")).toBe(2);
    expect(estimateByteSize("🚀")).toBe(4);
    expect(estimateByteSize("é🚀")).toBe(6);
  });

  it("matches the generated document size", () => {
    const html = generateStandaloneBioHtml(makeState());
    expect(estimateByteSize(html)).toBe(new TextEncoder().encode(html).length);
    expect(estimateByteSize(html)).toBeGreaterThan(1000);
  });
});

describe("themes and defaults", () => {
  it("ships the five named presets in order", () => {
    expect(BIO_PAGE_THEMES.map((theme) => theme.label)).toEqual([
      "Minimal Light",
      "Midnight Ink",
      "Warm Editorial",
      "Ocean Glass",
      "Forest Studio",
    ]);
    expect(BIO_PAGE_THEMES.map((theme) => theme.id)).toEqual([
      "minimal-light",
      "midnight-ink",
      "warm-editorial",
      "ocean-glass",
      "forest-studio",
    ]);
  });

  it("defaults to an enabled sample link set and nine disabled socials", () => {
    expect(DEFAULT_STATE.themeId).toBe("minimal-light");
    expect(DEFAULT_STATE.links).toHaveLength(3);
    expect(DEFAULT_STATE.links.every((entry) => entry.enabled)).toBe(true);
    expect(DEFAULT_STATE.socials).toHaveLength(9);
    expect(DEFAULT_STATE.socials.every((entry) => !entry.enabled)).toBe(true);
    expect(SOCIAL_PLATFORM_DEFS.map((def) => def.key)).toEqual([
      "x",
      "instagram",
      "youtube",
      "tiktok",
      "linkedin",
      "github",
      "threads",
      "bluesky",
      "email",
    ]);
  });

  it("createBioLink produces unique enabled blank links", () => {
    const first = createBioLink();
    const second = createBioLink({ title: "Second" });
    expect(first.enabled).toBe(true);
    expect(first.title).toBe("");
    expect(second.title).toBe("Second");
    expect(first.id).not.toBe(second.id);
  });
});
