import { useId, useMemo, useRef } from "react";
import {
  Camera,
  ChevronDown,
  Columns2,
  MessageSquare,
  Monitor,
  Moon,
  ShieldCheck,
  Smartphone,
  Sun,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { CharCountBar } from "@/components/shared/CharCountBar";
import { ImageDropzone, type ImageDropzoneMeta } from "@/components/shared/ImageDropzone";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  LINKEDIN_BANNER_HEIGHT,
  LINKEDIN_BANNER_WIDTH,
  LINKEDIN_CAMERA_ZONE,
  LINKEDIN_DESKTOP_BLOCKED_ZONE,
  LINKEDIN_MOBILE_BLOCKED_ZONE,
  evaluateLinkedInBanner,
  evaluateLinkedInHeadshot,
  getFrameRingStyle,
  getLinkedInSafeZoneRect,
  type LinkedInFrameRing,
  type LinkedInSafeZoneRect,
} from "./helpers";

type ViewportMode = "desktop" | "mobile" | "both";
type CardKind = "desktop" | "mobile";
type LinkedInTheme = "light" | "dark";

interface LinkedInBannerPreviewerState extends Record<string, unknown> {
  fullName: string;
  pronouns: string;
  verified: boolean;
  headline: string;
  company: string;
  school: string;
  location: string;
  followers: string;
  connections: string;
  customLinkText: string;
  bannerDataUrl: string;
  bannerWidth: number;
  bannerHeight: number;
  focalX: number;
  focalY: number;
  zoom: number;
  headshotDataUrl: string;
  headshotWidth: number;
  headshotHeight: number;
  frameRing: LinkedInFrameRing;
  showSafeZone: boolean;
  viewport: ViewportMode;
  theme: LinkedInTheme;
  ctaOpenTo: boolean;
  ctaConnect: boolean;
  ctaMessage: boolean;
}

const HEADLINE_MAX = 220;

const DEFAULT_STATE: LinkedInBannerPreviewerState = {
  fullName: "Alex Rivera",
  pronouns: "she/her",
  verified: true,
  headline: "Product Designer at Northwind Labs | Building calm, accessible tools for distributed teams",
  company: "Northwind Labs",
  school: "College for Creative Studies",
  location: "Austin, Texas",
  followers: "12,480",
  connections: "500+",
  customLinkText: "alexrivera.design",
  bannerDataUrl: "",
  bannerWidth: 0,
  bannerHeight: 0,
  focalX: 50,
  focalY: 50,
  zoom: 100,
  headshotDataUrl: "",
  headshotWidth: 0,
  headshotHeight: 0,
  frameRing: "open-to-work",
  showSafeZone: true,
  viewport: "desktop",
  theme: "light",
  ctaOpenTo: true,
  ctaConnect: true,
  ctaMessage: true,
};

interface LinkedInThemeTokens {
  pageBg: string;
  cardBg: string;
  cardBorder: string;
  textPrimary: string;
  textSecondary: string;
  link: string;
  ctaBorder: string;
  avatarPlaceholderBg: string;
  avatarPlaceholderText: string;
  bannerPlaceholderBg: string;
  legendText: string;
}

const THEME_TOKENS: Record<LinkedInTheme, LinkedInThemeTokens> = {
  light: {
    pageBg: "#f4f2ee",
    cardBg: "#ffffff",
    cardBorder: "rgb(0 0 0 / 0.08)",
    textPrimary: "#191919",
    textSecondary: "rgb(0 0 0 / 0.6)",
    link: "#0a66c2",
    ctaBorder: "rgb(0 0 0 / 0.6)",
    avatarPlaceholderBg: "#e7e7e7",
    avatarPlaceholderText: "#666666",
    bannerPlaceholderBg: "linear-gradient(120deg, #d9e5ec 0%, #a9c6d4 55%, #7fb0c9 100%)",
    legendText: "#191919",
  },
  dark: {
    pageBg: "#000000",
    cardBg: "#1b1f23",
    cardBorder: "rgb(255 255 255 / 0.12)",
    textPrimary: "#ffffff",
    textSecondary: "rgb(255 255 255 / 0.6)",
    link: "#70b5f9",
    ctaBorder: "rgb(255 255 255 / 0.5)",
    avatarPlaceholderBg: "#38434f",
    avatarPlaceholderText: "#a0b4b7",
    bannerPlaceholderBg: "linear-gradient(120deg, #2b3a44 0%, #1f3a4d 55%, #0a3d63 100%)",
    legendText: "#ffffff",
  },
};

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  const first = parts[0]?.charAt(0) ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.charAt(0) ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

