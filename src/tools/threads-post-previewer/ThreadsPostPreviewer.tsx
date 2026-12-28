import { useCallback, useEffect, useRef, type ReactNode } from "react";
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Heart,
  ImagePlus,
  Link2,
  MessageCircle,
  Monitor,
  Moon,
  Plus,
  Repeat2,
  Send,
  Smartphone,
  Sun,
  Trash2,
} from "lucide-react";
import { CharCountBar } from "@/components/shared/CharCountBar";
import { ImageDropzone } from "@/components/shared/ImageDropzone";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import { platformSpecs } from "@/data/platform-specs";
import { cn } from "@/lib/utils";
import {
  clampCarouselIndex,
  countThreadsCharacters,
  formatThreadsCount,
  tokenizeThreadsText,
} from "./helpers";

export type AttachmentMode = "none" | "carousel" | "quote" | "link-card";
export type PreviewTheme = "light" | "dark";
export type FrameSize = "mobile" | "desktop";

export interface ReplyItem {
  id: string;
  handle: string;
  verified: boolean;
  timestamp: string;
  text: string;
}

export type ThreadsPostState = {
  theme: PreviewTheme;
  frameSize: FrameSize;
  handle: string;
  verified: boolean;
  avatarDataUrl: string;
  timestamp: string;
  showTopicTag: boolean;
  topicTag: string;
  postText: string;
  attachmentMode: AttachmentMode;
  carouselImages: string[];
  carouselIndex: number;
  quoteHandle: string;
  quoteVerified: boolean;
  quoteAvatarDataUrl: string;
  quoteTimestamp: string;
  quoteText: string;
  quoteThumbnailDataUrl: string;
  linkDomain: string;
  linkTitle: string;
  linkCoverDataUrl: string;
  showReplies: boolean;
  replies: ReplyItem[];
  likeCount: number;
  replyCount: number;
  repostCount: number;
  shareCount: number;
};

const MAX_CAROUSEL_IMAGES = 6;
const MAX_REPLIES = 3;

