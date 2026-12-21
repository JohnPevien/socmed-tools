import { useRef, type ChangeEvent, type ReactNode } from "react";
import {
  BadgeCheck,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Heart,
  ImagePlus,
  MessageCircle,
  Moon,
  MoreHorizontal,
  Send,
  Sun,
  Trash2,
} from "lucide-react";
import { CharCountBar } from "@/components/shared/CharCountBar";
import { ImageDropzone } from "@/components/shared/ImageDropzone";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { Button } from "@/components/ui/button";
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
  MAX_HASHTAGS,
  countHashtags,
  getAspectClass,
  slideIndexAfterRemoval,
  splitInstagramCaption,
  tokenizeInstagramCaption,
  type InstagramAspectRatio,
} from "./helpers";

type ThemeMode = "light" | "dark";
type CaptionMode = "folded" | "expanded";

interface Slide {
  id: string;
  src: string;
  focalY: number;
}

type InstagramFeedState = {
  theme: ThemeMode;
  aspectRatio: InstagramAspectRatio;
  username: string;
  verified: boolean;
  showStoryRing: boolean;
  subtitle: string;
  avatarSrc: string;
  slides: Slide[];
  activeSlide: number;
  caption: string;
  captionExpanded: boolean;
  liked: boolean;
  saved: boolean;
  likesCount: string;
  showLikedBy: boolean;
  likedByUsername: string;
  commentCount: string;
  timestamp: string;
};

const MAX_SLIDES = 10;

const DEFAULT_STATE: InstagramFeedState = {
  theme: "light",
  aspectRatio: "4:5",
  username: "your.account",
  verified: false,
  showStoryRing: true,
  subtitle: "",
  avatarSrc: "",
  slides: [{ id: "slide-1", src: "", focalY: 50 }],
  activeSlide: 0,
  caption:
    "Golden hour over the bay — no filter needed. Shot on the evening walk home.\n\nThanks @alex for the company. #GoldenHour #BayViews #NoFilter",
  captionExpanded: false,
  liked: false,
  saved: false,
  likesCount: "128",
  showLikedBy: true,
  likedByUsername: "alex",
  commentCount: "42",
  timestamp: "2 HOURS AGO",
};

