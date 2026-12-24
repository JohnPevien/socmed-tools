import { useMemo, useRef } from "react";
import {
  BadgeCheck,
  Bell,
  Check,
  Home,
  LayoutGrid,
  Map as MapIcon,
  Menu,
  Monitor,
  Moon,
  Play,
  Plus,
  Search,
  Smartphone,
  Sun,
  TriangleAlert,
  Tv,
  Users,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { ImageDropzone, type ImageDropzoneMeta } from "@/components/shared/ImageDropzone";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { platformSpecs } from "@/data/platform-specs";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  computeYouTubeSafeAreaBoxes,
  getDeviceBannerCropStyle,
  validateYouTubeBannerFile,
  type DeviceBannerKind,
  type YouTubeSafeAreaBoxes,
} from "./helpers";

type ViewMode = "map" | "desktop" | "mobile" | "tv" | "all";
type FrameTheme = "light" | "dark";
type BoxKey = keyof YouTubeSafeAreaBoxes;

type ToolStateValues = {
  bannerImage: string;
  bannerName: string;
  bannerWidth: number;
  bannerHeight: number;
  bannerFileSize: number;
  avatarImage: string;
  channelName: string;
  handle: string;
  subscribers: string;
  videos: string;
  bio: string;
  verified: boolean;
  viewMode: ViewMode;
  theme: FrameTheme;
  showTv: boolean;
  showDesktop: boolean;
  showTablet: boolean;
  showMobileSafe: boolean;
  showLabels: boolean;
  overlayOpacity: number;
};

const DEFAULT_STATE: ToolStateValues = {
  bannerImage: "",
  bannerName: "",
  bannerWidth: 0,
  bannerHeight: 0,
  bannerFileSize: 0,
  avatarImage: "",
  channelName: "Your Channel",
  handle: "@YourChannel",
  subscribers: "128K subscribers",
  videos: "342 videos",
  bio: "Weekly videos on technology, creativity, and building things people love. New uploads every Tuesday and Friday.",
  verified: true,
  viewMode: "map",
  theme: "dark",
  showTv: true,
  showDesktop: true,
  showTablet: true,
  showMobileSafe: true,
  showLabels: true,
  overlayOpacity: 35,
};

const VIEW_OPTIONS: { value: ViewMode; label: string; icon: LucideIcon }[] = [
  { value: "map", label: "Safe-area map", icon: MapIcon },
  { value: "desktop", label: "Desktop", icon: Monitor },
  { value: "mobile", label: "Mobile", icon: Smartphone },
  { value: "tv", label: "TV", icon: Tv },
  { value: "all", label: "All devices", icon: LayoutGrid },
];

function formatPct(value: number): string {
  const trimmed = value.toFixed(2).replace(/\.?0+$/, "");
  return trimmed === "" || trimmed === "-" ? "0" : trimmed;
}

function formatHandle(rawHandle: string): string {
  const trimmed = rawHandle.trim();
  if (!trimmed) return "@YourChannel";
  return trimmed.startsWith("@") ? trimmed : `@${trimmed}`;
}

function withAlpha(hexColor: string, alpha: number): string {
  const clamped = Math.min(1, Math.max(0, alpha));
  const red = parseInt(hexColor.slice(1, 3), 16);
  const green = parseInt(hexColor.slice(3, 5), 16);
  const blue = parseInt(hexColor.slice(5, 7), 16);
  return `rgba(${red}, ${green}, ${blue}, ${clamped})`;
}

