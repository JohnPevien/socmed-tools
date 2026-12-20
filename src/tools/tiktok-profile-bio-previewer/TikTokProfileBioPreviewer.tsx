import { useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  BatteryFull,
  Bell,
  Check,
  ChevronDown,
  ChevronUp,
  Instagram,
  LayoutGrid,
  Link2,
  Lock,
  MessageCircle,
  Music,
  Pin,
  Play,
  Plus,
  Share2,
  ShoppingBag,
  Signal,
  Trash2,
  UserPlus,
  Wifi,
  Youtube,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { CharCountBar } from "@/components/shared/CharCountBar";
import { ImageDropzone } from "@/components/shared/ImageDropzone";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { platformSpecs } from "@/data/platform-specs";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  analyzeTikTokBio,
  enforceMaxPinned,
  formatTikTokLinkDisplay,
  TIKTOK_BIO_MAX_LINES,
  TIKTOK_MAX_PINNED,
} from "./helpers";

/* ------------------------------------------------------------------ */
/* Types & defaults                                                    */
/* ------------------------------------------------------------------ */

type TikTokTheme = "light" | "dark";

interface TikTokVideoTile {
  id: string;
  title: string;
  views: string;
  pinned: boolean;
  coverDataUrl: string;
  coverGradient: string;
}

type ToolState = {
  theme: TikTokTheme;
  avatarDataUrl: string;
  displayName: string;
  handle: string;
  verified: boolean;
  following: string;
  followers: string;
  likes: string;
  bio: string;
  linkUrl: string;
  linkEligible: boolean;
  showShowcase: boolean;
  showQnA: boolean;
  showInstagram: boolean;
  showYoutube: boolean;
  videos: TikTokVideoTile[];
};

const BIO_MAX_CHARS = platformSpecs.tiktok.bio.maxCharacters;

const COVER_GRADIENTS = [
  "linear-gradient(165deg, #fe2c55 0%, #ff7a59 55%, #ffb199 100%)",
  "linear-gradient(165deg, #111111 0%, #25f4ee 130%)",
  "linear-gradient(165deg, #7c3aed 0%, #fe2c55 120%)",
  "linear-gradient(165deg, #0ea5e9 0%, #22d3ee 120%)",
  "linear-gradient(165deg, #f59e0b 0%, #ef4444 120%)",
  "linear-gradient(165deg, #10b981 0%, #0ea5e9 120%)",
  "linear-gradient(165deg, #ec4899 0%, #8b5cf6 120%)",
  "linear-gradient(165deg, #334155 0%, #fe2c55 130%)",
] as const;

function makeVideo(
  id: string,
  title: string,
  views: string,
  pinned: boolean,
  gradientIndex: number,
): TikTokVideoTile {
  return {
    id,
    title,
    views,
    pinned,
    coverDataUrl: "",
    coverGradient: COVER_GRADIENTS[gradientIndex % COVER_GRADIENTS.length],
  };
}

const DEFAULT_STATE: ToolState = {
  theme: "light",
  avatarDataUrl: "",
  displayName: "Maya Chen",
  handle: "maya.creates",
  verified: true,
  following: "312",
  followers: "248.6K",
  likes: "4.2M",
  bio: "Creator tips & NYC vlogs\nNew videos Tue-Sun\nBusiness: maya@example.com",
  linkUrl: "https://www.mayachen.com/links",
  linkEligible: true,
  showShowcase: false,
  showQnA: false,
  showInstagram: true,
  showYoutube: true,
  videos: [
    makeVideo("v1", "GRWM in 60 seconds", "1.4M", true, 0),
    makeVideo("v2", "3 editing tricks I use", "82.3K", true, 1),
    makeVideo("v3", "A day in NYC", "912K", false, 2),
    makeVideo("v4", "Rating street food", "45.1K", false, 3),
    makeVideo("v5", "My studio tour", "2.3M", false, 4),
    makeVideo("v6", "POV: deadline week", "317K", false, 5),
  ],
};