function createSlideId(): string {
  return `slide-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(reader.error ?? new Error("Could not read that file."));
    reader.readAsDataURL(file);
  });
}

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: Array<{ value: T; label: ReactNode }>;
  onChange: (value: T) => void;
}

function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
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
            "inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors",
            value === option.value && "bg-background text-foreground shadow-sm",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function CaptionTokens({ text }: { text: string }) {
  return (
    <>
      {tokenizeInstagramCaption(text).map((token, index) =>
        token.type === "text" ? (
          <span key={index}>{token.value}</span>
        ) : (
          <span key={index} className="font-medium text-[#0095f6]">
            {token.value}
          </span>
        ),
      )}
    </>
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
      <Switch checked={checked} onCheckedChange={onCheckedChange} aria-label={label} />
    </div>
  );
}

export default function InstagramFeedPreviewer() {
  const { state, setState, updateField, reset, buildShareLink } = useToolState(
    "instagram-feed-previewer",
    DEFAULT_STATE,
  );
  const { profile } = useBrandProfile();
  const previewRef = useRef<HTMLElement | null>(null);
  const multiInputRef = useRef<HTMLInputElement | null>(null);

  const slides = state.slides.length > 0 ? state.slides : DEFAULT_STATE.slides;
  const activeIndex = Math.min(
    Math.max(state.activeSlide, 0),
    Math.max(slides.length - 1, 0),
  );
  const activeSlide = slides[activeIndex] ?? slides[0] ?? DEFAULT_STATE.slides[0];

  const isDark = state.theme === "dark";
  const displayUsername = state.username.trim() || "username";
  const captionMax = platformSpecs.instagram.caption.maxCharacters;
  const captionFoldAt = platformSpecs.instagram.caption.foldAt;
  const split = splitInstagramCaption(state.caption, captionFoldAt);
  const displayedCaption = state.captionExpanded ? state.caption : split.preview;
  const hashtagCount = countHashtags(state.caption);
  const tooManyHashtags = hashtagCount > MAX_HASHTAGS;
  const sizeSpec = platformSpecs.instagram.feed.sizes.find(
    (size) => size.aspectRatio === state.aspectRatio,
  );

  const mutedClass = isDark ? "text-neutral-400" : "text-neutral-500";

  const updateSlide = (index: number, patch: Partial<Slide>) => {
    setState((prev) => ({
      ...prev,
      slides: prev.slides.map((slide, i) => (i === index ? { ...slide, ...patch } : slide)),
    }));
  };

  const moveSlide = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= slides.length) return;
    setState((prev) => {
      const next = [...prev.slides];
      const current = next[index];
      const swap = next[target];
      if (!current || !swap) return prev;
      next[index] = swap;
      next[target] = current;
      return { ...prev, slides: next, activeSlide: target };
    });
  };

  const removeSlide = (index: number) => {
    setState((prev) => {
      const next = prev.slides.filter((_, i) => i !== index);
      const kept =
        next.length > 0 ? next : [{ id: createSlideId(), src: "", focalY: 50 }];
      return {
        ...prev,
        slides: kept,
        activeSlide: slideIndexAfterRemoval(prev.activeSlide, index, kept.length),
      };
    });
  };

  const addEmptySlide = () => {
    if (slides.length >= MAX_SLIDES) return;
    const slide: Slide = { id: createSlideId(), src: "", focalY: 50 };
    setState((prev) => ({
      ...prev,
      slides: [...prev.slides, slide].slice(0, MAX_SLIDES),
      activeSlide: Math.min(prev.slides.length, MAX_SLIDES - 1),
    }));
  };

  const handleMultipleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []).filter((file) =>
      file.type.startsWith("image/"),
    );
    event.target.value = "";
    if (files.length === 0) return;

    const room = MAX_SLIDES - slides.length;
    const isLonePlaceholder = slides.length === 1 && slides[0]?.src === "";
    const picked = isLonePlaceholder ? files.slice(0, MAX_SLIDES) : files.slice(0, Math.max(room, 0));
    if (picked.length === 0) return;

    const urls = await Promise.all(picked.map((file) => readFileAsDataUrl(file)));
    const additions: Slide[] = urls
      .filter((url) => url !== "")
      .map((src) => ({ id: createSlideId(), src, focalY: 50 }));
    if (additions.length === 0) return;

    setState((prev) => {
      if (prev.slides.length === 1 && prev.slides[0]?.src === "") {
        return { ...prev, slides: additions, activeSlide: 0 };
      }
      const merged = [...prev.slides, ...additions].slice(0, MAX_SLIDES);
      return { ...prev, slides: merged, activeSlide: prev.slides.length };
    });
  };

  const applyBrand = () => {
    setState((prev) => ({
      ...prev,
      username: profile.handle.replace(/^@/, "") || prev.username,
      subtitle: profile.location || prev.subtitle,
      verified: profile.handle || profile.location ? profile.verified : prev.verified,
      avatarSrc: profile.avatarDataUrl || prev.avatarSrc,
    }));
  };

  const goToSlide = (index: number) => {
    const clamped = Math.min(Math.max(index, 0), slides.length - 1);
    updateField("activeSlide", clamped);
  };

  const avatarNode = state.avatarSrc ? (
    <img
      src={state.avatarSrc}
      alt=""
      className="size-10 rounded-full object-cover"
    />
  ) : (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-10 items-center justify-center rounded-full text-sm font-semibold",
        isDark ? "bg-neutral-700 text-white" : "bg-neutral-200 text-neutral-700",
      )}
    >
      {displayUsername.charAt(0).toUpperCase() || "?"}
    </span>
  );

  const toolbarExtra = (
    <div className="flex flex-wrap items-center gap-3">
      <Segmented<ThemeMode>
        label="Preview theme"
        value={state.theme}
        onChange={(theme) => updateField("theme", theme)}
        options={[
          {
            value: "light",
            label: (
              <>
                <Sun aria-hidden="true" className="size-3.5" /> Light
              </>
            ),
          },
          {
            value: "dark",
            label: (
              <>
                <Moon aria-hidden="true" className="size-3.5" /> Dark
              </>
            ),
          },
        ]}
      />
      <Segmented<CaptionMode>
        label="Caption display state"
        value={state.captionExpanded ? "expanded" : "folded"}
        onChange={(mode) => updateField("captionExpanded", mode === "expanded")}
        options={[
          { value: "folded", label: "Folded" },
          { value: "expanded", label: "Expanded" },
        ]}
      />
      <span className="text-xs text-muted-foreground">
        Caption lock applies to PNG exports.
      </span>
    </div>
  );

  const preview = (
    <div
      ref={(node) => {
        previewRef.current = node;
      }}
      className={cn(
        "w-full max-w-[470px] overflow-hidden rounded-lg border shadow-sm",
        isDark ? "border-neutral-800 bg-black text-white" : "border-neutral-200 bg-white text-black",
      )}
    >
      <div className="flex items-center gap-3 px-3 py-2.5">
        <span
          className={cn(
            "inline-block shrink-0 rounded-full",
            state.showStoryRing
              ? "bg-[linear-gradient(45deg,#feda75,#fa7e1e,#d62976,#962fbf,#4f5bd5)] p-[2.5px]"
              : "p-0",
          )}
        >
          <span className={cn("block rounded-full p-[2px]", isDark ? "bg-black" : "bg-white")}>
            {avatarNode}
          </span>
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <span className="truncate text-sm font-semibold">{displayUsername}</span>
            {state.verified ? (
              <BadgeCheck
                aria-label="Verified account"
                className="size-4 shrink-0 fill-[#0095f6] text-white"
              />
            ) : null}
          </div>
          {state.subtitle.trim() !== "" ? (
            <p className={cn("truncate text-xs", mutedClass)}>{state.subtitle.trim()}</p>
          ) : null}
        </div>
        <button
          type="button"
          aria-label="More options"
          className="inline-flex size-8 items-center justify-center rounded-full transition-colors hover:bg-neutral-500/10"
        >
          <MoreHorizontal aria-hidden="true" className="size-5" />
        </button>
      </div>

      <div className={cn("group relative w-full", getAspectClass(state.aspectRatio))}>
        {activeSlide.src ? (
          <img
            key={activeSlide.id}
            src={activeSlide.src}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            style={{ objectPosition: `50% ${activeSlide.focalY}%` }}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[linear-gradient(135deg,#feda75_0%,#fa7e1e_30%,#d62976_62%,#962fbf_100%)] text-white">
            <ImagePlus aria-hidden="true" className="size-10 opacity-90" />
            <p className="text-sm font-medium">No image yet</p>
            <p className="text-xs text-white/80">Upload media to fill this slide</p>
          </div>
        )}
        {slides.length > 1 ? (
          <>
            <span
              aria-label={`Slide ${activeIndex + 1} of ${slides.length}`}
              className="absolute right-2.5 top-2.5 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium text-white"
            >
              {activeIndex + 1}/{slides.length}
            </span>
            <button
              type="button"
              aria-label="Previous slide"
              disabled={activeIndex === 0}
              onClick={() => goToSlide(activeIndex - 1)}
              className="absolute left-2 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black shadow transition hover:bg-white disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Next slide"
              disabled={activeIndex >= slides.length - 1}
              onClick={() => goToSlide(activeIndex + 1)}
              className="absolute right-2 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black shadow transition hover:bg-white disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronRight aria-hidden="true" className="size-4" />
            </button>
          </>
        ) : null}
      </div>

      {slides.length > 1 ? (
        <div
          className="flex items-center justify-center gap-1.5 py-2.5"
          role="group"
          aria-label="Carousel slides"
        >
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Go to slide ${index + 1}`}
              aria-current={index === activeIndex ? "true" : undefined}
              onClick={() => goToSlide(index)}
              className="inline-flex size-4 items-center justify-center rounded-full"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 rounded-full",
                  index === activeIndex ? "bg-[#0095f6]" : "bg-neutral-400/70",
                )}
              />
            </button>
          ))}
        </div>
      ) : null}

      <div className="flex items-center gap-4 px-3 pt-1">
        <button
          type="button"
          aria-label={state.liked ? "Unlike" : "Like"}
          aria-pressed={state.liked}
          onClick={() => updateField("liked", !state.liked)}
          className="inline-flex items-center justify-center rounded-full transition-transform hover:scale-105"
        >
          <Heart
            aria-hidden="true"
            className={cn("size-6", state.liked && "fill-[#ff3040] text-[#ff3040]")}
          />
        </button>
        <button
          type="button"
          aria-label="Comment"
          className="inline-flex items-center justify-center rounded-full transition-transform hover:scale-105"
        >
          <MessageCircle aria-hidden="true" className="size-6" />
        </button>
        <button
          type="button"
          aria-label="Share"
          className="inline-flex items-center justify-center rounded-full transition-transform hover:scale-105"
        >
          <Send aria-hidden="true" className="size-6" />
        </button>
        <span className="flex-1" />
        <button
          type="button"
          aria-label={state.saved ? "Unsave" : "Save"}
          aria-pressed={state.saved}
          onClick={() => updateField("saved", !state.saved)}
          className="inline-flex items-center justify-center rounded-full transition-transform hover:scale-105"
        >
          <Bookmark
            aria-hidden="true"
            className={cn(
              "size-6",
              state.saved && (isDark ? "fill-white" : "fill-black"),
            )}
          />
        </button>
      </div>

      <div className="space-y-1.5 px-3 pb-3 pt-2 text-sm">
        {state.showLikedBy && state.likedByUsername.trim() !== "" ? (
          <p>
            Liked by{" "}
            <span className="font-semibold">{state.likedByUsername.trim()}</span> and{" "}
            <span className="font-semibold">others</span>
          </p>
        ) : state.likesCount.trim() !== "" ? (
          <p className="font-semibold">{state.likesCount.trim()} likes</p>
        ) : null}

        {state.commentCount.trim() !== "" && state.commentCount.trim() !== "0" ? (
          <p className={mutedClass}>View all {state.commentCount.trim()} comments</p>
        ) : null}

        <p className="whitespace-pre-wrap break-words">
          <span className="font-semibold">{displayUsername}</span>{" "}
          <CaptionTokens text={displayedCaption} />
          {split.isTruncated && !state.captionExpanded ? (
            <>
              {" "}
              <button
                type="button"
                onClick={() => updateField("captionExpanded", true)}
                className={cn("hover:underline", mutedClass)}
              >
                ... more
              </button>
            </>
          ) : null}
          {split.isTruncated && state.captionExpanded ? (
            <>
              {" "}
              <button
                type="button"
                onClick={() => updateField("captionExpanded", false)}
                className={cn("hover:underline", mutedClass)}
              >
                less
              </button>
            </>
          ) : null}
        </p>

        {state.timestamp.trim() !== "" ? (
          <p className={cn("text-[10px] uppercase tracking-wide", mutedClass)}>
            {state.timestamp.trim()}
          </p>
        ) : null}
      </div>
    </div>
  );

  const controls = (
    <>
      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Post header</h2>
        <div className="space-y-1.5">
          <Label htmlFor="ig-username">Username</Label>
          <Input
            id="ig-username"
            value={state.username}
            onChange={(event) => updateField("username", event.target.value)}
            placeholder="your.account"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ig-subtitle">Location / audio subtitle</Label>
          <Input
            id="ig-subtitle"
            value={state.subtitle}
            onChange={(event) => updateField("subtitle", event.target.value)}
            placeholder="San Francisco, California"
          />
        </div>
        <SwitchRow
          label="Verified badge"
          checked={state.verified}
          onCheckedChange={(checked) => updateField("verified", checked)}
        />
        <SwitchRow
          label="Story ring"
          checked={state.showStoryRing}
          onCheckedChange={(checked) => updateField("showStoryRing", checked)}
        />
        <div className="space-y-1.5">
          <Label>Profile photo</Label>
          <ImageDropzone
            compact
            label="Add profile photo"
            value={state.avatarSrc || null}
            onChange={(dataUrl) => updateField("avatarSrc", dataUrl ?? "")}
          />
          <p className="text-xs text-muted-foreground">
            Leave empty for an initial avatar, or use Apply Brand in the toolbar.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Media &amp; carousel</h2>
        <div className="space-y-1.5">
          <Label>Aspect ratio</Label>
          <div>
            <Segmented<InstagramAspectRatio>
              label="Aspect ratio"
              value={state.aspectRatio}
              onChange={(ratio) => updateField("aspectRatio", ratio)}
              options={[
                { value: "1:1", label: "1:1 Square" },
                { value: "4:5", label: "4:5 Portrait" },
                { value: "3:4", label: "3:4 Tall" },
              ]}
            />
          </div>
          {sizeSpec ? (
            <p className="text-xs text-muted-foreground">
              {sizeSpec.label} · {sizeSpec.width} × {sizeSpec.height}px export size.
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={multiInputRef}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            aria-hidden="true"
            tabIndex={-1}
            onChange={handleMultipleFiles}
          />
          <Button
            variant="outline"
            size="sm"
            disabled={slides.length >= MAX_SLIDES}
            onClick={() => multiInputRef.current?.click()}
          >
            <ImagePlus aria-hidden="true" />
            Upload images
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={slides.length >= MAX_SLIDES}
            onClick={addEmptySlide}
          >
            Add blank slide
          </Button>
          <span className="text-xs text-muted-foreground">
            {slides.length} / {MAX_SLIDES} slides
          </span>
        </div>

        <ul className="space-y-2">
          {slides.map((slide, index) => (
            <li
              key={slide.id}
              className={cn(
                "flex items-center gap-1 rounded-md border p-2",
                index === activeIndex
                  ? "border-primary bg-accent/40"
                  : "border-input",
              )}
            >
              <button
                type="button"
                onClick={() => goToSlide(index)}
                aria-label={`Show slide ${index + 1}`}
                aria-current={index === activeIndex ? "true" : undefined}
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
              >
                {slide.src ? (
                  <img
                    src={slide.src}
                    alt=""
                    className="size-10 shrink-0 rounded object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex size-10 shrink-0 items-center justify-center rounded bg-gradient-to-br from-amber-200 via-pink-300 to-purple-400 text-white"
                  >
                    <ImagePlus className="size-4" />
                  </span>
                )}
                <span className="truncate text-sm font-medium">Slide {index + 1}</span>
              </button>
              <Button
                variant="ghost"
                size="icon"
                className="size-7"
                disabled={index === 0}
                onClick={() => moveSlide(index, -1)}
                aria-label={`Move slide ${index + 1} left`}
              >
                <ChevronLeft aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-7"
                disabled={index >= slides.length - 1}
                onClick={() => moveSlide(index, 1)}
                aria-label={`Move slide ${index + 1} right`}
              >
                <ChevronRight aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-7"
                disabled={slides.length <= 1}
                onClick={() => removeSlide(index)}
                aria-label={`Remove slide ${index + 1}`}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>

        <div className="space-y-1">
          <Slider
            label={`Slide ${activeIndex + 1} focal point (vertical crop)`}
            valueLabel={`${activeSlide.focalY}%`}
            min={0}
            max={100}
            step={1}
            value={activeSlide.focalY}
            disabled={!activeSlide.src}
            onChange={(event) =>
              updateSlide(activeIndex, { focalY: Number(event.target.value) })
            }
          />
          <p className="text-xs text-muted-foreground">
            Adjust how slide {activeIndex + 1} crops inside the {state.aspectRatio} frame.
            Each slide keeps its own focal point.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Caption</h2>
        <div className="space-y-1.5">
          <Label htmlFor="ig-caption">Caption</Label>
          <Textarea
            id="ig-caption"
            rows={6}
            value={state.caption}
            onChange={(event) => updateField("caption", event.target.value)}
            placeholder="Write a caption…"
          />
        </div>
        <CharCountBar
          label="Caption length"
          current={state.caption.length}
          max={captionMax}
          foldAt={captionFoldAt}
        />
        {tooManyHashtags ? (
          <p role="alert" className="text-xs font-medium text-amber-600">
            {hashtagCount} hashtags — Instagram allows up to {MAX_HASHTAGS} per caption.
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            {hashtagCount} / {MAX_HASHTAGS} hashtags.
          </p>
        )}
        <div className="space-y-1.5">
          <Label>Caption display</Label>
          <div>
            <Segmented<CaptionMode>
              label="Caption display state"
              value={state.captionExpanded ? "expanded" : "folded"}
              onChange={(mode) => updateField("captionExpanded", mode === "expanded")}
              options={[
                { value: "folded", label: "Folded (... more)" },
                { value: "expanded", label: "Expanded" },
              ]}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Clicking "... more" in the preview expands the caption in place. Lock the
            state here or in the toolbar before exporting a PNG for approval.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Engagement</h2>
        <div className="space-y-1.5">
          <Label htmlFor="ig-likes">Likes count</Label>
          <Input
            id="ig-likes"
            value={state.likesCount}
            onChange={(event) => updateField("likesCount", event.target.value)}
            placeholder="128"
          />
        </div>
        <SwitchRow
          label="Liked (heart filled)"
          checked={state.liked}
          onCheckedChange={(checked) => updateField("liked", checked)}
        />
        <SwitchRow
          label="Saved (bookmark filled)"
          checked={state.saved}
          onCheckedChange={(checked) => updateField("saved", checked)}
        />
        <SwitchRow
          label="Show 'Liked by … and others'"
          checked={state.showLikedBy}
          onCheckedChange={(checked) => updateField("showLikedBy", checked)}
        />
        <div className="space-y-1.5">
          <Label htmlFor="ig-liked-by">Liked by username</Label>
          <Input
            id="ig-liked-by"
            value={state.likedByUsername}
            disabled={!state.showLikedBy}
            onChange={(event) => updateField("likedByUsername", event.target.value)}
            placeholder="alex"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ig-comments">Comment count</Label>
          <Input
            id="ig-comments"
            value={state.commentCount}
            onChange={(event) => updateField("commentCount", event.target.value)}
            placeholder="42"
          />
          <p className="text-xs text-muted-foreground">
            Shown as "View all {state.commentCount.trim() || "0"} comments". Clear or
            set 0 to hide.
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ig-timestamp">Timestamp</Label>
          <Input
            id="ig-timestamp"
            value={state.timestamp}
            onChange={(event) => updateField("timestamp", event.target.value)}
            placeholder="2 HOURS AGO"
          />
        </div>
      </section>
    </>
  );

  return (
    <PreviewWorkspace
      title="Instagram Feed Post Previewer"
      description="Preview an Instagram feed post or carousel — check aspect-ratio cropping, caption folding, and engagement details before publishing."
      badge="Instagram"
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="instagram-feed-post.png"
      onShare={buildShareLink}
      onReset={reset}
      onApplyBrand={applyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}



