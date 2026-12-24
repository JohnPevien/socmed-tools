import { useRef, type ReactNode } from "react";
import {
  Bookmark,
  Camera,
  Eye,
  Heart,
  ImagePlus,
  MessageCircle,
  MoreHorizontal,
  Moon,
  Play,
  Ruler,
  Send,
  Sun,
  User,
} from "lucide-react";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { ImageDropzone, type ImageDropzoneMeta } from "@/components/shared/ImageDropzone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  computeReelCropBoxes,
  evaluateReelCoverResolution,
  REEL_MASTER_HEIGHT,
  REEL_MASTER_WIDTH,
  type ReelCropBox,
  type ReelCoverResolutionStatus,
} from "./helpers";

const DEFAULT_STATE = {
  imageDataUrl: "",
  imageWidth: 0,
  imageHeight: 0,
  imageName: "",
  avatarDataUrl: "",
  gridOffsetPct: 50,
  username: "your.creator",
  views: "128K",
  titleText: "",
  titleFontSize: 64,
  titleYPosPct: 42,
  showTitleOverlay: true,
  darkMode: false,
  showGuides: true,
  showReelsUi: true,
};

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 50;
  return Math.min(100, Math.max(0, value));
}

function formatPx(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

interface AvatarProps {
  src: string;
  label: string;
  className?: string;
}

function Avatar({ src, label, className }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-fuchsia-500 to-amber-400 text-white",
        className,
      )}
    >
      {src ? (
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        <User className="size-3/5" />
      )}
      <span className="sr-only">{label}</span>
    </span>
  );
}

interface TitleOverlayProps {
  text: string;
  fontSizeMaster: number;
  yPosPct: number;
  box: ReelCropBox;
}

function TitleOverlay({ text, fontSizeMaster, yPosPct, box }: TitleOverlayProps) {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const masterYPx = (clampPct(yPosPct) / 100) * REEL_MASTER_HEIGHT;
  const topInCropPct = ((masterYPx - box.pixelTop) / box.pixelHeight) * 100;
  return (
    <div
      className="pointer-events-none absolute inset-x-0 z-20 px-[10%] text-center"
      style={{ top: `${topInCropPct}%`, transform: "translateY(-50%)" }}
    >
      <p
        className="font-extrabold leading-[1.08] text-white [text-shadow:0_1px_10px_rgb(0_0_0/0.65),0_1px_3px_rgb(0_0_0/0.85)]"
        style={{ fontSize: `${(fontSizeMaster / REEL_MASTER_WIDTH) * 100}cqw` }}
      >
        {trimmed}
      </p>
    </div>
  );
}

interface CropSurfaceProps {
  box: ReelCropBox;
  offsetPct: number;
  imageDataUrl: string;
  placeholderLabel: string;
  placeholderClassName: string;
  className?: string;
  children?: ReactNode;
}

function CropSurface({
  box,
  offsetPct,
  imageDataUrl,
  placeholderLabel,
  placeholderClassName,
  className,
  children,
}: CropSurfaceProps) {
  return (
    <div className={cn("relative overflow-hidden [container-type:inline-size]", className)}>
      {imageDataUrl ? (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-zinc-200 bg-cover bg-no-repeat"
          style={{
            backgroundImage: `url("${imageDataUrl}")`,
            backgroundSize: `100% ${(REEL_MASTER_HEIGHT / box.pixelHeight) * 100}%`,
            backgroundPosition: `50% ${offsetPct}%`,
          }}
        />
      ) : (
        <div
          className={cn(
            "absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-white",
            placeholderClassName,
          )}
        >
          <ImagePlus aria-hidden="true" className="size-6 opacity-80" />
          <span className="px-2 text-center text-[10px] font-semibold leading-tight opacity-90">
            {placeholderLabel}
          </span>
        </div>
      )}
      {children}
    </div>
  );
}

