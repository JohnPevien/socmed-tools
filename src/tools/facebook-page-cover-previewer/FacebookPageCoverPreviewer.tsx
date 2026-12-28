import { useRef } from "react";
import { BadgeCheck, Image as ImageIcon, Moon, Sun } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { ImageDropzone } from "@/components/shared/ImageDropzone";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { platformSpecs } from "@/data/platform-specs";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  computeFacebookCoverSafeZones,
  evaluateFacebookCoverDimensions,
  type FacebookCoverDimensionStatus,
} from "./helpers";

type ViewMode = "compare" | "desktop" | "mobile" | "master-map";
type ThemeMode = "light" | "dark";

type FacebookCoverState = {
  coverImage: string;
  coverWidth: number;
  coverHeight: number;
  profileImage: string;
  focalX: number;
  focalY: number;
  zoom: number;
  pageName: string;
  verified: boolean;
  category: string;
  followers: string;
  following: string;
  ctaLabel: string;
  viewMode: ViewMode;
  showSafeZones: boolean;
  theme: ThemeMode;
};

const DEFAULT_STATE: FacebookCoverState = {
  coverImage: "",
  coverWidth: 0,
  coverHeight: 0,
  profileImage: "",
  focalX: 50,
  focalY: 50,
  zoom: 100,
  pageName: "Bloom Coffee Roasters",
  verified: true,
  category: "Local Business",
  followers: "12.4K",
  following: "328",
  ctaLabel: "Follow",
  viewMode: "compare",
  showSafeZones: true,
  theme: "light",
};

const VIEW_MODES: { id: ViewMode; label: string }[] = [
  { id: "compare", label: "Compare (Desktop + Mobile)" },
  { id: "desktop", label: "Desktop Wide (820×312)" },
  { id: "mobile", label: "Mobile Narrow (640×360)" },
  { id: "master-map", label: "Safe-Zone Master Map" },
];

const PAGE_CATEGORIES = [
  "Digital Creator",
  "Local Business",
  "Software Company",
  "Musician/Band",
  "Shopping & Retail",
  "Nonprofit Organization",
  "Community",
  "Personal Blog",
];

const CTA_OPTIONS = ["Follow", "Message", "Shop Now", "Learn More"];

const SAFE_ZONES = computeFacebookCoverSafeZones();

const THEMES = {
  light: {
    pageBg: "#f0f2f5",
    card: "#ffffff",
    text: "#050505",
    subtext: "#65676b",
    border: "#dddfe2",
  },
  dark: {
    pageBg: "#18191a",
    card: "#242526",
    text: "#e4e6eb",
    subtext: "#b0b3b8",
    border: "#3e4042",
  },
} as const;

type ThemeColors = (typeof THEMES)[ThemeMode];

const STATUS_LABELS: Record<FacebookCoverDimensionStatus, string> = {
  ideal: "Ideal master",
  acceptable: "Acceptable",
  "needs-crop": "Needs crop",
  "needs-upscale": "Too small",
  invalid: "Invalid size",
};

const STATUS_BADGE_CLASSES: Record<FacebookCoverDimensionStatus, string> = {
  ideal: "border-green-200 bg-green-100 text-green-800",
  acceptable: "border-blue-200 bg-blue-100 text-blue-800",
  "needs-crop": "border-amber-200 bg-amber-100 text-amber-900",
  "needs-upscale": "border-amber-200 bg-amber-100 text-amber-900",
  invalid: "border-red-200 bg-red-100 text-red-800",
};

function pct(fraction: number): string {
  return `${fraction * 100}%`;
}

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials = parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
  return initials || "FB";
}

function ZoneChip({
  label,
  backgroundColor,
  className,
}: {
  label: string;
  backgroundColor: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "pointer-events-none absolute z-20 rounded px-1.5 py-0.5 text-[10px] font-semibold leading-tight text-white shadow-sm",
        className,
      )}
      style={{ backgroundColor }}
    >
      {label}
    </span>
  );
}

function ZoneRect({
  left,
  top,
  width,
  height,
  borderColor,
  backgroundColor,
  solid = false,
}: {
  left: string;
  top: string;
  width: string;
  height: string;
  borderColor: string;
  backgroundColor: string;
  solid?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute z-10"
      style={{
        left,
        top,
        width,
        height,
        border: `${solid ? "3px solid" : "2px dashed"} ${borderColor}`,
        backgroundColor,
      }}
    />
  );
}