const LOGO_COLORS = ["#0a66c2", "#057642", "#7b2d8b", "#b54708", "#175cd3", "#6941c6"];

function logoColor(text: string): string {
  let sum = 0;
  for (const ch of text) sum += ch.charCodeAt(0);
  return LOGO_COLORS[sum % LOGO_COLORS.length] ?? LOGO_COLORS[0];
}

/* ------------------------------------------------------------------ */
/* Toolbar segmented groups                                            */
/* ------------------------------------------------------------------ */

interface ToolbarOption<T extends string> {
  value: T;
  label: string;
  icon: LucideIcon;
}

function ToolbarGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: ToolbarOption<T>[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div role="group" aria-label={label} className="inline-flex items-center rounded-md border bg-muted p-0.5">
        {options.map((option) => {
          const Icon = option.icon;
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.value)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors",
                selected ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon aria-hidden="true" className="size-3.5" />
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Safe-zone overlay + legend                                          */
/* ------------------------------------------------------------------ */

interface OverlayZone {
  rect: LinkedInSafeZoneRect;
  label: string;
  rectClassName: string;
  chipClassName: string;
}

function SafeZoneOverlay() {
  const universal = getLinkedInSafeZoneRect("universal");
  const zones: OverlayZone[] = [
    {
      rect: LINKEDIN_DESKTOP_BLOCKED_ZONE,
      label: "Photo · desktop",
      rectClassName: "border-red-700/70 bg-red-500/25",
      chipClassName: "bg-red-700/85 text-white",
    },
    {
      rect: LINKEDIN_MOBILE_BLOCKED_ZONE,
      label: "Photo · mobile",
      rectClassName: "border-orange-600/80 bg-orange-500/25",
      chipClassName: "bg-orange-600/85 text-white",
    },
    {
      rect: LINKEDIN_CAMERA_ZONE,
      label: "Edit button",
      rectClassName: "border-amber-600/80 bg-amber-400/25",
      chipClassName: "bg-amber-500/90 text-amber-950",
    },
    {
      rect: universal,
      label: "Universal safe zone",
      rectClassName: "border-2 border-emerald-600 bg-emerald-500/15",
      chipClassName: "bg-emerald-700/85 text-white",
    },
  ];

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
      {zones.map((zone) => (
        <div
          key={zone.label}
          className={cn("absolute overflow-hidden rounded-[2px] border", zone.rectClassName)}
          style={{
            left: `${zone.rect.left}%`,
            top: `${zone.rect.top}%`,
            width: `${zone.rect.width}%`,
            height: `${zone.rect.height}%`,
          }}
        >
          <span
            className={cn(
              "absolute left-0.5 top-0.5 whitespace-nowrap rounded-sm px-1 py-px text-[9px] font-semibold leading-tight",
              zone.chipClassName
            )}
          >
            {zone.label}
          </span>
        </div>
      ))}
    </div>
  );
}

function SafeZoneLegend({ textColor }: { textColor: string }) {
  const items = [
    { swatch: "bg-red-500/60 border border-red-700/70", label: "Desktop photo zone" },
    { swatch: "bg-orange-500/60 border border-orange-600/80", label: "Mobile photo zone" },
    { swatch: "bg-amber-400/60 border border-amber-600/80", label: "Edit button" },
    { swatch: "bg-emerald-500/40 border-2 border-emerald-600", label: "Universal safe zone" },
  ];
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5 text-xs" style={{ color: textColor }}>
          <span aria-hidden="true" className={cn("inline-block size-3 rounded-[2px]", item.swatch)} />
          {item.label}
        </span>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Headshot with frame ring                                            */
/* ------------------------------------------------------------------ */

function HeadshotCircle({
  size,
  headshotDataUrl,
  initials,
  frameRing,
  tokens,
}: {
  size: number;
  headshotDataUrl: string;
  initials: string;
  frameRing: LinkedInFrameRing;
  tokens: LinkedInThemeTokens;
}) {
  const ring = getFrameRingStyle(frameRing);
  return (
    <div
      className="relative rounded-full"
      style={{
        width: size,
        height: size,
        padding: ring.ringWidthPx,
        backgroundColor: ring.ringColor,
        border: `3px solid ${tokens.cardBg}`,
        boxShadow: "0 1px 4px rgb(0 0 0 / 0.25)",
      }}
    >
      <div
        className="flex h-full w-full items-center justify-center overflow-hidden rounded-full"
        style={{ backgroundColor: tokens.avatarPlaceholderBg, color: tokens.avatarPlaceholderText }}
      >
        {headshotDataUrl ? (
          <img src={headshotDataUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="font-semibold" style={{ fontSize: Math.round(size * 0.34) }}>
            {initials}
          </span>
        )}
      </div>
      {ring.badgeText ? (
        <span
          className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-sm px-1.5 py-px font-bold leading-tight"
          style={{
            bottom: Math.round(size * 0.07),
            fontSize: size >= 120 ? 11 : 8,
            backgroundColor: ring.badgeBackground,
            color: ring.badgeColor,
          }}
        >
          {ring.badgeText}
        </span>
      ) : null}
    </div>
  );
}

function LogoChip({ text }: { text: string }) {
  const letter = text.trim().charAt(0).toUpperCase() || "•";
  return (
    <span
      aria-hidden="true"
      className="inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-[10px] font-bold text-white"
      style={{ backgroundColor: logoColor(text) }}
    >
      {letter}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* LinkedIn profile card (desktop 780px / mobile 375px)                */
/* ------------------------------------------------------------------ */

function ProfileCard({ kind, previewerState }: { kind: CardKind; previewerState: LinkedInBannerPreviewerState }) {
  const tokens = THEME_TOKENS[previewerState.theme];
  const isDesktop = kind === "desktop";

  const cardWidth = isDesktop ? 780 : 375;
  // Mobile shows a tighter center crop of the 4:1 banner (~3.07:1).
  const bannerHeight = isDesktop
    ? Math.round((cardWidth * LINKEDIN_BANNER_HEIGHT) / LINKEDIN_BANNER_WIDTH)
    : Math.round(cardWidth * 0.325);
  const circleSize = isDesktop ? 152 : 76;
  const circleLeft = isDesktop ? 24 : 16;
  const circleProtrusion = circleSize / 2;
  const bodyPaddingTop = circleProtrusion + (isDesktop ? 14 : 12);
  const bodyPaddingX = isDesktop ? 24 : 16;

  const initials = getInitials(previewerState.fullName);
  const hasCompanyRow = previewerState.company.trim() !== "" || previewerState.school.trim() !== "";
  const hasLocationRow = previewerState.location.trim() !== "" || previewerState.customLinkText.trim() !== "";
  const hasCounts = previewerState.followers.trim() !== "" || previewerState.connections.trim() !== "";
  const hasCtas = previewerState.ctaOpenTo || previewerState.ctaConnect || previewerState.ctaMessage;

  return (
    <div
      className="shrink-0 text-left"
      style={{
        width: cardWidth,
        backgroundColor: tokens.cardBg,
        border: `1px solid ${tokens.cardBorder}`,
        borderRadius: 8,
        boxShadow: "0 1px 3px rgb(0 0 0 / 0.12)",
      }}
    >
      {/* Banner zone (circle and overlays are positioned against this) */}
      <div className="relative" style={{ height: bannerHeight }}>
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ borderRadius: "8px 8px 0 0", background: tokens.bannerPlaceholderBg }}
        >
          {previewerState.bannerDataUrl ? (
            <img
              src={previewerState.bannerDataUrl}
              alt=""
              className="h-full w-full object-cover"
              style={{
                objectPosition: `${previewerState.focalX}% ${previewerState.focalY}%`,
                transform: `scale(${previewerState.zoom / 100})`,
              }}
            />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center text-xs font-medium"
              style={{ color: tokens.textSecondary }}
            >
              {LINKEDIN_BANNER_WIDTH} × {LINKEDIN_BANNER_HEIGHT} banner
            </div>
          )}
        </div>

        {/* Mock edit/camera button pinned to the banner's top-right */}
        <div
          aria-hidden="true"
          className="absolute z-10 flex items-center justify-center rounded-full bg-white shadow"
          style={{
            top: isDesktop ? 10 : 8,
            right: isDesktop ? 12 : 8,
            width: isDesktop ? 40 : 30,
            height: isDesktop ? 40 : 30,
          }}
        >
          <Camera aria-hidden="true" style={{ color: "#0a66c2" }} className={isDesktop ? "size-5" : "size-4"} />
        </div>

        {previewerState.showSafeZone ? <SafeZoneOverlay /> : null}

        {/* Profile photo overlapping the banner's bottom-left */}
        <div className="absolute z-30" style={{ left: circleLeft, bottom: -circleProtrusion }}>
          <HeadshotCircle
            size={circleSize}
            headshotDataUrl={previewerState.headshotDataUrl}
            initials={initials}
            frameRing={previewerState.frameRing}
            tokens={tokens}
          />
        </div>
      </div>

      {/* Card body */}
      <div
        style={{
          paddingTop: bodyPaddingTop,
          paddingLeft: bodyPaddingX,
          paddingRight: bodyPaddingX,
          paddingBottom: isDesktop ? 20 : 16,
        }}
      >
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
          <span
            className="font-bold leading-tight"
            style={{ color: tokens.textPrimary, fontSize: isDesktop ? 24 : 20 }}
          >
            {previewerState.fullName || "Your name"}
          </span>
          {previewerState.verified ? (
            <ShieldCheck
              aria-hidden="true"
              className={isDesktop ? "size-5" : "size-4"}
              style={{ color: tokens.link }}
            />
          ) : null}
          {previewerState.pronouns.trim() ? (
            <span className={isDesktop ? "text-sm" : "text-xs"} style={{ color: tokens.textSecondary }}>
              • {previewerState.pronouns}
            </span>
          ) : null}
        </div>

        {previewerState.headline.trim() ? (
          <p
            className={cn("mt-1 leading-snug", isDesktop ? "text-[15px]" : "text-sm")}
            style={{ color: tokens.textPrimary }}
          >
            {previewerState.headline}
          </p>
        ) : null}

        {hasCompanyRow ? (
          <div
            className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm font-medium"
            style={{ color: tokens.textPrimary }}
          >
            {previewerState.company.trim() ? (
              <span className="inline-flex items-center gap-1.5">
                <LogoChip text={previewerState.company} />
                {previewerState.company}
              </span>
            ) : null}
            {previewerState.company.trim() && previewerState.school.trim() ? (
              <span aria-hidden="true" style={{ color: tokens.textSecondary }}>
                •
              </span>
            ) : null}
            {previewerState.school.trim() ? (
              <span className="inline-flex items-center gap-1.5">
                <LogoChip text={previewerState.school} />
                {previewerState.school}
              </span>
            ) : null}
          </div>
        ) : null}

        {hasLocationRow ? (
          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm" style={{ color: tokens.textSecondary }}>
            {previewerState.location.trim() ? <span>{previewerState.location}</span> : null}
            {previewerState.location.trim() && previewerState.customLinkText.trim() ? (
              <span aria-hidden="true">•</span>
            ) : null}
            {previewerState.customLinkText.trim() ? (
              <span className="font-semibold" style={{ color: tokens.link }}>
                {previewerState.customLinkText}
              </span>
            ) : null}
          </div>
        ) : null}

        {hasCounts ? (
          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm">
            {previewerState.followers.trim() ? (
              <span className="font-semibold" style={{ color: tokens.link }}>
                {previewerState.followers} followers
              </span>
            ) : null}
            {previewerState.followers.trim() && previewerState.connections.trim() ? (
              <span aria-hidden="true" style={{ color: tokens.textSecondary }}>
                •
              </span>
            ) : null}
            {previewerState.connections.trim() ? (
              <span style={{ color: tokens.textSecondary }}>{previewerState.connections} connections</span>
            ) : null}
          </div>
        ) : null}

        {hasCtas ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {previewerState.ctaOpenTo ? (
              <span
                className="inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-sm font-semibold"
                style={{ border: `1px solid ${tokens.ctaBorder}`, color: tokens.textPrimary }}
              >
                Open to
                <ChevronDown aria-hidden="true" className="size-4" />
              </span>
            ) : null}
            {previewerState.ctaConnect ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0a66c2] px-4 py-1.5 text-sm font-semibold text-white">
                <UserPlus aria-hidden="true" className="size-4" />
                Connect
              </span>
            ) : null}
            {previewerState.ctaMessage ? (
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold"
                style={{ border: `1px solid ${tokens.ctaBorder}`, color: tokens.textSecondary }}
              >
                <MessageSquare aria-hidden="true" className="size-4" />
                Message
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main previewer                                                      */
/* ------------------------------------------------------------------ */

const BANNER_STATUS_STYLES: Record<string, string> = {
  ideal: "bg-emerald-100 text-emerald-800",
  "low-res": "bg-amber-100 text-amber-800",
  "aspect-mismatch": "bg-amber-100 text-amber-800",
  "low-res-and-aspect-mismatch": "bg-red-100 text-red-800",
  empty: "bg-muted text-muted-foreground",
};

export default function LinkedInProfileBannerPreviewer() {
  const { profile } = useBrandProfile();
  const { state, setState, updateField, reset, buildShareLink, hydratedFromShare } = useToolState(
    "linkedin-profile-banner-previewer",
    DEFAULT_STATE
  );
  const previewRef = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/:/g, "");

  const bannerAudit = useMemo(
    () => evaluateLinkedInBanner(state.bannerWidth, state.bannerHeight, state.bannerDataUrl !== ""),
    [state.bannerWidth, state.bannerHeight, state.bannerDataUrl]
  );
  const headshotAudit = useMemo(
    () =>
      evaluateLinkedInHeadshot(
        state.headshotWidth,
        state.headshotHeight,
        state.headshotDataUrl !== "",
      ),
    [state.headshotWidth, state.headshotHeight, state.headshotDataUrl]
  );

  const tokens = THEME_TOKENS[state.theme];
  const hasBanner = state.bannerDataUrl !== "";

  const handleBannerChange = (dataUrl: string | null, meta?: ImageDropzoneMeta) => {
    setState((prev) => ({
      ...prev,
      bannerDataUrl: dataUrl ?? "",
      bannerWidth: meta?.width ?? 0,
      bannerHeight: meta?.height ?? 0,
    }));
  };

  const handleHeadshotChange = (dataUrl: string | null, meta?: ImageDropzoneMeta) => {
    setState((prev) => ({
      ...prev,
      headshotDataUrl: dataUrl ?? "",
      headshotWidth: meta?.width ?? 0,
      headshotHeight: meta?.height ?? 0,
    }));
  };

  const handleApplyBrand = () => {
    const hasBrandFields = Boolean(
      profile.displayName ||
        profile.handle ||
        profile.headline ||
        profile.bio ||
        profile.website ||
        profile.location ||
        profile.avatarDataUrl,
    );
    const patch: Partial<LinkedInBannerPreviewerState> = {};
    if (profile.displayName.trim()) patch.fullName = profile.displayName;
    if (profile.headline.trim()) patch.headline = profile.headline;
    if (profile.location.trim()) patch.location = profile.location;
    if (profile.website.trim()) {
      patch.customLinkText = profile.website.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
    }
    if (hasBrandFields) patch.verified = profile.verified;
    if (profile.avatarDataUrl) {
      patch.headshotDataUrl = profile.avatarDataUrl;
      patch.headshotWidth = 0;
      patch.headshotHeight = 0;
    }
    if (Object.keys(patch).length === 0) return;
    setState((prev) => ({ ...prev, ...patch }));
  };

  const controls = (
    <>
      {hydratedFromShare ? (
        <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
          Loaded from a shared link — edits save to this browser from here on.
        </p>
      ) : null}

      <section aria-label="Banner" className="space-y-3">
        <h2 className="text-sm font-semibold">Banner image</h2>
        <ImageDropzone
          value={state.bannerDataUrl || null}
          onChange={handleBannerChange}
          label="Add banner image"
          hint={`${LINKEDIN_BANNER_WIDTH} × ${LINKEDIN_BANNER_HEIGHT} · 4:1 recommended`}
        />
        <div className="rounded-md border bg-muted/40 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-xs font-semibold",
                BANNER_STATUS_STYLES[bannerAudit.status] ?? BANNER_STATUS_STYLES.empty
              )}
            >
              {bannerAudit.status === "ideal"
                ? "Ideal"
                : bannerAudit.status === "empty"
                  ? "No banner yet"
                  : bannerAudit.status.replace(/-/g, " ")}
            </span>
            {bannerAudit.width > 0 ? (
              <span className="text-xs tabular-nums text-muted-foreground">
                {bannerAudit.width} × {bannerAudit.height}px · {bannerAudit.aspectRatio}:1
              </span>
            ) : null}
          </div>
          {bannerAudit.status === "ideal" ? (
            <p className="mt-1.5 text-xs text-emerald-700">
              Meets {LINKEDIN_BANNER_WIDTH} × {LINKEDIN_BANNER_HEIGHT} at 4:1.
            </p>
          ) : (
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-muted-foreground">
              {bannerAudit.issues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          )}
        </div>
        <Slider
          label="Focal point — horizontal"
          valueLabel={`${state.focalX}%`}
          min={0}
          max={100}
          step={1}
          value={state.focalX}
          disabled={!hasBanner}
          onChange={(event) => updateField("focalX", event.target.valueAsNumber)}
        />
        <Slider
          label="Focal point — vertical"
          valueLabel={`${state.focalY}%`}
          min={0}
          max={100}
          step={1}
          value={state.focalY}
          disabled={!hasBanner}
          onChange={(event) => updateField("focalY", event.target.valueAsNumber)}
        />
        <Slider
          label="Zoom"
          valueLabel={`${state.zoom}%`}
          min={100}
          max={300}
          step={5}
          value={state.zoom}
          disabled={!hasBanner}
          onChange={(event) => updateField("zoom", event.target.valueAsNumber)}
        />
      </section>

      <section aria-label="Headshot" className="space-y-3">
        <h2 className="text-sm font-semibold">Profile photo</h2>
        <ImageDropzone
          value={state.headshotDataUrl || null}
          onChange={handleHeadshotChange}
          label="Add profile photo"
          hint="400 × 400 square recommended"
          compact
        />
        {headshotAudit.issues.length > 0 ? (
          <ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground">
            {headshotAudit.issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-emerald-700">
            Square at {state.headshotWidth} × {state.headshotHeight}px — ready for the circular crop.
          </p>
        )}
        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-frame`}>Frame ring</Label>
          <Select
            id={`${uid}-frame`}
            value={state.frameRing}
            onChange={(event) => updateField("frameRing", event.target.value as LinkedInFrameRing)}
          >
            <option value="none">No frame</option>
            <option value="open-to-work">#OPENTOWORK (green)</option>
            <option value="hiring">#HIRING (purple)</option>
          </Select>
          <p className="text-xs text-muted-foreground">
            Adds LinkedIn&apos;s colored ring and hashtag badge around the photo.
          </p>
        </div>
      </section>

      <section aria-label="Profile details" className="space-y-3">
        <h2 className="text-sm font-semibold">Profile details</h2>
        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-name`}>Full name</Label>
          <Input
            id={`${uid}-name`}
            value={state.fullName}
            onChange={(event) => updateField("fullName", event.target.value)}
            placeholder="Alex Rivera"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-pronouns`}>Pronouns (optional)</Label>
          <Input
            id={`${uid}-pronouns`}
            value={state.pronouns}
            onChange={(event) => updateField("pronouns", event.target.value)}
            placeholder="she/her"
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor={`${uid}-verified`}>Verification shield</Label>
          <Switch
            id={`${uid}-verified`}
            checked={state.verified}
            onCheckedChange={(checked) => updateField("verified", checked)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-headline`}>Headline</Label>
          <Textarea
            id={`${uid}-headline`}
            value={state.headline}
            rows={3}
            onChange={(event) => updateField("headline", event.target.value)}
            placeholder="What you do, who for, and how — in 220 characters."
          />
          <CharCountBar current={state.headline.length} max={HEADLINE_MAX} label="Headline length" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-company`}>Current company</Label>
          <Input
            id={`${uid}-company`}
            value={state.company}
            onChange={(event) => updateField("company", event.target.value)}
            placeholder="Northwind Labs"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-school`}>School</Label>
          <Input
            id={`${uid}-school`}
            value={state.school}
            onChange={(event) => updateField("school", event.target.value)}
            placeholder="College for Creative Studies"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-location`}>Location</Label>
          <Input
            id={`${uid}-location`}
            value={state.location}
            onChange={(event) => updateField("location", event.target.value)}
            placeholder="Austin, Texas"
          />
        </div>
      </section>

      <section aria-label="Counts and buttons" className="space-y-3">
        <h2 className="text-sm font-semibold">Counts, link & buttons</h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor={`${uid}-followers`}>Followers</Label>
            <Input
              id={`${uid}-followers`}
              value={state.followers}
              onChange={(event) => updateField("followers", event.target.value)}
              placeholder="12,480"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${uid}-connections`}>Connections</Label>
            <Input
              id={`${uid}-connections`}
              value={state.connections}
              onChange={(event) => updateField("connections", event.target.value)}
              placeholder="500+"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-link`}>Custom link text</Label>
          <Input
            id={`${uid}-link`}
            value={state.customLinkText}
            onChange={(event) => updateField("customLinkText", event.target.value)}
            placeholder="alexrivera.design"
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor={`${uid}-cta-opento`}>“Open to” button</Label>
            <Switch
              id={`${uid}-cta-opento`}
              checked={state.ctaOpenTo}
              onCheckedChange={(checked) => updateField("ctaOpenTo", checked)}
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor={`${uid}-cta-connect`}>Connect button</Label>
            <Switch
              id={`${uid}-cta-connect`}
              checked={state.ctaConnect}
              onCheckedChange={(checked) => updateField("ctaConnect", checked)}
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor={`${uid}-cta-message`}>Message button</Label>
            <Switch
              id={`${uid}-cta-message`}
              checked={state.ctaMessage}
              onCheckedChange={(checked) => updateField("ctaMessage", checked)}
            />
          </div>
        </div>
      </section>

      <section aria-label="Safe zones" className="space-y-2">
        <h2 className="text-sm font-semibold">Safe-zone guide</h2>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Keep headlines and logos inside the green universal zone (right ~65% of the banner) so they survive both the
          desktop and mobile photo circles. Toggle the overlay in the toolbar above the preview.
        </p>
        <SafeZoneLegend textColor="var(--foreground)" />
      </section>
    </>
  );

  const toolbarExtra = (
    <>
      <ToolbarGroup<ViewportMode>
        label="Viewport"
        value={state.viewport}
        onChange={(next) => updateField("viewport", next)}
        options={[
          { value: "desktop", label: "Desktop", icon: Monitor },
          { value: "mobile", label: "Mobile", icon: Smartphone },
          { value: "both", label: "Side-by-side", icon: Columns2 },
        ]}
      />
      <div className="flex items-center gap-2">
        <Switch
          id={`${uid}-safezone`}
          checked={state.showSafeZone}
          onCheckedChange={(checked) => updateField("showSafeZone", checked)}
          aria-label="Safe-zone overlay"
        />
        <Label htmlFor={`${uid}-safezone`}>Safe zones</Label>
      </div>
      <ToolbarGroup<LinkedInTheme>
        label="Theme"
        value={state.theme}
        onChange={(next) => updateField("theme", next)}
        options={[
          { value: "light", label: "Light", icon: Sun },
          { value: "dark", label: "Dark", icon: Moon },
        ]}
      />
    </>
  );

  const showDesktop = state.viewport === "desktop" || state.viewport === "both";
  const showMobile = state.viewport === "mobile" || state.viewport === "both";

  const preview = (
    <div
      ref={previewRef}
      className="flex flex-col items-center gap-4 p-4 sm:p-6"
      style={{ backgroundColor: tokens.pageBg }}
    >
      <div className={cn(state.viewport === "both" && "flex flex-wrap items-start justify-center gap-6")}>
        {showDesktop ? <ProfileCard kind="desktop" previewerState={state} /> : null}
        {showMobile ? <ProfileCard kind="mobile" previewerState={state} /> : null}
      </div>
      {state.showSafeZone ? <SafeZoneLegend textColor={tokens.legendText} /> : null}
    </div>
  );

  return (
    <PreviewWorkspace
      title="LinkedIn Profile Banner & Headshot Previewer"
      description="Check your 1584 × 396 banner against the desktop and mobile profile-photo safe zones before you upload."
      badge="1584 × 396 · 4:1"
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="linkedin-profile-banner.png"
      onShare={buildShareLink}
      onReset={reset}
      onApplyBrand={handleApplyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}