interface GuideOverlayProps {
  boxes: ReturnType<typeof computeReelCropBoxes>;
}

function GuideOverlay({ boxes }: GuideOverlayProps) {
  const guides = [
    { label: "4:5 Feed", box: boxes.feed, color: "#34d399" },
    { label: "3:4 Grid", box: boxes.grid3x4, color: "#fbbf24" },
    { label: "1:1 Square", box: boxes.grid1x1, color: "#38bdf8" },
  ];
  return (
    <>
      {guides.map((guide) => (
        <div
          key={guide.label}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 z-10 border-y-2 border-dashed"
          style={{
            top: `${guide.box.topPct}%`,
            height: `${guide.box.heightPct}%`,
            borderColor: guide.color,
            backgroundColor: `${guide.color}14`,
          }}
        >
          <span
            className="absolute left-1 top-1 rounded px-1 py-px text-[9px] font-bold leading-tight text-zinc-950"
            style={{ backgroundColor: guide.color }}
          >
            {guide.label}
          </span>
        </div>
      ))}
    </>
  );
}

interface ReelsUiOverlayProps {
  username: string;
  views: string;
  avatarDataUrl: string;
}

function ReelsUiOverlay({ username, views, avatarDataUrl }: ReelsUiOverlayProps) {
  return (
    <>
      <div className="absolute inset-x-0 top-0 z-30 flex items-center justify-between p-3 text-white [text-shadow:0_1px_4px_rgb(0_0_0/0.6)]">
        <span className="text-base font-bold">Reels</span>
        <Camera aria-hidden="true" className="size-5" />
      </div>
      <div className="absolute left-3 top-11 z-30 flex flex-col items-start gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-[11px] font-semibold text-white">
          <Play aria-hidden="true" className="size-3 fill-current" />
          Reel
        </span>
        {views.trim() ? (
          <span className="rounded-md bg-black/55 px-1.5 py-0.5 text-[11px] font-medium text-white">
            {views.trim()} views
          </span>
        ) : null}
      </div>
      <div className="absolute bottom-14 right-2 z-30 flex flex-col items-center gap-4 text-white [text-shadow:0_1px_4px_rgb(0_0_0/0.6)]">
        <span className="flex flex-col items-center gap-0.5">
          <Heart aria-hidden="true" className="size-7 fill-current" />
          <span className="text-[10px] font-semibold">48K</span>
        </span>
        <span className="flex flex-col items-center gap-0.5">
          <MessageCircle aria-hidden="true" className="size-7 fill-current" />
          <span className="text-[10px] font-semibold">912</span>
        </span>
        <span className="flex flex-col items-center gap-0.5">
          <Send aria-hidden="true" className="size-7 fill-current" />
          <span className="text-[10px] font-semibold">Share</span>
        </span>
        <MoreHorizontal aria-hidden="true" className="size-6" />
      </div>
      <Avatar
        src={avatarDataUrl}
        label={`${username} avatar`}
        className="absolute bottom-3 right-2 z-30 size-8 ring-2 ring-white"
      />
      <div className="absolute bottom-3 left-3 z-30 flex items-center gap-2 text-white [text-shadow:0_1px_4px_rgb(0_0_0/0.6)]">
        <Avatar src={avatarDataUrl} label={`${username} avatar`} className="size-7 ring-1 ring-white" />
        <span className="text-sm font-bold">{username}</span>
      </div>
    </>
  );
}

const SIBLING_GRADIENTS = [
  "from-rose-300 to-orange-200",
  "from-sky-300 to-teal-200",
  "from-violet-300 to-fuchsia-200",
  "from-emerald-300 to-lime-200",
  "from-amber-300 to-yellow-200",
  "from-indigo-300 to-sky-200",
  "from-pink-300 to-rose-200",
  "from-teal-300 to-emerald-200",
];

