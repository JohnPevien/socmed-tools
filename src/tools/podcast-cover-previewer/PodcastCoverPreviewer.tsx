import { useEffect, useRef } from "react";
import {
  Check,
  Heart,
  Info,
  Mic,
  Moon,
  Play,
  Podcast,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Sun,
  X,
} from "lucide-react";
import { ImageDropzone, type ImageDropzoneMeta } from "@/components/shared/ImageDropzone";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { platformSpecs } from "@/data/platform-specs";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  evaluatePodcastCoverSpecs,
  formatFileSize,
  getPreviewSizeScaleLabels,
  isAcceptedPodcastFormat,
} from "./helpers";

type ViewMode = "all" | "spotify" | "apple";
type ThemeMode = "light" | "dark";
type StressMode = "none" | "grayscale" | "blur";

interface PodcastCoverState extends Record<string, unknown> {
  image: string;
  imageWidth: number;
  imageHeight: number;
  imageFileSizeBytes: number;
  imageName: string;
  showTitle: string;
  hostName: string;
  episodeTitle: string;
  episodeDuration: string;
  category: string;
  explicit: boolean;
  stressMode: StressMode;
  view: ViewMode;
  theme: ThemeMode;
  showOverlays: boolean;
}

const DEFAULT_STATE: PodcastCoverState = {
  image: "",
  imageWidth: 0,
  imageHeight: 0,
  imageFileSizeBytes: 0,
  imageName: "",
  showTitle: "The Daily Circuit",
  hostName: "Maya Chen",
  episodeTitle: "Ep. 42 — Inside the Studio",
  episodeDuration: "42 min",
  category: "Technology",
  explicit: false,
  stressMode: "none",
  view: "all",
  theme: "dark",
  showOverlays: false,
};

const CATEGORIES = [
  "Technology",
  "Comedy",
  "Business",
  "News",
  "Society & Culture",
  "Fiction",
  "Music",
  "Sports",
];

interface MockProps {
  image: string;
  showTitle: string;
  hostName: string;
  episodeTitle: string;
  episodeDuration: string;
  category: string;
  explicit: boolean;
  stressMode: StressMode;
  showOverlays: boolean;
}

/** Small black square with a white "E", as shown for explicit episodes. */
function ExplicitBadge({ px }: { px: number }) {
  return (
    <span
      aria-label="Explicit"
      className="inline-flex shrink-0 items-center justify-center rounded-[22%] bg-black font-bold leading-none text-white ring-1 ring-white/40"
      style={{ width: px, height: px, fontSize: Math.max(8, Math.round(px * 0.62)) }}
    >
      E
    </span>
  );
}

function stressFilter(mode: StressMode): string | undefined {
  if (mode === "grayscale") return "grayscale(1)";
  if (mode === "blur") return "blur(2px)";
  return undefined;
}

interface CoverArtProps {
  src: string;
  title: string;
  size: number;
  stressMode: StressMode;
  showOverlays: boolean;
  explicit: boolean;
  roundedClassName?: string;
}

/**
 * One cover render at an exact pixel size. When overlays are on it draws
 * the rounded-corner clip, the outer 5% trim margin, and the bottom-left
 * explicit-badge zone on top of the artwork.
 */
