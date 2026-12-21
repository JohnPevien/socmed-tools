import { useRef, type ReactNode } from "react";
import {
  BadgeCheck,
  Bookmark,
  Check,
  ChevronRight,
  ChevronUp,
  Ellipsis,
  Globe,
  Heart,
  ImagePlus,
  LayoutGrid,
  MessageCircle,
  Moon,
  Music2,
  Plus,
  Send,
  Share2,
  Sun,
  ThumbsUp,
  TriangleAlert,
  X,
  type LucideIcon,
} from "lucide-react";
import { CharCountBar } from "@/components/shared/CharCountBar";
import { ImageDropzone } from "@/components/shared/ImageDropzone";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  AD_PLACEMENTS,
  CTA_OPTIONS,
  auditAdCopy,
  getPlacementMeta,
  normalizeHandle,
  resolveCreativeForPlacement,
  truncateAdCopy,
  type AdPlacement,
} from "./helpers";

type ThemeMode = "light" | "dark";
type FeedAspect = "1:1" | "4:5";

type MetaTikTokAdState = {
  placement: AdPlacement;
  theme: ThemeMode;
  showSafeZones: boolean;
  advertiserName: string;
  handle: string;
  avatarDataUrl: string;
  verified: boolean;
  feedCreativeDataUrl: string;
  verticalCreativeDataUrl: string;
  feedAspect: FeedAspect;
  primaryText: string;
  headline: string;
  description: string;
  displayDomain: string;
  cta: string;
  ctaColor: string;
};

const DEFAULT_STATE: MetaTikTokAdState = {
  placement: "facebook-feed",
  theme: "light",
  showSafeZones: false,
  advertiserName: "Golden Hour Studio",
  handle: "goldenhour.studio",
  avatarDataUrl: "",
  verified: true,
  feedCreativeDataUrl: "",
  verticalCreativeDataUrl: "",
  feedAspect: "1:1",
  primaryText:
    "New season, same slow mornings. Small-batch prints from the coast — free shipping through Sunday on every order over $75.",
  headline: "The New Collection Is Here",
  description: "Small-batch coastal prints",
  displayDomain: "brand.com",
  cta: "Learn More",
  ctaColor: "#fe2c55",
};

interface FeedPalette {
  card: string;
  text: string;
  secondary: string;
  divider: string;
  footerTint: string;
  ctaBackground: string;
  ctaText: string;
}

const FB_PALETTES: Record<ThemeMode, FeedPalette> = {
  light: {
    card: "#ffffff",
    text: "#050505",
    secondary: "#65676b",
    divider: "#e4e6eb",
    footerTint: "#f0f2f5",
    ctaBackground: "#e4e6eb",
    ctaText: "#050505",
  },
  dark: {
    card: "#242526",
    text: "#e4e6eb",
    secondary: "#b0b3b8",
    divider: "#3e4042",
    footerTint: "#3a3b3c",
    ctaBackground: "#4e4f50",
    ctaText: "#e4e6eb",
  },
};

interface IgPalette {
  card: string;
  text: string;
  secondary: string;
  divider: string;
}

const IG_PALETTES: Record<ThemeMode, IgPalette> = {
  light: { card: "#ffffff", text: "#262626", secondary: "#737373", divider: "#dbdbdb" },
  dark: { card: "#000000", text: "#f5f5f5", secondary: "#a8a8a8", divider: "#262626" },
};

const FEED_GRADIENT = "linear-gradient(135deg,#1877f2,#7b2ff7 55%,#e1306c)";
const STORY_GRADIENT = "linear-gradient(160deg,#f09433,#dc2743 55%,#bc1888)";
const REEL_GRADIENT = "linear-gradient(160deg,#833ab4,#fd1d1d 60%,#fcb045)";
const TIKTOK_GRADIENT = "linear-gradient(150deg,#161617,#2b2b2e 58%,#8a1226 115%)";

function ControlSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Field({ id, label, children }: { id?: string; label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

function SwitchRow({
  label,
  checked,
  onCheckedChange,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Label>{label}</Label>
      <Switch aria-label={label} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

function SegButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
        active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function VerifiedBadge() {
  return (
    <BadgeCheck
      aria-label="Verified account"
      className="size-4 shrink-0 fill-[#0095f6] text-white"
    />
  );
}

function Avatar({
  src,
  name,
  className,
}: {
  src: string;
  name: string;
  className?: string;
}) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase() ?? "")
      .join("") || "AD";
  if (src) {
    return <img src={src} alt="" className={cn("shrink-0 rounded-full object-cover", className)} />;
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full text-xs font-bold text-white",
        className,
      )}
      style={{ background: "linear-gradient(135deg,#f09433,#dc2743,#cc2366)" }}
    >
      {initials}
    </span>
  );
}

function CreativeMedia({
  src,
  aspectRatio,
  title,
  dimensionLabel,
  gradient,
  showSafeZones,
  className,
}: {
  src: string;
  aspectRatio: string;
  title: string;
  dimensionLabel: string;
  gradient: string;
  showSafeZones: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn("relative w-full overflow-hidden bg-neutral-900", className)}
      style={{ aspectRatio }}
    >
      {src ? (
        <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center text-white"
          style={{ background: gradient }}
        >
          <ImagePlus aria-hidden="true" className="size-8 opacity-90" />
          <p className="px-4 text-sm font-semibold">{title}</p>
          <p className="text-xs text-white/80">{dimensionLabel}</p>
        </div>
      )}
      {showSafeZones ? (
        <div className="pointer-events-none absolute inset-3 rounded-md border-2 border-dashed border-red-400">
          <span className="absolute left-2 top-2 rounded bg-red-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
            Safe zone
          </span>
        </div>
      ) : null}
    </div>
  );
}

function SafeZoneBands({ topLabel, bottomLabel }: { topLabel: string; bottomLabel: string }) {
  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[13%] border-b-2 border-dashed border-red-400 bg-red-500/15">
        <span className="absolute left-3 top-9 rounded bg-red-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
          {topLabel}
        </span>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[24%] border-t-2 border-dashed border-red-400 bg-red-500/15">
        <span className="absolute bottom-2 left-3 rounded bg-red-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
          {bottomLabel}
        </span>
      </div>
    </>
  );
}

function RailItem({ Icon, label, subLabel }: { Icon: LucideIcon; label: string; subLabel?: string }) {
  return (
    <div className="flex flex-col items-center gap-0.5 text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.65)]">
      <Icon aria-hidden="true" fill="currentColor" className="size-8" />
      <span className="text-[11px] font-medium leading-none">{subLabel ?? label}</span>
    </div>
  );
}

function AudioDisc({ src, name }: { src: string; name: string }) {
  return (
    <div className="flex flex-col items-center gap-0.5 text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.65)]">
      <div className="relative size-10 overflow-hidden rounded-full border-2 border-neutral-800 bg-black">
        <div className="absolute inset-0 animate-spin [animation-duration:5s]">
          {src ? (
            <img src={src} alt="" className="h-full w-full rounded-full object-cover" />
          ) : (
            <span
              aria-hidden="true"
              className="flex h-full w-full items-center justify-center rounded-full text-[10px] font-bold text-white"
              style={{ background: "linear-gradient(135deg,#f09433,#dc2743,#cc2366)" }}
            >
              {name.slice(0, 1).toUpperCase() || "A"}
            </span>
          )}
        </div>
        <span className="absolute left-1/2 top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black" />
      </div>
      <span className="sr-only">Original sound by {name}</span>
    </div>
  );
}

