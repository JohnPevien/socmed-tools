import { useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Eye,
  Link2,
  MapPin,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CharCountBar } from "@/components/shared/CharCountBar";
import { ImageDropzone } from "@/components/shared/ImageDropzone";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  buildBannerTransformStyle,
  countXBioChars,
  evaluateXBannerResolution,
  getXAvatarOverlapMetrics,
  X_BIO_MAX_LENGTH,
  type XAvatarOverlapMetrics,
  type XProfileViewport,
} from "./helpers";

/* ------------------------------------------------------------------ */
/* Types & defaults                                                    */
/* ------------------------------------------------------------------ */

type XViewportMode = "desktop" | "mobile" | "side-by-side";
type XTheme = "light" | "dim" | "lights-out";
type XVerified = "none" | "blue" | "gold" | "gray";
type XAvatarShape = "circle" | "square";

type ToolState = {
  bannerDataUrl: string;
  bannerWidth: number;
  bannerHeight: number;
  bannerFocalX: number;
  bannerFocalY: number;
  bannerZoom: number;
  avatarDataUrl: string;
  avatarWidth: number;
  avatarHeight: number;
  avatarShape: XAvatarShape;
  viewport: XViewportMode;
  theme: XTheme;
  showSafeZone: boolean;
  displayName: string;
  handle: string;
  verified: XVerified;
  bio: string;
  location: string;
  website: string;
  joinedDate: string;
  following: string;
  followers: string;
};

const DEFAULT_STATE: ToolState = {
  bannerDataUrl: "",
  bannerWidth: 0,
  bannerHeight: 0,
  bannerFocalX: 50,
  bannerFocalY: 50,
  bannerZoom: 1,
  avatarDataUrl: "",
  avatarWidth: 0,
  avatarHeight: 0,
  avatarShape: "circle",
  viewport: "desktop",
  theme: "light",
  showSafeZone: true,
  displayName: "Your Name",
  handle: "yourhandle",
  verified: "blue",
  bio: "Building in public. Previewing my 1500x500 header before it goes live.",
  location: "San Francisco, CA",
  website: "example.com",
  joinedDate: "March 2020",
  following: "128",
  followers: "12.4K",
};

const X_FONT =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const X_ACCENT = "#1d9bf0";

interface XThemeTokens {
  label: string;
  bg: string;
  text: string;
  muted: string;
  border: string;
  buttonBg: string;
  buttonText: string;
}

const THEME_TOKENS: Record<XTheme, XThemeTokens> = {
  light: {
    label: "Light",
    bg: "#ffffff",
    text: "#0f1419",
    muted: "#536471",
    border: "#eff3f4",
    buttonBg: "#0f1419",
    buttonText: "#ffffff",
  },
  dim: {
    label: "Dim",
    bg: "#15202b",
    text: "#f7f9f9",
    muted: "#8b98a5",
    border: "#38444d",
    buttonBg: "#eff3f4",
    buttonText: "#0f1419",
  },
  "lights-out": {
    label: "Lights Out",
    bg: "#000000",
    text: "#e7e9ea",
    muted: "#71767b",
    border: "#2f3336",
    buttonBg: "#eff3f4",
    buttonText: "#0f1419",
  },
};

const PROFILE_TABS = ["Posts", "Replies", "Highlights", "Media", "Likes"] as const;