function ProfileAvatar({
  image,
  name,
  theme,
  sizeClassName,
}: {
  image: string;
  name: string;
  theme: ThemeColors;
  sizeClassName: string;
}) {
  return (
    <div
      className={cn(
        "relative z-10 shrink-0 overflow-hidden rounded-full border-4 shadow-sm",
        sizeClassName,
      )}
      style={{ borderColor: theme.card }}
    >
      {image ? (
        <img src={image} alt="" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-[#0866FF] text-xl font-bold text-white">
          {initialsFor(name)}
        </div>
      )}
    </div>
  );
}

type CoverVariant = "desktop" | "mobile" | "master";

function CoverCanvas({
  variant,
  state,
}: {
  variant: CoverVariant;
  state: FacebookCoverState;
}) {
  const zonesVisible = variant === "master" || state.showSafeZones;
  const desktop = SAFE_ZONES.desktop;
  const mobile = SAFE_ZONES.mobile;
  const universal = SAFE_ZONES.universal;

  return (
    <div
      className="relative w-full overflow-hidden"
      style={{
        aspectRatio:
          variant === "desktop"
            ? "820 / 312"
            : variant === "mobile"
              ? "640 / 360"
              : "820 / 360",
      }}
      aria-label={
        variant === "desktop"
          ? "Desktop cover preview, 820 by 312"
          : variant === "mobile"
            ? "Mobile cover preview, 640 by 360"
            : "Safe-zone master map, 820 by 360 master canvas"
      }
    >
      {state.coverImage ? (
        <img
          src={state.coverImage}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          style={{
            objectPosition: `${state.focalX}% ${state.focalY}%`,
            transform: `scale(${state.zoom / 100})`,
            transformOrigin: `${state.focalX}% ${state.focalY}%`,
          }}
        />
      ) : (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-white"
          style={{
            backgroundImage:
              "linear-gradient(120deg, #0866FF 0%, #2f6fed 45%, #42b72a 130%)",
          }}
        >
          <ImageIcon aria-hidden="true" className="size-8 opacity-80" />
          <span className="text-sm font-semibold">Upload a cover photo</span>
          <span className="text-xs opacity-80">
            820×360 master recommended · keep key content in the center 640×312
          </span>
        </div>
      )}

      {zonesVisible && variant === "master" ? (
        <>
          <ZoneRect
            left={pct(desktop.left)}
            top={pct(desktop.top)}
            width={pct(desktop.width)}
            height={pct(desktop.height)}
            borderColor="#0866FF"
            backgroundColor="rgb(8 102 255 / 0.08)"
          />
          <ZoneRect
            left={pct(mobile.left)}
            top={pct(mobile.top)}
            width={pct(mobile.width)}
            height={pct(mobile.height)}
            borderColor="#9333EA"
            backgroundColor="rgb(147 51 234 / 0.08)"
          />
          <ZoneRect
            left={pct(universal.left)}
            top={pct(universal.top)}
            width={pct(universal.width)}
            height={pct(universal.height)}
            borderColor="#16A34A"
            backgroundColor="rgb(22 163 74 / 0.10)"
            solid
          />
          <ZoneChip
            label="Desktop visible 820×312"
            backgroundColor="#0866FF"
            className="left-2 top-2"
          />
          <ZoneChip
            label="Mobile visible 640×360"
            backgroundColor="#9333EA"
            className="right-2 top-2"
          />
          <ZoneChip
            label="Universal safe 640×312 — keep text & logos here"
            backgroundColor="#16A34A"
            className="bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-10 aspect-square rounded-full border-2 border-dashed border-red-500 bg-red-500/15"
            style={{ left: pct(16 / 820), bottom: "3%", width: pct(176 / 820) }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-10 aspect-square -translate-x-1/2 rounded-full border-2 border-dashed border-red-500 bg-red-500/15"
            style={{ left: "50%", bottom: "3%", width: pct(176 / 820) }}
          />
          <ZoneChip
            label="Profile picture · desktop"
            backgroundColor="#DC2626"
            className="bottom-[24%] left-[2%]"
          />
          <ZoneChip
            label="Profile picture · mobile"
            backgroundColor="#DC2626"
            className="bottom-[24%] left-1/2 -translate-x-1/2"
          />
        </>
      ) : null}

      {zonesVisible && variant === "desktop" ? (
        <>
          <ZoneRect
            left={pct(90 / 820)}
            top="0%"
            width={pct(640 / 820)}
            height="100%"
            borderColor="#16A34A"
            backgroundColor="rgb(22 163 74 / 0.10)"
            solid
          />
          <ZoneChip
            label="Universal safe 640×312"
            backgroundColor="#16A34A"
            className="left-1/2 top-2 -translate-x-1/2 whitespace-nowrap"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-10 aspect-square rounded-full border-2 border-dashed border-red-500 bg-red-500/15"
            style={{ left: pct(16 / 820), bottom: "3%", width: pct(176 / 820) }}
          />
        </>
      ) : null}

      {zonesVisible && variant === "mobile" ? (
        <>
          <ZoneRect
            left="0%"
            top={pct(24 / 360)}
            width="100%"
            height={pct(312 / 360)}
            borderColor="#16A34A"
            backgroundColor="rgb(22 163 74 / 0.10)"
            solid
          />
          <ZoneChip
            label="Universal safe 640×312"
            backgroundColor="#16A34A"
            className="left-1/2 top-2 -translate-x-1/2 whitespace-nowrap"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-10 aspect-square -translate-x-1/2 rounded-full border-2 border-dashed border-red-500 bg-red-500/15"
            style={{ left: "50%", bottom: "3%", width: pct(176 / 640) }}
          />
        </>
      ) : null}
    </div>
  );
}

function PageName({
  state,
  theme,
  centered = false,
}: {
  state: FacebookCoverState;
  theme: ThemeColors;
  centered?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-1.5", centered && "justify-center")}>
      <span
        className="truncate text-lg font-bold leading-tight"
        style={{ color: theme.text }}
      >
        {state.pageName.trim() || "Your Page Name"}
      </span>
      {state.verified ? (
        <BadgeCheck
          aria-label="Verified page"
          className="size-4 shrink-0 text-[#0866FF]"
          fill="#0866FF"
          color="#ffffff"
        />
      ) : null}
    </div>
  );
}

function CtaButtons({
  state,
  theme,
}: {
  state: FacebookCoverState;
  theme: ThemeColors;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className="rounded-md bg-[#0866FF] px-4 py-1.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#075ad9]"
      >
        {state.ctaLabel}
      </button>
      {state.ctaLabel !== "Message" ? (
        <button
          type="button"
          className="rounded-md px-4 py-1.5 text-sm font-semibold shadow-sm"
          style={{ backgroundColor: theme.pageBg, color: theme.text }}
        >
          Message
        </button>
      ) : null}
    </div>
  );
}

function PageHeader({
  variant,
  state,
  theme,
}: {
  variant: "desktop" | "mobile";
  state: FacebookCoverState;
  theme: ThemeColors;
}) {
  if (variant === "mobile") {
    return (
      <div
        className="flex flex-col items-center px-4 pb-4 text-center"
        style={{ backgroundColor: theme.card }}
      >
        <div className="-mt-10">
          <ProfileAvatar
            image={state.profileImage}
            name={state.pageName}
            theme={theme}
            sizeClassName="size-[88px]"
          />
        </div>
        <div className="mt-2">
          <PageName state={state} theme={theme} centered />
        </div>
        <p className="mt-0.5 text-sm" style={{ color: theme.subtext }}>
          {state.category}
        </p>
        <p className="text-sm" style={{ color: theme.subtext }}>
          {state.followers} followers · {state.following} following
        </p>
        <div className="mt-3">
          <CtaButtons state={state} theme={theme} />
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 pb-3" style={{ backgroundColor: theme.card }}>
      <div className="flex items-end gap-3">
        <div className="-mt-12">
          <ProfileAvatar
            image={state.profileImage}
            name={state.pageName}
            theme={theme}
            sizeClassName="size-[104px]"
          />
        </div>
        <div className="min-w-0 flex-1 pb-1">
          <PageName state={state} theme={theme} />
          <p className="truncate text-sm" style={{ color: theme.subtext }}>
            {state.category} · {state.followers} followers · {state.following}{" "}
            following
          </p>
        </div>
        <div className="hidden shrink-0 pb-1 sm:block">
          <CtaButtons state={state} theme={theme} />
        </div>
      </div>
      <div className="mt-3 flex justify-center sm:hidden">
        <CtaButtons state={state} theme={theme} />
      </div>
    </div>
  );
}

function PageCard({
  variant,
  state,
  theme,
}: {
  variant: "desktop" | "mobile";
  state: FacebookCoverState;
  theme: ThemeColors;
}) {
  return (
    <div
      className="w-full overflow-hidden rounded-lg shadow-sm"
      style={{ border: `1px solid ${theme.border}` }}
    >
      <CoverCanvas variant={variant} state={state} />
      <PageHeader variant={variant} state={state} theme={theme} />
    </div>
  );
}

export default function FacebookPageCoverPreviewer() {
  const previewRef = useRef<HTMLDivElement>(null);
  const {
    state,
    setState,
    updateField,
    reset,
    buildShareLink,
    hydratedFromShare,
  } = useToolState("facebook-page-cover-previewer", DEFAULT_STATE);
  const { profile } = useBrandProfile();

  const theme = THEMES[state.theme];
  const desktopSpec = platformSpecs.facebook.cover.desktop;
  const mobileSpec = platformSpecs.facebook.cover.mobile;
  const evaluation =
    state.coverWidth > 0
      ? evaluateFacebookCoverDimensions(state.coverWidth, state.coverHeight)
      : null;

  const handleApplyBrand = () => {
    setState((prev) => ({
      ...prev,
      pageName: profile.displayName || prev.pageName,
      verified: profile.verified,
      profileImage: profile.avatarDataUrl || prev.profileImage,
    }));
  };

  const toolbarExtra = (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <div
        role="group"
        aria-label="View mode"
        className="flex flex-wrap items-center gap-1"
      >
        {VIEW_MODES.map((mode) => (
          <button
            key={mode.id}
            type="button"
            aria-pressed={state.viewMode === mode.id}
            onClick={() => updateField("viewMode", mode.id)}
            className={cn(
              "rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
              state.viewMode === mode.id
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-muted text-muted-foreground hover:bg-accent",
            )}
          >
            {mode.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <Switch
          id="fb-safe-zones"
          checked={state.showSafeZones}
          onCheckedChange={(checked) =>
            updateField("showSafeZones", checked)
          }
        />
        <Label htmlFor="fb-safe-zones">Safe-zone overlay</Label>
      </div>
      <div
        role="group"
        aria-label="Theme"
        className="flex items-center gap-1"
      >
        <button
          type="button"
          aria-pressed={state.theme === "light"}
          onClick={() => updateField("theme", "light")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
            state.theme === "light"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-muted text-muted-foreground hover:bg-accent",
          )}
        >
          <Sun aria-hidden="true" className="size-3.5" />
          Light
        </button>
        <button
          type="button"
          aria-pressed={state.theme === "dark"}
          onClick={() => updateField("theme", "dark")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
            state.theme === "dark"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-muted text-muted-foreground hover:bg-accent",
          )}
        >
          <Moon aria-hidden="true" className="size-3.5" />
          Dark
        </button>
      </div>
    </div>
  );

  const preview = (
    <div
      ref={previewRef}
      className={cn(
        "w-[min(820px,92vw)] rounded-xl p-3 sm:p-4",
        state.viewMode === "mobile" && "w-[min(640px,92vw)]",
      )}
      style={{ backgroundColor: theme.pageBg }}
    >
      {state.viewMode === "compare" ? (
        <div className="flex flex-col gap-5">
          <section aria-label="Desktop preview">
            <p
              className="mb-2 text-xs font-semibold uppercase tracking-wide"
              style={{ color: theme.subtext }}
            >
              Desktop · {desktopSpec.width}×{desktopSpec.height} wide
            </p>
            <PageCard variant="desktop" state={state} theme={theme} />
            <p className="mt-2 text-xs" style={{ color: theme.subtext }}>
              From the 820×360 master, desktop crops 24px from the top and
              bottom.
            </p>
          </section>
          <section aria-label="Mobile preview" className="mx-auto w-full max-w-[640px]">
            <p
              className="mb-2 text-xs font-semibold uppercase tracking-wide"
              style={{ color: theme.subtext }}
            >
              Mobile · {mobileSpec.width}×{mobileSpec.height} narrow
            </p>
            <PageCard variant="mobile" state={state} theme={theme} />
            <p className="mt-2 text-xs" style={{ color: theme.subtext }}>
              From the 820×360 master, mobile crops 90px from the left and
              right. The profile picture sits bottom-center here.
            </p>
          </section>
        </div>
      ) : null}

      {state.viewMode === "desktop" ? (
        <section aria-label="Desktop preview">
          <p
            className="mb-2 text-xs font-semibold uppercase tracking-wide"
            style={{ color: theme.subtext }}
          >
            Desktop · {desktopSpec.width}×{desktopSpec.height} wide
          </p>
          <PageCard variant="desktop" state={state} theme={theme} />
          <p className="mt-2 text-xs" style={{ color: theme.subtext }}>
            Desktop shows the middle {desktopSpec.width}×{desktopSpec.height}{" "}
            of the 820×360 master (24px cropped top and bottom). The profile
            picture overlaps bottom-left.
          </p>
        </section>
      ) : null}

      {state.viewMode === "mobile" ? (
        <section aria-label="Mobile preview" className="mx-auto w-full max-w-[640px]">
          <p
            className="mb-2 text-xs font-semibold uppercase tracking-wide"
            style={{ color: theme.subtext }}
          >
            Mobile · {mobileSpec.width}×{mobileSpec.height} narrow
          </p>
          <PageCard variant="mobile" state={state} theme={theme} />
          <p className="mt-2 text-xs" style={{ color: theme.subtext }}>
            Mobile shows the middle {mobileSpec.width}×{mobileSpec.height} of
            the 820×360 master (90px cropped left and right). The profile
            picture sits bottom-center here.
          </p>
        </section>
      ) : null}

      {state.viewMode === "master-map" ? (
        <section aria-label="Safe-zone master map">
          <p
            className="mb-2 text-xs font-semibold uppercase tracking-wide"
            style={{ color: theme.subtext }}
          >
            Safe-zone master map · 820×360 master canvas
          </p>
          <div
            className="overflow-hidden rounded-lg shadow-sm"
            style={{ border: `1px solid ${theme.border}` }}
          >
            <CoverCanvas variant="master" state={state} />
          </div>
          <div
            className="mt-3 space-y-1.5 rounded-lg border p-3 text-xs"
            style={{
              backgroundColor: theme.card,
              borderColor: theme.border,
              color: theme.text,
            }}
          >
            <p className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block size-2.5 shrink-0 rounded-sm bg-[#0866FF]"
              />
              <span>
                <strong>Desktop visible 820×312</strong> — the master minus
                24px top and bottom.
              </span>
            </p>
            <p className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block size-2.5 shrink-0 rounded-sm bg-[#9333EA]"
              />
              <span>
                <strong>Mobile visible 640×360</strong> — the master minus
                90px left and right.
              </span>
            </p>
            <p className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block size-2.5 shrink-0 rounded-sm bg-[#16A34A]"
              />
              <span>
                <strong>Universal safe 640×312</strong> — visible everywhere;
                keep text and logos inside it.
              </span>
            </p>
            <p className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block size-2.5 shrink-0 rounded-sm bg-[#DC2626]"
              />
              <span>
                <strong>Profile picture overlap</strong> — bottom-left on
                desktop, bottom-center/left on mobile. Keep critical content
                out of these circles.
              </span>
            </p>
          </div>
        </section>
      ) : null}
    </div>
  );
  const controls = (
    <div className="space-y-5">
      {hydratedFromShare ? (
        <p className="rounded-md border bg-muted px-3 py-2 text-xs text-muted-foreground">
          Loaded from a shared link. Your edits start a new local draft.
        </p>
      ) : null}

      <section aria-label="Cover photo" className="space-y-3">
        <h2 className="text-sm font-semibold">Cover photo</h2>
        <ImageDropzone
          value={state.coverImage || null}
          onChange={(dataUrl, meta) =>
            setState((prev) => ({
              ...prev,
              coverImage: dataUrl ?? "",
              coverWidth: meta?.width ?? 0,
              coverHeight: meta?.height ?? 0,
            }))
          }
          label="Upload cover photo"
          hint="820×360 master recommended · Desktop 820×312 · Mobile 640×360"
        />
        <div className="space-y-1.5 rounded-md border p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium">
              Desktop {desktopSpec.width}×{desktopSpec.height} · Mobile{" "}
              {mobileSpec.width}×{mobileSpec.height} · Master 820×360
            </span>
            {evaluation ? (
              <Badge
                variant="outline"
                className={STATUS_BADGE_CLASSES[evaluation.status]}
              >
                {STATUS_LABELS[evaluation.status]}
              </Badge>
            ) : null}
          </div>
          {evaluation ? (
            <>
              <p>
                <span className="font-semibold">Desktop:</span>{" "}
                {evaluation.desktopCropNote}
              </p>
              <p>
                <span className="font-semibold">Mobile:</span>{" "}
                {evaluation.mobileCropNote}
              </p>
            </>
          ) : (
            <p className="text-muted-foreground">
              Facebook center-crops one 820×360 master to 820×312 on desktop
              and 640×360 on mobile. Upload a cover to check its size here.
            </p>
          )}
        </div>
        <Slider
          id="fb-cover-focal-x"
          label="Focal point — horizontal"
          valueLabel={`${state.focalX}%`}
          min={0}
          max={100}
          step={1}
          value={state.focalX}
          onChange={(event) =>
            updateField("focalX", Number(event.target.value))
          }
        />
        <Slider
          id="fb-cover-focal-y"
          label="Focal point — vertical"
          valueLabel={`${state.focalY}%`}
          min={0}
          max={100}
          step={1}
          value={state.focalY}
          onChange={(event) =>
            updateField("focalY", Number(event.target.value))
          }
        />
        <Slider
          id="fb-cover-zoom"
          label="Zoom"
          valueLabel={`${state.zoom}%`}
          min={100}
          max={200}
          step={1}
          value={state.zoom}
          onChange={(event) =>
            updateField("zoom", Number(event.target.value))
          }
        />
      </section>

      <section aria-label="Profile picture" className="space-y-3">
        <h2 className="text-sm font-semibold">Page profile picture</h2>
        <ImageDropzone
          value={state.profileImage || null}
          onChange={(dataUrl) =>
            updateField("profileImage", dataUrl ?? "")
          }
          label="Upload profile picture"
          hint="176×176 recommended · shown as a circle"
          compact
        />
      </section>
      <section aria-label="Page details" className="space-y-3">
        <h2 className="text-sm font-semibold">Page details</h2>
        <div className="space-y-1.5">
          <Label htmlFor="fb-page-name">Page name</Label>
          <Input
            id="fb-page-name"
            value={state.pageName}
            onChange={(event) =>
              updateField("pageName", event.target.value)
            }
            placeholder="Your Page Name"
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="fb-verified">Verified blue badge</Label>
          <Switch
            id="fb-verified"
            checked={state.verified}
            onCheckedChange={(checked) =>
              updateField("verified", checked)
            }
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="fb-page-category">Category</Label>
          <Select
            id="fb-page-category"
            value={state.category}
            onChange={(event) =>
              updateField("category", event.target.value)
            }
          >
            {state.category &&
            !PAGE_CATEGORIES.includes(state.category) ? (
              <option value={state.category}>{state.category}</option>
            ) : null}
            {PAGE_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="fb-followers">Followers</Label>
            <Input
              id="fb-followers"
              value={state.followers}
              onChange={(event) =>
                updateField("followers", event.target.value)
              }
              placeholder="12.4K"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="fb-following">Following</Label>
            <Input
              id="fb-following"
              value={state.following}
              onChange={(event) =>
                updateField("following", event.target.value)
              }
              placeholder="328"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="fb-cta">Primary button</Label>
          <Select
            id="fb-cta"
            value={state.ctaLabel}
            onChange={(event) =>
              updateField("ctaLabel", event.target.value)
            }
          >
            {state.ctaLabel && !CTA_OPTIONS.includes(state.ctaLabel) ? (
              <option value={state.ctaLabel}>{state.ctaLabel}</option>
            ) : null}
            {CTA_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
        </div>
      </section>

      <section
        aria-label="How Facebook crops covers"
        className="space-y-1.5 rounded-md border p-3 text-xs text-muted-foreground"
      >
        <h2 className="text-sm font-semibold text-foreground">
          How Facebook crops covers
        </h2>
        <p>
          Author one 820×360 master. Desktop shows the middle 820×312
          (86.7% of the height remains — 24px cropped top and bottom).
          Mobile shows the middle 640×360 (78% of the width remains — 90px
          cropped on each side).
        </p>
        <p>
          Only the center 640×312 survives both crops, so keep faces, text,
          and logos in that universal safe zone — and out of the profile
          picture circles at bottom-left (desktop) and bottom-center
          (mobile).
        </p>
      </section>
    </div>
  );

  return (
    <PreviewWorkspace
      title="Facebook Page Cover Previewer"
      description="Check one 820×360 cover master against the desktop (820×312) and mobile (640×360) crops, with a 640×312 universal safe zone."
      badge="820×312 · 640×360"
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="facebook-page-cover-preview.png"
      onShare={() => buildShareLink()}
      onReset={reset}
      onApplyBrand={handleApplyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}