function SiblingTile({ index, aspectClassName }: { index: number; aspectClassName: string }) {
  const Icon = index % 3 === 2 ? Play : ImagePlus;
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex items-center justify-center bg-gradient-to-br text-white/75",
        SIBLING_GRADIENTS[index % SIBLING_GRADIENTS.length],
        aspectClassName,
      )}
    >
      <Icon className="size-4 opacity-70" />
    </div>
  );
}

interface SurfaceCaptionProps {
  title: string;
  detail: string;
  dark: boolean;
}

function SurfaceCaption({ title, detail, dark }: SurfaceCaptionProps) {
  return (
    <figcaption className="mt-2.5 text-center">
      <span className={cn("block text-sm font-semibold", dark ? "text-white" : "text-zinc-900")}>
        {title}
      </span>
      <span className={cn("block text-xs", dark ? "text-zinc-400" : "text-zinc-500")}>{detail}</span>
    </figcaption>
  );
}

const RESOLUTION_DOT: Record<ReelCoverResolutionStatus, string> = {
  ideal: "bg-emerald-500",
  acceptable: "bg-sky-500",
  "low-resolution": "bg-amber-500",
  "wrong-aspect": "bg-red-500",
  missing: "bg-zinc-400",
};

export default function IgReelCoverCropPreviewer() {
  const previewRef = useRef<HTMLDivElement>(null);
  const { profile } = useBrandProfile();
  const { state, setState, updateField, reset, buildShareLink } = useToolState(
    "ig-reel-cover-crop-previewer",
    DEFAULT_STATE,
  );

  const boxes = computeReelCropBoxes(state.gridOffsetPct);
  const clampedOffset = clampPct(state.gridOffsetPct);
  const backgroundOffsetPct = (boxes.feed.pixelTop / (REEL_MASTER_HEIGHT - boxes.feed.pixelHeight)) * 100;
  const resolution = evaluateReelCoverResolution(
    state.imageWidth,
    state.imageHeight,
    state.imageDataUrl !== "",
  );
  const dark = state.darkMode;
  const displayUsername = state.username.trim() || "your.creator";

  const handleImageChange = (dataUrl: string | null, meta?: ImageDropzoneMeta) => {
    if (!dataUrl) {
      setState((prev) => ({
        ...prev,
        imageDataUrl: "",
        imageWidth: 0,
        imageHeight: 0,
        imageName: "",
      }));
      return;
    }
    setState((prev) => ({
      ...prev,
      imageDataUrl: dataUrl,
      imageWidth: meta?.width ?? 0,
      imageHeight: meta?.height ?? 0,
      imageName: meta?.name ?? "",
    }));
  };

  const applyBrand = () => {
    const handle = profile.handle.trim().replace(/^@+/, "");
    const nextUsername = handle || profile.displayName.trim();
    setState((prev) => ({
      ...prev,
      username: nextUsername || prev.username,
      avatarDataUrl: profile.avatarDataUrl || prev.avatarDataUrl,
    }));
  };

  const titleOverlay = (box: ReelCropBox) =>
    state.showTitleOverlay ? (
      <TitleOverlay
        text={state.titleText}
        fontSizeMaster={state.titleFontSize}
        yPosPct={state.titleYPosPct}
        box={box}
      />
    ) : null;

  const shellClassName = dark
    ? "overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 text-white shadow-lg"
    : "overflow-hidden rounded-xl border border-zinc-200 bg-white text-zinc-900 shadow-lg";

  const toolbarExtra = (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        size="sm"
        variant={dark ? "default" : "outline"}
        aria-pressed={dark}
        onClick={() => updateField("darkMode", !dark)}
      >
        {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
        {dark ? "Light mode" : "Dark mode"}
      </Button>
      <Button
        type="button"
        size="sm"
        variant={state.showGuides ? "default" : "outline"}
        aria-pressed={state.showGuides}
        onClick={() => updateField("showGuides", !state.showGuides)}
      >
        <Ruler aria-hidden="true" />
        Crop guides
      </Button>
      <Button
        type="button"
        size="sm"
        variant={state.showReelsUi ? "default" : "outline"}
        aria-pressed={state.showReelsUi}
        onClick={() => updateField("showReelsUi", !state.showReelsUi)}
      >
        <Eye aria-hidden="true" />
        Reels UI
      </Button>
    </div>
  );

  const controls = (
    <>
      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Reel cover</h2>
        <ImageDropzone
          value={state.imageDataUrl || null}
          onChange={handleImageChange}
          label="Upload 9:16 Reel cover"
          hint="1080 x 1920 recommended"
        />
        <div className="rounded-md border bg-background p-3">
          <p className="flex items-center gap-2 text-sm font-medium">
            <span aria-hidden="true" className={cn("size-2 rounded-full", RESOLUTION_DOT[resolution.status])} />
            {state.imageDataUrl !== "" && state.imageWidth > 0 && state.imageHeight > 0
              ? `${state.imageWidth} x ${state.imageHeight}px${state.imageName ? ` - ${state.imageName}` : ""}`
              : "No cover uploaded"}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{resolution.message}</p>
        </div>
      </section>

      <Separator />

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Profile Grid Crop Offset</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            Shifts the 4:5, 3:4, and 1:1 crops inside the 9:16 master, like Instagram&apos;s
            Edit Cover drag. 50% is centered.
          </p>
        </div>
        <Slider
          label="Grid crop offset"
          valueLabel={`${formatPx(clampedOffset)}%`}
          min={0}
          max={100}
          step={1}
          value={clampedOffset}
          onChange={(event) => updateField("gridOffsetPct", Number(event.target.value))}
        />
        <div className="flex justify-between text-[11px] text-muted-foreground" aria-hidden="true">
          <span>Top (0%)</span>
          <span>Center (50%)</span>
          <span>Bottom (100%)</span>
        </div>
        <dl className="space-y-1 rounded-md border bg-background p-3 text-xs">
          {[
            { label: "Home Feed 4:5", box: boxes.feed },
            { label: "Profile Grid 3:4", box: boxes.grid3x4 },
            { label: "Classic Square 1:1", box: boxes.grid1x1 },
          ].map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-3">
              <dt className="font-medium">{row.label}</dt>
              <dd className="tabular-nums text-muted-foreground">
                top {formatPx(row.box.pixelTop)}px - {formatPx(row.box.pixelHeight)}px tall
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <Separator />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Cover Title Overlay Tester</h2>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="ig-reel-title-toggle">Show title overlay</Label>
          <Switch
            id="ig-reel-title-toggle"
            checked={state.showTitleOverlay}
            onCheckedChange={(checked) => updateField("showTitleOverlay", checked)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ig-reel-title-text">Headline text</Label>
          <Input
            id="ig-reel-title-text"
            value={state.titleText}
            placeholder="Type a title to test its crop"
            onChange={(event) => updateField("titleText", event.target.value)}
          />
        </div>
        <Slider
          label="Title font size"
          valueLabel={`${formatPx(state.titleFontSize)}px on master`}
          min={24}
          max={140}
          step={2}
          value={state.titleFontSize}
          onChange={(event) => updateField("titleFontSize", Number(event.target.value))}
        />
        <Slider
          label="Title Y position"
          valueLabel={`${formatPx(clampPct(state.titleYPosPct))}% of master`}
          min={0}
          max={100}
          step={1}
          value={clampPct(state.titleYPosPct)}
          onChange={(event) => updateField("titleYPosPct", Number(event.target.value))}
        />
        <p className="text-xs leading-relaxed text-muted-foreground">
          Titles near the top or bottom of the 9:16 master get sliced off in Feed and the grids.
          The guides on the Reels frame show exactly where each crop starts and ends.
        </p>
      </section>

      <Separator />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Account</h2>
        <div className="space-y-1.5">
          <Label htmlFor="ig-reel-username">Username</Label>
          <Input
            id="ig-reel-username"
            value={state.username}
            placeholder="your.creator"
            onChange={(event) => updateField("username", event.target.value.replace(/^@+/, ""))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ig-reel-views">Views count</Label>
          <Input
            id="ig-reel-views"
            value={state.views}
            placeholder="128K"
            onChange={(event) => updateField("views", event.target.value)}
          />
        </div>
        <div className="flex items-center justify-between gap-3 rounded-md border bg-background p-3">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Pull your saved handle and avatar into every surface.
          </p>
          <Button type="button" size="sm" variant="outline" onClick={applyBrand}>
            Apply Brand
          </Button>
        </div>
      </section>
    </>
  );

  const profileTiles: ReactNode[] = [];
  const classicTiles: ReactNode[] = [];
  let siblingIndex = 0;
  for (let i = 0; i < 9; i += 1) {
    if (i === 4) {
      profileTiles.push(
        <CropSurface
          key="profile-center"
          box={boxes.grid3x4}
          offsetPct={backgroundOffsetPct}
          imageDataUrl={state.imageDataUrl}
          placeholderLabel="3:4 profile grid crop"
          placeholderClassName="bg-gradient-to-br from-violet-500 to-fuchsia-400"
          className="aspect-[3/4] w-full ring-2 ring-inset ring-fuchsia-400"
        >
          {titleOverlay(boxes.grid3x4)}
        </CropSurface>,
      );
      classicTiles.push(
        <CropSurface
          key="classic-center"
          box={boxes.grid1x1}
          offsetPct={backgroundOffsetPct}
          imageDataUrl={state.imageDataUrl}
          placeholderLabel="1:1 square crop"
          placeholderClassName="bg-gradient-to-br from-sky-500 to-teal-400"
          className="aspect-square w-full ring-2 ring-inset ring-sky-400"
        >
          {titleOverlay(boxes.grid1x1)}
        </CropSurface>,
      );
    } else {
      profileTiles.push(
        <SiblingTile key={`profile-sibling-${i}`} index={siblingIndex} aspectClassName="aspect-[3/4]" />,
      );
      classicTiles.push(
        <SiblingTile key={`classic-sibling-${i}`} index={siblingIndex} aspectClassName="aspect-square" />,
      );
      siblingIndex += 1;
    }
  }

  const profileHeader = (
    <div className="flex items-center gap-2.5 px-3 py-2.5">
      <Avatar src={state.avatarDataUrl} label={`${displayUsername} avatar`} className="size-8" />
      <div className="min-w-0">
        <p className="truncate text-sm font-bold leading-tight">{displayUsername}</p>
        <p className="text-[11px] leading-tight opacity-60">Reels</p>
      </div>
      <MoreHorizontal aria-hidden="true" className="ml-auto size-5 shrink-0" />
    </div>
  );

  const preview = (
    <div
      ref={previewRef}
      className={cn(
        "w-fit rounded-2xl shadow-sm",
        dark ? "bg-zinc-950 text-white" : "bg-white text-zinc-900",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-6 pb-2 pt-5">
        <div>
          <p className="text-base font-semibold leading-tight">One cover, four crops</p>
          <p className={cn("text-xs", dark ? "text-zinc-400" : "text-zinc-500")}>
            1080 x 1920 master rendered as Reels, Feed, and both profile grids at once.
          </p>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums",
            dark ? "bg-zinc-800 text-zinc-100" : "bg-zinc-100 text-zinc-700",
          )}
        >
          Grid offset {formatPx(clampedOffset)}%
        </span>
      </div>
      <div className="flex flex-wrap items-start justify-center gap-x-8 gap-y-10 px-6 pb-7 pt-3">
        <figure className="w-[270px] max-w-[82vw]">
          <CropSurface
            box={boxes.reels}
            offsetPct={50}
            imageDataUrl={state.imageDataUrl}
            placeholderLabel="Upload a 9:16 cover"
            placeholderClassName="bg-gradient-to-b from-fuchsia-500 via-rose-400 to-amber-300"
            className="aspect-[9/16] w-full rounded-xl bg-black shadow-lg ring-1 ring-black/10"
          >
            {state.showGuides ? <GuideOverlay boxes={boxes} /> : null}
            {titleOverlay(boxes.reels)}
            {state.showReelsUi ? (
              <ReelsUiOverlay
                username={displayUsername}
                views={state.views}
                avatarDataUrl={state.avatarDataUrl}
              />
            ) : null}
          </CropSurface>
          <SurfaceCaption
            title="Reels Tab"
            detail="9:16 - 1080 x 1920 - full vertical frame"
            dark={dark}
          />
        </figure>

        <figure className="w-[330px] max-w-[88vw]">
          <div className={shellClassName}>
            {profileHeader}
            <CropSurface
              box={boxes.feed}
              offsetPct={backgroundOffsetPct}
              imageDataUrl={state.imageDataUrl}
              placeholderLabel="4:5 feed crop"
              placeholderClassName="bg-gradient-to-br from-sky-500 via-blue-400 to-teal-300"
              className="aspect-[4/5] w-full"
            >
              {titleOverlay(boxes.feed)}
            </CropSurface>
            <div className="flex items-center gap-3.5 px-3 pt-2.5">
              <Heart aria-hidden="true" className="size-6" />
              <MessageCircle aria-hidden="true" className="size-6 -scale-x-100" />
              <Send aria-hidden="true" className="size-6" />
              <Bookmark aria-hidden="true" className="ml-auto size-6" />
            </div>
            <p className="px-3 pb-3 pt-1.5 text-[13px] leading-snug">
              <span className="font-semibold">{displayUsername}</span>{" "}
              {state.views.trim() ? `${state.views.trim()} views - ` : ""}cover crop check with the
              offset slider.
            </p>
          </div>
          <SurfaceCaption
            title="Home Feed"
            detail={`4:5 - 1080 x 1350 - top ${formatPx(boxes.feed.pixelTop)}px`}
            dark={dark}
          />
        </figure>

        <figure className="w-[330px] max-w-[88vw]">
          <div className={shellClassName}>
            {profileHeader}
            <div
              className={cn(
                "grid grid-cols-3 gap-[3px] p-[3px]",
                dark ? "bg-zinc-900" : "bg-zinc-100",
              )}
            >
              {profileTiles}
            </div>
          </div>
          <SurfaceCaption
            title="New Profile Grid"
            detail={`3:4 - 1080 x 1440 - top ${formatPx(boxes.grid3x4.pixelTop)}px`}
            dark={dark}
          />
        </figure>

        <figure className="w-[330px] max-w-[88vw]">
          <div className={shellClassName}>
            {profileHeader}
            <div
              className={cn(
                "grid grid-cols-3 gap-[3px] p-[3px]",
                dark ? "bg-zinc-900" : "bg-zinc-100",
              )}
            >
              {classicTiles}
            </div>
          </div>
          <SurfaceCaption
            title="Classic Square Grid"
            detail={`1:1 - 1080 x 1080 - top ${formatPx(boxes.grid1x1.pixelTop)}px`}
            dark={dark}
          />
        </figure>
      </div>
    </div>
  );

  return (
    <PreviewWorkspace
      title="Instagram Reel Cover Crop Previewer"
      description="Upload one 9:16 cover and see it at the same time as a Reel, a 4:5 feed post, a 3:4 profile grid tile, and a 1:1 square tile."
      badge="9:16 - 4:5 - 3:4 - 1:1"
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="ig-reel-cover-crop-preview.png"
      onShare={() => buildShareLink()}
      onReset={reset}
      onApplyBrand={applyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}