function makeReplyId(): string {
  return `reply-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const DEFAULT_STATE: ThreadsPostState = {
  theme: "light",
  frameSize: "mobile",
  handle: "designdaily",
  verified: true,
  avatarDataUrl: "",
  timestamp: "2h",
  showTopicTag: true,
  topicTag: "Design",
  postText:
    "Shipping day! We rebuilt our design system from scratch — faster, accessible, and honestly kind of beautiful. Huge thanks to @alexrivera for the pair sessions. #buildinpublic #designsystems",
  attachmentMode: "none",
  carouselImages: Array.from({ length: MAX_CAROUSEL_IMAGES }, () => ""),
  carouselIndex: 0,
  quoteHandle: "alexrivera",
  quoteVerified: true,
  quoteAvatarDataUrl: "",
  quoteTimestamp: "5h",
  quoteText:
    "Hot take: the best design systems are the ones nobody notices. Consistency you can feel, not see.",
  quoteThumbnailDataUrl: "",
  linkDomain: "designdaily.co",
  linkTitle: "How we rebuilt our design system in six weeks",
  linkCoverDataUrl: "",
  showReplies: true,
  replies: [
    {
      id: makeReplyId(),
      handle: "alexrivera",
      verified: true,
      timestamp: "1h",
      text: "This is exactly the energy I needed today. Saving this for the whole team.",
    },
  ],
  likeCount: 1284,
  replyCount: 96,
  repostCount: 214,
  shareCount: 58,
};

function stripAt(handle: string): string {
  return handle.trim().replace(/^@+/, "");
}

function initialsFor(handle: string): string {
  const clean = stripAt(handle);
  return clean ? clean.charAt(0).toUpperCase() : "?";
}

function VerifiedBadge() {
  return (
    <BadgeCheck
      aria-label="Verified"
      className="size-4 shrink-0"
      style={{ fill: "#0095f6", color: "#ffffff" }}
    />
  );
}

function Avatar({
  src,
  handle,
  sizeClassName,
  textClassName,
}: {
  src: string;
  handle: string;
  sizeClassName: string;
  textClassName: string;
}) {
  if (src) {
    return (
      <img
        src={src}
        alt=""
        className={cn(
          "shrink-0 rounded-full object-cover ring-1 ring-black/10",
          sizeClassName,
        )}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 select-none items-center justify-center rounded-full bg-neutral-400 font-semibold text-white ring-1 ring-black/10 dark:bg-neutral-600",
        sizeClassName,
        textClassName,
      )}
    >
      {initialsFor(handle)}
    </span>
  );
}

function TokenizedText({ text }: { text: string }) {
  const tokens = tokenizeThreadsText(text);
  return (
    <>
      {tokens.map((token, index) =>
        token.type === "text" ? (
          <span key={index}>{token.value}</span>
        ) : (
          <span key={index} className="font-semibold">
            {token.value}
          </span>
        ),
      )}
    </>
  );
}

interface ThemePalette {
  muted: string;
  border: string;
  faint: string;
  line: string;
  pillBg: string;
}

function paletteFor(theme: PreviewTheme): ThemePalette {
  return theme === "dark"
    ? {
        muted: "#a3a3a3",
        border: "#2e2e2e",
        faint: "#1c1c1c",
        line: "rgba(255, 255, 255, 0.25)",
        pillBg: "#262626",
      }
    : {
        muted: "#737373",
        border: "#e6e6e6",
        faint: "#f5f5f5",
        line: "rgba(0, 0, 0, 0.15)",
        pillBg: "#f0f0f0",
      };
}

function CarouselPreview({
  images,
  index,
  onIndexChange,
}: {
  images: string[];
  index: number;
  onIndexChange: (next: number) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastReportedRef = useRef(index);
  const programmaticTargetRef = useRef<number | null>(null);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reportedByScrollRef = useRef(false);
  const total = images.length;
  const activeIndex = clampCarouselIndex(index, total);

  const clearProgrammaticScroll = useCallback(() => {
    programmaticTargetRef.current = null;
    if (settleTimerRef.current !== null) {
      clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
  }, []);

  const scheduleProgrammaticSettle = useCallback(
    (delay: number) => {
      if (settleTimerRef.current !== null) {
        clearTimeout(settleTimerRef.current);
      }
      settleTimerRef.current = setTimeout(() => {
        settleTimerRef.current = null;
        programmaticTargetRef.current = null;
      }, delay);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (settleTimerRef.current !== null) {
        clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    lastReportedRef.current = activeIndex;
    const reportedByScroll = reportedByScrollRef.current;
    reportedByScrollRef.current = false;
    const container = scrollRef.current;
    if (!container || total < 2) {
      clearProgrammaticScroll();
      return;
    }
    const firstCard = container.firstElementChild;
    if (!firstCard) return;
    const step = firstCard.getBoundingClientRect().width + 12;
    if (step <= 0) return;
    const target = activeIndex * step;

    if (reportedByScroll) {
      clearProgrammaticScroll();
      return;
    }
    if (Math.abs(container.scrollLeft - target) <= 4) {
      clearProgrammaticScroll();
      return;
    }

    const nearestIndex = clampCarouselIndex(
      Math.round(container.scrollLeft / step),
      total,
    );
    programmaticTargetRef.current = target;
    scheduleProgrammaticSettle(800);
    container.scrollTo({
      left: target,
      behavior: Math.abs(activeIndex - nearestIndex) > 1 ? "instant" : "smooth",
    });
  }, [activeIndex, total, clearProgrammaticScroll, scheduleProgrammaticSettle]);

  if (total === 0) {
    return (
      <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-neutral-300 text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
        <ImagePlus aria-hidden="true" className="size-6" />
        <span className="px-4 text-center text-sm">
          Add carousel images in the controls to preview the swipe stack
        </span>
      </div>
    );
  }

  if (total === 1) {
    return (
      <img
        src={images[0]}
        alt=""
        className="aspect-[4/3] w-full rounded-2xl object-cover ring-1 ring-black/10"
      />
    );
  }

  const handleScroll = () => {
    const container = scrollRef.current;
    if (!container) return;
    const firstCard = container.firstElementChild;
    if (!firstCard) return;
    const step = firstCard.getBoundingClientRect().width + 12;
    if (step <= 0) return;

    const programmaticTarget = programmaticTargetRef.current;
    if (programmaticTarget !== null) {
      if (Math.abs(container.scrollLeft - programmaticTarget) <= 4) {
        clearProgrammaticScroll();
        lastReportedRef.current = clampCarouselIndex(
          Math.round(programmaticTarget / step),
          total,
        );
      } else {
        scheduleProgrammaticSettle(250);
      }
      return;
    }

    const next = clampCarouselIndex(
      Math.round(container.scrollLeft / step),
      total,
    );
    if (next !== lastReportedRef.current) {
      lastReportedRef.current = next;
      reportedByScrollRef.current = true;
      onIndexChange(next);
    }
  };

  return (
    <div className="relative">
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        onPointerDown={clearProgrammaticScroll}
        onWheel={clearProgrammaticScroll}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-label="Carousel images"
      >
        {images.map((src, slideIndex) => (
          <div
            key={slideIndex}
            className="shrink-0 basis-[84%] snap-start"
          >
            <img
              src={src}
              alt=""
              className="aspect-[4/3] w-full rounded-2xl object-cover ring-1 ring-black/10"
            />
          </div>
        ))}
      </div>
      <button
        type="button"
        aria-label="Previous image"
        disabled={activeIndex <= 0}
        onClick={() => onIndexChange(activeIndex - 1)}
        className="absolute left-2 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur transition hover:bg-black/70 disabled:pointer-events-none disabled:opacity-35"
      >
        <ChevronLeft aria-hidden="true" className="size-5" />
      </button>
      <button
        type="button"
        aria-label="Next image"
        disabled={activeIndex >= total - 1}
        onClick={() => onIndexChange(activeIndex + 1)}
        className="absolute right-2 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur transition hover:bg-black/70 disabled:pointer-events-none disabled:opacity-35"
      >
        <ChevronRight aria-hidden="true" className="size-5" />
      </button>
      <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5">
        {images.map((_, dotIndex) => (
          <button
            key={dotIndex}
            type="button"
            aria-label={`Go to image ${dotIndex + 1}`}
            aria-current={dotIndex === activeIndex}
            onClick={() => onIndexChange(dotIndex)}
            className={cn(
              "size-1.5 rounded-full bg-white transition",
              dotIndex === activeIndex ? "scale-125 opacity-100" : "opacity-50",
            )}
          />
        ))}
      </div>
      <span className="absolute bottom-2 right-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium tabular-nums text-white">
        {activeIndex + 1}/{total}
      </span>
    </div>
  );
}

function QuotePreview({
  state,
  palette,
}: {
  state: ThreadsPostState;
  palette: ThemePalette;
}) {
  const handle = stripAt(state.quoteHandle) || "quoted.user";
  return (
    <div
      className="rounded-2xl border p-3.5"
      style={{ borderColor: palette.border }}
    >
      <div className="flex items-center gap-2.5">
        <Avatar
          src={state.quoteAvatarDataUrl}
          handle={handle}
          sizeClassName="size-8"
          textClassName="text-xs"
        />
        <span className="flex min-w-0 items-center gap-1 text-[15px] font-semibold">
          <span className="truncate">{handle}</span>
          {state.quoteVerified ? <VerifiedBadge /> : null}
        </span>
        <span
          className="ml-auto shrink-0 text-sm"
          style={{ color: palette.muted }}
        >
          {state.quoteTimestamp}
        </span>
      </div>
      <div className="mt-2 flex items-start gap-3">
        <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-[15px] leading-snug">
          {state.quoteText ? (
            <TokenizedText text={state.quoteText} />
          ) : (
            <span style={{ color: palette.muted }}>Quoted post text</span>
          )}
        </p>
        {state.quoteThumbnailDataUrl ? (
          <img
            src={state.quoteThumbnailDataUrl}
            alt=""
            className="size-[84px] shrink-0 rounded-xl object-cover ring-1 ring-black/10"
          />
        ) : null}
      </div>
    </div>
  );
}

function LinkCardPreview({
  state,
  palette,
}: {
  state: ThreadsPostState;
  palette: ThemePalette;
}) {
  return (
    <div
      className="overflow-hidden rounded-2xl border"
      style={{ borderColor: palette.border }}
    >
      {state.linkCoverDataUrl ? (
        <img
          src={state.linkCoverDataUrl}
          alt=""
          className="aspect-[1.91/1] w-full object-cover"
        />
      ) : (
        <div
          className="flex aspect-[1.91/1] w-full items-center justify-center"
          style={{ backgroundColor: palette.faint, color: palette.muted }}
        >
          <Link2 aria-hidden="true" className="size-8" />
        </div>
      )}
      <div className="flex items-start gap-3 px-3.5 py-3">
        <div className="min-w-0 flex-1">
          <p
            className="truncate text-xs font-medium uppercase tracking-wide"
            style={{ color: palette.muted }}
          >
            {state.linkDomain || "example.com"}
          </p>
          <p className="mt-0.5 line-clamp-2 text-[15px] font-semibold leading-snug">
            {state.linkTitle || "Link title"}
          </p>
        </div>
        <Link2
          aria-hidden="true"
          className="mt-1 size-[18px] shrink-0"
          style={{ color: palette.muted }}
        />
      </div>
    </div>
  );
}

function ControlsSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function SwitchField({
  id,
  label,
  checked,
  onCheckedChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Label htmlFor={id}>{label}</Label>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

const ATTACHMENT_OPTIONS: Array<{ value: AttachmentMode; label: string }> = [
  { value: "none", label: "None" },
  { value: "carousel", label: "Carousel" },
  { value: "quote", label: "Quote post" },
  { value: "link-card", label: "Link card" },
];

function EngagementRow({
  palette,
  likeCount,
  replyCount,
  repostCount,
  shareCount,
  compact = false,
}: {
  palette: ThemePalette;
  likeCount?: number;
  replyCount?: number;
  repostCount?: number;
  shareCount?: number;
  compact?: boolean;
}) {
  const iconClass = compact ? "size-4" : "size-[18px]";
  const items = [
    { label: "Likes", Icon: Heart, count: likeCount },
    { label: "Replies", Icon: MessageCircle, count: replyCount },
    { label: "Reposts", Icon: Repeat2, count: repostCount },
    { label: "Shares", Icon: Send, count: shareCount },
  ];
  return (
    <div
      className={cn("flex items-center", compact ? "gap-4" : "gap-5")}
      style={{ color: palette.muted }}
    >
      {items.map(({ label, Icon, count }) => (
        <span key={label} className="inline-flex items-center gap-1.5" aria-label={label}>
          <Icon aria-hidden="true" className={iconClass} />
          {count !== undefined ? (
            <span className="text-[13px] tabular-nums">
              {formatThreadsCount(count)}
            </span>
          ) : null}
        </span>
      ))}
    </div>
  );
}

type CountField = "likeCount" | "replyCount" | "repostCount" | "shareCount";

export default function ThreadsPostPreviewer() {
  const { state, setState, updateField, reset, buildShareLink } =
    useToolState("threads-post-previewer", DEFAULT_STATE);
  const { profile } = useBrandProfile();
  const previewRef = useRef<HTMLDivElement>(null);

  const palette = paletteFor(state.theme);
  const isDark = state.theme === "dark";
  const handle = stripAt(state.handle) || "username";
  const charMax = platformSpecs.threads.characterLimits.max;
  const charCount = countThreadsCharacters(state.postText);
  const activeReplies = state.showReplies ? state.replies : [];
  const previewCarouselImages = state.carouselImages.filter(Boolean);

  const handleApplyBrand = () => {
    const brandHandle = stripAt(profile.handle);
    setState((prev) => ({
      ...prev,
      handle: brandHandle || prev.handle,
      verified: profile.verified,
      avatarDataUrl: profile.avatarDataUrl || prev.avatarDataUrl,
    }));
  };

  const handleCarouselSlotChange = (slotIndex: number, dataUrl: string | null) => {
    setState((prev) => {
      const next = Array.from({ length: MAX_CAROUSEL_IMAGES }, (_, index) =>
        prev.carouselImages[index] ? prev.carouselImages[index] : "",
      );
      next[slotIndex] = dataUrl ?? "";
      return {
        ...prev,
        carouselImages: next,
        carouselIndex: clampCarouselIndex(
          prev.carouselIndex,
          next.filter(Boolean).length,
        ),
      };
    });
  };

  const updateReply = (id: string, patch: Partial<ReplyItem>) => {
    setState((prev) => ({
      ...prev,
      replies: prev.replies.map((reply) =>
        reply.id === id ? { ...reply, ...patch } : reply,
      ),
    }));
  };

  const removeReply = (id: string) => {
    setState((prev) => ({
      ...prev,
      replies: prev.replies.filter((reply) => reply.id !== id),
    }));
  };

  const addReply = () => {
    const id = makeReplyId();
    setState((prev) =>
      prev.replies.length >= MAX_REPLIES
        ? prev
        : {
            ...prev,
            replies: [
              ...prev.replies,
              {
                id,
                handle: "",
                verified: false,
                timestamp: "now",
                text: "",
              },
            ],
          },
    );
  };

  const handleCountChange = (field: CountField, raw: string) => {
    updateField(field, Math.max(0, Math.floor(Number(raw) || 0)));
  };

  const segmentedButtonClass = (active: boolean) =>
    cn(
      "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors",
      active
        ? "bg-background text-foreground shadow-sm"
        : "text-muted-foreground hover:text-foreground",
    );

  const toolbarExtra = (
    <>
      <div
        role="group"
        aria-label="Preview theme"
        className="inline-flex items-center gap-0.5 rounded-full border bg-muted p-0.5"
      >
        <button
          type="button"
          aria-pressed={state.theme === "light"}
          onClick={() => updateField("theme", "light")}
          className={segmentedButtonClass(state.theme === "light")}
        >
          <Sun aria-hidden="true" className="size-3.5" />
          Light
        </button>
        <button
          type="button"
          aria-pressed={state.theme === "dark"}
          onClick={() => updateField("theme", "dark")}
          className={segmentedButtonClass(state.theme === "dark")}
        >
          <Moon aria-hidden="true" className="size-3.5" />
          Dark
        </button>
      </div>
      <div
        role="group"
        aria-label="Frame size"
        className="inline-flex items-center gap-0.5 rounded-full border bg-muted p-0.5"
      >
        <button
          type="button"
          aria-pressed={state.frameSize === "mobile"}
          onClick={() => updateField("frameSize", "mobile")}
          className={segmentedButtonClass(state.frameSize === "mobile")}
        >
          <Smartphone aria-hidden="true" className="size-3.5" />
          Mobile · 390
        </button>
        <button
          type="button"
          aria-pressed={state.frameSize === "desktop"}
          onClick={() => updateField("frameSize", "desktop")}
          className={segmentedButtonClass(state.frameSize === "desktop")}
        >
          <Monitor aria-hidden="true" className="size-3.5" />
          Desktop · 560
        </button>
      </div>
    </>
  );

  const controls = (
    <>
      <ControlsSection title="Author">
        <div className="space-y-1.5">
          <Label htmlFor="threads-handle">Username</Label>
          <Input
            id="threads-handle"
            value={state.handle}
            onChange={(event) => updateField("handle", event.target.value)}
            placeholder="username"
            autoComplete="off"
          />
        </div>
        <SwitchField
          id="threads-verified"
          label="Verified"
          checked={state.verified}
          onCheckedChange={(checked) => updateField("verified", checked)}
        />
        <div className="space-y-1.5">
          <Label>Avatar</Label>
          <ImageDropzone
            compact
            label="Add avatar"
            value={state.avatarDataUrl || null}
            onChange={(dataUrl) =>
              updateField("avatarDataUrl", dataUrl ?? "")
            }
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="threads-timestamp">Timestamp</Label>
          <Input
            id="threads-timestamp"
            value={state.timestamp}
            onChange={(event) => updateField("timestamp", event.target.value)}
            placeholder="2h"
            autoComplete="off"
          />
        </div>
        <SwitchField
          id="threads-topic-toggle"
          label="Show topic tag"
          checked={state.showTopicTag}
          onCheckedChange={(checked) =>
            updateField("showTopicTag", checked)
          }
        />
        {state.showTopicTag ? (
          <div className="space-y-1.5">
            <Label htmlFor="threads-topic">Topic tag</Label>
            <Input
              id="threads-topic"
              value={state.topicTag}
              onChange={(event) =>
                updateField("topicTag", event.target.value)
              }
              placeholder="Design"
              autoComplete="off"
            />
          </div>
        ) : null}
      </ControlsSection>

      <ControlsSection title="Post">
        <div className="space-y-1.5">
          <Label htmlFor="threads-post-text">Post text</Label>
          <Textarea
            id="threads-post-text"
            rows={5}
            value={state.postText}
            onChange={(event) => updateField("postText", event.target.value)}
            placeholder="What's new?"
          />
          <CharCountBar
            label="Post length"
            current={charCount}
            max={charMax}
          />
          <p className="text-xs text-muted-foreground">
            Mention @people and add #topics — they are highlighted in the
            preview.
          </p>
        </div>
      </ControlsSection>

      <ControlsSection title="Attachment">
        <div
          role="group"
          aria-label="Attachment type"
          className="grid grid-cols-4 gap-1 rounded-lg border bg-muted p-1"
        >
          {ATTACHMENT_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={state.attachmentMode === option.value}
              onClick={() => updateField("attachmentMode", option.value)}
              className={cn(
                "rounded-md px-1 py-1.5 text-xs font-medium transition-colors",
                state.attachmentMode === option.value
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        {state.attachmentMode === "carousel" ? (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
              Add 1 to {MAX_CAROUSEL_IMAGES} images. With two or more, the
              preview becomes a swipeable carousel with the next image
              peeking in.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {Array.from({ length: MAX_CAROUSEL_IMAGES }, (_, slotIndex) => (
                <ImageDropzone
                  key={slotIndex}
                  compact
                  label={`Image ${slotIndex + 1}`}
                  value={state.carouselImages[slotIndex] || null}
                  onChange={(dataUrl) =>
                    handleCarouselSlotChange(slotIndex, dataUrl)
                  }
                />
              ))}
            </div>
          </div>
        ) : null}

        {state.attachmentMode === "quote" ? (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="threads-quote-handle">Quoted username</Label>
              <Input
                id="threads-quote-handle"
                value={state.quoteHandle}
                onChange={(event) =>
                  updateField("quoteHandle", event.target.value)
                }
                placeholder="username"
                autoComplete="off"
              />
            </div>
            <SwitchField
              id="threads-quote-verified"
              label="Quoted account verified"
              checked={state.quoteVerified}
              onCheckedChange={(checked) =>
                updateField("quoteVerified", checked)
              }
            />
            <div className="space-y-1.5">
              <Label>Quoted avatar</Label>
              <ImageDropzone
                compact
                label="Add quoted avatar"
                value={state.quoteAvatarDataUrl || null}
                onChange={(dataUrl) =>
                  updateField("quoteAvatarDataUrl", dataUrl ?? "")
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="threads-quote-timestamp">
                Quoted timestamp
              </Label>
              <Input
                id="threads-quote-timestamp"
                value={state.quoteTimestamp}
                onChange={(event) =>
                  updateField("quoteTimestamp", event.target.value)
                }
                placeholder="5h"
                autoComplete="off"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="threads-quote-text">Quoted text</Label>
              <Textarea
                id="threads-quote-text"
                rows={3}
                value={state.quoteText}
                onChange={(event) =>
                  updateField("quoteText", event.target.value)
                }
                placeholder="Quoted post text"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Quoted thumbnail (optional)</Label>
              <ImageDropzone
                compact
                label="Add thumbnail"
                value={state.quoteThumbnailDataUrl || null}
                onChange={(dataUrl) =>
                  updateField("quoteThumbnailDataUrl", dataUrl ?? "")
                }
              />
            </div>
          </div>
        ) : null}

        {state.attachmentMode === "link-card" ? (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="threads-link-domain">Domain</Label>
              <Input
                id="threads-link-domain"
                value={state.linkDomain}
                onChange={(event) =>
                  updateField("linkDomain", event.target.value)
                }
                placeholder="example.com"
                autoComplete="off"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="threads-link-title">Link title</Label>
              <Input
                id="threads-link-title"
                value={state.linkTitle}
                onChange={(event) =>
                  updateField("linkTitle", event.target.value)
                }
                placeholder="Article or page title"
                autoComplete="off"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Cover image (optional)</Label>
              <ImageDropzone
                compact
                label="Add cover image"
                value={state.linkCoverDataUrl || null}
                onChange={(dataUrl) =>
                  updateField("linkCoverDataUrl", dataUrl ?? "")
                }
              />
            </div>
          </div>
        ) : null}
      </ControlsSection>

      <ControlsSection title="Reply chain">
        <SwitchField
          id="threads-show-replies"
          label="Show replies"
          checked={state.showReplies}
          onCheckedChange={(checked) =>
            updateField("showReplies", checked)
          }
        />
        {state.showReplies ? (
          <div className="space-y-3">
            {state.replies.map((reply, replyIndex) => (
              <div
                key={reply.id}
                className="space-y-2.5 rounded-lg border bg-background p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Reply {replyIndex + 1}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Remove reply ${replyIndex + 1}`}
                    onClick={() => removeReply(reply.id)}
                  >
                    <Trash2 aria-hidden="true" />
                    Remove
                  </Button>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`${reply.id}-handle`}>Username</Label>
                  <Input
                    id={`${reply.id}-handle`}
                    value={reply.handle}
                    onChange={(event) =>
                      updateReply(reply.id, { handle: event.target.value })
                    }
                    placeholder="username"
                    autoComplete="off"
                  />
                </div>
                <SwitchField
                  id={`${reply.id}-verified`}
                  label="Verified"
                  checked={reply.verified}
                  onCheckedChange={(checked) =>
                    updateReply(reply.id, { verified: checked })
                  }
                />
                <div className="space-y-1.5">
                  <Label htmlFor={`${reply.id}-timestamp`}>Timestamp</Label>
                  <Input
                    id={`${reply.id}-timestamp`}
                    value={reply.timestamp}
                    onChange={(event) =>
                      updateReply(reply.id, {
                        timestamp: event.target.value,
                      })
                    }
                    placeholder="1h"
                    autoComplete="off"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`${reply.id}-text`}>Reply text</Label>
                  <Textarea
                    id={`${reply.id}-text`}
                    rows={2}
                    value={reply.text}
                    onChange={(event) =>
                      updateReply(reply.id, { text: event.target.value })
                    }
                    placeholder="Write a reply"
                  />
                </div>
              </div>
            ))}
            <Button
              variant="outline"
              className="w-full"
              disabled={state.replies.length >= MAX_REPLIES}
              onClick={addReply}
            >
              <Plus aria-hidden="true" />
              Add reply ({state.replies.length}/{MAX_REPLIES})
            </Button>
          </div>
        ) : null}
      </ControlsSection>

      <ControlsSection title="Engagement">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="threads-like-count">Likes</Label>
            <Input
              id="threads-like-count"
              type="number"
              min={0}
              value={state.likeCount}
              onChange={(event) =>
                handleCountChange("likeCount", event.target.value)
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="threads-reply-count">Replies</Label>
            <Input
              id="threads-reply-count"
              type="number"
              min={0}
              value={state.replyCount}
              onChange={(event) =>
                handleCountChange("replyCount", event.target.value)
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="threads-repost-count">Reposts</Label>
            <Input
              id="threads-repost-count"
              type="number"
              min={0}
              value={state.repostCount}
              onChange={(event) =>
                handleCountChange("repostCount", event.target.value)
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="threads-share-count">Shares</Label>
            <Input
              id="threads-share-count"
              type="number"
              min={0}
              value={state.shareCount}
              onChange={(event) =>
                handleCountChange("shareCount", event.target.value)
              }
            />
          </div>
        </div>
      </ControlsSection>
    </>
  );

  const showTopicPill =
    state.showTopicTag && state.topicTag.trim().length > 0;

  const preview = (
    <div
      ref={previewRef}
      style={{
        width: state.frameSize === "mobile" ? 390 : 560,
        maxWidth: "100%",
        backgroundColor: isDark ? "#101010" : "#ffffff",
        color: isDark ? "#f5f5f5" : "#000000",
      }}
      className="overflow-hidden rounded-2xl shadow-lg ring-1 ring-black/10"
    >
      <div className="px-4 py-4">
        <div className="flex gap-3">
          <div className="relative flex w-10 shrink-0 flex-col items-center">
            <div className="relative z-10 shrink-0">
              <Avatar
                src={state.avatarDataUrl}
                handle={handle}
                sizeClassName="size-10"
                textClassName="text-sm"
              />
            </div>
            {activeReplies.length > 0 ? (
              <span
                aria-hidden="true"
                className="absolute left-1/2 top-10 w-px -translate-x-1/2"
                style={{ backgroundColor: palette.line, bottom: -16 }}
              />
            ) : null}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="min-w-0 truncate text-[15px] font-semibold">
                {handle}
              </span>
              {state.verified ? <VerifiedBadge /> : null}
              <span className="ml-auto flex shrink-0 items-center gap-2">
                {showTopicPill ? (
                  <span
                    className="rounded-full px-2 py-0.5 text-xs font-medium"
                    style={{ backgroundColor: palette.pillBg }}
                  >
                    {state.topicTag.trim()}
                  </span>
                ) : null}
                <span className="text-sm" style={{ color: palette.muted }}>
                  {state.timestamp}
                </span>
              </span>
            </div>
            <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-[1.45]">
              {state.postText ? (
                <TokenizedText text={state.postText} />
              ) : (
                <span style={{ color: palette.muted }}>
                  Your post text will appear here
                </span>
              )}
            </p>
            {state.attachmentMode === "carousel" ? (
              <div className="mt-3">
                <CarouselPreview
                  images={previewCarouselImages}
                  index={state.carouselIndex}
                  onIndexChange={(next) =>
                    updateField(
                      "carouselIndex",
                      clampCarouselIndex(next, previewCarouselImages.length),
                    )
                  }
                />
              </div>
            ) : null}
            {state.attachmentMode === "quote" ? (
              <div className="mt-3">
                <QuotePreview state={state} palette={palette} />
              </div>
            ) : null}
            {state.attachmentMode === "link-card" ? (
              <div className="mt-3">
                <LinkCardPreview state={state} palette={palette} />
              </div>
            ) : null}
            <div className="mt-4">
              <EngagementRow
                palette={palette}
                likeCount={state.likeCount}
                replyCount={state.replyCount}
                repostCount={state.repostCount}
                shareCount={state.shareCount}
              />
            </div>
          </div>
        </div>

        {activeReplies.map((reply, replyIndex) => {
          const isLast = replyIndex === activeReplies.length - 1;
          const replyHandle = stripAt(reply.handle) || "username";
          return (
            <div key={reply.id} className="mt-4 flex gap-3">
              <div className="relative flex w-10 shrink-0 flex-col items-center">
                <span
                  aria-hidden="true"
                  className="absolute left-1/2 top-0 w-px -translate-x-1/2"
                  style={{
                    backgroundColor: palette.line,
                    ...(isLast ? { height: 18 } : { bottom: -16 }),
                  }}
                />
                <div className="relative z-10 shrink-0">
                  <Avatar
                    src=""
                    handle={replyHandle}
                    sizeClassName="size-9"
                    textClassName="text-xs"
                  />
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="min-w-0 truncate text-[15px] font-semibold">
                    {replyHandle}
                  </span>
                  {reply.verified ? <VerifiedBadge /> : null}
                  <span
                    className="ml-auto shrink-0 text-sm"
                    style={{ color: palette.muted }}
                  >
                    {reply.timestamp}
                  </span>
                </div>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-[15px] leading-snug">
                  {reply.text ? (
                    <TokenizedText text={reply.text} />
                  ) : (
                    <span style={{ color: palette.muted }}>Reply text</span>
                  )}
                </p>
                <div className="mt-2">
                  <EngagementRow palette={palette} compact />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <PreviewWorkspace
      title="Threads Post & Reply Previewer"
      description="Draft Threads posts with carousels, quote posts, link cards, and threaded replies. Everything stays in your browser."
      badge="Threads"
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="threads-post.png"
      onShare={buildShareLink}
      onReset={reset}
      onApplyBrand={handleApplyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}