export default function MetaTikTokAdPreviewer() {
  const previewRef = useRef<HTMLDivElement | null>(null);
  const { state, setState, updateField, reset, buildShareLink } = useToolState(
    "meta-tiktok-ad-previewer",
    DEFAULT_STATE,
  );
  const { profile } = useBrandProfile();

  const meta = getPlacementMeta(state.placement);
  const warnings = auditAdCopy(
    { primaryText: state.primaryText, headline: state.headline, description: state.description },
    state.placement,
  );
  const advertiserDisplay = state.advertiserName.trim() || "Advertiser";
  const displayHandle = normalizeHandle(state.handle) || "advertiser";
  const atHandle = `@${displayHandle}`;
  const ctaLabel = state.cta.trim() || "Learn More";
  const barColor = /^#[0-9a-fA-F]{6}$/.test(state.ctaColor) ? state.ctaColor : "#fe2c55";
  const resolvedCreative = resolveCreativeForPlacement(
    state.placement,
    state.feedCreativeDataUrl,
    state.verticalCreativeDataUrl,
  );
  const feedAspectCss = state.feedAspect === "1:1" ? "1 / 1" : "4 / 5";
  const feedDimensionLabel =
    state.feedAspect === "1:1" ? "1080 × 1080 · 1:1" : "1080 × 1350 · 4:5";
  const primary125 = truncateAdCopy(state.primaryText, 125);
  const primary100 = truncateAdCopy(state.primaryText, 100);
  const headlineVisible = truncateAdCopy(state.headline, 40);
  const descriptionVisible = truncateAdCopy(state.description, 30);
  const domainDisplay = state.displayDomain.trim() || "brand.com";
  const fbPalette = FB_PALETTES[state.theme];
  const igPalette = IG_PALETTES[state.theme];

  const applyBrand = () => {
    const hasBrandFields = Boolean(
      profile.displayName ||
        profile.handle ||
        profile.headline ||
        profile.bio ||
        profile.website ||
        profile.location ||
        profile.avatarDataUrl,
    );
    setState((prev) => {
      const next = { ...prev };
      if (profile.displayName.trim()) next.advertiserName = profile.displayName.trim();
      const brandHandle = normalizeHandle(profile.handle);
      if (brandHandle) next.handle = brandHandle;
      if (profile.avatarDataUrl) next.avatarDataUrl = profile.avatarDataUrl;
      if (hasBrandFields) next.verified = profile.verified;
      const site = profile.website
        .trim()
        .replace(/^[a-z][a-z0-9+.-]*:\/\//i, "")
        .replace(/^www\./i, "")
        .split(/[/?#]/)[0];
      if (site) next.displayDomain = site;
      return next;
    });
  };

  const renderFacebookFeed = () => (
    <div
      className="w-[500px] max-w-full overflow-hidden rounded-lg border shadow-sm"
      style={{ background: fbPalette.card, color: fbPalette.text, borderColor: fbPalette.divider }}
    >
      <div className="flex items-center gap-2.5 px-3.5 pt-3">
        <Avatar src={state.avatarDataUrl} name={advertiserDisplay} className="size-10" />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 text-[15px] font-semibold leading-snug">
            <span className="truncate">{advertiserDisplay}</span>
            {state.verified ? <VerifiedBadge /> : null}
          </p>
          <p
            className="flex items-center gap-1 text-[13px] leading-snug"
            style={{ color: fbPalette.secondary }}
          >
            Sponsored <span aria-hidden="true">·</span> <Globe aria-hidden="true" className="size-3.5" />
          </p>
        </div>
        <Ellipsis aria-hidden="true" className="size-5 shrink-0" style={{ color: fbPalette.secondary }} />
      </div>
      <p className="whitespace-pre-wrap break-words px-3.5 pb-3 pt-2 text-[15px] leading-snug">
        {primary125.visible}
        {primary125.isTruncated ? (
          <>
            {"… "}
            <span className="font-medium" style={{ color: "#1877f2" }}>
              See more
            </span>
          </>
        ) : null}
      </p>
      <div className="border-y" style={{ borderColor: fbPalette.divider }}>
        <CreativeMedia
          src={resolvedCreative}
          aspectRatio={feedAspectCss}
          title="Feed creative"
          dimensionLabel={feedDimensionLabel}
          gradient={FEED_GRADIENT}
          showSafeZones={state.showSafeZones}
        />
      </div>
      <div className="flex items-center gap-3 px-3.5 py-3" style={{ background: fbPalette.footerTint }}>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px]" style={{ color: fbPalette.secondary }}>
            {domainDisplay}
          </p>
          <p className="truncate text-[15px] font-semibold leading-snug">
            {headlineVisible.visible}
            {headlineVisible.isTruncated ? "…" : ""}
          </p>
          {state.description.trim() ? (
            <p className="truncate text-[13px]" style={{ color: fbPalette.secondary }}>
              {descriptionVisible.visible}
              {descriptionVisible.isTruncated ? "…" : ""}
            </p>
          ) : null}
        </div>
        <span
          className="shrink-0 rounded-md px-4 py-2 text-sm font-semibold"
          style={{ background: fbPalette.ctaBackground, color: fbPalette.ctaText }}
        >
          {ctaLabel}
        </span>
      </div>
      <div
        className="flex items-center border-t px-3.5 py-2 text-[13px] font-medium"
        style={{ borderColor: fbPalette.divider, color: fbPalette.secondary }}
      >
        <span className="flex flex-1 items-center justify-center gap-1.5">
          <ThumbsUp aria-hidden="true" className="size-4" /> Like
        </span>
        <span className="flex flex-1 items-center justify-center gap-1.5">
          <MessageCircle aria-hidden="true" className="size-4" /> Comment
        </span>
        <span className="flex flex-1 items-center justify-center gap-1.5">
          <Share2 aria-hidden="true" className="size-4" /> Share
        </span>
      </div>
    </div>
  );

  const renderInstagramFeed = () => (
    <div
      className="w-[500px] max-w-full overflow-hidden rounded-xl border shadow-sm"
      style={{ background: igPalette.card, color: igPalette.text, borderColor: igPalette.divider }}
    >
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <span className="inline-flex shrink-0 rounded-full bg-gradient-to-tr from-amber-500 via-pink-600 to-purple-600 p-[2.5px]">
          <Avatar src={state.avatarDataUrl} name={advertiserDisplay} className="size-8 bg-white" />
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="flex items-center gap-1 text-sm font-semibold">
            <span className="truncate">{atHandle}</span>
            {state.verified ? <VerifiedBadge /> : null}
          </p>
          <p className="text-xs" style={{ color: igPalette.secondary }}>
            Sponsored
          </p>
        </div>
        <Ellipsis aria-hidden="true" className="size-5 shrink-0" />
      </div>
      <CreativeMedia
        src={resolvedCreative}
        aspectRatio={feedAspectCss}
        title="Feed creative"
        dimensionLabel={feedDimensionLabel}
        gradient={FEED_GRADIENT}
        showSafeZones={state.showSafeZones}
      />
      <div
        className="flex h-11 items-center justify-center gap-1 text-[15px] font-semibold text-white"
        style={{ background: barColor }}
      >
        {ctaLabel}
        <ChevronRight aria-hidden="true" className="size-4" />
      </div>
      <div className="flex items-center gap-4 px-3 pt-2.5">
        <Heart aria-hidden="true" className="size-6" />
        <MessageCircle aria-hidden="true" className="size-6" />
        <Send aria-hidden="true" className="size-6" />
        <span className="flex-1" />
        <Bookmark aria-hidden="true" className="size-6" />
      </div>
      <p className="whitespace-pre-wrap break-words px-3 pb-3 pt-1.5 text-sm leading-snug">
        <span className="font-semibold">{atHandle}</span> {primary125.visible}
        {primary125.isTruncated ? <span style={{ color: igPalette.secondary }}>… more</span> : null}
      </p>
    </div>
  );

  const renderInstagramStory = () => (
    <div
      className="relative w-[340px] max-w-full overflow-hidden rounded-[22px] bg-black text-white shadow-xl"
      style={{ aspectRatio: "9 / 16" }}
    >
      <CreativeMedia
        src={resolvedCreative}
        aspectRatio="9 / 16"
        title="Story creative"
        dimensionLabel="1080 × 1920 · 9:16"
        gradient={STORY_GRADIENT}
        showSafeZones={false}
        className="absolute inset-0 h-full"
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/50 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/60 to-transparent" />
      <div className="absolute inset-0 flex flex-col">
        <div className="flex gap-1 px-3 pt-3">
          {[0, 1, 2].map((index) => (
            <span
              key={index}
              aria-hidden="true"
              className={cn("h-[3px] flex-1 rounded-full", index === 0 ? "bg-white" : "bg-white/40")}
            />
          ))}
        </div>
        <div className="flex items-center gap-2 px-3 pt-2.5">
          <Avatar
            src={state.avatarDataUrl}
            name={advertiserDisplay}
            className="size-8 ring-2 ring-white/80"
          />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-semibold [text-shadow:0_1px_4px_rgba(0,0,0,0.65)]">
              {atHandle}
            </p>
            <p className="text-[11px] text-white/85 [text-shadow:0_1px_4px_rgba(0,0,0,0.65)]">
              Sponsored
            </p>
          </div>
          <X aria-hidden="true" className="size-5 shrink-0 drop-shadow" />
        </div>
        <div className="flex-1" />
        <div className="flex flex-col items-center gap-2 px-4 pb-5">
          <span className="text-[11px] font-medium uppercase tracking-wide text-white/85 [text-shadow:0_1px_4px_rgba(0,0,0,0.65)]">
            {domainDisplay}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black shadow-lg">
            {ctaLabel}
            <ChevronUp aria-hidden="true" className="size-4" />
          </span>
        </div>
      </div>
      {state.showSafeZones ? (
        <SafeZoneBands topLabel="Header zone — keep clear" bottomLabel="CTA pill zone" />
      ) : null}
    </div>
  );

  const renderInstagramReel = () => (
    <div
      className="relative w-[340px] max-w-full overflow-hidden rounded-[22px] bg-black text-white shadow-xl"
      style={{ aspectRatio: "9 / 16" }}
    >
      <CreativeMedia
        src={resolvedCreative}
        aspectRatio="9 / 16"
        title="Reel creative"
        dimensionLabel="1080 × 1920 · 9:16"
        gradient={REEL_GRADIENT}
        showSafeZones={false}
        className="absolute inset-0 h-full"
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/45 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />
      <div className="absolute bottom-48 right-2.5 z-10 flex flex-col items-center gap-4">
        <RailItem Icon={Heart} label="Like" subLabel="24.1K" />
        <RailItem Icon={MessageCircle} label="Comment" subLabel="312" />
        <RailItem Icon={Send} label="Share" />
        <RailItem Icon={Bookmark} label="Save" />
        <AudioDisc src={state.avatarDataUrl} name={advertiserDisplay} />
      </div>
      <div className="absolute inset-x-3 bottom-3 z-10">
        <div className="flex items-center gap-2">
          <Avatar
            src={state.avatarDataUrl}
            name={advertiserDisplay}
            className="size-8 ring-2 ring-white/80"
          />
          <span className="truncate text-sm font-semibold [text-shadow:0_1px_4px_rgba(0,0,0,0.65)]">
            {atHandle}
          </span>
          {state.verified ? <VerifiedBadge /> : null}
          <span className="shrink-0 rounded-full bg-black/45 px-2 py-0.5 text-[11px] font-medium">
            Sponsored
          </span>
        </div>
        <p className="mt-1.5 whitespace-pre-wrap break-words pr-14 text-sm leading-snug [text-shadow:0_1px_4px_rgba(0,0,0,0.65)]">
          {primary125.visible}
          {primary125.isTruncated ? "…" : ""}
        </p>
        <div
          className="mt-2.5 flex h-11 items-center justify-center gap-1 rounded-full text-[15px] font-semibold text-white shadow-lg"
          style={{ background: barColor }}
        >
          {ctaLabel}
          <ChevronRight aria-hidden="true" className="size-4" />
        </div>
      </div>
      {state.showSafeZones ? (
        <SafeZoneBands topLabel="Top UI zone — keep clear" bottomLabel="CTA bar zone" />
      ) : null}
    </div>
  );

  const renderTikTokFeed = () => (
    <div
      className="relative w-[340px] max-w-full overflow-hidden rounded-[22px] bg-black text-white shadow-xl"
      style={{ aspectRatio: "9 / 16" }}
    >
      <CreativeMedia
        src={resolvedCreative}
        aspectRatio="9 / 16"
        title="TikTok creative"
        dimensionLabel="1080 × 1920 · 9:16"
        gradient={TIKTOK_GRADIENT}
        showSafeZones={false}
        className="absolute inset-0 h-full"
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/45 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />
      <div className="absolute inset-x-0 top-3.5 z-10 flex items-center justify-center gap-5 text-sm">
        <span className="font-medium text-white/70 [text-shadow:0_1px_4px_rgba(0,0,0,0.65)]">
          Following
        </span>
        <span className="border-b-[3px] border-white pb-0.5 font-bold [text-shadow:0_1px_4px_rgba(0,0,0,0.65)]">
          For You
        </span>
      </div>
      <div className="absolute bottom-48 right-2.5 z-10 flex flex-col items-center gap-4">
        <div className="relative mb-1">
          <Avatar
            src={state.avatarDataUrl}
            name={advertiserDisplay}
            className="size-12 ring-2 ring-white"
          />
          <span className="absolute -bottom-2 left-1/2 flex size-4 -translate-x-1/2 items-center justify-center rounded-full bg-[#fe2c55] text-white">
            <Plus aria-hidden="true" className="size-3" />
          </span>
        </div>
        <RailItem Icon={Heart} label="Like" subLabel="48.2K" />
        <RailItem Icon={MessageCircle} label="Comment" subLabel="1,204" />
        <RailItem Icon={Share2} label="Share" subLabel="Share" />
        <AudioDisc src={state.avatarDataUrl} name={advertiserDisplay} />
      </div>
      <div className="absolute inset-x-3 bottom-3 z-10">
        <div className="pr-16">
          <span className="inline-flex rounded-[4px] border border-white/40 bg-black/45 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
            Sponsored
          </span>
          <p className="mt-1.5 truncate text-[17px] font-bold leading-snug [text-shadow:0_1px_4px_rgba(0,0,0,0.65)]">
            {atHandle}
          </p>
          <p className="mt-0.5 whitespace-pre-wrap break-words text-sm leading-snug [text-shadow:0_1px_4px_rgba(0,0,0,0.65)]">
            {primary100.visible}
            {primary100.isTruncated ? "…" : ""}
          </p>
          <p className="mt-1.5 flex items-center gap-1.5 text-xs [text-shadow:0_1px_4px_rgba(0,0,0,0.65)]">
            <Music2 aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="truncate">
              {advertiserDisplay} · original sound
            </span>
          </p>
        </div>
        <div
          className="mt-2.5 flex h-10 items-center justify-center gap-1 rounded-md text-[15px] font-semibold text-white shadow-lg"
          style={{ background: barColor }}
        >
          {ctaLabel}
          <ChevronRight aria-hidden="true" className="size-4" />
        </div>
      </div>
      {state.showSafeZones ? (
        <SafeZoneBands topLabel="Top UI zone — keep clear" bottomLabel="CTA bar zone" />
      ) : null}
    </div>
  );

  const preview =
    state.placement === "instagram-feed"
      ? renderInstagramFeed()
      : state.placement === "instagram-story"
        ? renderInstagramStory()
        : state.placement === "instagram-reel"
          ? renderInstagramReel()
          : state.placement === "tiktok-feed"
            ? renderTikTokFeed()
            : renderFacebookFeed();

  const controls = (
    <>
      <ControlSection title="Advertiser">
        <ImageDropzone
          label="Advertiser avatar"
          hint="Drag & drop or click to browse"
          compact
          value={state.avatarDataUrl || null}
          onChange={(dataUrl) => updateField("avatarDataUrl", dataUrl ?? "")}
        />
        <Field id="ad-advertiser-name" label="Advertiser / Page name">
          <Input
            id="ad-advertiser-name"
            value={state.advertiserName}
            onChange={(event) => updateField("advertiserName", event.target.value)}
            placeholder="Your brand name"
          />
        </Field>
        <Field id="ad-handle" label="Handle">
          <Input
            id="ad-handle"
            value={state.handle}
            onChange={(event) => updateField("handle", event.target.value)}
            placeholder="your.handle"
          />
        </Field>
        <SwitchRow
          label="Verified badge"
          checked={state.verified}
          onCheckedChange={(checked) => updateField("verified", checked)}
        />
        <p className="text-xs text-muted-foreground">
          Use Apply Brand in the toolbar to pull the name, handle, avatar, verified status, and
          domain from your brand profile.
        </p>
      </ControlSection>

      <ControlSection title="Creative">
        <p className="text-xs text-muted-foreground">
          {meta.label} · {meta.aspectRatio} · {meta.recommendedDimensions} · CTA: {meta.ctaStyle}
        </p>
        <ImageDropzone
          label="Feed creative (1:1 / 4:5)"
          hint="1080 × 1080 or 1080 × 1350 for Facebook and Instagram feed"
          compact
          value={state.feedCreativeDataUrl || null}
          onChange={(dataUrl) => updateField("feedCreativeDataUrl", dataUrl ?? "")}
        />
        <ImageDropzone
          label="Vertical creative (9:16)"
          hint="1080 × 1920 for Story, Reel, and TikTok"
          compact
          value={state.verticalCreativeDataUrl || null}
          onChange={(dataUrl) => updateField("verticalCreativeDataUrl", dataUrl ?? "")}
        />
        {!meta.isVertical ? (
          <Field label="Feed creative aspect">
            <div className="inline-flex items-center gap-1 self-start rounded-md border bg-muted p-0.5">
              <SegButton active={state.feedAspect === "1:1"} onClick={() => updateField("feedAspect", "1:1")}>
                1:1 Square
              </SegButton>
              <SegButton active={state.feedAspect === "4:5"} onClick={() => updateField("feedAspect", "4:5")}>
                4:5 Portrait
              </SegButton>
            </div>
          </Field>
        ) : null}
        <p className="text-xs text-muted-foreground">
          If only one creative is uploaded it is reused for every placement.
        </p>
      </ControlSection>

      <ControlSection title="Ad Copy & CTA">
        <Field id="ad-primary-text" label="Primary text">
          <Textarea
            id="ad-primary-text"
            rows={4}
            value={state.primaryText}
            onChange={(event) => updateField("primaryText", event.target.value)}
            placeholder="The words above the creative…"
          />
        </Field>
        <CharCountBar
          label={
            state.placement === "tiktok-feed"
              ? "TikTok ad text"
              : "Primary text above the fold"
          }
          current={state.primaryText.length}
          max={meta.primaryTextLimit}
          foldAt={meta.primaryTextLimit >= 125 ? 125 : undefined}
        />
        <Field id="ad-headline" label="Headline">
          <Input
            id="ad-headline"
            value={state.headline}
            onChange={(event) => updateField("headline", event.target.value)}
            placeholder="Bold headline for the link strip"
          />
        </Field>
        <CharCountBar label="Headline" current={state.headline.length} max={40} />
        <Field id="ad-description" label="Description">
          <Input
            id="ad-description"
            value={state.description}
            onChange={(event) => updateField("description", event.target.value)}
            placeholder="One short supporting line"
          />
        </Field>
        <CharCountBar label="Description" current={state.description.length} max={30} />
        <Field id="ad-domain" label="Display domain">
          <Input
            id="ad-domain"
            value={state.displayDomain}
            onChange={(event) => updateField("displayDomain", event.target.value)}
            placeholder="brand.com"
          />
        </Field>
        <Field id="ad-cta" label="Call-to-action button">
          <Select
            id="ad-cta"
            value={state.cta}
            onChange={(event) => updateField("cta", event.target.value)}
          >
            {CTA_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="ad-cta-color" label="CTA bar accent color">
          <div className="flex items-center gap-2">
            <Input
              type="color"
              aria-label="CTA accent color picker"
              value={barColor}
              onChange={(event) => updateField("ctaColor", event.target.value)}
              className="h-9 w-14 shrink-0 cursor-pointer p-1"
            />
            <Input
              id="ad-cta-color"
              value={state.ctaColor}
              onChange={(event) => updateField("ctaColor", event.target.value)}
              placeholder="#fe2c55"
            />
          </div>
        </Field>
        {warnings.length > 0 ? (
          <div className="space-y-1.5 rounded-md border border-amber-500/40 bg-amber-500/10 p-3">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-amber-700 dark:text-amber-400">
              <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
              Copy hints
            </p>
            <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
              {warnings.map((warning) => (
                <li key={warning.code}>{warning.message}</li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="flex items-center gap-1.5 text-xs text-emerald-600">
            <Check aria-hidden="true" className="size-4 shrink-0" />
            Copy fits the recommended lengths for this placement.
          </p>
        )}
      </ControlSection>
    </>
  );

  const toolbarExtra = (
    <>
      <div
        className="inline-flex flex-wrap items-center gap-1 rounded-md border bg-muted p-1"
        role="group"
        aria-label="Ad placement"
      >
        {AD_PLACEMENTS.map((placement) => (
          <SegButton
            key={placement}
            active={state.placement === placement}
            onClick={() => updateField("placement", placement)}
          >
            {getPlacementMeta(placement).label}
          </SegButton>
        ))}
      </div>
      <div
        className="inline-flex items-center gap-1 rounded-md border bg-muted p-1"
        role="group"
        aria-label="Feed theme"
      >
        <SegButton active={state.theme === "light"} onClick={() => updateField("theme", "light")}>
          <Sun aria-hidden="true" className="size-3.5" /> Light
        </SegButton>
        <SegButton active={state.theme === "dark"} onClick={() => updateField("theme", "dark")}>
          <Moon aria-hidden="true" className="size-3.5" /> Dark
        </SegButton>
      </div>
      <button
        type="button"
        aria-pressed={state.showSafeZones}
        onClick={() => updateField("showSafeZones", !state.showSafeZones)}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors",
          state.showSafeZones
            ? "border-primary bg-primary text-primary-foreground"
            : "bg-background text-muted-foreground hover:bg-accent hover:text-foreground",
        )}
      >
        <LayoutGrid aria-hidden="true" className="size-3.5" />
        Safe zones
      </button>
    </>
  );

  return (
    <PreviewWorkspace
      title="Meta (IG/FB) & TikTok Ad Previewer"
      description="Preview one set of ad copy and creative across Facebook Feed, Instagram Feed, Story and Reel, and TikTok in-feed placements."
      badge={meta.label}
      controls={controls}
      preview={<div ref={previewRef}>{preview}</div>}
      previewRef={previewRef}
      exportFilename={`meta-tiktok-ad-${state.placement}.png`}
      onShare={buildShareLink}
      onReset={reset}
      onApplyBrand={applyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}
