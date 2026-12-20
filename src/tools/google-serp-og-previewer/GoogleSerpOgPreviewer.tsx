import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Copy, Globe, Moon, Star, Sun } from "lucide-react";
import { ImageDropzone } from "@/components/shared/ImageDropzone";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useBrandProfile } from "@/lib/brand-context";
import { platformSpecs } from "@/data/platform-specs";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  escapeHtmlAttribute,
  escapeHtmlText,
  estimateTextPixelWidth,
  formatSerpBreadcrumb,
  splitHighlightedKeywords,
  truncateByPixelWidth,
} from "./helpers";

type DeviceView = "combined" | "desktop" | "mobile";
type SerpTheme = "light" | "dark";

type SerpOgState = {
  siteName: string;
  url: string;
  title: string;
  description: string;
  faviconDataUrl: string;
  showDate: boolean;
  publishDate: string;
  showRating: boolean;
  rating: string;
  ratingCount: string;
  showSitelinks: boolean;
  sitelinksText: string;
  searchQuery: string;
  syncOg: boolean;
  ogTitle: string;
  ogDescription: string;
  ogImageDataUrl: string;
  deviceView: DeviceView;
  theme: SerpTheme;
};

const DEFAULT_STATE: SerpOgState = {
  siteName: "Example Blog",
  url: "https://example.com/blog/social-previewers",
  title: "Best Social Media Preview Tools for Marketers",
  description:
    "Use this free social previewer to check how your posts and links will look on every platform before you publish. Pixel-perfect mockups, no sign-up.",
  faviconDataUrl: "",
  showDate: true,
  publishDate: "2026-12-21",
  showRating: true,
  rating: "4.8",
  ratingCount: "142",
  showSitelinks: true,
  sitelinksText:
    "Free Previewer | Test posts on every platform\nNo sign-up needed | 100% client-side, your content stays local",
  searchQuery: "social previewer",
  syncOg: true,
  ogTitle: "",
  ogDescription: "",
  ogImageDataUrl: "",
  deviceView: "combined",
  theme: "light",
};

const TITLE_MAX_CHARS = platformSpecs.googleSerp.title.maxCharacters;
const TITLE_MAX_PX = platformSpecs.googleSerp.title.maxWidthPx;
const DESC_MAX_CHARS = platformSpecs.googleSerp.description.maxCharacters;
const DESC_DESKTOP_MAX_PX = platformSpecs.googleSerp.description.maxWidthPx;
const DESC_MOBILE_MAX_PX = 680;
const OG_IMAGE_WIDTH = platformSpecs.og.image.width;
const OG_IMAGE_HEIGHT = platformSpecs.og.image.height;

const DESKTOP_TITLE_FONT_PX = 20;
const MOBILE_TITLE_FONT_PX = 18;
const DESC_FONT_PX = 14;

interface SerpTokens {
  surface: string;
  siteName: string;
  breadcrumb: string;
  title: string;
  description: string;
  badgeBg: string;
  badgeText: string;
  subdued: string;
  border: string;
}

const LIGHT_TOKENS: SerpTokens = {
  surface: "#ffffff",
  siteName: "#202124",
  breadcrumb: "#006621",
  title: "#1a0dab",
  description: "#4d5156",
  badgeBg: "#f1f3f4",
  badgeText: "#5f6368",
  subdued: "#70757a",
  border: "#dadce0",
};

const DARK_TOKENS: SerpTokens = {
  surface: "#202124",
  siteName: "#dadada",
  breadcrumb: "#bdc1c6",
  title: "#8ab4f8",
  description: "#bdc1c6",
  badgeBg: "#303134",
  badgeText: "#9aa0a6",
  subdued: "#9aa0a6",
  border: "#3c4043",
};

interface Sitelink {
  title: string;
  description: string;
}