function formatFileSize(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function ValidationRow({
  tone,
  label,
  detail,
}: {
  tone: "pass" | "warn" | "fail";
  label: string;
  detail?: string;
}) {
  return (
    <li className="flex items-start gap-2">
      {tone === "pass" ? (
        <Check aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-green-600" />
      ) : tone === "warn" ? (
        <TriangleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-amber-600" />
      ) : (
        <X aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-destructive" />
      )}
      <span>
        <span className="font-medium text-foreground">{label}</span>
        {detail ? <span className="text-muted-foreground"> — {detail}</span> : null}
      </span>
    </li>
  );
}

export default function YouTubeChannelBannerPreviewer() {
  const previewRef = useRef<HTMLElement | null>(null);
  const { profile } = useBrandProfile();
  const { state, setState, updateField, reset, buildShareLink } = useToolState(
    "youtube-channel-banner-previewer",
    DEFAULT_STATE,
  );

  const bannerSpecs = platformSpecs.youtube.channelBanner;
  const boxes = useMemo(computeYouTubeSafeAreaBoxes, []);
  const isDark = state.theme !== "light";
  const viewMode: ViewMode = VIEW_OPTIONS.some((option) => option.value === state.viewMode)
    ? state.viewMode
    : "map";

  const bannerValidation = useMemo(() => {
    if (!state.bannerImage || state.bannerWidth <= 0 || state.bannerHeight <= 0) return null;
    return validateYouTubeBannerFile(state.bannerWidth, state.bannerHeight, state.bannerFileSize);
  }, [state.bannerImage, state.bannerWidth, state.bannerHeight, state.bannerFileSize]);

  const displayName = state.channelName.trim() || "Your Channel";
  const displayHandle = formatHandle(state.handle);
  const channelMeta = [displayHandle, state.subscribers.trim(), state.videos.trim()]
    .filter(Boolean)
    .join(" · ");

  const handleBannerChange = (dataUrl: string | null, meta?: ImageDropzoneMeta) => {
    if (!dataUrl || !meta) {
      setState((prev) => ({
        ...prev,
        bannerImage: "",
        bannerName: "",
        bannerWidth: 0,
        bannerHeight: 0,
        bannerFileSize: 0,
      }));
      return;
    }
    setState((prev) => ({
      ...prev,
      bannerImage: dataUrl,
      bannerName: meta.name,
      bannerWidth: meta.width,
      bannerHeight: meta.height,
      bannerFileSize: meta.file.size,
    }));
  };

  const handleAvatarChange = (dataUrl: string | null) => {
    updateField("avatarImage", dataUrl ?? "");
  };

  const handleApplyBrand = () => {
    setState((prev) => ({
      ...prev,
      channelName: profile.displayName.trim() || prev.channelName,
      handle: profile.handle.trim() || prev.handle,
      bio: profile.bio.trim() || prev.bio,
      avatarImage: profile.avatarDataUrl || prev.avatarImage,
    }));
  };

  const boxDefs: {
    key: BoxKey;
    label: string;
    shortLabel: string;
    color: string;
    visible: boolean;
    labelPosition: string;
    onToggle: (checked: boolean) => void;
  }[] = [
    {
      key: "tv",
      label: "TV full canvas",
      shortLabel: "TV",
      color: "#f43f5e",
      visible: state.showTv,
      labelPosition: "left-1 top-1",
      onToggle: (checked) => updateField("showTv", checked),
    },
    {
      key: "desktop",
      label: "Desktop max",
      shortLabel: "Desktop",
      color: "#3b82f6",
      visible: state.showDesktop,
      labelPosition: "right-1 top-1",
      onToggle: (checked) => updateField("showDesktop", checked),
    },
    {
      key: "tablet",
      label: "Tablet",
      shortLabel: "Tablet",
      color: "#a855f7",
      visible: state.showTablet,
      labelPosition: "left-1 bottom-1",
      onToggle: (checked) => updateField("showTablet", checked),
    },
    {
      key: "mobileSafe",
      label: "Mobile / all-device safe zone",
      shortLabel: "Mobile safe",
      color: "#22c55e",
      visible: state.showMobileSafe,
      labelPosition: "right-1 bottom-1",
      onToggle: (checked) => updateField("showMobileSafe", checked),
    },
  ];

  const renderAvatar = (sizeClassName: string) => {
    if (state.avatarImage) {
      return (
        <img
          src={state.avatarImage}
          alt=""
          className={cn("shrink-0 rounded-full object-cover", sizeClassName)}
        />
      );
    }
    const initial = displayName.replace(/^[^A-Za-z0-9]+/, "").charAt(0).toUpperCase() || "Y";
    return (
      <div
        aria-hidden="true"
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-rose-500 font-bold text-white",
          sizeClassName,
        )}
      >
        {initial}
      </div>
    );
  };

  const renderBannerFill = (device: DeviceBannerKind) => {
    const crop = getDeviceBannerCropStyle(device);
    const layerStyle = {
      width: `${crop.widthPct}%`,
      height: `${crop.heightPct}%`,
      left: "50%",
      top: "50%",
      transform: "translate(-50%, -50%)",
    };
    if (state.bannerImage) {
      return (
        <div className="absolute" style={layerStyle}>
          <img
            src={state.bannerImage}
            alt="Channel banner artwork"
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
      );
    }
    return (
      <div className="absolute" style={layerStyle}>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-gradient-to-br from-indigo-600 via-purple-600 to-rose-500 p-4 text-center text-white">
          <span className="text-sm font-semibold sm:text-lg">{displayName}</span>
          <span className="text-[11px] opacity-85 sm:text-xs">
            {displayHandle} · 2560 × 1440 channel art
          </span>
        </div>
      </div>
    );
  };

  const renderVerified = (className?: string) => {
    if (!state.verified) return null;
    return (
      <BadgeCheck
        aria-label="Verified channel"
        className={cn("size-4 shrink-0 opacity-70", className)}
      />
    );
  };

  const frameClassName = isDark
    ? "border-neutral-800 bg-[#0f0f0f] text-white"
    : "border-neutral-200 bg-white text-neutral-900";
  const mutedClassName = isDark ? "text-neutral-400" : "text-neutral-600";
  const subscribeClassName = isDark
    ? "bg-white text-black hover:bg-neutral-200"
    : "bg-black text-white hover:bg-neutral-800";

  const renderMapPreview = () => (
    <div className="w-full max-w-[1120px] overflow-hidden rounded-xl border border-neutral-800 bg-neutral-950 shadow-sm">
      <div
        className="relative w-full"
        style={{ aspectRatio: getDeviceBannerCropStyle("tv").aspectRatio }}
      >
        {renderBannerFill("tv")}
        {boxDefs
          .filter((def) => def.visible)
          .map((def) => {
            const box = boxes[def.key];
            const dims = bannerSpecs[def.key];
            return (
              <div
                key={def.key}
                className={cn("absolute border-2", def.key === "mobileSafe" && "border-[3px]")}
                style={{
                  left: `${box.left}%`,
                  top: `${box.top}%`,
                  width: `${box.width}%`,
                  height: `${box.height}%`,
                  borderColor: def.color,
                  backgroundColor: withAlpha(def.color, state.overlayOpacity / 100),
                }}
              >
                {state.showLabels ? (
                  <span
                    className={cn(
                      "absolute whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-semibold text-white shadow-sm sm:text-xs",
                      def.labelPosition,
                    )}
                    style={{ backgroundColor: def.color }}
                  >
                    {def.shortLabel} {dims.width}×{dims.height}
                  </span>
                ) : null}
              </div>
            );
          })}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-neutral-800 bg-neutral-900 px-3 py-2 text-[11px] text-neutral-300">
        {boxDefs.map((def) => {
          const dims = bannerSpecs[def.key];
          return (
            <span
              key={def.key}
              className={cn("inline-flex items-center gap-1.5", !def.visible && "opacity-40")}
            >
              <span
                aria-hidden="true"
                className="size-2.5 rounded-sm"
                style={{ backgroundColor: def.color }}
              />
              {def.shortLabel} {dims.width}×{dims.height}
            </span>
          );
        })}
        <span className="ml-auto hidden sm:inline">
          {bannerSpecs.tv.width}×{bannerSpecs.tv.height} canvas
        </span>
      </div>
    </div>
  );

  const renderDesktopPreview = () => (
    <div
      className={cn("w-full max-w-[1040px] overflow-hidden rounded-xl border shadow-sm", frameClassName)}
    >
      <div className="flex items-center gap-3 px-4 py-2.5">
        <Menu aria-hidden="true" className="size-5 shrink-0" />
        <span className="flex shrink-0 items-center gap-1 font-semibold tracking-tight">
          <span className="flex size-6 items-center justify-center rounded-md bg-red-600 text-white">
            <Play aria-hidden="true" className="size-3.5 fill-current" />
          </span>
          YouTube
        </span>
        <div
          className={cn(
            "mx-auto hidden w-full max-w-md items-center justify-between rounded-full border px-3 py-1.5 text-xs sm:flex",
            isDark ? "border-neutral-700 text-neutral-400" : "border-neutral-300 text-neutral-500",
          )}
        >
          <span>Search</span>
          <Search aria-hidden="true" className="size-4" />
        </div>
        <span className="ml-auto flex shrink-0 items-center gap-3 sm:ml-0">
          <Bell aria-hidden="true" className="hidden size-5 sm:block" />
          {renderAvatar("size-8 text-xs")}
        </span>
      </div>
      <div
        className="relative w-full overflow-hidden"
        style={{ aspectRatio: getDeviceBannerCropStyle("desktop").aspectRatio }}
      >
        {renderBannerFill("desktop")}
      </div>
      <div className="flex flex-wrap items-start gap-4 px-4 py-4 sm:px-6">
        {renderAvatar("size-20 text-2xl sm:size-24 sm:text-3xl")}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-xl font-semibold leading-tight sm:text-2xl">
            <span className="truncate">{displayName}</span>
            {renderVerified()}
          </p>
          <p className={cn("mt-1 text-sm", mutedClassName)}>{channelMeta}</p>
          <p className={cn("mt-1 line-clamp-2 max-w-xl text-sm", mutedClassName)}>{state.bio}</p>
        </div>
        <button
          type="button"
          className={cn(
            "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors",
            subscribeClassName,
          )}
        >
          Subscribe
        </button>
      </div>
      <div
        className={cn(
          "flex gap-6 overflow-hidden border-t px-6 py-2.5 text-sm",
          isDark ? "border-neutral-800 text-neutral-300" : "border-neutral-200 text-neutral-700",
        )}
        aria-hidden="true"
      >
        <span className="border-b-2 border-current pb-1 font-medium">Home</span>
        <span>Videos</span>
        <span>Shorts</span>
        <span>Live</span>
        <span className="hidden sm:inline">Playlists</span>
        <span className="hidden sm:inline">Community</span>
      </div>
    </div>
  );

  const renderMobilePreview = () => (
    <div
      className={cn("w-full max-w-[375px] overflow-hidden rounded-[2rem] border shadow-sm", frameClassName)}
    >
      <div className="flex items-center justify-between px-4 py-2">
        <span className="flex shrink-0 items-center gap-1 font-semibold tracking-tight">
          <span className="flex size-5 items-center justify-center rounded bg-red-600 text-white">
            <Play aria-hidden="true" className="size-3 fill-current" />
          </span>
          YouTube
        </span>
        <span className={cn("flex items-center gap-3", mutedClassName)}>
          <Search aria-hidden="true" className="size-5" />
          <Bell aria-hidden="true" className="size-5" />
        </span>
      </div>
      <div
        className="relative w-full overflow-hidden"
        style={{ aspectRatio: getDeviceBannerCropStyle("mobile").aspectRatio }}
      >
        {renderBannerFill("mobile")}
      </div>
      <div className="px-4 py-3">
        <div className="flex items-center gap-3">
          {renderAvatar("size-14 text-lg")}
          <div className="min-w-0">
            <p className="flex items-center gap-1 font-semibold leading-tight">
              <span className="truncate">{displayName}</span>
              {renderVerified("size-3.5")}
            </p>
            <p className={cn("truncate text-xs", mutedClassName)}>
              {displayHandle}
              {state.subscribers.trim() ? ` · ${state.subscribers.trim()}` : ""}
            </p>
          </div>
        </div>
        <p className={cn("mt-2 line-clamp-2 text-xs", mutedClassName)}>{state.bio}</p>
        <button
          type="button"
          className={cn(
            "mt-3 w-full rounded-full py-2 text-sm font-medium transition-colors",
            subscribeClassName,
          )}
        >
          Subscribe
        </button>
      </div>
      <div
        className={cn(
          "flex items-center justify-around border-t px-2 py-2",
          isDark ? "border-neutral-800" : "border-neutral-200",
        )}
        aria-hidden="true"
      >
        <span className="flex flex-col items-center gap-0.5 text-[10px]">
          <Home className="size-5" />
          Home
        </span>
        <span className="flex flex-col items-center gap-0.5 text-[10px]">
          <Zap className="size-5" />
          Shorts
        </span>
        <span className="flex size-8 items-center justify-center rounded-full border border-current">
          <Plus className="size-5" />
        </span>
        <span className="flex flex-col items-center gap-0.5 text-[10px]">
          <Users className="size-5" />
          Subs
        </span>
        <span className="flex flex-col items-center gap-0.5 text-[10px]">
          {renderAvatar("size-6 text-[10px]")}
          You
        </span>
      </div>
    </div>
  );

  const renderTvPreview = () => (
    <div
      className="relative w-full max-w-[1120px] overflow-hidden rounded-xl border border-black bg-black text-white shadow-sm"
      style={{ aspectRatio: getDeviceBannerCropStyle("tv").aspectRatio }}
    >
      {renderBannerFill("tv")}
      <span className="absolute left-4 top-4 flex items-center gap-1.5 rounded-md bg-black/40 px-2 py-1 font-semibold tracking-tight">
        <span className="flex size-5 items-center justify-center rounded bg-red-600 text-white">
          <Play aria-hidden="true" className="size-3 fill-current" />
        </span>
        YouTube TV
      </span>
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-5 pb-5 pt-16">
        <div className="flex items-center gap-3">
          {renderAvatar("size-12 text-base ring-2 ring-white/70")}
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-lg font-semibold leading-tight">
              <span className="truncate">{displayName}</span>
              {renderVerified()}
            </p>
            <p className="text-sm text-white/80">{channelMeta}</p>
          </div>
        </div>
        <p className="mt-2 hidden max-w-xl truncate text-sm text-white/70 sm:block">{state.bio}</p>
      </div>
    </div>
  );

  const renderAllDevices = () => (
    <div className="flex w-full flex-col items-center gap-8">
      <section className="flex w-full flex-col items-center gap-2">
        <h2 className="text-sm font-semibold">
          Desktop — {bannerSpecs.desktop.width}×{bannerSpecs.desktop.height} slice
        </h2>
        {renderDesktopPreview()}
      </section>
      <section className="flex w-full flex-col items-center gap-2">
        <h2 className="text-sm font-semibold">
          Mobile app — {bannerSpecs.mobileSafe.width}×{bannerSpecs.mobileSafe.height} safe area
        </h2>
        {renderMobilePreview()}
      </section>
      <section className="flex w-full flex-col items-center gap-2">
        <h2 className="text-sm font-semibold">
          Living room TV — {bannerSpecs.tv.width}×{bannerSpecs.tv.height}
        </h2>
        {renderTvPreview()}
      </section>
    </div>
  );

  const previewContent =
    viewMode === "desktop"
      ? renderDesktopPreview()
      : viewMode === "mobile"
        ? renderMobilePreview()
        : viewMode === "tv"
          ? renderTvPreview()
          : viewMode === "all"
            ? renderAllDevices()
            : renderMapPreview();

  const toolbarExtra = (
    <div className="flex flex-wrap items-center gap-2">
      <div
        role="group"
        aria-label="Preview view"
        className="inline-flex flex-wrap items-center gap-0.5 rounded-lg border bg-muted p-0.5"
      >
        {VIEW_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={viewMode === option.value}
            onClick={() => updateField("viewMode", option.value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-3.5",
              viewMode === option.value && "bg-background text-foreground shadow-sm",
            )}
          >
            <option.icon aria-hidden="true" />
            {option.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        aria-pressed={isDark}
        aria-label={isDark ? "Switch device frames to light mode" : "Switch device frames to dark mode"}
        onClick={() => updateField("theme", isDark ? "light" : "dark")}
        className="inline-flex items-center gap-1.5 rounded-md border bg-background px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-3.5"
      >
        {isDark ? (
          <Moon aria-hidden="true" />
        ) : (
          <Sun aria-hidden="true" />
        )}
        {isDark ? "Dark" : "Light"}
      </button>
      <span className="hidden text-xs text-muted-foreground md:inline">
        Safe area {bannerSpecs.mobileSafe.width} × {bannerSpecs.mobileSafe.height} centered
      </span>
    </div>
  );

  const controls = (
    <>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Channel banner</h2>
        <ImageDropzone
          value={state.bannerImage || null}
          onChange={handleBannerChange}
          label="Upload channel banner"
          hint="Drag & drop or click to browse"
        />
        {bannerValidation ? (
          <div className="space-y-2 rounded-md border bg-muted/40 p-3 text-xs">
            <ul className="space-y-1.5">
              <ValidationRow
                tone={bannerValidation.meetsMinimum ? "pass" : "fail"}
                label={`${state.bannerWidth} × ${state.bannerHeight}px`}
                detail={
                  bannerValidation.meetsMinimum
                    ? "meets the 2048×1152 minimum"
                    : "below the 2048×1152 minimum"
                }
              />
              <ValidationRow
                tone={bannerValidation.meetsIdeal ? "pass" : "warn"}
                label="2560 × 1440 recommended"
                detail={
                  bannerValidation.meetsIdeal
                    ? "full TV resolution"
                    : "smaller art may look soft on TV"
                }
              />
              <ValidationRow
                tone={bannerValidation.has16x9Aspect ? "pass" : "fail"}
                label="16:9 aspect ratio"
                detail={
                  bannerValidation.has16x9Aspect
                    ? `${bannerValidation.aspectRatio.toFixed(2)}:1`
                    : `${bannerValidation.aspectRatio.toFixed(2)}:1 — will be cropped`
                }
              />
              <ValidationRow
                tone={bannerValidation.withinSizeLimit ? "pass" : "fail"}
                label="6 MB file size limit"
                detail={
                  state.bannerFileSize > 0
                    ? `${formatFileSize(state.bannerFileSize)} uploaded`
                    : "within the limit"
                }
              />
            </ul>
            {bannerValidation.issues.map((issue) => (
              <p key={issue} role="alert" className="text-destructive">
                {issue}
              </p>
            ))}
            {bannerValidation.warnings.map((warning) => (
              <p key={warning} className="text-amber-700 dark:text-amber-400">
                {warning}
              </p>
            ))}
            {state.bannerName ? (
              <p className="truncate text-muted-foreground">{state.bannerName}</p>
            ) : null}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Recommended 2560×1440 · minimum 2048×1152 · 16:9 · max 6 MB. Keep essential text and
            logos inside the green mobile safe area so phones don&apos;t crop them.
          </p>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Channel avatar</h2>
        <ImageDropzone
          value={state.avatarImage || null}
          onChange={handleAvatarChange}
          label="Upload avatar"
          hint="Shown in every device preview"
          compact
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Channel details</h2>
        <div className="space-y-1.5">
          <Label htmlFor="yt-channel-name">Channel name</Label>
          <Input
            id="yt-channel-name"
            value={state.channelName}
            onChange={(event) => updateField("channelName", event.target.value)}
            placeholder="Your Channel"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="yt-channel-handle">Handle</Label>
          <Input
            id="yt-channel-handle"
            value={state.handle}
            onChange={(event) => updateField("handle", event.target.value)}
            placeholder="@YourChannel"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="yt-channel-subscribers">Subscribers</Label>
            <Input
              id="yt-channel-subscribers"
              value={state.subscribers}
              onChange={(event) => updateField("subscribers", event.target.value)}
              placeholder="128K subscribers"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="yt-channel-videos">Videos</Label>
            <Input
              id="yt-channel-videos"
              value={state.videos}
              onChange={(event) => updateField("videos", event.target.value)}
              placeholder="342 videos"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="yt-channel-bio">Bio</Label>
          <Textarea
            id="yt-channel-bio"
            rows={3}
            value={state.bio}
            onChange={(event) => updateField("bio", event.target.value)}
            placeholder="Tell viewers what your channel is about."
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="yt-channel-verified">Verified badge</Label>
          <Switch
            id="yt-channel-verified"
            aria-label="Verified badge"
            checked={state.verified}
            onCheckedChange={(checked) => updateField("verified", checked)}
          />
        </div>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Safe-area overlays</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Exact crops of the {bannerSpecs.tv.width}×{bannerSpecs.tv.height} canvas. Toggle each
            zone on the master map.
          </p>
        </div>
        <div className="space-y-2">
          {boxDefs.map((def) => {
            const box = boxes[def.key];
            const dims = bannerSpecs[def.key];
            return (
              <div
                key={def.key}
                className="flex items-center justify-between gap-3 rounded-md border p-2.5"
              >
                <span className="flex min-w-0 items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-1 size-3 shrink-0 rounded-sm"
                    style={{ backgroundColor: def.color }}
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium leading-tight">{def.label}</span>
                    <span className="block text-xs text-muted-foreground">
                      {dims.width} × {dims.height}px · {formatPct(box.width)}% ×{" "}
                      {formatPct(box.height)}%
                    </span>
                  </span>
                </span>
                <Switch
                  aria-label={`${def.label} overlay`}
                  checked={def.visible}
                  onCheckedChange={def.onToggle}
                />
              </div>
            );
          })}
        </div>
        <Slider
          label="Overlay opacity"
          valueLabel={`${Math.round(state.overlayOpacity)}%`}
          min={0}
          max={100}
          step={5}
          value={state.overlayOpacity}
          onChange={(event) => updateField("overlayOpacity", Number(event.target.value))}
        />
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="yt-show-labels">Dimension labels</Label>
          <Switch
            id="yt-show-labels"
            aria-label="Dimension labels"
            checked={state.showLabels}
            onCheckedChange={(checked) => updateField("showLabels", checked)}
          />
        </div>
      </section>
    </>
  );

  return (
    <PreviewWorkspace
      title="YouTube Channel Banner Previewer"
      description="Check 2560×1440 channel art against the exact TV, desktop, tablet, and mobile safe-area crops in realistic YouTube frames."
      badge="2560 × 1440"
      controls={controls}
      preview={
        <div
          ref={(node) => {
            previewRef.current = node;
          }}
          className="flex w-full max-w-[1120px] justify-center"
        >
          {previewContent}
        </div>
      }
      previewRef={previewRef}
      exportFilename="youtube-channel-banner.png"
      onShare={buildShareLink}
      onReset={reset}
      onApplyBrand={handleApplyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}