const VERIFIED_COLORS: Record<Exclude<XVerified, "none">, string> = {
  blue: "#1d9bf0",
  gold: "#c9a227",
  gray: "#71767b",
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

function VerifiedBadge({ kind }: { kind: XVerified }) {
  if (kind === "none") return null;
  return (
    <span
      aria-label={`${kind} verified`}
      title={`${kind} verified`}
      className="inline-flex shrink-0 items-center justify-center rounded-full"
      style={{
        backgroundColor: VERIFIED_COLORS[kind],
        width: 18,
        height: 18,
      }}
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
              value === option.value &&
                "bg-background text-foreground shadow-sm",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

interface FramingSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (value: number) => void;
}

function FramingSlider({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: FramingSliderProps) {
  const sliderId = `x-banner-${label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")}`;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <Label htmlFor={sliderId}>{label}</Label>
        <span className="text-xs tabular-nums text-muted-foreground">{display}</span>
      </div>
      <input
        id={sliderId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full accent-sky-500"
      />
    </div>
  );
}

function ControlSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Safe-zone overlay                                                   */
/* ------------------------------------------------------------------ */

function SafeZoneOverlay({
  metrics,
  shape,
}: {
  metrics: XAvatarOverlapMetrics;
  shape: XAvatarShape;
}) {
  const isMobile = metrics.viewport === "mobile";
  const bandHeightPx = isMobile ? 34 : 22;
  const safeLeftPct = metrics.leftPct + metrics.avatarWidthPct + 5;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
      {/* Top-edge status/nav exclusion band */}
      <div
        className="absolute inset-x-0 top-0"
        style={{
          height: bandHeightPx,
          backgroundImage:
            "repeating-linear-gradient(45deg, rgb(225 29 72 / 0.35) 0 8px, rgb(225 29 72 / 0.15) 8px 16px)",
        }}
      >
        <span className="absolute left-1 top-1 rounded bg-rose-600/90 px-1 py-px text-[9px] font-semibold text-white">
          {isMobile ? "Status / nav exclusion" : "Top-edge exclusion"}
        </span>
      </div>

      {/* Avatar overlap cutout (clipped at the banner's bottom edge) */}
      <div
        className="absolute border-2 border-dashed border-rose-500 bg-rose-500/15"
        style={{
          left: `${metrics.leftPct}%`,
          width: `${metrics.avatarWidthPct}%`,
          aspectRatio: "1",
          bottom: 0,
          transform: `translateY(${metrics.avatarDiameterPx - metrics.overlapPx}px)`,
          borderRadius: shape === "circle" ? "9999px" : "8px",
        }}
      >
        <span className="absolute left-1/2 top-1 -translate-x-1/2 whitespace-nowrap rounded bg-rose-600/90 px-1 py-px text-[9px] font-semibold text-white">
          Avatar covers
        </span>
      </div>

      {/* Center-right text/logo safe area */}
      <div
        className="absolute flex items-center justify-center rounded-md border-2 border-dashed border-emerald-500 bg-emerald-500/10"
        style={{
          left: `${safeLeftPct}%`,
          right: "4%",
          top: "20%",
          bottom: "16%",
        }}
      >
        <span className="whitespace-nowrap rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
          Text / logo safe area
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Profile card (one viewport)                                         */
/* ------------------------------------------------------------------ */

interface XProfileCardProps {
  viewport: XProfileViewport;
  state: ToolState;
  activeTab: string;
  onTabChange: (tab: string) => void;
}

function XProfileCard({ viewport, state, activeTab, onTabChange }: XProfileCardProps) {
  const theme = THEME_TOKENS[state.theme] ?? THEME_TOKENS.light;
  const bannerStyle = buildBannerTransformStyle(
    state.bannerFocalX,
    state.bannerFocalY,
    state.bannerZoom,
  );
  const metrics = getXAvatarOverlapMetrics(viewport);
  const isMobile = viewport === "mobile";
  const displayName = state.displayName.trim() || "Your Name";
  const handle = state.handle.trim().replace(/^@+/, "") || "yourhandle";
  const avatarBelowPx = metrics.avatarDiameterPx - metrics.overlapPx;
  const avatarRadius = state.avatarShape === "circle" ? "9999px" : "10px";
  const websiteLabel =
    state.website.trim().replace(/^https?:\/\//, "").replace(/\/$/, "") || "example.com";

  return (
    <div
      className="relative shrink-0 select-none overflow-hidden rounded-xl border text-left shadow-sm"
      style={{
        width: metrics.bannerWidthPx,
        backgroundColor: theme.bg,
        color: theme.text,
        borderColor: theme.border,
        fontFamily: X_FONT,
      }}
    >
      {/* Banner (1500x500 at 3:1) */}
      <div
        className="relative overflow-hidden"
        style={{ height: metrics.bannerHeightPx }}
      >
        {state.bannerDataUrl ? (
          <img
            src={state.bannerDataUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            style={{
              objectPosition: bannerStyle.objectPosition,
              transform: bannerStyle.transform,
              transformOrigin: bannerStyle.transformOrigin,
            }}
          />
        ) : (
          <div
            className="absolute inset-0 flex items-center justify-end pr-8"
            style={{
              backgroundImage:
                "linear-gradient(115deg, #0f1419 0%, #1d9bf0 55%, #794bc4 100%)",
              transform: bannerStyle.transform,
              transformOrigin: bannerStyle.transformOrigin,
            }}
          >
            <div className="text-right text-white">
              <p className="text-xl font-extrabold leading-tight">{displayName}</p>
              <p className="text-sm opacity-80">@{handle}</p>
              <p className="mt-1 text-[11px] uppercase tracking-widest opacity-70">
                1500 x 500 header
              </p>
            </div>
          </div>
        )}

        {isMobile ? (
          <div className="pointer-events-none absolute inset-x-2 top-2 z-20 flex items-center justify-between">
            <span className="grid size-9 place-items-center rounded-full bg-black/35 text-white backdrop-blur-sm">
              <ArrowLeft aria-hidden="true" className="size-[18px]" />
            </span>
            <span className="grid size-9 place-items-center rounded-full bg-black/35 text-white backdrop-blur-sm">
              <Search aria-hidden="true" className="size-[18px]" />
            </span>
          </div>
        ) : null}

        {state.showSafeZone ? (
          <SafeZoneOverlay metrics={metrics} shape={state.avatarShape} />
        ) : null}
      </div>

      {/* Avatar overlapping the banner's bottom-left */}
      <div
        className="absolute z-20 overflow-hidden"
        style={{
          left: metrics.leftPx,
          top: metrics.bannerHeightPx - metrics.overlapPx,
          width: metrics.avatarDiameterPx,
          height: metrics.avatarDiameterPx,
          borderRadius: avatarRadius,
          border: `4px solid ${theme.bg}`,
          backgroundColor: theme.border,
        }}
      >
        {state.avatarDataUrl ? (
          <img
            src={state.avatarDataUrl}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center font-bold text-white"
            style={{
              backgroundColor: X_ACCENT,
              fontSize: metrics.avatarDiameterPx / 3,
            }}
          >
            {initialsOf(displayName)}
          </div>
        )}
      </div>

      {/* Profile details */}
      <div
        className="px-4"
        style={{ paddingTop: avatarBelowPx + 12 }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-[20px] font-extrabold leading-tight">
              <span className="truncate">{displayName}</span>
              <VerifiedBadge kind={state.verified} />
            </p>
            <p className="text-[15px]" style={{ color: theme.muted }}>
              @{handle}
            </p>
          </div>
          <button
            type="button"
            className="shrink-0 rounded-full px-4 py-1.5 text-sm font-bold"
            style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
          >
            Follow
          </button>
        </div>

        {state.bio.trim() ? (
          <p className="mt-3 whitespace-pre-wrap text-[15px] leading-snug">
            {state.bio}
          </p>
        ) : null}

        <p
          className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px]"
          style={{ color: theme.muted }}
        >
          {state.location.trim() ? (
            <span className="inline-flex items-center gap-1">
              <MapPin aria-hidden="true" className="size-4" />
              {state.location.trim()}
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1" style={{ color: X_ACCENT }}>
            <Link2 aria-hidden="true" className="size-4" />
            {websiteLabel}
          </span>
          {state.joinedDate.trim() ? (
            <span className="inline-flex items-center gap-1">
              <CalendarDays aria-hidden="true" className="size-4" />
              Joined {state.joinedDate.trim()}
            </span>
          ) : null}
        </p>

        <p className="mt-3 text-[14px]" style={{ color: theme.muted }}>
          <span className="font-bold" style={{ color: theme.text }}>
            {state.following.trim() || "0"}
          </span>{" "}
          Following{" "}
          <span className="ml-3 font-bold" style={{ color: theme.text }}>
            {state.followers.trim() || "0"}
          </span>{" "}
          Followers
        </p>
      </div>

      {/* Profile tabs */}
      <div
        className="mt-4 flex"
        style={{ borderBottom: `1px solid ${theme.border}` }}
        role="tablist"
        aria-label="Profile tabs"
      >
        {PROFILE_TABS.map((tab) => {
          const active = tab === activeTab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(tab)}
              className="relative flex-1 px-1 py-3.5 text-center text-[15px] hover:bg-black/[0.03]"
              style={{
                color: active ? theme.text : theme.muted,
                fontWeight: active ? 700 : 400,
              }}
            >
              {tab}
              {active ? (
                <span
                  className="absolute bottom-0 left-1/2 h-1 w-14 -translate-x-1/2 rounded-full"
                  style={{ backgroundColor: X_ACCENT }}
                />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Sample first post */}
      <div className="flex gap-3 px-4 py-3">
        <div
          className="grid size-10 shrink-0 place-items-center overflow-hidden text-sm font-bold text-white"
          style={{ backgroundColor: X_ACCENT, borderRadius: avatarRadius }}
        >
          {state.avatarDataUrl ? (
            <img src={state.avatarDataUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            initialsOf(displayName)
          )}
        </div>
        <div className="min-w-0 text-[15px]">
          <p className="flex items-center gap-1 font-bold leading-tight">
            <span className="truncate">{displayName}</span>
            <VerifiedBadge kind={state.verified} />
            <span className="font-normal" style={{ color: theme.muted }}>
              @{handle} · 2h
            </span>
          </p>
          <p className="mt-0.5 leading-snug">
            Your next post will appear here. Keep headlines and logos inside
            the green safe area so the avatar never covers them.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tool root                                                           */
/* ------------------------------------------------------------------ */

export default function XProfileBannerPreviewer() {
  const previewRef = useRef<HTMLDivElement | null>(null);
  const { profile: brand } = useBrandProfile();
  const { state, setState, updateField, reset, buildShareLink } =
    useToolState("x-profile-banner-previewer", DEFAULT_STATE);
  const [activeTab, setActiveTab] = useState<string>("Posts");

  const bannerResolution =
    Boolean(state.bannerDataUrl) &&
    state.bannerWidth > 0 &&
    state.bannerHeight > 0
      ? evaluateXBannerResolution(state.bannerWidth, state.bannerHeight)
      : null;

  const applyBrand = () => {
    setState((prev) => ({
      ...prev,
      displayName: brand.displayName.trim() ? brand.displayName : prev.displayName,
      handle: brand.handle.trim()
        ? brand.handle.replace(/^@+/, "")
        : prev.handle,
      bio: brand.bio.trim()
        ? [...brand.bio].slice(0, X_BIO_MAX_LENGTH).join("")
        : prev.bio,
      location: brand.location.trim() ? brand.location : prev.location,
      website: brand.website.trim() ? brand.website : prev.website,
      avatarDataUrl: brand.avatarDataUrl ? brand.avatarDataUrl : prev.avatarDataUrl,
      verified: brand.verified ? "blue" : prev.verified,
    }));
  };

  const controls = (
    <>
      <ControlSection title="Header banner">
        <ImageDropzone
          value={state.bannerDataUrl || null}
          label="Upload header banner"
          hint="1500 x 500 recommended (3:1)"
          onChange={(url, meta) =>
            setState((prev) => ({
              ...prev,
              bannerDataUrl: url ?? "",
              bannerWidth: meta?.width ?? 0,
              bannerHeight: meta?.height ?? 0,
            }))
          }
        />
        {bannerResolution ? (
          <p
            role="status"
            className={cn(
              "rounded-md border px-3 py-2 text-xs leading-relaxed",
              bannerResolution.status === "ideal" &&
                "border-emerald-300 bg-emerald-50 text-emerald-900",
              bannerResolution.status === "acceptable" &&
                "border-amber-300 bg-amber-50 text-amber-900",
              bannerResolution.status === "low-res" &&
                "border-rose-300 bg-rose-50 text-rose-900",
            )}
          >
            {state.bannerWidth} x {state.bannerHeight}px.{" "}
            {bannerResolution.message}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            No banner yet - the preview shows a placeholder gradient. Upload
            an image to check its resolution against 1500 x 500.
          </p>
        )}
        <FramingSlider
          label="Focal X"
          value={state.bannerFocalX}
          min={0}
          max={100}
          step={1}
          display={`${state.bannerFocalX}%`}
          onChange={(value) => updateField("bannerFocalX", value)}
        />
        <FramingSlider
          label="Focal Y"
          value={state.bannerFocalY}
          min={0}
          max={100}
          step={1}
          display={`${state.bannerFocalY}%`}
          onChange={(value) => updateField("bannerFocalY", value)}
        />
        <FramingSlider
          label="Banner zoom"
          value={state.bannerZoom}
          min={1}
          max={1.6}
          step={0.01}
          display={`${state.bannerZoom.toFixed(2)}x`}
          onChange={(value) => updateField("bannerZoom", value)}
        />
      </ControlSection>

      <ControlSection title="Profile photo">
        <ImageDropzone
          compact
          value={state.avatarDataUrl || null}
          label="Upload avatar"
          hint="400 x 400 recommended"
          onChange={(url, meta) =>
            setState((prev) => ({
              ...prev,
              avatarDataUrl: url ?? "",
              avatarWidth: meta?.width ?? 0,
              avatarHeight: meta?.height ?? 0,
            }))
          }
        />
        {state.avatarWidth > 0 &&
        (state.avatarWidth < 400 || state.avatarHeight < 400) ? (
          <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {state.avatarWidth} x {state.avatarHeight}px is smaller than the
            recommended 400 x 400 and may look soft at 134px on desktop.
          </p>
        ) : null}
        <SegmentedControl<XAvatarShape>
          label="Shape"
          value={state.avatarShape}
          options={[
            { value: "circle", label: "Circle" },
            { value: "square", label: "Square (org)" },
          ]}
          onChange={(value) => updateField("avatarShape", value)}
        />
      </ControlSection>

      <ControlSection title="Profile details">
        <div className="space-y-1.5">
          <Label htmlFor="x-display-name">Display name</Label>
          <Input
            id="x-display-name"
            value={state.displayName}
            onChange={(event) => updateField("displayName", event.target.value)}
            placeholder="Your Name"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="x-handle">Handle</Label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              @
            </span>
            <Input
              id="x-handle"
              className="pl-7"
              value={state.handle}
              onChange={(event) =>
                updateField("handle", event.target.value.replace(/^@+/, ""))
              }
              placeholder="yourhandle"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="x-verified">Verified badge</Label>
          <select
            id="x-verified"
            value={state.verified}
            onChange={(event) =>
              updateField("verified", event.target.value as XVerified)
            }
            className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="none">None</option>
            <option value="blue">Blue (Premium)</option>
            <option value="gold">Gold (organization)</option>
            <option value="gray">Gray (government)</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="x-bio">Bio</Label>
          <Textarea
            id="x-bio"
            rows={3}
            value={state.bio}
            onChange={(event) => updateField("bio", event.target.value)}
            placeholder="Tell people who you are"
          />
          <CharCountBar
            current={countXBioChars(state.bio)}
            max={X_BIO_MAX_LENGTH}
            label="Bio"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="x-location">Location</Label>
            <Input
              id="x-location"
              value={state.location}
              onChange={(event) => updateField("location", event.target.value)}
              placeholder="City, Country"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="x-website">Website</Label>
            <Input
              id="x-website"
              value={state.website}
              onChange={(event) => updateField("website", event.target.value)}
              placeholder="example.com"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="x-joined">Joined date</Label>
          <Input
            id="x-joined"
            value={state.joinedDate}
            onChange={(event) => updateField("joinedDate", event.target.value)}
            placeholder="March 2020"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="x-following">Following</Label>
            <Input
              id="x-following"
              value={state.following}
              onChange={(event) => updateField("following", event.target.value)}
              placeholder="128"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="x-followers">Followers</Label>
            <Input
              id="x-followers"
              value={state.followers}
              onChange={(event) => updateField("followers", event.target.value)}
              placeholder="12.4K"
            />
          </div>
        </div>
      </ControlSection>
    </>
  );

  const toolbarExtra = (
    <>
      <SegmentedControl<XViewportMode>
        label="Viewport"
        value={state.viewport}
        options={[
          { value: "desktop", label: "Desktop" },
          { value: "mobile", label: "Mobile" },
          { value: "side-by-side", label: "Side-by-Side" },
        ]}
        onChange={(value) => updateField("viewport", value)}
      />
      <SegmentedControl<XTheme>
        label="Theme"
        value={state.theme}
        options={[
          { value: "light", label: "Light" },
          { value: "dim", label: "Dim" },
          { value: "lights-out", label: "Lights Out" },
        ]}
        onChange={(value) => updateField("theme", value)}
      />
      <Button
        type="button"
        variant={state.showSafeZone ? "default" : "outline"}
        size="sm"
        aria-pressed={state.showSafeZone}
        onClick={() => updateField("showSafeZone", !state.showSafeZone)}
      >
        <Eye aria-hidden="true" />
        Safe-Zone Overlay
      </Button>
    </>
  );

  const preview = (
    <div
      ref={previewRef}
      className="flex flex-wrap items-start justify-center gap-6"
    >
      {state.viewport !== "mobile" ? (
        state.viewport === "side-by-side" ? (
          <div className="flex flex-col items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Desktop - 600px column
            </span>
            <XProfileCard
              viewport="desktop"
              state={state}
              activeTab={activeTab}
              onTabChange={setActiveTab}
            />
          </div>
        ) : (
          <XProfileCard
            viewport="desktop"
            state={state}
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />
        )
      ) : null}
      {state.viewport !== "desktop" ? (
        state.viewport === "side-by-side" ? (
          <div className="flex flex-col items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Mobile - 375px
            </span>
            <XProfileCard
              viewport="mobile"
              state={state}
              activeTab={activeTab}
              onTabChange={setActiveTab}
            />
          </div>
        ) : (
          <XProfileCard
            viewport="mobile"
            state={state}
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />
        )
      ) : null}
    </div>
  );

  return (
    <PreviewWorkspace
      title="X Profile & Header Banner Previewer"
      description="Check a 1500x500 header against desktop and mobile avatar overlap, with safe zones and X themes. Everything stays in your browser."
      badge="1500 x 500"
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="x-profile-banner-preview.png"
      onShare={buildShareLink}
      onReset={reset}
      onApplyBrand={applyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}