function parseSitelinks(text: string): Sitelink[] {
  return text
    .split("\n")
    .map((line) => {
      const separator = line.indexOf("|");
      if (separator === -1) {
        return { title: line.trim(), description: "" };
      }
      return {
        title: line.slice(0, separator).trim(),
        description: line.slice(separator + 1).trim(),
      };
    })
    .filter((link) => link.title.length > 0)
    .slice(0, 4);
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/** Format a `yyyy-mm-dd` date input value as `Dec 21, 2026 — `. */
function formatPublishDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) {
    return value.trim().length > 0 ? `${value.trim()} \u2014 ` : "";
  }
  const month = MONTHS[Number(match[2]) - 1] ?? "";
  const day = Number(match[3]);
  if (!month || Number.isNaN(day)) return `${value.trim()} \u2014 `;
  return `${month} ${day}, ${match[1]} \u2014 `;
}

function MeterBar({
  label,
  px,
  maxPx,
  chars,
  maxChars,
}: {
  label: string;
  px: number;
  maxPx: number;
  chars: number;
  maxChars: number;
}) {
  const percent = Math.max(
    maxPx > 0 ? (px / maxPx) * 100 : 0,
    maxChars > 0 ? (chars / maxChars) * 100 : 0,
  );
  const over = px > maxPx || chars > maxChars;
  const clamped = Math.min(100, Math.round(percent));
  return (
    <div className="w-full">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-muted-foreground">{label}</span>
        <span
          className={cn(
            "tabular-nums",
            over ? "font-semibold text-destructive" : "text-muted-foreground",
          )}
        >
          {px}px / {maxPx}px · {chars} / {maxChars} chars
          {over ? " · over" : ""}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={maxPx}
        aria-valuenow={Math.min(px, maxPx)}
        aria-valuetext={`${px} of ${maxPx} pixels, ${chars} of ${maxChars} characters${over ? ", over limit" : ""}`}
        className="mt-1 h-2 overflow-hidden rounded-full bg-secondary"
      >
        <div
          className={cn(
            "h-full rounded-full transition-all",
            over ? "bg-destructive" : percent >= 80 ? "bg-amber-500" : "bg-emerald-500",
          )}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

function FaviconBadge({
  faviconDataUrl,
  siteName,
  tokens,
}: {
  faviconDataUrl: string;
  siteName: string;
  tokens: SerpTokens;
}) {
  const initial = siteName.trim().charAt(0).toUpperCase() || "G";
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full"
      style={{
        width: 26,
        height: 26,
        backgroundColor: tokens.badgeBg,
        color: tokens.badgeText,
      }}
    >
      {faviconDataUrl ? (
        <img
          src={faviconDataUrl}
          alt=""
          style={{ width: 18, height: 18, objectFit: "contain" }}
        />
      ) : (
        <span className="text-xs font-semibold">{initial}</span>
      )}
    </span>
  );
}

interface SerpSnippetProps {
  variant: "desktop" | "mobile";
  tokens: SerpTokens;
  siteName: string;
  breadcrumbText: string;
  faviconDataUrl: string;
  titleDisplay: string;
  titleFontPx: number;
  datePrefix: string;
  descriptionDisplay: string;
  searchQuery: string;
  showRating: boolean;
  ratingLabel: string;
  ratingValue: number;
  ratingCountLabel: string;
  sitelinks: Sitelink[];
}

function SerpSnippet({
  variant,
  tokens,
  siteName,
  breadcrumbText,
  faviconDataUrl,
  titleDisplay,
  titleFontPx,
  datePrefix,
  descriptionDisplay,
  searchQuery,
  showRating,
  ratingLabel,
  ratingValue,
  ratingCountLabel,
  sitelinks,
}: SerpSnippetProps) {
  const isDesktop = variant === "desktop";
  const segments = splitHighlightedKeywords(descriptionDisplay, searchQuery);
  const fullStars = Math.round(Math.min(5, Math.max(0, ratingValue)));
  return (
    <div
      className="text-left shadow-sm"
      style={{
        width: isDesktop ? 640 : 375,
        maxWidth: "100%",
        backgroundColor: tokens.surface,
        borderRadius: isDesktop ? 8 : 16,
        border: `1px solid ${tokens.border}`,
        padding: isDesktop ? "18px 20px" : "16px",
        fontFamily: "'Roboto', Arial, sans-serif",
      }}
    >
      <div className="flex items-center gap-3">
        <FaviconBadge
          faviconDataUrl={faviconDataUrl}
          siteName={siteName}
          tokens={tokens}
        />
        <div className="min-w-0 leading-tight">
          <p
            className="truncate text-sm"
            style={{ color: tokens.siteName }}
          >
            {siteName || "Example Site"}
          </p>
          <p
            className="truncate text-xs"
            style={{ color: tokens.breadcrumb }}
          >
            {breadcrumbText}
          </p>
        </div>
        {isDesktop ? (
          <span
            aria-hidden="true"
            className="ml-auto shrink-0 text-lg leading-none"
            style={{ color: tokens.subdued }}
          >
            {"\u22EE"}
          </span>
        ) : null}
      </div>

      <p
        className="mt-2 cursor-pointer truncate hover:underline"
        style={{
          color: tokens.title,
          fontSize: titleFontPx,
          lineHeight: 1.3,
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          overflow: "hidden",
        }}
      >
        {titleDisplay || "Untitled page"}
      </p>

      {showRating ? (
        <p className="mt-1 flex items-center gap-1.5 text-xs">
          <span className="flex items-center gap-0.5" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((index) => (
              <Star
                key={index}
                aria-hidden="true"
                className="size-3.5"
                style={{
                  color: index < fullStars ? "#fbbc04" : tokens.subdued,
                  fill: index < fullStars ? "#fbbc04" : "transparent",
                }}
              />
            ))}
          </span>
          <span style={{ color: tokens.description }}>
            {ratingLabel}
            {ratingCountLabel ? ` (${ratingCountLabel})` : ""}
          </span>
        </p>
      ) : null}

      <p
        className="mt-1 text-sm"
        style={{ color: tokens.description, lineHeight: 1.58 }}
      >
        {datePrefix ? <span>{datePrefix}</span> : null}
        {segments.map((segment, index) =>
          segment.match ? (
            <strong key={index} className="font-semibold">
              {segment.text}
            </strong>
          ) : (
            <span key={index}>{segment.text}</span>
          ),
        )}
      </p>

      {sitelinks.length > 0 ? (
        <div
          className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 border-t pt-3"
          style={{ borderColor: tokens.border }}
        >
          {sitelinks.map((link, index) => (
            <div key={index} className="min-w-0">
              <p
                className="cursor-pointer truncate text-sm hover:underline"
                style={{ color: tokens.title }}
              >
                {link.title}
              </p>
              {link.description ? (
                <p
                  className="mt-0.5 line-clamp-2 text-xs"
                  style={{ color: tokens.subdued, lineHeight: 1.5 }}
                >
                  {link.description}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

interface OgCardProps {
  domainLabel: string;
  siteName: string;
  title: string;
  description: string;
  imageDataUrl: string;
}

function OgCard({ domainLabel, siteName, title, description, imageDataUrl }: OgCardProps) {
  const initial = siteName.trim().charAt(0).toUpperCase() || "G";
  return (
    <div
      className="w-[600px] max-w-full overflow-hidden rounded-lg border bg-white text-left shadow-sm"
      style={{ fontFamily: "'Roboto', Arial, sans-serif" }}
    >
      <div
        className="relative flex items-center justify-center overflow-hidden"
        style={{
          aspectRatio: `${OG_IMAGE_WIDTH} / ${OG_IMAGE_HEIGHT}`,
          background: "linear-gradient(135deg, #1a73e8 0%, #9334e6 100%)",
        }}
      >
        {imageDataUrl ? (
          <img
            src={imageDataUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 px-6 text-center text-white">
            <span className="text-5xl font-semibold">{initial}</span>
            <span className="max-w-full truncate text-lg font-medium">
              {siteName || "Example Site"}
            </span>
            <span className="text-xs opacity-80">
              {OG_IMAGE_WIDTH} × {OG_IMAGE_HEIGHT} og:image
            </span>
          </div>
        )}
      </div>
      <div className="p-4">
        <p className="truncate text-xs uppercase tracking-wide text-neutral-500">
          {domainLabel || "EXAMPLE.COM"}
        </p>
        <p className="mt-1 line-clamp-2 text-lg font-semibold leading-snug text-neutral-900">
          {title || "Untitled page"}
        </p>
        {description ? (
          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-neutral-600">
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function SegmentedButton({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors",
        pressed && "bg-background text-foreground shadow-sm",
      )}
    >
      {children}
    </button>
  );
}

export default function GoogleSerpOgPreviewer() {
  const { state, setState, updateField, reset, buildShareLink } = useToolState(
    "google-serp-og-previewer",
    DEFAULT_STATE,
  );
  const { profile } = useBrandProfile();
  const previewRef = useRef<HTMLElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const tokens = state.theme === "dark" ? DARK_TOKENS : LIGHT_TOKENS;
  const crumb = formatSerpBreadcrumb(state.url);
  const breadcrumbText =
    [crumb.origin, ...crumb.crumbs].filter((part) => part.length > 0).join(" \u203A ") ||
    "example.com";
  const domainLabel = crumb.origin.replace(/^https?:\/\//iu, "").toUpperCase();
  const datePrefix = state.showDate ? formatPublishDate(state.publishDate) : "";
  const effectiveDescText = `${datePrefix}${state.description}`;

  const titlePx = estimateTextPixelWidth(state.title, DESKTOP_TITLE_FONT_PX);
  const descPx = estimateTextPixelWidth(effectiveDescText, DESC_FONT_PX);

  const computeDescription = (maxPx: number): { prefix: string; display: string } => {
    if (!datePrefix) {
      return {
        prefix: "",
        display: truncateByPixelWidth(state.description, maxPx, DESC_FONT_PX).display,
      };
    }
    const remaining = maxPx - estimateTextPixelWidth(datePrefix, DESC_FONT_PX);
    if (remaining <= 0) {
      return {
        prefix: "",
        display: truncateByPixelWidth(`${datePrefix}${state.description}`, maxPx, DESC_FONT_PX)
          .display,
      };
    }
    return {
      prefix: datePrefix,
      display: truncateByPixelWidth(state.description, remaining, DESC_FONT_PX).display,
    };
  };

  const desktopDesc = computeDescription(DESC_DESKTOP_MAX_PX);
  const mobileDesc = computeDescription(DESC_MOBILE_MAX_PX);
  const desktopTitleDisplay = truncateByPixelWidth(
    state.title,
    TITLE_MAX_PX,
    DESKTOP_TITLE_FONT_PX,
  ).display;
  const mobileTitleDisplay = truncateByPixelWidth(
    state.title,
    TITLE_MAX_PX,
    MOBILE_TITLE_FONT_PX,
  ).display;

  const trimmedUrl = state.url.trim();
  const canonicalUrl =
    trimmedUrl.length === 0
      ? ""
      : /^[a-z][a-z0-9+.-]*:\/\//iu.test(trimmedUrl)
        ? trimmedUrl
        : `https://${trimmedUrl}`;

  const effectiveOgTitle = state.syncOg ? state.title : state.ogTitle;
  const effectiveOgDescription = state.syncOg ? state.description : state.ogDescription;
  const ratingValue = Number.parseFloat(state.rating) || 0;
  const sitelinks = state.showSitelinks ? parseSitelinks(state.sitelinksText) : [];

  const headTagLines = [
    `<title>${escapeHtmlText(state.title || "Untitled page")}</title>`,
    `<meta name="description" content="${escapeHtmlAttribute(state.description)}" />`,
    `<meta property="og:title" content="${escapeHtmlAttribute(effectiveOgTitle)}" />`,
    `<meta property="og:description" content="${escapeHtmlAttribute(effectiveOgDescription)}" />`,
    `<meta property="og:type" content="website" />`,
    ...(canonicalUrl
      ? [`<meta property="og:url" content="${escapeHtmlAttribute(canonicalUrl)}" />`]
      : []),
    ...(state.ogImageDataUrl.startsWith("http://") ||
    state.ogImageDataUrl.startsWith("https://")
      ? [
          `<meta property="og:image" content="${escapeHtmlAttribute(state.ogImageDataUrl)}" />`,
        ]
      : state.ogImageDataUrl.startsWith("data:")
        ? [
            `<!-- og:image: host your uploaded ${OG_IMAGE_WIDTH}x${OG_IMAGE_HEIGHT} image and add it here. -->`,
          ]
        : []),
  ];
  const headTags = headTagLines.join("\n");

  const handleCopyHeadTags = async () => {
    setCopyError(null);
    try {
      if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
        throw new Error("Clipboard unavailable");
      }
      await navigator.clipboard.writeText(headTags);
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError("Copy failed — select the snippet text and copy it manually.");
    }
  };

  const handleApplyBrand = () => {
    setState((prev) => ({
      ...prev,
      siteName: profile.displayName.trim() || prev.siteName,
      url: profile.website.trim() || prev.url,
      title: profile.headline.trim() || prev.title,
      faviconDataUrl: profile.avatarDataUrl || prev.faviconDataUrl,
    }));
  };

  const showDesktop = state.deviceView !== "mobile";
  const showMobile = state.deviceView !== "desktop";
  const showOg = state.deviceView === "combined";

  const controls = (
    <>
      <section>
        <h2 className="text-sm font-semibold">Search result</h2>
        <div className="mt-3 space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="serp-site-name">Site name</Label>
            <Input
              id="serp-site-name"
              value={state.siteName}
              onChange={(event) => updateField("siteName", event.target.value)}
              placeholder="Example Blog"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="serp-url">URL</Label>
            <Input
              id="serp-url"
              value={state.url}
              onChange={(event) => updateField("url", event.target.value)}
              placeholder="https://example.com/blog/post"
            />
            <p className="text-xs text-muted-foreground">
              Breadcrumb: {breadcrumbText}
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="serp-title">Title</Label>
            <Textarea
              id="serp-title"
              rows={2}
              value={state.title}
              onChange={(event) => updateField("title", event.target.value)}
              placeholder="Page title"
            />
            <MeterBar
              label="Title width"
              px={titlePx}
              maxPx={TITLE_MAX_PX}
              chars={state.title.length}
              maxChars={TITLE_MAX_CHARS}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="serp-description">Meta description</Label>
            <Textarea
              id="serp-description"
              rows={4}
              value={state.description}
              onChange={(event) => updateField("description", event.target.value)}
              placeholder="Meta description shown under the title"
            />
            <MeterBar
              label="Description width (desktop)"
              px={descPx}
              maxPx={DESC_DESKTOP_MAX_PX}
              chars={effectiveDescText.length}
              maxChars={DESC_MAX_CHARS}
            />
            <MeterBar
              label="Description width (mobile)"
              px={descPx}
              maxPx={DESC_MOBILE_MAX_PX}
              chars={effectiveDescText.length}
              maxChars={DESC_MAX_CHARS}
            />
            {state.showDate ? (
              <p className="text-xs text-muted-foreground">
                The publish date prefix counts against the pixel budget.
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="serp-query">Target keywords to bold</Label>
            <Input
              id="serp-query"
              value={state.searchQuery}
              onChange={(event) => updateField("searchQuery", event.target.value)}
              placeholder="social previewer"
            />
            <p className="text-xs text-muted-foreground">
              Words Google would bold for this search query, matched literally.
            </p>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold">Favicon &amp; rich extras</h2>
        <div className="mt-3 space-y-3">
          <ImageDropzone
            value={state.faviconDataUrl || null}
            onChange={(dataUrl) => updateField("faviconDataUrl", dataUrl ?? "")}
            label="Upload favicon"
            hint="Square image reads best at 16px"
            compact
          />
          <div className="flex items-end gap-5">
            {[16, 32].map((size) => (
              <div key={size} className="flex flex-col items-center gap-1">
                <span
                  className="flex items-center justify-center rounded-sm border bg-background"
                  style={{ width: size, height: size }}
                >
                  {state.faviconDataUrl ? (
                    <img
                      src={state.faviconDataUrl}
                      alt=""
                      style={{ width: size, height: size, objectFit: "contain" }}
                    />
                  ) : (
                    <Globe aria-hidden="true" className="text-muted-foreground" size={12} />
                  )}
                </span>
                <span className="text-[11px] tabular-nums text-muted-foreground">
                  {size}×{size}
                </span>
              </div>
            ))}
            <div className="flex flex-col items-center gap-1">
              <FaviconBadge
                faviconDataUrl={state.faviconDataUrl}
                siteName={state.siteName}
                tokens={tokens}
              />
              <span className="text-[11px] tabular-nums text-muted-foreground">
                26px badge
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium">Publish date</span>
            <Switch
              aria-label="Show publish date"
              checked={state.showDate}
              onCheckedChange={(checked) => updateField("showDate", checked)}
            />
          </div>
          {state.showDate ? (
            <Input
              type="date"
              aria-label="Publish date"
              value={state.publishDate}
              onChange={(event) => updateField("publishDate", event.target.value)}
            />
          ) : null}
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium">Star rating</span>
            <Switch
              aria-label="Show star rating"
              checked={state.showRating}
              onCheckedChange={(checked) => updateField("showRating", checked)}
            />
          </div>
          {state.showRating ? (
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="serp-rating">Rating</Label>
                <Input
                  id="serp-rating"
                  inputMode="decimal"
                  value={state.rating}
                  onChange={(event) => updateField("rating", event.target.value)}
                  placeholder="4.8"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="serp-rating-count">Review count</Label>
                <Input
                  id="serp-rating-count"
                  inputMode="numeric"
                  value={state.ratingCount}
                  onChange={(event) => updateField("ratingCount", event.target.value)}
                  placeholder="142"
                />
              </div>
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium">Sitelinks</span>
            <Switch
              aria-label="Show sitelinks"
              checked={state.showSitelinks}
              onCheckedChange={(checked) => updateField("showSitelinks", checked)}
            />
          </div>
          {state.showSitelinks ? (
            <div className="space-y-1.5">
              <Label htmlFor="serp-sitelinks">Sitelinks (one per line)</Label>
              <Textarea
                id="serp-sitelinks"
                rows={4}
                value={state.sitelinksText}
                onChange={(event) => updateField("sitelinksText", event.target.value)}
                placeholder={"Title | Description"}
              />
              <p className="text-xs text-muted-foreground">
                Format: Title | Description — up to 4 links shown.
              </p>
            </div>
          ) : null}
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold">OG social card</h2>
        <div className="mt-3 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium">
              Use SERP title &amp; description for OG card
            </span>
            <Switch
              aria-label="Sync OG card with SERP title and description"
              checked={state.syncOg}
              onCheckedChange={(checked) => updateField("syncOg", checked)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="og-title">OG title</Label>
            <Textarea
              id="og-title"
              rows={2}
              disabled={state.syncOg}
              value={state.syncOg ? state.title : state.ogTitle}
              onChange={(event) => updateField("ogTitle", event.target.value)}
              placeholder="Open Graph title"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="og-description">OG description</Label>
            <Textarea
              id="og-description"
              rows={3}
              disabled={state.syncOg}
              value={state.syncOg ? state.description : state.ogDescription}
              onChange={(event) => updateField("ogDescription", event.target.value)}
              placeholder="Open Graph description"
            />
          </div>
          <ImageDropzone
            value={state.ogImageDataUrl || null}
            onChange={(dataUrl) => updateField("ogImageDataUrl", dataUrl ?? "")}
            label="Upload OG image"
            hint={`${OG_IMAGE_WIDTH} × ${OG_IMAGE_HEIGHT}px recommended`}
            compact
          />
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold">Copy &lt;head&gt; tags</h2>
        <div className="mt-3 space-y-2">
          <pre className="max-h-52 overflow-auto whitespace-pre-wrap break-all rounded-md border bg-muted/50 p-3 text-[11px] leading-relaxed">
            {headTags}
          </pre>
          <Button type="button" size="sm" onClick={handleCopyHeadTags}>
            {copied ? (
              <Check aria-hidden="true" />
            ) : (
              <Copy aria-hidden="true" />
            )}
            {copied ? "Copied!" : "Copy tags"}
          </Button>
          {copyError ? (
            <p role="alert" className="text-xs text-destructive">
              {copyError}
            </p>
          ) : null}
        </div>
      </section>
    </>
  );

  const toolbarExtra = (
    <>
      <div
        role="group"
        aria-label="Device view"
        className="inline-flex flex-wrap items-center rounded-md border bg-muted p-0.5"
      >
        <SegmentedButton
          pressed={state.deviceView === "combined"}
          onClick={() => updateField("deviceView", "combined")}
        >
          Desktop + Mobile + OG
        </SegmentedButton>
        <SegmentedButton
          pressed={state.deviceView === "desktop"}
          onClick={() => updateField("deviceView", "desktop")}
        >
          Desktop SERP
        </SegmentedButton>
        <SegmentedButton
          pressed={state.deviceView === "mobile"}
          onClick={() => updateField("deviceView", "mobile")}
        >
          Mobile SERP
        </SegmentedButton>
      </div>
      <div
        role="group"
        aria-label="Theme"
        className="inline-flex items-center rounded-md border bg-muted p-0.5"
      >
        <SegmentedButton
          pressed={state.theme === "light"}
          onClick={() => updateField("theme", "light")}
        >
          <Sun aria-hidden="true" className="size-3.5" />
          Light
        </SegmentedButton>
        <SegmentedButton
          pressed={state.theme === "dark"}
          onClick={() => updateField("theme", "dark")}
        >
          <Moon aria-hidden="true" className="size-3.5" />
          Dark
        </SegmentedButton>
      </div>
    </>
  );

  const preview = (
    <div
      ref={(element) => {
        previewRef.current = element;
      }}
      className="flex flex-col items-center gap-6"
    >
      {showDesktop ? (
        <div className="flex flex-col items-center gap-2">
          <p className="text-xs font-medium text-muted-foreground">Desktop SERP</p>
          <SerpSnippet
            variant="desktop"
            tokens={tokens}
            siteName={state.siteName}
            breadcrumbText={breadcrumbText}
            faviconDataUrl={state.faviconDataUrl}
            titleDisplay={desktopTitleDisplay}
            titleFontPx={DESKTOP_TITLE_FONT_PX}
            datePrefix={desktopDesc.prefix}
            descriptionDisplay={desktopDesc.display}
            searchQuery={state.searchQuery}
            showRating={state.showRating}
            ratingLabel={state.rating.trim()}
            ratingValue={ratingValue}
            ratingCountLabel={state.ratingCount.trim()}
            sitelinks={sitelinks}
          />
        </div>
      ) : null}
      {showMobile ? (
        <div className="flex flex-col items-center gap-2">
          <p className="text-xs font-medium text-muted-foreground">Mobile SERP</p>
          <SerpSnippet
            variant="mobile"
            tokens={tokens}
            siteName={state.siteName}
            breadcrumbText={breadcrumbText}
            faviconDataUrl={state.faviconDataUrl}
            titleDisplay={mobileTitleDisplay}
            titleFontPx={MOBILE_TITLE_FONT_PX}
            datePrefix={mobileDesc.prefix}
            descriptionDisplay={mobileDesc.display}
            searchQuery={state.searchQuery}
            showRating={state.showRating}
            ratingLabel={state.rating.trim()}
            ratingValue={ratingValue}
            ratingCountLabel={state.ratingCount.trim()}
            sitelinks={sitelinks}
          />
        </div>
      ) : null}
      {showOg ? (
        <div className="flex flex-col items-center gap-2">
          <p className="text-xs font-medium text-muted-foreground">
            OG social card · {OG_IMAGE_WIDTH} × {OG_IMAGE_HEIGHT}
          </p>
          <OgCard
            domainLabel={domainLabel}
            siteName={state.siteName}
            title={effectiveOgTitle}
            description={effectiveOgDescription}
            imageDataUrl={state.ogImageDataUrl}
          />
        </div>
      ) : null}
    </div>
  );

  return (
    <PreviewWorkspace
      title="Google Search Snippet & OG Previewer"
      description="Preview your Google search result with pixel-accurate title and description truncation alongside its Open Graph social card."
      badge="SERP + OG"
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="google-serp-og-preview"
      onShare={buildShareLink}
      onReset={reset}
      onApplyBrand={handleApplyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}