const MAX_VIDEOS = 12;
const MIN_VIDEOS = 6;
const TIKTOK_RED = "#fe2c55";
const TIKTOK_CYAN = "#20d5ec";
const TIKTOK_FONT =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

interface ThemeTokens {
  bg: string;
  text: string;
  muted: string;
  faint: string;
  border: string;
  buttonBg: string;
  buttonText: string;
  mutedButtonBg: string;
}

const THEME_TOKENS: Record<TikTokTheme, ThemeTokens> = {
  light: {
    bg: "#ffffff",
    text: "#161823",
    muted: "rgba(22, 24, 35, 0.5)",
    faint: "rgba(22, 24, 35, 0.34)",
    border: "rgba(22, 24, 35, 0.08)",
    buttonBg: "#f1f1f2",
    buttonText: "#161823",
    mutedButtonBg: "#f1f1f2",
  },
  dark: {
    bg: "#121212",
    text: "#ffffff",
    muted: "rgba(255, 255, 255, 0.5)",
    faint: "rgba(255, 255, 255, 0.34)",
    border: "rgba(255, 255, 255, 0.12)",
    buttonBg: "rgba(255, 255, 255, 0.08)",
    buttonText: "#ffffff",
    mutedButtonBg: "rgba(255, 255, 255, 0.08)",
  },
};

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return parts
    .slice(0, 2)
    .map((part) => (part[0] ?? "").toUpperCase())
    .join("");
}

function VerifiedBadge() {
  return (
    <span
      aria-label="Verified account"
      title="Verified account"
      className="inline-flex size-[18px] shrink-0 items-center justify-center rounded-full"
      style={{ backgroundColor: TIKTOK_CYAN }}
    >
      <Check aria-hidden="true" className="size-3 text-white" strokeWidth={3.5} />
    </span>
  );
}

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}

function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
}: SegmentedProps<T>) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div
        role="group"
        aria-label={label}
        className="inline-flex items-center rounded-md border bg-muted p-0.5"
      >
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded px-2 py-0.5 text-xs font-medium text-muted-foreground transition-colors",
              value === option.value && "bg-background text-foreground shadow-sm",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ControlSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

