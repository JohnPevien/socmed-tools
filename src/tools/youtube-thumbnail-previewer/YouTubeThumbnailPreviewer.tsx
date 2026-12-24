import { useRef } from "react";
import {
  BadgeCheck,
  CircleCheck,
  Info,
  Moon,
  Play,
  Search,
  Sun,
  TriangleAlert,
  X,
} from "lucide-react";
import { CharCountBar } from "@/components/shared/CharCountBar";
import {
  ImageDropzone,
  type ImageDropzoneMeta,
} from "@/components/shared/ImageDropzone";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  YOUTUBE_TITLE_MAX_CHARS,
  YOUTUBE_TITLE_TRUNCATION_WARNING_CHARS,
  evaluateYouTubeThumbnail,
  normalizeDurationBadge,
  truncateYouTubeTitle,
  type YouTubeSurface,
} from "./helpers";

type PlacementView = "all" | "home" | "sidebar" | "mobile" | "search";

type PreviewerState = {
  thumbnailA: string;
  thumbnailAWidth: number;
  thumbnailAHeight: number;
  thumbnailASizeBytes: number;
  thumbnailB: string;
  thumbnailBWidth: number;
  thumbnailBHeight: number;
  thumbnailBSizeBytes: number;
  titleA: string;
  titleB: string;
  channelName: string;
  verified: boolean;
  channelAvatar: string;
  duration: string;
  viewCount: string;
  publishAge: string;
  showNewBadge: boolean;
  showFourKBadge: boolean;
  showCcBadge: boolean;
  placement: PlacementView;
  darkMode: boolean;
  abCompare: boolean;
  showDangerCorner: boolean;
  showWatchedBar: boolean;
};

const DEFAULT_STATE: PreviewerState = {
  thumbnailA: "",
  thumbnailAWidth: 0,
  thumbnailAHeight: 0,
  thumbnailASizeBytes: 0,
  thumbnailB: "",
  thumbnailBWidth: 0,
  thumbnailBHeight: 0,
  thumbnailBSizeBytes: 0,
  titleA:
    "I Tried Waking Up at 4AM Every Day for 30 Days and This Is What Happened to My Brain",
  titleB: "30 Days of 4AM Mornings Changed Everything (Honest Results)",
  channelName: "Maker Lab",
  verified: true,
  channelAvatar: "",
  duration: "12:34",
  viewCount: "148K views",
  publishAge: "3 hours ago",
  showNewBadge: true,
  showFourKBadge: false,
  showCcBadge: false,
  placement: "all",
  darkMode: false,
  abCompare: false,
  showDangerCorner: false,
  showWatchedBar: true,
};

const PLACEMENT_OPTIONS: { value: PlacementView; label: string }[] = [
  { value: "all", label: "All Surfaces" },
  { value: "home", label: "Home Feed Grid" },
  { value: "sidebar", label: "Suggested Sidebar" },
  { value: "mobile", label: "Mobile Feed" },
  { value: "search", label: "Search Results" },
];

const SURFACE_LABELS: Record<YouTubeSurface, string> = {
  home: "Home",
  sidebar: "Sidebar",
  mobile: "Mobile",
  search: "Search",
};

const SURFACE_ORDER: YouTubeSurface[] = ["home", "sidebar", "mobile", "search"];

interface NeighborVideo {
  title: string;
  channel: string;
  views: string;
  age: string;
  duration: string;
  gradient: string;
  monogram: string;
}

const NEIGHBORS: NeighborVideo[] = [
  {
    title: "How Pro Gamers Train Their Aim in 10 Minutes a Day",
    channel: "Pixel Forge",
    views: "2.1M views",
    age: "2 days ago",
    duration: "18:42",
    gradient: "from-violet-600 to-fuchsia-500",
    monogram: "PF",
  },
  {
    title: "I Built a Tiny Cabin Deep in the Woods (Start to Finish)",
    channel: "North Pine",
    views: "864K views",
    age: "1 week ago",
    duration: "24:07",
    gradient: "from-emerald-600 to-teal-500",
    monogram: "NP",
  },
  {
    title: "$20 vs $2,000 Keyboard — Can You Hear the Difference?",
    channel: "Desk Setup Daily",
    views: "3.4M views",
    age: "5 days ago",
    duration: "11:19",
    gradient: "from-amber-500 to-orange-600",
    monogram: "DS",
  },
  {
    title: "The Untold History of the synthesizer in 12 Minutes",
    channel: "Waveform",
    views: "412K views",
    age: "3 weeks ago",
    duration: "12:05",
    gradient: "from-sky-600 to-blue-500",
    monogram: "WV",
  },
  {
    title: "Rating Street Food in Bangkok Until I Find a 10/10",
    channel: "Wander Eats",
    views: "1.8M views",
    age: "1 day ago",
    duration: "21:33",
    gradient: "from-rose-600 to-red-500",
    monogram: "WE",
  },
  {
    title: "Why Nobody Can Fix This Math Problem (Millennium Prize)",
    channel: "Number Line",
    views: "967K views",
    age: "4 days ago",
    duration: "16:58",
    gradient: "from-indigo-600 to-purple-500",
    monogram: "NL",
  },
];