function CoverArt({
  src,
  title,
  size,
  stressMode,
  showOverlays,
  explicit,
  roundedClassName = "rounded-lg",
}: CoverArtProps) {
  const filter = stressFilter(stressMode);
  const badgePx = Math.max(12, Math.round(size * 0.16));
  return (
    <div
      className={cn("relative shrink-0 overflow-hidden bg-neutral-800", roundedClassName)}
      style={{ width: size, height: size }}
    >
      {src ? (
        <img
          src={src}
          alt=""
          className="h-full w-full object-cover"
          style={filter ? { filter } : undefined}
        />
      ) : (
        <div
          className="flex h-full w-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-violet-600 via-fuchsia-600 to-amber-500 p-2 text-center text-white"
          style={filter ? { filter } : undefined}
        >
          <Podcast
            aria-hidden="true"
            style={{ width: Math.round(size * 0.4), height: Math.round(size * 0.4) }}
          />
          {size >= 120 ? (
            <span
              className="font-bold leading-tight"
              style={{ fontSize: Math.max(10, Math.round(size * 0.1)) }}
            >
              {title}
            </span>
          ) : null}
        </div>
      )}
      {explicit ? (
        <span className="absolute" style={{ left: "6%", bottom: "6%" }}>
          <ExplicitBadge px={badgePx} />
        </span>
      ) : null}
      {showOverlays ? (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 border border-sky-400/80"
            style={{ borderRadius: "10%" }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[5%] border border-dashed border-red-500/90"
            style={{ borderRadius: "6%" }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute border border-amber-400/90"
            style={{ left: "5%", bottom: "5%", width: "18%", height: "18%" }}
          />
          {size >= 160 ? (
            <span className="pointer-events-none absolute left-[7%] top-[6%] rounded bg-black/70 px-1 py-px text-[9px] font-medium text-white">
              5% trim
            </span>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

/** Spotify dark mockup: Now Playing, library rows at 64×64, mini-player at 40×40. */
function SpotifyMock(props: MockProps) {
  const { image, showTitle, hostName, episodeTitle, episodeDuration, category, explicit, stressMode, showOverlays } = props;
  return (
    <div className="w-[340px] max-w-full rounded-2xl bg-[#121212] p-4 text-white shadow-lg">
      <div className="mb-3 flex items-center gap-2">
        <span className="inline-flex size-6 items-center justify-center rounded-full bg-[#1DB954]">
          <Podcast aria-hidden="true" className="size-4 text-black" />
        </span>
        <span className="text-sm font-semibold">Spotify</span>
        <span className="text-xs text-neutral-400">Now Playing</span>
      </div>

      <div className="flex justify-center">
        <CoverArt src={image} title={showTitle} size={300} stressMode={stressMode} showOverlays={showOverlays} explicit={explicit} roundedClassName="rounded-xl" />
      </div>

      <div className="mt-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 truncate text-base font-semibold">
            <span className="truncate">{episodeTitle}</span>
            {explicit ? <ExplicitBadge px={14} /> : null}
          </p>
          <p className="truncate text-sm text-neutral-400">{showTitle} · {hostName}</p>
        </div>
        <Heart aria-hidden="true" className="mt-1 size-5 shrink-0 text-[#1DB954]" />
      </div>

      <div className="mt-3 h-1 rounded-full bg-white/20">
        <div className="h-1 w-1/3 rounded-full bg-white" />
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-neutral-400">
        <span>14:07</span>
        <span>-{episodeDuration}</span>
      </div>

      <div className="mt-2 flex items-center justify-between px-2">
        <Shuffle aria-hidden="true" className="size-4 text-[#1DB954]" />
        <SkipBack aria-hidden="true" className="size-6" />
        <span className="inline-flex size-12 items-center justify-center rounded-full bg-white">
          <Play aria-hidden="true" className="ml-0.5 size-6 fill-black text-black" />
        </span>
        <SkipForward aria-hidden="true" className="size-6" />
        <Repeat aria-hidden="true" className="size-4 text-neutral-300" />
      </div>

      <p className="mt-5 text-sm font-semibold">Your Library</p>
      <div className="mt-2 space-y-2">
        {[
          { title: episodeTitle, sub: `${showTitle} · ${episodeDuration}` },
          { title: showTitle, sub: `${category} · ${hostName}` },
        ].map((row, index) => (
          <div key={`row-${index}`} className="flex items-center gap-3">
            <CoverArt src={image} title={showTitle} size={64} stressMode={stressMode} showOverlays={showOverlays} explicit={explicit} roundedClassName="rounded-md" />
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                <span className="truncate">{row.title}</span>
                {explicit ? <ExplicitBadge px={12} /> : null}
              </p>
              <p className="truncate text-xs text-neutral-400">{row.sub}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="relative mt-4 flex items-center gap-2 overflow-hidden rounded-lg bg-[#282828] p-2">
        <CoverArt src={image} title={showTitle} size={40} stressMode={stressMode} showOverlays={showOverlays} explicit={explicit} roundedClassName="rounded" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium">{episodeTitle}</p>
          <p className="truncate text-[11px] text-neutral-400">{showTitle}</p>
        </div>
        <Heart aria-hidden="true" className="size-4 shrink-0 text-neutral-300" />
        <Play aria-hidden="true" className="size-5 shrink-0 fill-white" />
        <span className="absolute bottom-0 left-0 h-0.5 w-1/3 bg-[#1DB954]" />
      </div>
    </div>
  );
}

/** Apple Podcasts mockup: Top Charts grid, Up Next rows at 64×64, mini-player at 40×40. */
function AppleMock(props: MockProps & { theme: ThemeMode }) {
  const { image, showTitle, hostName, episodeTitle, episodeDuration, category, explicit, stressMode, showOverlays, theme } = props;
  const dark = theme === "dark";
  return (
    <div
      className={cn(
        "w-[340px] max-w-full overflow-hidden rounded-2xl border shadow-lg",
        dark ? "border-neutral-700 bg-[#1c1c1e] text-white" : "border-neutral-200 bg-white text-black",
      )}
    >
      <div className="p-4 pb-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">Apple Podcasts</span>
          <span className={cn("text-xs", dark ? "text-neutral-400" : "text-neutral-500")}>
            {dark ? "Dark" : "Light"} · Top Charts
          </span>
        </div>

        <p className="mt-3 text-sm font-semibold">Top Charts</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {[
            { title: showTitle, sub: category },
            { title: episodeTitle, sub: episodeDuration },
            { title: hostName, sub: "New episodes" },
          ].map((cell, index) => (
            <div key={`cell-${index}`} className="min-w-0">
              <CoverArt src={image} title={showTitle} size={92} stressMode={stressMode} showOverlays={showOverlays} explicit={explicit} roundedClassName="rounded-lg" />
              <p className="mt-1 truncate text-[11px] font-medium leading-tight">{cell.title}</p>
              <p className={cn("truncate text-[10px] leading-tight", dark ? "text-neutral-400" : "text-neutral-500")}>{cell.sub}</p>
            </div>
          ))}
        </div>

        <p className="mt-4 text-sm font-semibold">Up Next</p>
        <div className="mt-2 space-y-2">
          {[
            { title: episodeTitle, sub: `${episodeDuration} left · ${showTitle}` },
            { title: showTitle, sub: `${category} · ${hostName}` },
          ].map((row, index) => (
            <div key={`row-${index}`} className="flex items-center gap-3">
              <CoverArt src={image} title={showTitle} size={64} stressMode={stressMode} showOverlays={showOverlays} explicit={explicit} roundedClassName="rounded-md" />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                  <span className="truncate">{row.title}</span>
                  {explicit ? <ExplicitBadge px={12} /> : null}
                </p>
                <p className={cn("truncate text-xs", dark ? "text-neutral-400" : "text-neutral-500")}>{row.sub}</p>
              </div>
              <Play aria-hidden="true" className={cn("size-4 shrink-0", dark ? "fill-neutral-300 text-neutral-300" : "fill-neutral-600 text-neutral-600")} />
            </div>
          ))}
        </div>
      </div>

      <div className={cn("relative flex items-center gap-2 border-t p-2", dark ? "border-neutral-700 bg-[#2c2c2e]" : "border-neutral-200 bg-neutral-100")}>
        <CoverArt src={image} title={showTitle} size={40} stressMode={stressMode} showOverlays={showOverlays} explicit={explicit} roundedClassName="rounded-md" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium">{episodeTitle}</p>
          <p className={cn("truncate text-[11px]", dark ? "text-neutral-400" : "text-neutral-500")}>{showTitle}</p>
        </div>
        <Play aria-hidden="true" className={cn("size-5 shrink-0", dark ? "fill-white text-white" : "fill-black text-black")} />
        <SkipForward aria-hidden="true" className={cn("size-5 shrink-0", dark ? "text-neutral-300" : "text-neutral-600")} />
        <span className={cn("absolute bottom-0 left-0 h-0.5 w-1/4", dark ? "bg-white" : "bg-black")} />
      </div>
    </div>
  );
}

/** Exact-pixel legibility ladder built from `platformSpecs.podcast.cover.previewSizes`. */
function SizeLadder(props: MockProps) {
  const labels = getPreviewSizeScaleLabels();
  return (
    <div className="max-w-full rounded-2xl border bg-card p-4 text-card-foreground shadow-sm">
      <p className="text-sm font-semibold">Size ladder — exact pixels</p>
      <p className="mb-4 text-xs text-muted-foreground">
        The same artwork rendered at{" "}
        {platformSpecs.podcast.cover.previewSizes
          .map((size) => `${size}×${size}`)
          .join(", ")}
        .
      </p>
      <div className="flex items-end gap-5 overflow-x-auto pb-1">
        {labels.map((entry) => (
          <div key={entry.size} className="flex shrink-0 flex-col items-center gap-1.5">
            <CoverArt
              src={props.image}
              title={props.showTitle}
              size={entry.size}
              stressMode={props.stressMode}
              showOverlays={props.showOverlays}
              explicit={props.explicit}
              roundedClassName={entry.size >= 160 ? "rounded-lg" : entry.size >= 64 ? "rounded-md" : "rounded"}
            />
            <p className="text-xs font-semibold leading-tight">
              {entry.label} · {entry.dimensionLabel}
            </p>
            <p className="w-[128px] text-center text-[10px] leading-tight text-muted-foreground">
              {entry.context}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

const VIEW_OPTIONS: { value: ViewMode; label: string }[] = [
  { value: "all", label: "All Views" },
  { value: "spotify", label: "Spotify Dark" },
  { value: "apple", label: "Apple Podcasts" },
];

const STRESS_OPTIONS: { value: StressMode; label: string }[] = [
  { value: "none", label: "None" },
  { value: "grayscale", label: "Grayscale" },
  { value: "blur", label: "Blur" },
];

export default function PodcastCoverPreviewer() {
  const { state, setState, updateField, reset, buildShareLink } = useToolState(
    "podcast-cover-previewer",
    DEFAULT_STATE,
  );
  const { profile } = useBrandProfile();
  const previewRef = useRef<HTMLDivElement>(null);
  const brandApplyGenerationRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      brandApplyGenerationRef.current += 1;
    };
  }, []);

  const imageData = typeof state.image === "string" ? state.image : "";
  const imageName = typeof state.imageName === "string" ? state.imageName : "";
  const imageWidth = typeof state.imageWidth === "number" ? state.imageWidth : 0;
  const imageHeight = typeof state.imageHeight === "number" ? state.imageHeight : 0;
  const imageFileSizeBytes =
    typeof state.imageFileSizeBytes === "number" ? state.imageFileSizeBytes : 0;
  const hasImage = imageData.length > 0;
  const mimeType = hasImage
    ? (imageData.match(/^data:([^;,]*)/i)?.[1] ?? "")
    : "";
  const formatOk = isAcceptedPodcastFormat(mimeType, imageName);
  const evaluation = hasImage
    ? evaluatePodcastCoverSpecs(imageWidth, imageHeight, imageFileSizeBytes, formatOk)
    : null;

  const handleImageChange = (dataUrl: string | null, meta?: ImageDropzoneMeta) => {
    brandApplyGenerationRef.current += 1;
    setState((prev) => ({
      ...prev,
      image: dataUrl ?? "",
      imageWidth: meta?.width ?? 0,
      imageHeight: meta?.height ?? 0,
      imageFileSizeBytes: meta?.file.size ?? 0,
      imageName: meta?.name ?? "",
    }));
  };

  const handleReset = () => {
    brandApplyGenerationRef.current += 1;
    reset();
  };

  const handleApplyBrand = () => {
    brandApplyGenerationRef.current += 1;
    const generation = brandApplyGenerationRef.current;
    const patch: Partial<PodcastCoverState> = {};
    if (profile.displayName) patch.showTitle = profile.displayName;
    if (profile.avatarDataUrl) {
      const avatar = profile.avatarDataUrl;
      const img = new Image();
      img.onload = () => {
        if (!mountedRef.current || brandApplyGenerationRef.current !== generation) {
          return;
        }
        setState((prev) => ({
          ...prev,
          ...patch,
          image: avatar,
          imageWidth: img.naturalWidth,
          imageHeight: img.naturalHeight,
          imageFileSizeBytes: Math.round(avatar.length * 0.75),
          imageName: "brand-avatar",
        }));
      };
      img.onerror = () => {
        if (!mountedRef.current || brandApplyGenerationRef.current !== generation) {
          return;
        }
        if (Object.keys(patch).length > 0) {
          setState((prev) => ({ ...prev, ...patch }));
        }
      };
      img.src = avatar;
      return;
    }
    if (Object.keys(patch).length > 0) {
      setState((prev) => ({ ...prev, ...patch }));
    }
  };

  const mockProps: MockProps = {
    image: imageData,
    showTitle: state.showTitle,
    hostName: state.hostName,
    episodeTitle: state.episodeTitle,
    episodeDuration: state.episodeDuration,
    category: state.category,
    explicit: state.explicit,
    stressMode: state.stressMode,
    showOverlays: state.showOverlays,
  };

  const auditRows = evaluation
    ? [
        {
          label: "Square 1:1",
          ok: evaluation.checks.square,
          detail: `${imageWidth} × ${imageHeight}px`,
        },
        {
          label: "Minimum 1400×1400",
          ok: evaluation.checks.minResolution,
          detail: "Apple Podcasts & Spotify minimum",
        },
        {
          label: "Recommended 3000×3000",
          ok: evaluation.checks.idealResolution,
          detail: "Crisp on large displays",
        },
        {
          label: "File size ≤ 10 MB",
          ok: evaluation.checks.fileSize,
          detail: formatFileSize(imageFileSizeBytes),
        },
        {
          label: "Format PNG / JPG / WebP",
          ok: evaluation.checks.format,
          detail: imageName || mimeType || "Unknown format",
        },
      ]
    : [];

  const controls = (
    <>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Cover art</h2>
        <ImageDropzone
          value={imageData || null}
          onChange={handleImageChange}
          accept="image/png,image/jpeg,image/webp"
          label="Upload cover art"
          hint="1:1 square · 3000×3000 recommended · max 10 MB"
        />
      </section>

      <section className="space-y-2 rounded-lg border bg-card p-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Compliance audit</h2>
          {evaluation ? (
            <Badge
              variant={
                evaluation.status === "ideal"
                  ? "default"
                  : evaluation.status === "acceptable"
                    ? "secondary"
                    : "destructive"
              }
            >
              {evaluation.status === "ideal"
                ? "Ideal"
                : evaluation.status === "acceptable"
                  ? "Acceptable"
                  : "Invalid"}
            </Badge>
          ) : null}
        </div>
        {evaluation ? (
          <>
            <ul className="space-y-1.5">
              {auditRows.map((row) => (
                <li key={row.label} className="flex items-start gap-2 text-xs">
                  {row.ok ? (
                    <Check aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-green-600" />
                  ) : (
                    <X aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-destructive" />
                  )}
                  <span className="min-w-0">
                    <span className="font-medium">{row.label}</span>{" "}
                    <span className="text-muted-foreground">— {row.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
            {evaluation.issues.length > 0 ? (
              <ul className="space-y-1">
                {evaluation.issues.map((issue) => (
                  <li key={issue} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                    <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                    <span>{issue}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">
                Ready for Apple Podcasts and Spotify publishing.
              </p>
            )}
          </>
        ) : (
          <p className="text-xs text-muted-foreground">
            Upload cover art to run the Apple Podcasts and Spotify checks — squareness,
            1400×1400 minimum, 3000×3000 recommended, and the 10 MB file limit.
          </p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Show details</h2>
        <div className="space-y-1.5">
          <Label htmlFor="podcast-show-title">Show title</Label>
          <Input
            id="podcast-show-title"
            value={state.showTitle}
            onChange={(event) => updateField("showTitle", event.target.value)}
            placeholder="The Daily Circuit"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="podcast-host-name">Host / publisher</Label>
          <Input
            id="podcast-host-name"
            value={state.hostName}
            onChange={(event) => updateField("hostName", event.target.value)}
            placeholder="Maya Chen"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="podcast-episode-title">Episode title</Label>
          <Input
            id="podcast-episode-title"
            value={state.episodeTitle}
            onChange={(event) => updateField("episodeTitle", event.target.value)}
            placeholder="Ep. 42 — Inside the Studio"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="podcast-episode-duration">Episode duration</Label>
            <Input
              id="podcast-episode-duration"
              value={state.episodeDuration}
              onChange={(event) => updateField("episodeDuration", event.target.value)}
              placeholder="42 min"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="podcast-category">Category</Label>
            <Select
              id="podcast-category"
              value={state.category}
              onChange={(event) => updateField("category", event.target.value)}
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="podcast-explicit">Explicit badge</Label>
          <Switch
            id="podcast-explicit"
            checked={state.explicit}
            onCheckedChange={(checked) => updateField("explicit", checked)}
          />
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Stress test</h2>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Stress test">
          {STRESS_OPTIONS.map((option) => (
            <Button
              key={option.value}
              type="button"
              size="sm"
              variant={state.stressMode === option.value ? "default" : "outline"}
              aria-pressed={state.stressMode === option.value}
              onClick={() => updateField("stressMode", option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <Mic aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          <span>
            Grayscale checks tonal contrast; blur simulates a low-resolution thumbnail.
            Use both to confirm the title stays readable at 40×40.
          </span>
        </p>
      </section>
    </>
  );

  const toolbarExtra = (
    <>
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Preview view">
        {VIEW_OPTIONS.map((option) => (
          <Button
            key={option.value}
            type="button"
            size="sm"
            variant={state.view === option.value ? "default" : "outline"}
            aria-pressed={state.view === option.value}
            onClick={() => updateField("view", option.value)}
          >
            {option.label}
          </Button>
        ))}
      </div>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => updateField("theme", state.theme === "dark" ? "light" : "dark")}
        aria-label="Toggle light and dark theme"
      >
        {state.theme === "dark" ? (
          <Sun aria-hidden="true" />
        ) : (
          <Moon aria-hidden="true" />
        )}
        {state.theme === "dark" ? "Dark" : "Light"}
      </Button>
      <div className="flex items-center gap-2">
        <Label htmlFor="podcast-overlays">Safe zones</Label>
        <Switch
          id="podcast-overlays"
          checked={state.showOverlays}
          onCheckedChange={(checked) => updateField("showOverlays", checked)}
        />
      </div>
    </>
  );

  return (
    <PreviewWorkspace
      title="Podcast / Spotify / Apple Cover Previewer"
      description="Check cover-art legibility at 300, 160, 64, and 40px in Spotify and Apple Podcasts mockups, and audit the file against the 1400×1400 / 3000×3000 publishing specs."
      badge="3000×3000"
      controls={controls}
      preview={
        <div ref={previewRef} className="flex flex-col items-center gap-4 rounded-xl bg-background p-4">
          {state.view === "all" ? <SizeLadder {...mockProps} /> : null}
          <div className="flex flex-wrap items-start justify-center gap-4">
            {state.view !== "apple" ? <SpotifyMock {...mockProps} /> : null}
            {state.view !== "spotify" ? <AppleMock {...mockProps} theme={state.theme} /> : null}
          </div>
        </div>
      }
      previewRef={previewRef}
      exportFilename="podcast-cover-preview.png"
      onShare={buildShareLink}
      onReset={handleReset}
      onApplyBrand={handleApplyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}