interface SwitchRowProps {
  id: string;
  label: string;
  hint?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

function SwitchRow({ id, label, hint, checked, onCheckedChange }: SwitchRowProps) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <Label htmlFor={id}>{label}</Label>
        {hint ? (
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{hint}</p>
        ) : null}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Phone preview                                                       */
/* ------------------------------------------------------------------ */

interface PhonePreviewProps {
  state: ToolState;
  bioAnalysis: ReturnType<typeof analyzeTikTokBio>;
  activeTab: string;
  onTabChange: (tab: string) => void;
}

function PhonePreview({ state, bioAnalysis, activeTab, onTabChange }: PhonePreviewProps) {
  const theme = THEME_TOKENS[state.theme];
  const displayName = state.displayName.trim() || "Your Name";
  const handle = state.handle.trim().replace(/^@+/, "") || "yourhandle";
  const bioLines = state.bio ? state.bio.split(/\r\n|\r|\n/) : [];
  const visibleBioLines = bioLines.slice(0, TIKTOK_BIO_MAX_LINES);
  const hiddenLineCount = Math.max(0, bioLines.length - TIKTOK_BIO_MAX_LINES);
  const linkLabel = formatTikTokLinkDisplay(state.linkUrl);

  const iconToggles = [
    { show: state.showShowcase, label: "Showcase", Icon: ShoppingBag },
    { show: state.showQnA, label: "Q&A", Icon: MessageCircle },
    { show: state.showInstagram, label: "Instagram", Icon: Instagram },
    { show: state.showYoutube, label: "YouTube", Icon: Youtube },
  ] as const;
  const visibleIcons = iconToggles.filter((entry) => entry.show);

  return (
    <div
      className="relative shrink-0 select-none overflow-hidden rounded-[44px] border-[10px] border-black text-left shadow-2xl"
      style={{
        width: 375,
        backgroundColor: theme.bg,
        color: theme.text,
        fontFamily: TIKTOK_FONT,
      }}
    >
      {/* Dynamic island */}
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-[10px] z-30 h-[26px] w-[100px] -translate-x-1/2 rounded-full bg-black"
      />

      {/* Status bar */}
      <div className="flex items-center justify-between px-6 pb-1 pt-3 text-[13px] font-semibold">
        <span>9:41</span>
        <span className="flex items-center gap-1.5" aria-hidden="true">
          <Signal className="size-[15px]" />
          <Wifi className="size-[15px]" />
          <BatteryFull className="size-[18px]" />
        </span>
      </div>

      {/* Top bar */}
      <div className="relative flex items-center px-4 py-2">
        <ArrowLeft aria-hidden="true" className="size-[22px]" />
        <span className="pointer-events-none absolute left-1/2 flex -translate-x-1/2 items-center gap-1 text-[17px] font-bold">
          {handle}
          <ChevronDown aria-hidden="true" className="size-4" />
        </span>
        <span className="ml-auto flex items-center gap-4">
          <Bell aria-hidden="true" className="size-[21px]" />
          <Share2 aria-hidden="true" className="size-[21px]" />
        </span>
      </div>

      {/* Avatar, name, handle */}
      <div className="flex flex-col items-center px-6 pt-2 text-center">
        <div
          className="grid size-[96px] place-items-center overflow-hidden rounded-full text-[34px] font-bold text-white"
          style={{ backgroundColor: state.avatarDataUrl ? undefined : TIKTOK_RED }}
        >
          {state.avatarDataUrl ? (
            <img src={state.avatarDataUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            initialsOf(displayName)
          )}
        </div>
        <p className="mt-3 flex max-w-full items-center gap-1.5 text-[17px] font-bold leading-tight">
          <span className="truncate">{displayName}</span>
          {state.verified ? <VerifiedBadge /> : null}
        </p>
        <p className="mt-0.5 text-[13px]" style={{ color: theme.muted }}>
          @{handle}
        </p>
      </div>

      {/* Stats row */}
      <div className="mx-auto mt-4 grid w-[280px] grid-cols-3 text-center">
        {[
          { value: state.following.trim() || "0", label: "Following" },
          { value: state.followers.trim() || "0", label: "Followers" },
          { value: state.likes.trim() || "0", label: "Likes" },
        ].map((stat) => (
          <div key={stat.label}>
            <p className="text-[16px] font-bold leading-tight">{stat.value}</p>
            <p className="text-[12px]" style={{ color: theme.muted }}>
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      {/* Follow / Message actions */}
      <div className="mx-6 mt-4 flex gap-2">
        <span
          className="flex h-[46px] flex-1 items-center justify-center rounded-[4px] text-[16px] font-bold text-white"
          style={{ backgroundColor: TIKTOK_RED }}
        >
          Follow
        </span>
        <span
          className="flex h-[46px] flex-1 items-center justify-center rounded-[4px] text-[16px] font-semibold"
          style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
        >
          Message
        </span>
        <span
          className="flex h-[46px] w-[46px] items-center justify-center rounded-[4px]"
          style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
          aria-label="Suggested accounts"
        >
          <UserPlus aria-hidden="true" className="size-5" />
        </span>
      </div>

      {/* Bio (clipped at 5 lines, as TikTok renders it) */}
      <div className="px-8 pt-3 text-center">
        {visibleBioLines.length > 0 ? (
          <p className="whitespace-pre-wrap text-[13px] leading-[1.35]" style={{ color: theme.text }}>
            {visibleBioLines.join("\n")}
          </p>
        ) : (
          <p className="text-[13px]" style={{ color: theme.faint }}>
            No bio yet
          </p>
        )}
        {bioAnalysis.isOverLines && hiddenLineCount > 0 ? (
          <p className="mt-1 text-[11px] font-medium" style={{ color: TIKTOK_RED }}>
            +{hiddenLineCount} more {hiddenLineCount === 1 ? "line" : "lines"} clipped by TikTok
          </p>
        ) : null}

        {/* Link-in-bio: tappable only for eligible accounts */}
        {linkLabel ? (
          state.linkEligible ? (
            <p className="mt-1.5 flex items-center justify-center gap-1 text-[13px] font-bold">
              <Link2 aria-hidden="true" className="size-[14px] shrink-0" />
              <span className="truncate">{linkLabel}</span>
            </p>
          ) : (
            <p className="mt-1.5 text-[13px]" style={{ color: theme.muted }}>
              <span className="truncate">{linkLabel}</span>
            </p>
          )
        ) : null}

        {/* Showcase / Q&A / social shortcuts */}
        {visibleIcons.length > 0 ? (
          <div className="mt-3 flex items-center justify-center gap-5">
            {visibleIcons.map(({ label, Icon }) => (
              <span
                key={label}
                aria-label={label}
                title={label}
                className="grid size-9 place-items-center rounded-full"
                style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
              >
                <Icon aria-hidden="true" className="size-[18px]" />
              </span>
            ))}
          </div>
        ) : null}
      </div>

      {/* Profile tabs */}
      <div
        className="mt-4 flex"
        style={{ borderBottom: `1px solid ${theme.border}` }}
        role="tablist"
        aria-label="Profile tabs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "videos"}
          onClick={() => onTabChange("videos")}
          className="relative flex flex-1 items-center justify-center gap-1.5 py-2.5 text-[14px]"
          style={{
            color: activeTab === "videos" ? theme.text : theme.muted,
            fontWeight: activeTab === "videos" ? 700 : 400,
          }}
        >
          <LayoutGrid aria-hidden="true" className="size-[18px]" />
          Videos
          {activeTab === "videos" ? (
            <span
              className="absolute bottom-0 left-1/2 h-[2px] w-8 -translate-x-1/2"
              style={{ backgroundColor: theme.text }}
            />
          ) : null}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "liked"}
          onClick={() => onTabChange("liked")}
          className="relative flex flex-1 items-center justify-center gap-1.5 py-2.5 text-[14px]"
          style={{
            color: activeTab === "liked" ? theme.text : theme.muted,
            fontWeight: activeTab === "liked" ? 700 : 400,
          }}
        >
          <Lock aria-hidden="true" className="size-4" />
          Liked
          {activeTab === "liked" ? (
            <span
              className="absolute bottom-0 left-1/2 h-[2px] w-8 -translate-x-1/2"
              style={{ backgroundColor: theme.text }}
            />
          ) : null}
        </button>
      </div>

      {/* Video grid / liked placeholder */}
      {activeTab === "videos" ? (
        <div className="grid grid-cols-3 gap-[2px] pb-1 pt-[2px]">
          {state.videos.map((video) => (
            <div
              key={video.id}
              className="relative aspect-[3/4] overflow-hidden"
              style={{ background: video.coverDataUrl ? undefined : video.coverGradient }}
            >
              {video.coverDataUrl ? (
                <img src={video.coverDataUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
              ) : null}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-10"
                style={{
                  backgroundImage:
                    "linear-gradient(to bottom, rgb(0 0 0 / 0.35), transparent)",
                }}
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-12"
                style={{
                  backgroundImage: "linear-gradient(to top, rgb(0 0 0 / 0.45), transparent)",
                }}
              />
              {video.pinned ? (
                <span
                  className="absolute left-1 top-1 flex items-center gap-0.5 rounded-[3px] px-1.5 py-[3px] text-[10px] font-bold leading-none text-white"
                  style={{ backgroundColor: TIKTOK_RED }}
                >
                  <Pin aria-hidden="true" className="size-[10px]" fill="currentColor" />
                  Pinned
                </span>
              ) : null}
              {video.title.trim() ? (
                <p className="absolute inset-x-1.5 top-6 line-clamp-2 text-[12px] font-bold leading-tight text-white [text-shadow:0_1px_3px_rgb(0_0_0/0.6)]">
                  {video.title.trim()}
                </p>
              ) : null}
              <span className="absolute bottom-1 left-1.5 flex items-center gap-1 text-[11px] font-semibold text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.7)]">
                <Play aria-hidden="true" className="size-3" fill="currentColor" />
                {video.views.trim() || "0"}
              </span>
              <Music
                aria-hidden="true"
                className="absolute bottom-1 right-1.5 size-3.5 text-white/80"
              />
            </div>
          ))}
        </div>
      ) : (
        <div
          className="flex flex-col items-center gap-2 px-6 py-14 text-center"
          style={{ color: theme.muted }}
        >
          <Lock aria-hidden="true" className="size-7" />
          <p className="text-[13px] font-semibold" style={{ color: theme.text }}>
            Liked videos are private
          </p>
          <p className="max-w-[240px] text-[12px] leading-relaxed">
            TikTok only shows this creator's own liked videos to them behind the
            lock.
          </p>
        </div>
      )}

      {/* Home indicator */}
      <div className="flex justify-center pb-2 pt-3" aria-hidden="true">
        <span className="h-[5px] w-[130px] rounded-full bg-black/25 dark:bg-white/40" />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tool root                                                           */
/* ------------------------------------------------------------------ */

export default function TikTokProfileBioPreviewer() {
  const previewRef = useRef<HTMLDivElement | null>(null);
  const { profile: brand } = useBrandProfile();
  const { state, setState, updateField, reset, buildShareLink } = useToolState(
    "tiktok-profile-bio-previewer",
    DEFAULT_STATE,
  );
  const [activeTab, setActiveTab] = useState("videos");
  const [pinNotice, setPinNotice] = useState<string | null>(null);

  const bioAnalysis = analyzeTikTokBio(state.bio, BIO_MAX_CHARS, TIKTOK_BIO_MAX_LINES);
  const pinnedCount = state.videos.filter((video) => video.pinned).length;

  const applyBrand = () => {
    setState((prev) => ({
      ...prev,
      displayName: brand.displayName.trim() ? brand.displayName : prev.displayName,
      handle: brand.handle.trim() ? brand.handle.replace(/^@+/, "") : prev.handle,
      bio: brand.bio.trim() ? brand.bio.slice(0, BIO_MAX_CHARS) : prev.bio,
      linkUrl: brand.website.trim() ? brand.website : prev.linkUrl,
      avatarDataUrl: brand.avatarDataUrl ? brand.avatarDataUrl : prev.avatarDataUrl,
      verified: brand.verified ? true : prev.verified,
    }));
  };

  const updateVideo = (id: string, patch: Partial<TikTokVideoTile>) => {
    setState((prev) => ({
      ...prev,
      videos: prev.videos.map((video) =>
        video.id === id ? { ...video, ...patch } : video,
      ),
    }));
  };

  const togglePin = (video: TikTokVideoTile) => {
    const next = enforceMaxPinned(state.videos, video.id, TIKTOK_MAX_PINNED);
    const nextVideo = next.find((entry) => entry.id === video.id);
    if (!video.pinned && nextVideo && !nextVideo.pinned) {
      setPinNotice(
        `TikTok allows up to ${TIKTOK_MAX_PINNED} pinned videos - unpin one first, then pin this video.`,
      );
      return;
    }
    setPinNotice(null);
    setState((prev) => ({ ...prev, videos: next }));
  };

  const moveVideo = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= state.videos.length) return;
    setState((prev) => {
      const videos = [...prev.videos];
      const [moved] = videos.splice(index, 1);
      if (!moved) return prev;
      videos.splice(targetIndex, 0, moved);
      return { ...prev, videos };
    });
  };

  const addVideo = () => {
    if (state.videos.length >= MAX_VIDEOS) return;
    setPinNotice(null);
    setState((prev) => {
      if (prev.videos.length >= MAX_VIDEOS) return prev;
      const maxSuffix = prev.videos.reduce((max, video) => {
        const match = /^v(\d+)$/.exec(video.id);
        return match ? Math.max(max, Number(match[1])) : max;
      }, 0);
      const nextId = maxSuffix + 1;
      return {
        ...prev,
        videos: [
          ...prev.videos,
          makeVideo(`v${nextId}`, "New video", "0", false, prev.videos.length),
        ],
      };
    });
  };

  const removeVideo = (id: string) => {
    if (state.videos.length <= MIN_VIDEOS) return;
    setPinNotice(null);
    setState((prev) => {
      if (prev.videos.length <= MIN_VIDEOS) return prev;
      return { ...prev, videos: prev.videos.filter((video) => video.id !== id) };
    });
  };

  const bioAuditMessages: { text: string; tone: "ok" | "warn" }[] = [];
  if (bioAnalysis.isOverChars) {
    bioAuditMessages.push({
      text: `Over the ${BIO_MAX_CHARS}-character limit by ${bioAnalysis.charCount - BIO_MAX_CHARS} - TikTok caps bios at ${BIO_MAX_CHARS} characters.`,
      tone: "warn",
    });
  }
  if (bioAnalysis.isOverLines) {
    bioAuditMessages.push({
      text: `Over the ${TIKTOK_BIO_MAX_LINES}-line limit by ${bioAnalysis.lineCount - TIKTOK_BIO_MAX_LINES} - TikTok clips lines ${TIKTOK_BIO_MAX_LINES + 1}+, so viewers never see them.`,
      tone: "warn",
    });
  }
  if (bioAuditMessages.length === 0) {
    bioAuditMessages.push({
      text: `Within TikTok limits - up to ${BIO_MAX_CHARS} characters across max ${TIKTOK_BIO_MAX_LINES} lines. Press Enter in the bio to break lines.`,
      tone: "ok",
    });
  }

  const controls = (
    <>
      <ControlSection title="Profile header">
        <ImageDropzone
          compact
          value={state.avatarDataUrl || null}
          label="Upload avatar"
          hint="Square image, shown as a circle"
          onChange={(url) => updateField("avatarDataUrl", url ?? "")}
        />
        <div className="space-y-1.5">
          <Label htmlFor="tt-display-name">Display name</Label>
          <Input
            id="tt-display-name"
            value={state.displayName}
            onChange={(event) => updateField("displayName", event.target.value)}
            placeholder="Your Name"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tt-handle">Username</Label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              @
            </span>
            <Input
              id="tt-handle"
              className="pl-7"
              value={state.handle}
              onChange={(event) =>
                updateField("handle", event.target.value.replace(/^@+/, ""))
              }
              placeholder="yourhandle"
            />
          </div>
        </div>
        <SwitchRow
          id="tt-verified"
          label="Verified badge"
          hint="Cyan check shown next to the display name."
          checked={state.verified}
          onCheckedChange={(checked) => updateField("verified", checked)}
        />
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="tt-following">Following</Label>
            <Input
              id="tt-following"
              value={state.following}
              onChange={(event) => updateField("following", event.target.value)}
              placeholder="312"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tt-followers">Followers</Label>
            <Input
              id="tt-followers"
              value={state.followers}
              onChange={(event) => updateField("followers", event.target.value)}
              placeholder="248.6K"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tt-likes">Likes</Label>
            <Input
              id="tt-likes"
              value={state.likes}
              onChange={(event) => updateField("likes", event.target.value)}
              placeholder="4.2M"
            />
          </div>
        </div>
      </ControlSection>

      <ControlSection title="Bio & link-in-bio">
        <div className="space-y-1.5">
          <Label htmlFor="tt-bio">Bio</Label>
          <Textarea
            id="tt-bio"
            rows={4}
            value={state.bio}
            onChange={(event) => updateField("bio", event.target.value)}
            placeholder={"Creator tips\nNew videos every week"}
          />
          <CharCountBar
            current={bioAnalysis.charCount}
            max={BIO_MAX_CHARS}
            label="Bio characters"
          />
          <div
            className={cn(
              "space-y-1.5 rounded-md border px-3 py-2 text-xs leading-relaxed",
              bioAuditMessages[0]?.tone === "ok"
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-rose-300 bg-rose-50 text-rose-900",
            )}
          >
            <p className="font-semibold">Line-break audit</p>
            <p>
              Characters: {bioAnalysis.charCount} / {BIO_MAX_CHARS}
              {bioAnalysis.isOverChars ? " - over limit" : ""} · Lines:{" "}
              {bioAnalysis.lineCount} / {TIKTOK_BIO_MAX_LINES}
              {bioAnalysis.isOverLines ? " - over limit" : ""}
            </p>
            {bioAuditMessages.map((message) => (
              <p key={message.text} role={message.tone === "warn" ? "alert" : undefined}>
                {message.text}
              </p>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tt-link">Link-in-bio URL</Label>
          <Input
            id="tt-link"
            value={state.linkUrl}
            onChange={(event) => updateField("linkUrl", event.target.value)}
            placeholder="https://your-link.com"
          />
          {state.linkUrl.trim() ? (
            state.linkEligible ? (
              <p className="text-xs leading-relaxed text-muted-foreground">
                Shown as a tappable link:{" "}
                <span className="font-semibold text-foreground">
                  {formatTikTokLinkDisplay(state.linkUrl)}
                </span>{" "}
                with the link icon, truncated to fit one line.
              </p>
            ) : (
              <p
                role="alert"
                className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900"
              >
                Not clickable: TikTok only makes bio links tappable for
                accounts with 1,000+ followers or a Business account. Under
                that bar the URL renders as plain text - toggle "Clickable
                bio link" in the toolbar above the preview to compare.
              </p>
            )
          ) : (
            <p className="text-xs text-muted-foreground">
              No link set - add a URL to preview the tappable bio link.
            </p>
          )}
        </div>
        <SwitchRow
          id="tt-showcase"
          label="Showcase icon"
          hint="Creator shop / product showcase shortcut."
          checked={state.showShowcase}
          onCheckedChange={(checked) => updateField("showShowcase", checked)}
        />
        <SwitchRow
          id="tt-qna"
          label="Q&A icon"
          hint="Question box shortcut under the bio."
          checked={state.showQnA}
          onCheckedChange={(checked) => updateField("showQnA", checked)}
        />
        <SwitchRow
          id="tt-instagram"
          label="Instagram icon"
          checked={state.showInstagram}
          onCheckedChange={(checked) => updateField("showInstagram", checked)}
        />
        <SwitchRow
          id="tt-youtube"
          label="YouTube icon"
          checked={state.showYoutube}
          onCheckedChange={(checked) => updateField("showYoutube", checked)}
        />
      </ControlSection>

      <ControlSection title={`Video covers (${state.videos.length}/${MAX_VIDEOS})`}>
        <p className="text-xs leading-relaxed text-muted-foreground">
          3-column grid of 3:4 covers. Pin up to {TIKTOK_MAX_PINNED} videos -
          TikTok caps pinned videos at {TIKTOK_MAX_PINNED}. Currently{" "}
          {pinnedCount} of {TIKTOK_MAX_PINNED} pinned.
        </p>
        {pinNotice ? (
          <p
            role="alert"
            className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900"
          >
            {pinNotice}
          </p>
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full"
          disabled={state.videos.length >= MAX_VIDEOS}
          onClick={addVideo}
        >
          <Plus aria-hidden="true" />
          Add video ({state.videos.length}/{MAX_VIDEOS})
        </Button>
        {state.videos.map((video, index) => (
          <div
            key={video.id}
            className="space-y-2 rounded-md border bg-card p-3"
          >
            <div className="flex items-center gap-1">
              <span className="mr-auto text-xs font-semibold">
                Video {index + 1}
                {video.pinned ? (
                  <span
                    className="ml-2 rounded-[3px] px-1.5 py-0.5 text-[10px] font-bold text-white"
                    style={{ backgroundColor: TIKTOK_RED }}
                  >
                    Pinned
                  </span>
                ) : null}
              </span>
              <Button
                type="button"
                variant={video.pinned ? "default" : "outline"}
                size="sm"
                className="h-7 px-2 text-[11px]"
                aria-pressed={video.pinned}
                aria-label={`${video.pinned ? "Unpin" : "Pin"} video ${index + 1}`}
                onClick={() => togglePin(video)}
              >
                <Pin aria-hidden="true" className="size-3.5" />
                {video.pinned ? "Unpin" : "Pin"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7"
                disabled={index === 0}
                aria-label={`Move video ${index + 1} up`}
                onClick={() => moveVideo(index, -1)}
              >
                <ChevronUp aria-hidden="true" className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7"
                disabled={index === state.videos.length - 1}
                aria-label={`Move video ${index + 1} down`}
                onClick={() => moveVideo(index, 1)}
              >
                <ChevronDown aria-hidden="true" className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7"
                disabled={state.videos.length <= MIN_VIDEOS}
                aria-label={`Remove video ${index + 1}`}
                onClick={() => removeVideo(video.id)}
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </Button>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`tt-video-title-${video.id}`}>Cover title</Label>
              <Input
                id={`tt-video-title-${video.id}`}
                value={video.title}
                onChange={(event) =>
                  updateVideo(video.id, { title: event.target.value })
                }
                placeholder="GRWM in 60 seconds"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`tt-video-views-${video.id}`}>View count</Label>
              <Input
                id={`tt-video-views-${video.id}`}
                value={video.views}
                onChange={(event) =>
                  updateVideo(video.id, { views: event.target.value })
                }
                placeholder="82.3K"
              />
            </div>
            <ImageDropzone
              compact
              value={video.coverDataUrl || null}
              label="Upload cover (3:4)"
              hint="Crops to the 3:4 tile in the grid"
              onChange={(url) =>
                updateVideo(video.id, { coverDataUrl: url ?? "" })
              }
            />
          </div>
        ))}
        <p className="text-xs text-muted-foreground">
          Tiles keep their sample gradient cover until you upload an image -
          the title text always overlays the cover.
        </p>
      </ControlSection>
    </>
  );

  const toolbarExtra = (
    <>
      <SegmentedControl<TikTokTheme>
        label="Theme"
        value={state.theme}
        options={[
          { value: "light", label: "Light" },
          { value: "dark", label: "Dark" },
        ]}
        onChange={(value) => updateField("theme", value)}
      />
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          Clickable bio link (1,000+ followers / Business)
        </span>
        <Switch
          aria-label="Clickable link-in-bio eligibility"
          checked={state.linkEligible}
          onCheckedChange={(checked) => updateField("linkEligible", checked)}
        />
        <span className="text-xs text-muted-foreground">
          {state.linkEligible ? "Tappable link" : "Plain text"}
        </span>
      </div>
      <span className="text-xs text-muted-foreground">
        {pinnedCount}/{TIKTOK_MAX_PINNED} pinned · {state.videos.length}/{" "}
        {MAX_VIDEOS} videos
      </span>
    </>
  );

  const preview = (
    <div ref={previewRef} className="flex justify-center">
      <PhonePreview
        state={state}
        bioAnalysis={bioAnalysis}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />
    </div>
  );

  return (
    <PreviewWorkspace
      title="TikTok Profile & Bio Previewer"
      description="Preview a TikTok mobile profile: audit the 80-character, 5-line bio, compare clickable vs plain link-in-bio text, and arrange pinned 3:4 video covers. Everything stays in your browser."
      badge="80-char bio · 3:4 covers"
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="tiktok-profile-bio-preview.png"
      onShare={buildShareLink}
      onReset={reset}
      onApplyBrand={applyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}