interface Variant {
  id: "A" | "B";
  thumbnail: string;
  rawTitle: string;
  placeholderGradient: string;
  placeholderWord: string;
}

interface Palette {
  bg: string;
  text: string;
  mutedText: string;
  faintText: string;
  chipBg: string;
  border: string;
  skeleton: string;
}

function SectionHeading({ children }: { children: string }) {
  return (
    <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
      {children}
    </h2>
  );
}

function SwitchRow({
  label,
  description,
  checked,
  disabled,
  onCheckedChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm font-medium leading-tight">{label}</p>
        {description ? (
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <Switch
        checked={checked}
        disabled={disabled}
        aria-label={label}
        onCheckedChange={onCheckedChange}
      />
    </div>
  );
}

function ThumbnailAudit({
  width,
  height,
  sizeBytes,
  hasImage,
}: {
  width: number;
  height: number;
  sizeBytes: number;
  hasImage: boolean;
}) {
  if (!hasImage || (width <= 0 && height <= 0)) {
    return (
      <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
        <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        Upload a thumbnail to audit it against YouTube&apos;s 1280×720 ideal,
        640px minimum width, 16:9 ratio, and 2 MB size limit.
      </p>
    );
  }
  const evaluation = evaluateYouTubeThumbnail(width, height, sizeBytes, hasImage);
  const rows: { label: string; ok: boolean; soft?: boolean }[] = [
    {
      label: `Ideal 1280×720 — yours is ${width}×${height}`,
      ok: evaluation.isIdealSize,
      soft: true,
    },
    { label: "16:9 ratio", ok: evaluation.isSixteenByNine },
    { label: "At least 640px wide", ok: evaluation.meetsMinimumWidth },
    {
      label:
        sizeBytes > 0
          ? `2 MB or smaller — yours is ${(sizeBytes / (1024 * 1024)).toFixed(2)} MB`
          : "2 MB or smaller",
      ok: evaluation.withinSizeLimit,
    },
  ];
  const statusText =
    evaluation.status === "ideal"
      ? "Ready to upload — ideal 1280×720 within the 2 MB limit."
      : evaluation.status === "acceptable"
        ? "Usable — meets the minimums below, but not the ideal 1280×720."
        : "Fix before uploading — see the checks below.";
  return (
    <div className="mt-2 space-y-1.5">
      <p
        className={cn(
          "flex items-start gap-1.5 text-xs font-medium",
          evaluation.status === "ideal" && "text-emerald-600",
          evaluation.status === "acceptable" && "text-amber-600",
          evaluation.status === "needs-work" && "text-destructive",
        )}
      >
        {evaluation.status === "ideal" ? (
          <CircleCheck aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        ) : (
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        )}
        {statusText}
      </p>
      <ul className="space-y-1">
        {rows.map((row) => (
          <li
            key={row.label}
            className="flex items-center gap-1.5 text-xs text-muted-foreground"
          >
            {row.ok ? (
              <CircleCheck aria-hidden="true" className="size-3.5 shrink-0 text-emerald-600" />
            ) : row.soft ? (
              <TriangleAlert aria-hidden="true" className="size-3.5 shrink-0 text-amber-600" />
            ) : (
              <X aria-hidden="true" className="size-3.5 shrink-0 text-destructive" />
            )}
            {row.label}
          </li>
        ))}
      </ul>
      {evaluation.issues.length > 0 ? (
        <ul className="space-y-1">
          {evaluation.issues.map((issue) => (
            <li key={issue} className="text-xs text-muted-foreground">
              {issue}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function TitleSurfacePreview({ title }: { title: string }) {
  const overWarning = title.length > YOUTUBE_TITLE_TRUNCATION_WARNING_CHARS;
  return (
    <div className="mt-2 space-y-2">
      {overWarning ? (
        <p
          role="alert"
          className="flex items-start gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-1.5 text-xs text-amber-700 dark:text-amber-400"
        >
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          Over {YOUTUBE_TITLE_TRUNCATION_WARNING_CHARS} characters — Mobile and
          Sidebar typically truncate titles around there with &quot;...&quot;.
          Front-load the most important words.
        </p>
      ) : null}
      <ul className="space-y-1">
        {SURFACE_ORDER.map((surface) => {
          const truncated = truncateYouTubeTitle(title, surface);
          return (
            <li key={surface} className="flex items-baseline gap-2 text-xs">
              <span className="w-14 shrink-0 font-medium text-muted-foreground">
                {SURFACE_LABELS[surface]} ({truncated.limit})
              </span>
              <span
                className={cn(
                  "min-w-0 truncate",
                  truncated.isTruncated ? "text-amber-600" : "text-foreground",
                )}
                title={title}
              >
                {truncated.text || "Untitled video"}
              </span>
              {truncated.isTruncated ? (
                <span className="shrink-0 text-[10px] font-semibold uppercase text-amber-600">
                  cut
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ChannelAvatar({
  avatar,
  channelName,
  className,
}: {
  avatar: string;
  channelName: string;
  className?: string;
}) {
  if (avatar) {
    return (
      <img
        src={avatar}
        alt=""
        className={cn("shrink-0 rounded-full object-cover", className ?? "size-9")}
      />
    );
  }
  const initial = (channelName.trim().charAt(0) || "Y").toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-red-600 font-semibold text-white",
        className ?? "size-9 text-sm",
      )}
    >
      {initial}
    </span>
  );
}

function MetaBadges({ state }: { state: PreviewerState }) {
  return (
    <>
      {state.showNewBadge ? (
        <span className="inline-flex shrink-0 items-center rounded bg-red-600 px-1 py-px text-[10px] font-semibold uppercase leading-tight text-white">
          New
        </span>
      ) : null}
      {state.showFourKBadge ? (
        <span className="inline-flex shrink-0 items-center rounded bg-black/70 px-1 py-px text-[10px] font-semibold leading-tight text-white">
          4K
        </span>
      ) : null}
      {state.showCcBadge ? (
        <span className="inline-flex shrink-0 items-center rounded bg-black/70 px-1 py-px text-[10px] font-semibold leading-tight text-white">
          CC
        </span>
      ) : null}
    </>
  );
}

function ThumbImage({
  thumbnail,
  placeholderGradient,
  placeholderWord,
  durationLabel,
  showDangerCorner,
  showWatchedBar,
  variantChip,
  flush,
}: {
  thumbnail: string;
  placeholderGradient: string;
  placeholderWord: string;
  durationLabel: string;
  showDangerCorner: boolean;
  showWatchedBar: boolean;
  variantChip?: string;
  flush?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative aspect-video w-full overflow-hidden bg-black",
        !flush && "rounded-lg",
      )}
    >
      {thumbnail ? (
        <img src={thumbnail} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div
          className={cn(
            "absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br text-white",
            placeholderGradient,
          )}
        >
          <span className="flex size-11 items-center justify-center rounded-full bg-black/35">
            <Play aria-hidden="true" className="ml-0.5 size-5 fill-current" />
          </span>
          <span className="px-2 text-center text-[11px] font-semibold uppercase tracking-widest opacity-90">
            {placeholderWord}
          </span>
        </div>
      )}
      {variantChip ? (
        <span className="absolute left-1.5 top-1.5 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white">
          {variantChip}
        </span>
      ) : null}
      {showDangerCorner ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 h-[42%] w-[42%] rounded-tl-lg border-2 border-dashed border-red-500 bg-red-500/15"
        />
      ) : null}
      {durationLabel ? (
        <span
          className={cn(
            "absolute bottom-1.5 right-1.5 rounded px-1 py-px text-[11px] font-medium leading-tight text-white",
            showDangerCorner
              ? "bg-red-600 ring-2 ring-red-300"
              : "bg-black/80",
          )}
        >
          {durationLabel}
        </span>
      ) : null}
      {showDangerCorner && showWatchedBar ? (
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 block h-1 bg-white/40">
          <span className="block h-full w-[38%] bg-red-600" />
        </span>
      ) : null}
    </div>
  );
}

function NeighborThumb({ neighbor }: { neighbor: NeighborVideo }) {
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
      <div
        className={cn(
          "absolute inset-0 flex items-center justify-center bg-gradient-to-br text-white",
          neighbor.gradient,
        )}
      >
        <span className="text-2xl font-black tracking-tight opacity-90">
          {neighbor.monogram}
        </span>
      </div>
      <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1 py-px text-[11px] font-medium leading-tight text-white">
        {neighbor.duration}
      </span>
    </div>
  );
}

function YouTubeHeader({ palette, compact }: { palette: Palette; compact?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="flex items-center gap-1.5" style={{ color: palette.text }}>
        <span className="flex size-6 items-center justify-center rounded-md bg-red-600 text-white">
          <Play aria-hidden="true" className="ml-px size-3.5 fill-current" />
        </span>
        <span className="text-base font-bold tracking-tighter">YouTube</span>
        <span className="mb-2 text-[9px]" style={{ color: palette.faintText }}>
          Premium
        </span>
      </span>
      {compact ? (
        <Search aria-hidden="true" className="size-5" style={{ color: palette.text }} />
      ) : (
        <span
          className="hidden h-9 w-80 items-center gap-2 rounded-full border px-3 text-xs sm:flex"
          style={{
            borderColor: palette.border,
            color: palette.faintText,
            backgroundColor: palette.chipBg,
          }}
        >
          <Search aria-hidden="true" className="size-4 shrink-0" />
          Search
        </span>
      )}
    </div>
  );
}

function SurfaceCaption({ title, note }: { title: string; note: string }) {
  return (
    <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

export default function YouTubeThumbnailPreviewer() {
  const previewRef = useRef<HTMLDivElement>(null);
  const { profile } = useBrandProfile();
  const { state, setState, updateField, reset, buildShareLink } = useToolState(
    "youtube-thumbnail-previewer",
    DEFAULT_STATE,
  );

  const palette: Palette = state.darkMode
    ? {
        bg: "#0f0f0f",
        text: "#f1f1f1",
        mutedText: "#aaaaaa",
        faintText: "#717171",
        chipBg: "#272727",
        border: "#272727",
        skeleton: "#3f3f3f",
      }
    : {
        bg: "#ffffff",
        text: "#0f0f0f",
        mutedText: "#606060",
        faintText: "#909090",
        chipBg: "#f2f2f2",
        border: "#e5e5e5",
        skeleton: "#d7d7d7",
      };

  const durationLabel = normalizeDurationBadge(state.duration);
  const channelDisplay = state.channelName.trim() || "Your channel";
  const metaLine = [state.viewCount.trim(), state.publishAge.trim()]
    .filter(Boolean)
    .join(" • ");

  const variants: Variant[] = [
    {
      id: "A",
      thumbnail: state.thumbnailA,
      rawTitle: state.titleA,
      placeholderGradient: "from-red-700 via-orange-600 to-amber-500",
      placeholderWord: "Thumbnail A · 1280×720",
    },
    ...(state.abCompare
      ? [
          {
            id: "B" as const,
            thumbnail: state.thumbnailB,
            rawTitle: state.titleB,
            placeholderGradient: "from-blue-700 via-indigo-600 to-violet-500",
            placeholderWord: "Thumbnail B · 1280×720",
          },
        ]
      : []),
  ];

  const variantChip = (variant: Variant) =>
    state.abCompare ? `Variant ${variant.id}` : "Your video";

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
    setState((prev) => ({
      ...prev,
      channelName: profile.displayName.trim() ? profile.displayName : prev.channelName,
      verified: hasBrandFields ? profile.verified : prev.verified,
      channelAvatar: profile.avatarDataUrl ? profile.avatarDataUrl : prev.channelAvatar,
    }));
  };

  const verifiedIcon = (
    <BadgeCheck
      aria-label="Verified channel"
      className="inline size-3.5 shrink-0 align-[-2px]"
      style={{ color: palette.faintText }}
    />
  );

  const renderHomeCard = (variant: Variant) => {
    const title = truncateYouTubeTitle(variant.rawTitle, "home");
    return (
      <article key={variant.id} className="min-w-0">
        <ThumbImage
          thumbnail={variant.thumbnail}
          placeholderGradient={variant.placeholderGradient}
          placeholderWord={variant.placeholderWord}
          durationLabel={durationLabel}
          showDangerCorner={state.showDangerCorner}
          showWatchedBar={state.showWatchedBar}
          variantChip={variantChip(variant)}
        />
        <div className="mt-2.5 flex gap-2.5">
          <ChannelAvatar
            avatar={state.channelAvatar}
            channelName={channelDisplay}
            className="size-9 text-sm"
          />
          <div className="min-w-0">
            <h4
              className="line-clamp-2 text-[15px] font-medium leading-snug"
              style={{ color: palette.text }}
              title={variant.rawTitle}
            >
              {title.text || "Untitled video"}
            </h4>
            <p
              className="mt-1 flex items-center gap-1 text-[13px] leading-tight"
              style={{ color: palette.mutedText }}
            >
              <span className="truncate">{channelDisplay}</span>
              {state.verified ? verifiedIcon : null}
            </p>
            <p
              className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[13px] leading-tight"
              style={{ color: palette.mutedText }}
            >
              <span>{metaLine}</span>
              <MetaBadges state={state} />
            </p>
          </div>
        </div>
      </article>
    );
  };

  const renderNeighborHomeCard = (neighbor: NeighborVideo) => (
    <article key={neighbor.title} className="min-w-0">
      <NeighborThumb neighbor={neighbor} />
      <div className="mt-2.5 flex gap-2.5">
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-neutral-500 text-[11px] font-bold text-white"
        >
          {neighbor.monogram}
        </span>
        <div className="min-w-0">
          <h4
            className="line-clamp-2 text-[15px] font-medium leading-snug"
            style={{ color: palette.text }}
          >
            {neighbor.title}
          </h4>
          <p className="mt-1 text-[13px] leading-tight" style={{ color: palette.mutedText }}>
            {neighbor.channel}
          </p>
          <p className="mt-0.5 text-[13px] leading-tight" style={{ color: palette.mutedText }}>
            {neighbor.views} • {neighbor.age}
          </p>
        </div>
      </div>
    </article>
  );

  const renderSidebarRow = (variant: Variant) => {
    const title = truncateYouTubeTitle(variant.rawTitle, "sidebar");
    return (
      <article key={variant.id} className="flex gap-2">
        <div className="w-[168px] shrink-0">
          <ThumbImage
            thumbnail={variant.thumbnail}
            placeholderGradient={variant.placeholderGradient}
            placeholderWord={variant.placeholderWord}
            durationLabel={durationLabel}
            showDangerCorner={state.showDangerCorner}
            showWatchedBar={state.showWatchedBar}
            variantChip={variantChip(variant)}
          />
        </div>
        <div className="min-w-0 flex-1">
          <h4
            className="line-clamp-2 text-[13px] font-medium leading-snug"
            style={{ color: palette.text }}
            title={variant.rawTitle}
          >
            {title.text || "Untitled video"}
          </h4>
          <p
            className="mt-1 flex items-center gap-1 text-xs leading-tight"
            style={{ color: palette.mutedText }}
          >
            <span className="truncate">{channelDisplay}</span>
            {state.verified ? verifiedIcon : null}
          </p>
          <p
            className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs leading-tight"
            style={{ color: palette.mutedText }}
          >
            <span>{metaLine}</span>
            <MetaBadges state={state} />
          </p>
        </div>
      </article>
    );
  };

  const renderNeighborSidebarRow = (neighbor: NeighborVideo) => (
    <article key={neighbor.title} className="flex gap-2">
      <div className="w-[168px] shrink-0">
        <NeighborThumb neighbor={neighbor} />
      </div>
      <div className="min-w-0 flex-1">
        <h4
          className="line-clamp-2 text-[13px] font-medium leading-snug"
          style={{ color: palette.text }}
        >
          {neighbor.title}
        </h4>
        <p className="mt-1 text-xs leading-tight" style={{ color: palette.mutedText }}>
          {neighbor.channel}
        </p>
        <p className="mt-0.5 text-xs leading-tight" style={{ color: palette.mutedText }}>
          {neighbor.views} • {neighbor.age}
        </p>
      </div>
    </article>
  );

  const renderMobileCard = (variant: Variant) => {
    const title = truncateYouTubeTitle(variant.rawTitle, "mobile");
    const mobileMeta = [channelDisplay, state.viewCount.trim(), state.publishAge.trim()]
      .filter(Boolean)
      .join(" • ");
    return (
      <article key={variant.id}>
        <ThumbImage
          thumbnail={variant.thumbnail}
          placeholderGradient={variant.placeholderGradient}
          placeholderWord={variant.placeholderWord}
          durationLabel={durationLabel}
          showDangerCorner={state.showDangerCorner}
          showWatchedBar={state.showWatchedBar}
          variantChip={variantChip(variant)}
          flush
        />
        <div className="flex gap-2.5 px-3 py-2.5">
          <ChannelAvatar
            avatar={state.channelAvatar}
            channelName={channelDisplay}
            className="size-9 text-sm"
          />
          <div className="min-w-0">
            <h4
              className="line-clamp-2 text-[15px] font-medium leading-snug"
              style={{ color: palette.text }}
              title={variant.rawTitle}
            >
              {title.text || "Untitled video"}
            </h4>
            <p
              className="mt-1 flex flex-wrap items-center gap-1 text-[13px] leading-tight"
              style={{ color: palette.mutedText }}
            >
              <span>{mobileMeta}</span>
              {state.verified ? verifiedIcon : null}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-1.5">
              <MetaBadges state={state} />
            </p>
          </div>
        </div>
      </article>
    );
  };

  const renderSearchRow = (variant: Variant) => {
    const title = truncateYouTubeTitle(variant.rawTitle, "search");
    return (
      <article key={variant.id} className="flex gap-3">
        <div className="w-[200px] shrink-0">
          <ThumbImage
            thumbnail={variant.thumbnail}
            placeholderGradient={variant.placeholderGradient}
            placeholderWord={variant.placeholderWord}
            durationLabel={durationLabel}
            showDangerCorner={state.showDangerCorner}
            showWatchedBar={state.showWatchedBar}
            variantChip={variantChip(variant)}
          />
        </div>
        <div className="min-w-0 flex-1">
          <h4
            className="line-clamp-2 text-[17px] font-medium leading-snug"
            style={{ color: palette.text }}
            title={variant.rawTitle}
          >
            {title.text || "Untitled video"}
          </h4>
          <p className="mt-1 text-xs leading-tight" style={{ color: palette.mutedText }}>
            {metaLine}
          </p>
          <p
            className="mt-2 flex items-center gap-1.5 text-xs leading-tight"
            style={{ color: palette.mutedText }}
          >
            <ChannelAvatar
              avatar={state.channelAvatar}
              channelName={channelDisplay}
              className="size-6 text-[10px]"
            />
            <span className="truncate">{channelDisplay}</span>
            {state.verified ? verifiedIcon : null}
          </p>
          <p
            className="mt-1.5 line-clamp-2 text-xs leading-relaxed"
            style={{ color: palette.mutedText }}
          >
            New video from {channelDisplay} — see exactly how this thumbnail and
            title appear in YouTube Search results.
          </p>
          <p className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <MetaBadges state={state} />
          </p>
        </div>
      </article>
    );
  };

  const renderNeighborSearchRow = (neighbor: NeighborVideo) => (
    <article key={neighbor.title} className="flex gap-3">
      <div className="w-[200px] shrink-0">
        <NeighborThumb neighbor={neighbor} />
      </div>
      <div className="min-w-0 flex-1">
        <h4
          className="line-clamp-2 text-[17px] font-medium leading-snug"
          style={{ color: palette.text }}
        >
          {neighbor.title}
        </h4>
        <p className="mt-1 text-xs leading-tight" style={{ color: palette.mutedText }}>
          {neighbor.views} • {neighbor.age}
        </p>
        <p
          className="mt-2 flex items-center gap-1.5 text-xs leading-tight"
          style={{ color: palette.mutedText }}
        >
          <span
            aria-hidden="true"
            className="flex size-6 shrink-0 items-center justify-center rounded-full bg-neutral-500 text-[9px] font-bold text-white"
          >
            {neighbor.monogram}
          </span>
          {neighbor.channel}
        </p>
      </div>
    </article>
  );

  const surfaceShell = {
    backgroundColor: palette.bg,
    borderColor: palette.border,
  } as const;

  const homeSurface = (
    <section>
      <SurfaceCaption
        title="Home Feed Grid"
        note="Surrounded by competing videos — does your thumbnail pop at feed size?"
      />
      <div
        className="w-[880px] rounded-xl border p-4 shadow-sm"
        style={surfaceShell}
      >
        <YouTubeHeader palette={palette} />
        <div className="mt-4 grid grid-cols-3 gap-x-3 gap-y-5">
          {variants.map(renderHomeCard)}
          {NEIGHBORS.slice(0, Math.max(0, 6 - variants.length)).map(
            renderNeighborHomeCard,
          )}
        </div>
      </div>
    </section>
  );

  const sidebarSurface = (
    <section>
      <SurfaceCaption
        title="Suggested Sidebar"
        note="As it appears next to a playing video — titles truncate earliest here."
      />
      <div
        className="flex w-[880px] gap-5 rounded-xl border p-4 shadow-sm"
        style={surfaceShell}
      >
        <div className="min-w-0 flex-1">
          <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl bg-neutral-800 text-white">
            <Play aria-hidden="true" className="size-10 fill-current opacity-80" />
            <span className="text-xs font-medium uppercase tracking-widest opacity-70">
              Now playing
            </span>
          </div>
          <div aria-hidden="true" className="mt-3 space-y-2">
            <div
              className="h-3.5 w-3/4 rounded"
              style={{ backgroundColor: palette.skeleton }}
            />
            <div
              className="h-3 w-1/2 rounded"
              style={{ backgroundColor: palette.skeleton }}
            />
          </div>
        </div>
        <div className="w-[360px] shrink-0 space-y-3">
          <p className="text-sm font-medium" style={{ color: palette.text }}>
            Up next
          </p>
          {variants.map(renderSidebarRow)}
          {NEIGHBORS.slice(0, 4).map(renderNeighborSidebarRow)}
        </div>
      </div>
    </section>
  );

  const mobileSurface = (
    <section>
      <SurfaceCaption
        title="Mobile Feed"
        note="Full-bleed phone cards — the duration pill sits right on your artwork."
      />
      <div className="flex flex-wrap gap-5">
        {variants.map((variant) => (
          <div
            key={variant.id}
            className="w-[360px] shrink-0 overflow-hidden rounded-[28px] border-2 shadow-sm"
            style={{
              backgroundColor: palette.bg,
              borderColor: state.darkMode ? "#3f3f3f" : "#d4d4d4",
            }}
          >
            <div
              className="flex items-center justify-between px-4 pt-2.5 text-[10px] font-medium"
              style={{ color: palette.mutedText }}
            >
              <span>9:41</span>
              <span aria-hidden="true">•••</span>
            </div>
            <div className="px-3 pt-1.5">
              <YouTubeHeader palette={palette} compact />
            </div>
            <div className="mt-2 pb-1">{renderMobileCard(variant)}</div>
            <div
              className="flex items-center justify-around border-t px-2 py-2 text-[9px] font-medium"
              style={{ borderColor: palette.border, color: palette.mutedText }}
            >
              <span>Home</span>
              <span>Shorts</span>
              <span
                aria-hidden="true"
                className="flex size-6 items-center justify-center rounded-full border text-sm leading-none"
                style={{ borderColor: palette.border, color: palette.text }}
              >
                +
              </span>
              <span>Subscriptions</span>
              <span>You</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );

  const searchSurface = (
    <section>
      <SurfaceCaption
        title="Search Results"
        note="Large thumbnails beside the title — check your text is still readable."
      />
      <div className="w-[880px] rounded-xl border p-4 shadow-sm" style={surfaceShell}>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5" style={{ color: palette.text }}>
            <span className="flex size-6 items-center justify-center rounded-md bg-red-600 text-white">
              <Play aria-hidden="true" className="ml-px size-3.5 fill-current" />
            </span>
            <span className="text-base font-bold tracking-tighter">YouTube</span>
          </span>
          <span
            className="flex h-9 w-full max-w-xl items-center gap-2 rounded-full border px-3 text-xs"
            style={{
              borderColor: palette.border,
              color: palette.text,
              backgroundColor: palette.chipBg,
            }}
          >
            <Search aria-hidden="true" className="size-4 shrink-0" />
            <span className="truncate">{state.titleA.trim() || "Search YouTube"}</span>
          </span>
        </div>
        <div className="mt-5 space-y-5">
          {variants.map(renderSearchRow)}
          {NEIGHBORS.slice(0, 3).map(renderNeighborSearchRow)}
        </div>
      </div>
    </section>
  );

  const handleThumbnailAChange = (dataUrl: string | null, meta?: ImageDropzoneMeta) => {
    setState((prev) => ({
      ...prev,
      thumbnailA: dataUrl ?? "",
      thumbnailAWidth: meta?.width ?? 0,
      thumbnailAHeight: meta?.height ?? 0,
      thumbnailASizeBytes: meta?.file.size ?? 0,
    }));
  };

  const handleThumbnailBChange = (dataUrl: string | null, meta?: ImageDropzoneMeta) => {
    setState((prev) => ({
      ...prev,
      thumbnailB: dataUrl ?? "",
      thumbnailBWidth: meta?.width ?? 0,
      thumbnailBHeight: meta?.height ?? 0,
      thumbnailBSizeBytes: meta?.file.size ?? 0,
    }));
  };

  const segClass = (active: boolean) =>
    cn(
      "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      active && "bg-background text-foreground shadow-sm",
    );

  const preview = (
    <div ref={previewRef} className="flex w-fit flex-col gap-8">
      {state.showDangerCorner ? (
        <p
          role="status"
          className="flex max-w-[880px] items-start gap-1.5 rounded-md border border-dashed border-red-500 bg-red-500/10 px-3 py-2 text-xs text-red-600"
        >
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          <span>
            <strong>Timestamp danger corner:</strong> the dashed bottom-right
            zone is where YouTube burns in the duration pill
            {state.showWatchedBar ? " and the red watched-progress bar" : ""}.
            Keep faces, logos, and key text out of that corner.
          </span>
        </p>
      ) : null}
      {state.placement === "all" || state.placement === "home" ? homeSurface : null}
      {state.placement === "all" || state.placement === "sidebar"
        ? sidebarSurface
        : null}
      {state.placement === "all" || state.placement === "mobile"
        ? mobileSurface
        : null}
      {state.placement === "all" || state.placement === "search"
        ? searchSurface
        : null}
    </div>
  );

  const toolbarExtra = (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <div
        role="group"
        aria-label="Placement view"
        className="inline-flex flex-wrap gap-0.5 rounded-lg border bg-muted/60 p-0.5"
      >
        {PLACEMENT_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={state.placement === option.value}
            onClick={() => updateField("placement", option.value)}
            className={segClass(state.placement === option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
      <div
        role="group"
        aria-label="YouTube theme"
        className="inline-flex gap-0.5 rounded-lg border bg-muted/60 p-0.5"
      >
        <button
          type="button"
          aria-pressed={!state.darkMode}
          onClick={() => updateField("darkMode", false)}
          className={segClass(!state.darkMode)}
        >
          <Sun aria-hidden="true" className="size-3.5" />
          Light
        </button>
        <button
          type="button"
          aria-pressed={state.darkMode}
          onClick={() => updateField("darkMode", true)}
          className={segClass(state.darkMode)}
        >
          <Moon aria-hidden="true" className="size-3.5" />
          Dark
        </button>
      </div>
      <div className="flex items-center gap-2">
        <Switch
          checked={state.abCompare}
          aria-label="A/B compare mode"
          onCheckedChange={(checked) => updateField("abCompare", checked)}
        />
        <span className="text-sm font-medium">A/B Compare</span>
      </div>
      <div className="flex items-center gap-2">
        <Switch
          checked={state.showDangerCorner}
          aria-label="Timestamp danger corner"
          onCheckedChange={(checked) => updateField("showDangerCorner", checked)}
        />
        <span className="text-sm font-medium">Timestamp Danger Corner</span>
      </div>
      <div
        className={cn(
          "flex items-center gap-2",
          !state.showDangerCorner && "opacity-50",
        )}
      >
        <Switch
          checked={state.showWatchedBar}
          disabled={!state.showDangerCorner}
          aria-label="Watched progress bar"
          onCheckedChange={(checked) => updateField("showWatchedBar", checked)}
        />
        <span className="text-sm font-medium">Watched Progress Bar</span>
      </div>
    </div>
  );

  const controls = (
    <>
      <section className="space-y-2">
        <SectionHeading>Thumbnail A</SectionHeading>
        <ImageDropzone
          value={state.thumbnailA || null}
          onChange={handleThumbnailAChange}
          label="Upload Thumbnail A"
          hint="1280×720 (16:9) recommended · max 2 MB"
        />
        <ThumbnailAudit
          width={state.thumbnailAWidth}
          height={state.thumbnailAHeight}
          sizeBytes={state.thumbnailASizeBytes}
          hasImage={Boolean(state.thumbnailA)}
        />
      </section>

      {state.abCompare ? (
        <section className="space-y-2">
          <SectionHeading>Thumbnail B (Variant B)</SectionHeading>
          <ImageDropzone
            value={state.thumbnailB || null}
            onChange={handleThumbnailBChange}
            label="Upload Thumbnail B"
            hint="1280×720 (16:9) recommended · max 2 MB"
          />
          <ThumbnailAudit
            width={state.thumbnailBWidth}
            height={state.thumbnailBHeight}
            sizeBytes={state.thumbnailBSizeBytes}
            hasImage={Boolean(state.thumbnailB)}
          />
        </section>
      ) : null}

      <section className="space-y-2">
        <SectionHeading>Video Title A</SectionHeading>
        <div className="space-y-1.5">
          <Label htmlFor="yt-title-a">Title A</Label>
          <Textarea
            id="yt-title-a"
            value={state.titleA}
            maxLength={YOUTUBE_TITLE_MAX_CHARS}
            rows={2}
            placeholder="Your video title"
            onChange={(event) => updateField("titleA", event.target.value)}
          />
          <CharCountBar
            current={state.titleA.length}
            max={YOUTUBE_TITLE_MAX_CHARS}
            foldAt={YOUTUBE_TITLE_TRUNCATION_WARNING_CHARS}
            label="Title A length"
          />
        </div>
        <TitleSurfacePreview title={state.titleA} />
      </section>

      {state.abCompare ? (
        <section className="space-y-2">
          <SectionHeading>Video Title B (Variant B)</SectionHeading>
          <div className="space-y-1.5">
            <Label htmlFor="yt-title-b">Title B</Label>
            <Textarea
              id="yt-title-b"
              value={state.titleB}
              maxLength={YOUTUBE_TITLE_MAX_CHARS}
              rows={2}
              placeholder="Variant B title"
              onChange={(event) => updateField("titleB", event.target.value)}
            />
            <CharCountBar
              current={state.titleB.length}
              max={YOUTUBE_TITLE_MAX_CHARS}
              foldAt={YOUTUBE_TITLE_TRUNCATION_WARNING_CHARS}
              label="Title B length"
            />
          </div>
          <TitleSurfacePreview title={state.titleB} />
        </section>
      ) : null}

      <section className="space-y-3">
        <SectionHeading>Channel</SectionHeading>
        <div className="space-y-1.5">
          <Label htmlFor="yt-channel-name">Channel name</Label>
          <Input
            id="yt-channel-name"
            value={state.channelName}
            placeholder="Maker Lab"
            onChange={(event) => updateField("channelName", event.target.value)}
          />
        </div>
        <SwitchRow
          label="Verified badge"
          checked={state.verified}
          onCheckedChange={(checked) => updateField("verified", checked)}
        />
        <div className="space-y-1.5">
          <p className="text-sm font-medium">Channel avatar</p>
          <ImageDropzone
            compact
            value={state.channelAvatar || null}
            onChange={(dataUrl) => updateField("channelAvatar", dataUrl ?? "")}
            label="Upload channel avatar"
            hint="Shown small in feeds · square works best"
          />
        </div>
      </section>

      <section className="space-y-3">
        <SectionHeading>Video Metadata</SectionHeading>
        <div className="space-y-1.5">
          <Label htmlFor="yt-duration">Duration</Label>
          <Input
            id="yt-duration"
            value={state.duration}
            placeholder="12:34"
            onChange={(event) => updateField("duration", event.target.value)}
          />
          {state.duration.trim() ? (
            durationLabel ? (
              <p className="text-xs text-muted-foreground">
                Badge preview:{" "}
                <span className="rounded bg-black/80 px-1 py-px font-medium text-white">
                  {durationLabel}
                </span>
              </p>
            ) : (
              <p className="flex items-start gap-1.5 text-xs text-destructive">
                <TriangleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                Couldn&apos;t parse that duration — use m:ss or h:mm:ss (e.g. 12:34).
              </p>
            )
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="yt-view-count">View count</Label>
            <Input
              id="yt-view-count"
              value={state.viewCount}
              placeholder="148K views"
              onChange={(event) => updateField("viewCount", event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="yt-publish-age">Publish age</Label>
            <Input
              id="yt-publish-age"
              value={state.publishAge}
              placeholder="3 hours ago"
              onChange={(event) => updateField("publishAge", event.target.value)}
            />
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <SectionHeading>Badges</SectionHeading>
        <SwitchRow
          label="NEW badge"
          checked={state.showNewBadge}
          onCheckedChange={(checked) => updateField("showNewBadge", checked)}
        />
        <SwitchRow
          label="4K badge"
          checked={state.showFourKBadge}
          onCheckedChange={(checked) => updateField("showFourKBadge", checked)}
        />
        <SwitchRow
          label="CC badge"
          checked={state.showCcBadge}
          onCheckedChange={(checked) => updateField("showCcBadge", checked)}
        />
      </section>
    </>
  );

  return (
    <PreviewWorkspace
      title="YouTube Thumbnail & Title Previewer"
      description="See your 1280×720 thumbnail and title across Home, Sidebar, Mobile, and Search — in light or dark — with A/B compare and timestamp danger-zone overlays."
      badge="YouTube · 1280×720"
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="youtube-thumbnail-preview.png"
      onShare={buildShareLink}
      onReset={reset}
      onApplyBrand={handleApplyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}
