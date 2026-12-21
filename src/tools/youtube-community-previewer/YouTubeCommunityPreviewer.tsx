import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  ImagePlus,
  MessageSquare,
  Moon,
  Monitor,
  Pin,
  Plus,
  Share2,
  Smartphone,
  Sun,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { CharCountBar } from "@/components/shared/CharCountBar";
import { ImageDropzone } from "@/components/shared/ImageDropzone";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  computeVotePercentages,
  formatYouTubeCount,
  splitYouTubeReadMore,
} from "./helpers";

/* ------------------------------------------------------------------ */
/* Types, constants & defaults                                         */
/* ------------------------------------------------------------------ */

type YTTheme = "light" | "dark";
type YTViewport = "desktop" | "mobile";
type PostType = "text" | "image" | "text-poll" | "image-poll" | "quiz";
type PollView = "pre" | "results";

interface TextPollOption {
  label: string;
  votes: number;
}

interface ImagePollOption {
  label: string;
  votes: number;
  image: string;
}

interface QuizOption {
  label: string;
  correct: boolean;
}

type YouTubeCommunityState = {
  theme: YTTheme;
  viewport: YTViewport;
  channelName: string;
  channelAvatar: string;
  verified: boolean;
  timestamp: string;
  membersOnly: boolean;
  postType: PostType;
  postText: string;
  readMoreExpanded: boolean;
  imageSlots: string[];
  textPollOptions: TextPollOption[];
  imagePollOptions: ImagePollOption[];
  pollView: PollView;
  selectedPollIndex: number;
  quizOptions: QuizOption[];
  quizExplanation: string;
  quizRevealed: boolean;
  selectedQuizIndex: number;
  likeCount: number;
  commentCount: number;
  showPinnedComment: boolean;
  pinnedAuthor: string;
  pinnedText: string;
  pinnedLikeCount: number;
};

const YT_FONT = "Roboto, Arial, sans-serif";
const POST_TEXT_MAX_CHARS = 5000;
const READ_MORE_MAX_CHARS = 240;
const READ_MORE_MAX_LINES = 3;
const DESKTOP_WIDTH = 612;
const MOBILE_WIDTH = 390;
const TEXT_POLL_OPTION_MAX_CHARS = 65;
const IMAGE_POLL_LABEL_MAX_CHARS = 36;

const POST_TYPE_OPTIONS: { value: PostType; label: string }[] = [
  { value: "text", label: "Text" },
  { value: "image", label: "Image / Carousel" },
  { value: "text-poll", label: "Text Poll" },
  { value: "image-poll", label: "Image Poll" },
  { value: "quiz", label: "Quiz" },
];

interface YTThemeTokens {
  bg: string;
  text: string;
  muted: string;
  border: string;
  faint: string;
  link: string;
  success: string;
  danger: string;
}

const THEME_TOKENS: Record<YTTheme, YTThemeTokens> = {
  light: {
    bg: "#ffffff",
    text: "#0f0f0f",
    muted: "#606060",
    border: "#e5e5e5",
    faint: "#f2f2f2",
    link: "#065fd4",
    success: "#0a7d33",
    danger: "#d93025",
  },
  dark: {
    bg: "#0f0f0f",
    text: "#f1f1f1",
    muted: "#aaaaaa",
    border: "#272727",
    faint: "#1f1f1f",
    link: "#3ea6ff",
    success: "#2ba640",
    danger: "#f28b82",
  },
};

const DEFAULT_STATE: YouTubeCommunityState = {
  theme: "light",
  viewport: "desktop",
  channelName: "Pixel Forge",
  channelAvatar: "",
  verified: true,
  timestamp: "2 hours ago",
  membersOnly: false,
  postType: "text",
  postText:
    "Big news, everyone — our biggest series yet just passed 2 million views! 🎉\n\nThank you for making this possible. New episodes drop every Friday, and this week we're going behind the scenes of the studio build. Members get early access plus the full uncut breakdown.\n\nDrop your questions below — I'll answer as many as I can in tomorrow's live stream. #CreatorLife #NewSeries",
  readMoreExpanded: false,
  imageSlots: ["", ""],
  textPollOptions: [
    { label: "Monday live stream", votes: 6400 },
    { label: "Friday premiere", votes: 4200 },
    { label: "Sunday community Q&A", votes: 3400 },
  ],
  imagePollOptions: [
    { label: "Bold thumbnail", votes: 5200, image: "" },
    { label: "Minimal thumbnail", votes: 3800, image: "" },
  ],
  pollView: "pre",
  selectedPollIndex: -1,
  quizOptions: [
    { label: "Premiere Pro", correct: false },
    { label: "DaVinci Resolve", correct: true },
    { label: "Final Cut", correct: false },
  ],
  quizExplanation:
    "We grade every episode in DaVinci Resolve — the exact preset we use is linked in the description of the latest video.",
  quizRevealed: false,
  selectedQuizIndex: -1,
  likeCount: 12847,
  commentCount: 842,
  showPinnedComment: true,
  pinnedAuthor: "Maya Chen",
  pinnedText:
    "The behind-the-scenes breakdown was incredible — the studio build timelapse at the end is worth the whole watch. #CreatorLife",
  pinnedLikeCount: 1204,
};

/* ------------------------------------------------------------------ */
/* Small preview primitives                                            */
/* ------------------------------------------------------------------ */

function VerifiedBadge({ tokens, size = 14 }: { tokens: YTThemeTokens; size?: number }) {
  return (
    <svg
      aria-label="Verified channel"
      role="img"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className="shrink-0"
    >
      <path
        fill={tokens.muted}
        d="M12 1.8l2.4 1.6 2.8-.7 1 2.7 2.7 1-.7 2.8 1.6 2.4-1.6 2.4.7 2.8-2.7 1-1 2.7-2.8-.7L12 22.2l-2.4-1.6-2.8.7-1-2.7-2.7-1 .7-2.8L2.2 12l1.6-2.4-.7-2.8 2.7-1 1-2.7 2.8.7L12 1.8Z"
      />
      <path
        fill={tokens.bg}
        d="m10.6 15.7-3.1-3.1 1.4-1.4 1.7 1.7 4.5-4.5 1.4 1.4-5.9 5.9Z"
      />
    </svg>
  );
}

function Avatar({
  src,
  name,
  size,
  tokens,
}: {
  src: string;
  name: string;
  size: number;
  tokens: YTThemeTokens;
}) {
  if (src) {
    return (
      <img
        src={src}
        alt=""
        style={{ width: size, height: size }}
        className="shrink-0 rounded-full object-cover"
      />
    );
  }
  const initial = (name.trim()[0] ?? "?").toUpperCase();
  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        backgroundColor: tokens.faint,
        color: tokens.muted,
        fontSize: size * 0.42,
      }}
      className="flex shrink-0 select-none items-center justify-center rounded-full font-bold"
    >
      {initial}
    </span>
  );
}

const TOKEN_PATTERN = /https?:\/\/[^\s]+|#[\p{L}\p{N}_]+/gu;

function trimUrlPunctuation(url: string): string {
  let end = url.length;
  while (end > 0 && /[.!?,;:]/.test(url[end - 1])) end -= 1;
  if (url[end - 1] === ")" && !url.slice(0, end).includes("(")) end -= 1;
  return url.slice(0, end);
}

/** Render post text with URLs and #hashtags highlighted in YouTube blue. */
function RichText({ text, tokens }: { text: string; tokens: YTThemeTokens }) {
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;
  for (const match of text.matchAll(TOKEN_PATTERN)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      parts.push(<span key={key++}>{text.slice(lastIndex, start)}</span>);
    }
    const value = match[0].startsWith("http") ? trimUrlPunctuation(match[0]) : match[0];
    parts.push(
      <span key={key++} style={{ color: tokens.link }}>
        {value}
      </span>,
    );
    lastIndex = start + value.length;
  }
  if (lastIndex < text.length) {
    parts.push(<span key={key++}>{text.slice(lastIndex)}</span>);
  }
  return <>{parts}</>;
}

function optionLabel(label: string, index: number): string {
  return label.trim() ? label : `Option ${index + 1}`;
}

/** Parse a numeric count input; empty or invalid input becomes 0. */
function parseCountInput(value: string): number {
  if (value.trim() === "") return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
}

/* ------------------------------------------------------------------ */
/* Post text with "Read more" fold                                     */
/* ------------------------------------------------------------------ */

function PostTextBlock({
  text,
  expanded,
  onToggle,
  tokens,
}: {
  text: string;
  expanded: boolean;
  onToggle: () => void;
  tokens: YTThemeTokens;
}) {
  const split = splitYouTubeReadMore(text, READ_MORE_MAX_CHARS, READ_MORE_MAX_LINES);
  const baseStyle = { color: tokens.text } as const;

  if (!text.trim()) {
    return (
      <p style={{ color: tokens.muted }} className="whitespace-pre-wrap text-[15px] italic leading-6">
        Post text will appear here…
      </p>
    );
  }

  if (!split.isTruncated) {
    return (
      <p style={baseStyle} className="whitespace-pre-wrap text-[15px] leading-6">
        <RichText text={text} tokens={tokens} />
      </p>
    );
  }

  if (expanded) {
    return (
      <p style={baseStyle} className="whitespace-pre-wrap text-[15px] leading-6">
        <RichText text={text} tokens={tokens} />{" "}
        <button
          type="button"
          onClick={onToggle}
          style={{ color: tokens.text }}
          className="font-medium hover:opacity-75"
        >
          Show less
        </button>
      </p>
    );
  }

  return (
    <p style={baseStyle} className="whitespace-pre-wrap text-[15px] leading-6">
      <RichText text={split.visibleText} tokens={tokens} />…{" "}
      <button
        type="button"
        onClick={onToggle}
        style={{ color: tokens.text }}
        className="font-medium hover:opacity-75"
      >
        Read more
      </button>
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Image / multi-image carousel preview                                */
/* ------------------------------------------------------------------ */

function CarouselPreview({
  images,
  index,
  onIndexChange,
  tokens,
}: {
  images: string[];
  index: number;
  onIndexChange: (index: number) => void;
  tokens: YTThemeTokens;
}) {
  const clamped = Math.min(Math.max(index, 0), Math.max(images.length - 1, 0));
  const current = images[clamped] ?? "";
  const hasMultiple = images.length > 1;

  const arrowButton =
    "absolute top-1/2 z-10 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white transition hover:bg-black/75 disabled:pointer-events-none disabled:opacity-40";

  return (
    <div
      className="relative mt-3 aspect-square w-full overflow-hidden rounded-xl border"
      style={{ borderColor: tokens.border, backgroundColor: tokens.faint }}
    >
      {current ? (
        <img src={current} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div
          style={{ color: tokens.muted }}
          className="flex h-full w-full flex-col items-center justify-center gap-2 text-sm"
        >
          <ImagePlus aria-hidden="true" className="size-8" />
          <span>Image preview</span>
        </div>
      )}
      {hasMultiple ? (
        <>
          <button
            type="button"
            aria-label="Previous image"
            disabled={clamped === 0}
            onClick={() => onIndexChange(clamped - 1)}
            className={cn(arrowButton, "left-2")}
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Next image"
            disabled={clamped === images.length - 1}
            onClick={() => onIndexChange(clamped + 1)}
            className={cn(arrowButton, "right-2")}
          >
            <ChevronRight aria-hidden="true" className="size-5" />
          </button>
          <span className="absolute right-2 top-2 z-10 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium tabular-nums text-white">
            {clamped + 1}/{images.length}
          </span>
          <span className="absolute inset-x-0 bottom-2.5 z-10 flex justify-center gap-1.5">
            {images.map((_, dotIndex) => (
              <span
                key={dotIndex}
                aria-hidden="true"
                className="h-1.5 rounded-full bg-white transition-all"
                style={{
                  width: dotIndex === clamped ? 16 : 6,
                  opacity: dotIndex === clamped ? 1 : 0.55,
                }}
              />
            ))}
          </span>
        </>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Poll & quiz previews                                                */
/* ------------------------------------------------------------------ */

/** Flip to true one frame after results appear so bars animate from 0%. */
function useAnimatedResults(showResults: boolean): boolean {
  const [animate, setAnimate] = useState(false);
  useEffect(() => {
    if (!showResults) {
      setAnimate(false);
      return;
    }
    const frame = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(frame);
  }, [showResults]);
  return animate;
}

function TotalVotesLine({ total, tokens }: { total: number; tokens: YTThemeTokens }) {
  return (
    <p style={{ color: tokens.muted }} className="mt-2.5 text-xs tabular-nums">
      {formatYouTubeCount(total)} votes
    </p>
  );
}

function TextPollPreview({
  options,
  view,
  selectedIndex,
  onVote,
  tokens,
}: {
  options: TextPollOption[];
  view: PollView;
  selectedIndex: number;
  onVote: (index: number) => void;
  tokens: YTThemeTokens;
}) {
  const showResults = view === "results";
  const animate = useAnimatedResults(showResults);
  const percentages = computeVotePercentages(options.map((option) => option.votes));
  const total = options.reduce(
    (sum, option) => sum + (Number.isFinite(option.votes) && option.votes > 0 ? option.votes : 0),
    0,
  );

  return (
    <div className="mt-3">
      <div className="space-y-2">
        {options.map((option, index) => {
          const percent = percentages[index] ?? 0;
          const isSelected = showResults && index === selectedIndex;
          return (
            <button
              key={index}
              type="button"
              aria-label={showResults ? undefined : `Vote for ${optionLabel(option.label, index)}`}
              onClick={() => {
                if (!showResults) onVote(index);
              }}
              style={{
                borderColor: isSelected ? tokens.link : tokens.border,
                color: tokens.text,
                backgroundColor: isSelected ? `${tokens.link}1a` : "transparent",
                cursor: showResults ? "default" : "pointer",
              }}
              className="relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-full border px-4 py-2 text-left text-[15px] leading-5 transition hover:opacity-80"
            >
              {showResults ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 transition-[width] duration-700 ease-out"
                  style={{
                    width: animate ? `${percent}%` : "0%",
                    backgroundColor: isSelected ? `${tokens.link}26` : `${tokens.muted}1f`,
                  }}
                />
              ) : null}
              <span className="relative min-w-0 truncate">{optionLabel(option.label, index)}</span>
              {showResults ? (
                <span className="relative flex shrink-0 items-center gap-1 tabular-nums">
                  {isSelected ? (
                    <Check aria-hidden="true" className="size-4" style={{ color: tokens.link }} />
                  ) : null}
                  {percent}%
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <TotalVotesLine total={total} tokens={tokens} />
    </div>
  );
}

function ImagePollPreview({
  options,
  view,
  selectedIndex,
  onVote,
  tokens,
}: {
  options: ImagePollOption[];
  view: PollView;
  selectedIndex: number;
  onVote: (index: number) => void;
  tokens: YTThemeTokens;
}) {
  const showResults = view === "results";
  const animate = useAnimatedResults(showResults);
  const percentages = computeVotePercentages(options.map((option) => option.votes));
  const total = options.reduce(
    (sum, option) => sum + (Number.isFinite(option.votes) && option.votes > 0 ? option.votes : 0),
    0,
  );

  return (
    <div className="mt-3">
      <div className="grid grid-cols-2 gap-2.5">
        {options.map((option, index) => {
          const percent = percentages[index] ?? 0;
          const isSelected = showResults && index === selectedIndex;
          return (
            <button
              key={index}
              type="button"
              aria-label={showResults ? undefined : `Vote for ${optionLabel(option.label, index)}`}
              onClick={() => {
                if (!showResults) onVote(index);
              }}
              style={{ cursor: showResults ? "default" : "pointer" }}
              className="group min-w-0 text-left transition hover:opacity-90"
            >
              <span
                className="relative block aspect-square w-full overflow-hidden rounded-xl border"
                style={{
                  borderColor: tokens.border,
                  backgroundColor: tokens.faint,
                  boxShadow: isSelected ? `inset 0 0 0 2px ${tokens.link}` : undefined,
                }}
              >
                {option.image ? (
                  <img
                    src={option.image}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <span
                    style={{ color: tokens.muted }}
                    className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-xs"
                  >
                    <ImagePlus aria-hidden="true" className="size-6" />
                    <span>Image preview</span>
                  </span>
                )}
                {showResults ? (
                  <>
                    <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium tabular-nums text-white">
                      {percent}%
                    </span>
                    {isSelected ? (
                      <span className="absolute left-2 top-2 inline-flex size-6 items-center justify-center rounded-full bg-black/60 text-white">
                        <Check aria-hidden="true" className="size-4" />
                      </span>
                    ) : null}
                    <span className="absolute inset-x-0 bottom-0 h-1.5 bg-black/35">
                      <span
                        className="block h-full transition-[width] duration-700 ease-out"
                        style={{
                          width: animate ? `${percent}%` : "0%",
                          backgroundColor: tokens.link,
                        }}
                      />
                    </span>
                  </>
                ) : null}
              </span>
              <span
                style={{ color: tokens.text }}
                className="mt-1.5 flex items-center gap-1.5 truncate px-0.5 text-sm leading-5"
              >
                {isSelected ? (
                  <Check aria-hidden="true" className="size-4 shrink-0" style={{ color: tokens.link }} />
                ) : null}
                <span className="truncate">{optionLabel(option.label, index)}</span>
              </span>
            </button>
          );
        })}
      </div>
      <TotalVotesLine total={total} tokens={tokens} />
    </div>
  );
}

function QuizPreview({
  options,
  selectedIndex,
  revealed,
  onSelect,
  onReveal,
  explanation,
  tokens,
}: {
  options: QuizOption[];
  selectedIndex: number;
  revealed: boolean;
  onSelect: (index: number) => void;
  onReveal: () => void;
  explanation: string;
  tokens: YTThemeTokens;
}) {
  const correctIndex = options.findIndex((option) => option.correct);

  return (
    <div className="mt-3">
      <div className="space-y-2">
        {options.map((option, index) => {
          const isSelected = index === selectedIndex;
          const isCorrect = index === correctIndex;
          const showCorrect = revealed && isCorrect;
          const showWrong = revealed && isSelected && !isCorrect;
          const borderColor = showCorrect
            ? tokens.success
            : showWrong
              ? tokens.danger
              : isSelected
                ? tokens.link
                : tokens.border;
          return (
            <button
              key={index}
              type="button"
              aria-label={`Select ${optionLabel(option.label, index)}`}
              onClick={() => {
                if (!revealed) onSelect(index);
              }}
              style={{
                borderColor,
                color: tokens.text,
                backgroundColor: showCorrect ? `${tokens.success}14` : "transparent",
                cursor: revealed ? "default" : "pointer",
              }}
              className="flex w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-[15px] leading-5 transition hover:opacity-80"
            >
              <span
                aria-hidden="true"
                style={{ borderColor }}
                className="inline-flex size-5 shrink-0 items-center justify-center rounded-full border-2"
              >
                {showCorrect ? (
                  <Check aria-hidden="true" className="size-3.5" style={{ color: tokens.success }} />
                ) : showWrong ? (
                  <X aria-hidden="true" className="size-3.5" style={{ color: tokens.danger }} />
                ) : isSelected ? (
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: tokens.link }}
                  />
                ) : null}
              </span>
              <span className="min-w-0 truncate">{optionLabel(option.label, index)}</span>
            </button>
          );
        })}
      </div>
      {!revealed ? (
        <button
          type="button"
          onClick={onReveal}
          style={{ color: tokens.link }}
          className="mt-3 text-sm font-medium hover:opacity-75"
        >
          Reveal answer
        </button>
      ) : explanation.trim() ? (
        <div
          className="mt-3 rounded-lg px-3.5 py-3"
          style={{ backgroundColor: tokens.faint, color: tokens.text }}
        >
          <p style={{ color: tokens.muted }} className="text-xs font-semibold uppercase tracking-wide">
            Explanation
          </p>
          <p className="mt-1 whitespace-pre-wrap text-sm leading-6">
            <RichText text={explanation} tokens={tokens} />
          </p>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Action bar & pinned comment                                         */
/* ------------------------------------------------------------------ */

function ActionBar({
  likeCount,
  commentCount,
  tokens,
}: {
  likeCount: number;
  commentCount: number;
  tokens: YTThemeTokens;
}) {
  const [vote, setVote] = useState<"up" | "down" | null>(null);
  const displayLikes = likeCount + (vote === "up" ? 1 : 0);
  const actionButton =
    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm font-medium transition hover:opacity-70";

  return (
    <div
      style={{ color: tokens.muted, borderColor: tokens.border }}
      className="mt-3 flex flex-wrap items-center gap-0.5 border-t pt-2.5"
    >
      <button
        type="button"
        aria-pressed={vote === "up"}
        aria-label="Like this post"
        onClick={() => setVote((prev) => (prev === "up" ? null : "up"))}
        style={vote === "up" ? { color: tokens.link, backgroundColor: tokens.faint } : undefined}
        className={actionButton}
      >
        <ThumbsUp
          aria-hidden="true"
          className="size-[18px]"
          fill={vote === "up" ? "currentColor" : "none"}
        />
        <span className="tabular-nums">{formatYouTubeCount(displayLikes)}</span>
      </button>
      <button
        type="button"
        aria-pressed={vote === "down"}
        aria-label="Dislike this post"
        onClick={() => setVote((prev) => (prev === "down" ? null : "down"))}
        style={vote === "down" ? { color: tokens.link, backgroundColor: tokens.faint } : undefined}
        className={actionButton}
      >
        <ThumbsDown
          aria-hidden="true"
          className="size-[18px]"
          fill={vote === "down" ? "currentColor" : "none"}
        />
      </button>
      <button type="button" aria-label="Share this post" className={actionButton}>
        <Share2 aria-hidden="true" className="size-[18px]" />
        <span>Share</span>
      </button>
      <button type="button" aria-label="View comments" className={actionButton}>
        <MessageSquare aria-hidden="true" className="size-[18px]" />
        <span className="tabular-nums">{formatYouTubeCount(commentCount)}</span>
      </button>
    </div>
  );
}

function PinnedCommentPreview({
  channelName,
  author,
  text,
  likeCount,
  tokens,
}: {
  channelName: string;
  author: string;
  text: string;
  likeCount: number;
  tokens: YTThemeTokens;
}) {
  return (
    <div style={{ borderColor: tokens.border }} className="mt-4 border-t pt-3">
      <p style={{ color: tokens.muted }} className="flex items-center gap-1.5 text-xs">
        <Pin aria-hidden="true" className="size-3.5" />
        <span>
          Pinned by <span className="font-medium">{channelName.trim() || "this channel"}</span>
        </span>
      </p>
      <div className="mt-2.5 flex items-start gap-2.5">
        <Avatar src="" name={author} size={32} tokens={tokens} />
        <div className="min-w-0">
          <p style={{ color: tokens.text }} className="text-sm font-medium leading-5">
            {author.trim() || "Commenter"}
          </p>
          <p style={{ color: tokens.text }} className="whitespace-pre-wrap text-sm leading-5">
            <RichText text={text} tokens={tokens} />
          </p>
          <p style={{ color: tokens.muted }} className="mt-1 flex items-center gap-1 text-xs">
            <ThumbsUp aria-hidden="true" className="size-3.5" />
            <span className="tabular-nums">{formatYouTubeCount(likeCount)}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Control-panel helpers                                               */
/* ------------------------------------------------------------------ */

function ControlSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg border bg-card p-3.5">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Segmented<const T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: readonly { value: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex flex-wrap items-center gap-0.5 rounded-md border bg-muted p-0.5"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors",
            value === option.value && "bg-background text-foreground shadow-sm",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function CharBadge({ current, max }: { current: number; max: number }) {
  const over = current > max;
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-1.5 py-0.5 text-[11px] font-medium tabular-nums",
        over ? "bg-red-500/10 text-red-600" : "bg-muted text-muted-foreground",
      )}
    >
      {current}/{max}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

export default function YouTubeCommunityPreviewer() {
  const previewRef = useRef<HTMLDivElement | null>(null);
  const { profile } = useBrandProfile();
  const { state, setState, updateField, reset, buildShareLink } = useToolState(
    "youtube-community-previewer",
    DEFAULT_STATE,
  );
  const [carouselIndex, setCarouselIndex] = useState(0);
  const tokens = THEME_TOKENS[state.theme];

  useEffect(() => {
    setCarouselIndex((prev) => Math.min(prev, Math.max(state.imageSlots.length - 1, 0)));
  }, [state.imageSlots.length]);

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
      channelAvatar: profile.avatarDataUrl || prev.channelAvatar,
      verified: hasBrandFields ? profile.verified : prev.verified,
    }));
  };

  const handleVote = (index: number) => {
    setState((prev) => ({ ...prev, selectedPollIndex: index, pollView: "results" }));
  };

  const handleImageSlotChange = (index: number, dataUrl: string | null) => {
    setState((prev) => ({
      ...prev,
      imageSlots: prev.imageSlots.map((slot, slotIndex) =>
        slotIndex === index ? (dataUrl ?? "") : slot,
      ),
    }));
  };

  const addImageSlot = () => {
    if (state.imageSlots.length >= 5) return;
    setState((prev) => ({ ...prev, imageSlots: [...prev.imageSlots, ""] }));
  };

  const removeImageSlot = (index: number) => {
    if (state.imageSlots.length <= 1) return;
    setState((prev) => ({
      ...prev,
      imageSlots: prev.imageSlots.filter((_, slotIndex) => slotIndex !== index),
    }));
  };

  const updateTextPollOption = (index: number, patch: Partial<TextPollOption>) => {
    setState((prev) => ({
      ...prev,
      textPollOptions: prev.textPollOptions.map((option, optionIndex) =>
        optionIndex === index ? { ...option, ...patch } : option,
      ),
    }));
  };

  const addTextPollOption = () => {
    if (state.textPollOptions.length >= 5) return;
    setState((prev) => ({
      ...prev,
      textPollOptions: [...prev.textPollOptions, { label: "", votes: 0 }],
    }));
  };

  const removeTextPollOption = (index: number) => {
    if (state.textPollOptions.length <= 2) return;
    setState((prev) => ({
      ...prev,
      textPollOptions: prev.textPollOptions.filter(
        (_, optionIndex) => optionIndex !== index,
      ),
      selectedPollIndex: -1,
      pollView: "pre",
    }));
  };

  const updateImagePollOption = (index: number, patch: Partial<ImagePollOption>) => {
    setState((prev) => ({
      ...prev,
      imagePollOptions: prev.imagePollOptions.map((option, optionIndex) =>
        optionIndex === index ? { ...option, ...patch } : option,
      ),
    }));
  };

  const addImagePollOption = () => {
    if (state.imagePollOptions.length >= 4) return;
    setState((prev) => ({
      ...prev,
      imagePollOptions: [...prev.imagePollOptions, { label: "", votes: 0, image: "" }],
    }));
  };

  const removeImagePollOption = (index: number) => {
    if (state.imagePollOptions.length <= 2) return;
    setState((prev) => ({
      ...prev,
      imagePollOptions: prev.imagePollOptions.filter(
        (_, optionIndex) => optionIndex !== index,
      ),
      selectedPollIndex: -1,
      pollView: "pre",
    }));
  };

  const updateQuizOptionLabel = (index: number, label: string) => {
    setState((prev) => ({
      ...prev,
      quizOptions: prev.quizOptions.map((option, optionIndex) =>
        optionIndex === index ? { ...option, label } : option,
      ),
    }));
  };

  const markQuizCorrect = (index: number) => {
    setState((prev) => ({
      ...prev,
      quizOptions: prev.quizOptions.map((option, optionIndex) => ({
        ...option,
        correct: optionIndex === index,
      })),
    }));
  };

  const addQuizOption = () => {
    if (state.quizOptions.length >= 4) return;
    setState((prev) => ({
      ...prev,
      quizOptions: [...prev.quizOptions, { label: "", correct: false }],
    }));
  };

  const removeQuizOption = (index: number) => {
    if (state.quizOptions.length <= 2) return;
    setState((prev) => {
      const next = prev.quizOptions.filter((_, optionIndex) => optionIndex !== index);
      if (!next.some((option) => option.correct) && next.length > 0) {
        next[0] = { ...next[0], correct: true };
      }
      return { ...prev, quizOptions: next, selectedQuizIndex: -1, quizRevealed: false };
    });
  };

  const controls = (
    <>
      <ControlSection title="Post type">
        <Segmented
          ariaLabel="Post type"
          options={POST_TYPE_OPTIONS}
          value={state.postType}
          onChange={(value) => updateField("postType", value)}
        />
        <p className="text-xs text-muted-foreground">
          Switch between a text post, image carousel, text or image poll, and quiz.
        </p>
      </ControlSection>

      <ControlSection title="Channel">
        <div className="space-y-1.5">
          <span className="text-sm font-medium">Channel avatar</span>
          <ImageDropzone
            value={state.channelAvatar || null}
            onChange={(dataUrl) => updateField("channelAvatar", dataUrl ?? "")}
            label="Add channel avatar"
            hint="Square avatar — cropped by the preview"
            compact
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="yt-channel-name">Channel name</Label>
          <Input
            id="yt-channel-name"
            value={state.channelName}
            onChange={(event) => updateField("channelName", event.target.value)}
            placeholder="Pixel Forge"
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="yt-verified">Verified checkmark</Label>
          <Switch
            id="yt-verified"
            checked={state.verified}
            onCheckedChange={(checked) => updateField("verified", checked)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="yt-timestamp">Timestamp</Label>
          <Input
            id="yt-timestamp"
            value={state.timestamp}
            onChange={(event) => updateField("timestamp", event.target.value)}
            placeholder="2 hours ago"
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="yt-members-only">Members only badge</Label>
          <Switch
            id="yt-members-only"
            checked={state.membersOnly}
            onCheckedChange={(checked) => updateField("membersOnly", checked)}
          />
        </div>
      </ControlSection>

      <ControlSection title={state.postType.includes("poll") || state.postType === "quiz" ? "Question text" : "Post text"}>
        <div className="space-y-1.5">
          <Label htmlFor="yt-post-text">
            {state.postType.includes("poll") || state.postType === "quiz"
              ? "Poll / quiz question"
              : "Post text"}
          </Label>
          <Textarea
            id="yt-post-text"
            value={state.postText}
            onChange={(event) => updateField("postText", event.target.value)}
            placeholder="Write something worth reading twice…"
            rows={6}
          />
        </div>
        <CharCountBar
          current={state.postText.length}
          max={POST_TEXT_MAX_CHARS}
          foldAt={READ_MORE_MAX_CHARS}
          label="Post length"
        />
        <p className="text-xs text-muted-foreground">
          The preview folds after {READ_MORE_MAX_CHARS} characters or {READ_MORE_MAX_LINES} lines —
          click “Read more” in the preview to expand it.
        </p>
      </ControlSection>

      {state.postType === "image" ? (
        <ControlSection title="Images (1–5)">
          <div className="space-y-3">
            {state.imageSlots.map((slot, index) => (
              <div key={index} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">Image {index + 1}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={state.imageSlots.length <= 1}
                    onClick={() => removeImageSlot(index)}
                    aria-label={`Remove image ${index + 1}`}
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                    Remove
                  </Button>
                </div>
                <ImageDropzone
                  value={slot || null}
                  onChange={(dataUrl) => handleImageSlotChange(index, dataUrl)}
                  label={`Add image ${index + 1}`}
                  hint="Square 1:1 crop in the preview"
                  compact
                />
              </div>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={state.imageSlots.length >= 5}
            onClick={addImageSlot}
          >
            <Plus aria-hidden="true" className="size-4" />
            Add image
          </Button>
          <p className="text-xs text-muted-foreground">
            Upload 2 or more images to preview the carousel arrows and slide counter.
          </p>
        </ControlSection>
      ) : null}

      {state.postType === "text-poll" ? (
        <ControlSection title="Poll options">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">Preview state</span>
            <Segmented
              ariaLabel="Poll preview state"
              options={[
                { value: "pre", label: "Pre-vote" },
                { value: "results", label: "Voted results" },
              ]}
              value={state.pollView}
              onChange={(value) => updateField("pollView", value)}
            />
          </div>
          <div className="space-y-3">
            {state.textPollOptions.map((option, index) => (
              <div key={index} className="space-y-1.5 rounded-md border p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={`yt-text-poll-${index}`}>Option {index + 1}</Label>
                  <span className="flex items-center gap-1">
                    <CharBadge current={option.label.length} max={TEXT_POLL_OPTION_MAX_CHARS} />
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={state.textPollOptions.length <= 2}
                      onClick={() => removeTextPollOption(index)}
                      aria-label={`Remove poll option ${index + 1}`}
                    >
                      <Trash2 aria-hidden="true" className="size-4" />
                    </Button>
                  </span>
                </div>
                <Input
                  id={`yt-text-poll-${index}`}
                  value={option.label}
                  onChange={(event) =>
                    updateTextPollOption(index, { label: event.target.value })
                  }
                  placeholder={`Option ${index + 1} text`}
                />
                <div className="flex items-center gap-2">
                  <Label
                    htmlFor={`yt-text-poll-votes-${index}`}
                    className="text-xs text-muted-foreground"
                  >
                    Votes
                  </Label>
                  <Input
                    id={`yt-text-poll-votes-${index}`}
                    type="number"
                    min={0}
                    value={option.votes}
                    onChange={(event) =>
                      updateTextPollOption(index, {
                        votes: parseCountInput(event.target.value),
                      })
                    }
                    className="w-28"
                  />
                </div>
              </div>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={state.textPollOptions.length >= 5}
            onClick={addTextPollOption}
          >
            <Plus aria-hidden="true" className="size-4" />
            Add option
          </Button>
          <p className="text-xs text-muted-foreground">
            2–5 options, 65 characters each. Click an option in the preview to cast a
            vote, or use “Voted results” above.
          </p>
        </ControlSection>
      ) : null}

      {state.postType === "image-poll" ? (
        <ControlSection title="Image poll options">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">Preview state</span>
            <Segmented
              ariaLabel="Poll preview state"
              options={[
                { value: "pre", label: "Pre-vote" },
                { value: "results", label: "Voted results" },
              ]}
              value={state.pollView}
              onChange={(value) => updateField("pollView", value)}
            />
          </div>
          <div className="space-y-3">
            {state.imagePollOptions.map((option, index) => (
              <div key={index} className="space-y-1.5 rounded-md border p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">Option {index + 1} image</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={state.imagePollOptions.length <= 2}
                    onClick={() => removeImagePollOption(index)}
                    aria-label={`Remove image poll option ${index + 1}`}
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                  </Button>
                </div>
                <ImageDropzone
                  value={option.image || null}
                  onChange={(dataUrl) =>
                    updateImagePollOption(index, { image: dataUrl ?? "" })
                  }
                  label={`Add image for option ${index + 1}`}
                  hint="Square thumbnail"
                  compact
                />
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={`yt-image-poll-${index}`}>Label</Label>
                  <CharBadge current={option.label.length} max={IMAGE_POLL_LABEL_MAX_CHARS} />
                </div>
                <Input
                  id={`yt-image-poll-${index}`}
                  value={option.label}
                  onChange={(event) =>
                    updateImagePollOption(index, { label: event.target.value })
                  }
                  placeholder={`Option ${index + 1} label`}
                />
                <div className="flex items-center gap-2">
                  <Label
                    htmlFor={`yt-image-poll-votes-${index}`}
                    className="text-xs text-muted-foreground"
                  >
                    Votes
                  </Label>
                  <Input
                    id={`yt-image-poll-votes-${index}`}
                    type="number"
                    min={0}
                    value={option.votes}
                    onChange={(event) =>
                      updateImagePollOption(index, {
                        votes: parseCountInput(event.target.value),
                      })
                    }
                    className="w-28"
                  />
                </div>
              </div>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={state.imagePollOptions.length >= 4}
            onClick={addImagePollOption}
          >
            <Plus aria-hidden="true" className="size-4" />
            Add option
          </Button>
          <p className="text-xs text-muted-foreground">
            2–4 image options, 36-character labels. Votes overlay each thumbnail in
            the results view.
          </p>
        </ControlSection>
      ) : null}

      {state.postType === "quiz" ? (
        <ControlSection title="Quiz options">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">Preview state</span>
            <Segmented
              ariaLabel="Quiz preview state"
              options={[
                { value: "pre", label: "Answer hidden" },
                { value: "revealed", label: "Revealed" },
              ]}
              value={state.quizRevealed ? "revealed" : "pre"}
              onChange={(value) => updateField("quizRevealed", value === "revealed")}
            />
          </div>
          <div className="space-y-3">
            {state.quizOptions.map((option, index) => (
              <div key={index} className="space-y-1.5 rounded-md border p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={`yt-quiz-${index}`}>Option {index + 1}</Label>
                  <span className="flex items-center gap-1">
                    <Button
                      variant={option.correct ? "secondary" : "outline"}
                      size="sm"
                      aria-pressed={option.correct}
                      onClick={() => markQuizCorrect(index)}
                    >
                      <Check aria-hidden="true" className="size-4" />
                      {option.correct ? "Correct answer" : "Mark correct"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={state.quizOptions.length <= 2}
                      onClick={() => removeQuizOption(index)}
                      aria-label={`Remove quiz option ${index + 1}`}
                    >
                      <Trash2 aria-hidden="true" className="size-4" />
                    </Button>
                  </span>
                </div>
                <Input
                  id={`yt-quiz-${index}`}
                  value={option.label}
                  onChange={(event) => updateQuizOptionLabel(index, event.target.value)}
                  placeholder={`Option ${index + 1} text`}
                />
              </div>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={state.quizOptions.length >= 4}
            onClick={addQuizOption}
          >
            <Plus aria-hidden="true" className="size-4" />
            Add option
          </Button>
          <div className="space-y-1.5">
            <Label htmlFor="yt-quiz-explanation">Explanation (shown when revealed)</Label>
            <Textarea
              id="yt-quiz-explanation"
              value={state.quizExplanation}
              onChange={(event) => updateField("quizExplanation", event.target.value)}
              placeholder="Why the correct answer is correct…"
              rows={3}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            2–4 options. Mark exactly one correct answer — the explanation appears
            under the quiz in the revealed view.
          </p>
        </ControlSection>
      ) : null}

      <ControlSection title="Engagement">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="yt-like-count">Likes</Label>
            <Input
              id="yt-like-count"
              type="number"
              min={0}
              value={state.likeCount}
              onChange={(event) =>
                updateField("likeCount", parseCountInput(event.target.value))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="yt-comment-count">Comments</Label>
            <Input
              id="yt-comment-count"
              type="number"
              min={0}
              value={state.commentCount}
              onChange={(event) =>
                updateField("commentCount", parseCountInput(event.target.value))
              }
            />
          </div>
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="yt-show-pinned">Top pinned comment</Label>
          <Switch
            id="yt-show-pinned"
            checked={state.showPinnedComment}
            onCheckedChange={(checked) => updateField("showPinnedComment", checked)}
          />
        </div>
        {state.showPinnedComment ? (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="yt-pinned-author">Pinned comment author</Label>
              <Input
                id="yt-pinned-author"
                value={state.pinnedAuthor}
                onChange={(event) => updateField("pinnedAuthor", event.target.value)}
                placeholder="Maya Chen"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="yt-pinned-text">Pinned comment text</Label>
              <Textarea
                id="yt-pinned-text"
                value={state.pinnedText}
                onChange={(event) => updateField("pinnedText", event.target.value)}
                rows={3}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="yt-pinned-likes">Pinned comment likes</Label>
              <Input
                id="yt-pinned-likes"
                type="number"
                min={0}
                value={state.pinnedLikeCount}
                onChange={(event) =>
                  updateField("pinnedLikeCount", parseCountInput(event.target.value))
                }
                className="w-32"
              />
            </div>
          </>
        ) : null}
      </ControlSection>
    </>
  );

  const previewWidth = state.viewport === "desktop" ? DESKTOP_WIDTH : MOBILE_WIDTH;

  const preview = (
    <div
      ref={previewRef}
      style={{
        width: previewWidth,
        maxWidth: "100%",
        backgroundColor: tokens.bg,
        color: tokens.text,
        borderColor: tokens.border,
        fontFamily: YT_FONT,
      }}
      className="rounded-xl border p-4 shadow-sm"
    >
      <div className="flex items-start gap-3">
        <Avatar src={state.channelAvatar} name={state.channelName} size={40} tokens={tokens} />
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-1.5 text-[15px] font-medium leading-5">
            <span className="truncate">{state.channelName.trim() || "Your channel"}</span>
            {state.verified ? <VerifiedBadge tokens={tokens} /> : null}
          </p>
          <p
            style={{ color: tokens.muted }}
            className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs leading-4"
          >
            <span>{state.timestamp.trim() || "Just now"}</span>
            {state.membersOnly ? (
              <span
                style={{ backgroundColor: tokens.faint, color: tokens.text }}
                className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-medium"
              >
                <Crown aria-hidden="true" className="size-3" />
                Members only
              </span>
            ) : null}
          </p>
        </div>
      </div>

      <div className="mt-3">
        <PostTextBlock
          text={state.postText}
          expanded={state.readMoreExpanded}
          onToggle={() => updateField("readMoreExpanded", !state.readMoreExpanded)}
          tokens={tokens}
        />
      </div>

      {state.postType === "image" ? (
        <CarouselPreview
          images={state.imageSlots}
          index={carouselIndex}
          onIndexChange={setCarouselIndex}
          tokens={tokens}
        />
      ) : null}
      {state.postType === "text-poll" ? (
        <TextPollPreview
          options={state.textPollOptions}
          view={state.pollView}
          selectedIndex={state.selectedPollIndex}
          onVote={handleVote}
          tokens={tokens}
        />
      ) : null}
      {state.postType === "image-poll" ? (
        <ImagePollPreview
          options={state.imagePollOptions}
          view={state.pollView}
          selectedIndex={state.selectedPollIndex}
          onVote={handleVote}
          tokens={tokens}
        />
      ) : null}
      {state.postType === "quiz" ? (
        <QuizPreview
          options={state.quizOptions}
          selectedIndex={state.selectedQuizIndex}
          revealed={state.quizRevealed}
          onSelect={(index) => updateField("selectedQuizIndex", index)}
          onReveal={() => updateField("quizRevealed", true)}
          explanation={state.quizExplanation}
          tokens={tokens}
        />
      ) : null}

      <ActionBar
        likeCount={state.likeCount}
        commentCount={state.commentCount}
        tokens={tokens}
      />

      {state.showPinnedComment ? (
        <PinnedCommentPreview
          channelName={state.channelName}
          author={state.pinnedAuthor}
          text={state.pinnedText}
          likeCount={state.pinnedLikeCount}
          tokens={tokens}
        />
      ) : null}
    </div>
  );

  const toolbarExtra = (
    <>
      <Segmented
        ariaLabel="Theme"
        options={[
          {
            value: "light",
            label: (
              <>
                <Sun aria-hidden="true" className="size-3.5" />
                Light
              </>
            ),
          },
          {
            value: "dark",
            label: (
              <>
                <Moon aria-hidden="true" className="size-3.5" />
                Dark
              </>
            ),
          },
        ]}
        value={state.theme}
        onChange={(value) => updateField("theme", value)}
      />
      <Segmented
        ariaLabel="Viewport width"
        options={[
          {
            value: "desktop",
            label: (
              <>
                <Monitor aria-hidden="true" className="size-3.5" />
                Desktop · 612px
              </>
            ),
          },
          {
            value: "mobile",
            label: (
              <>
                <Smartphone aria-hidden="true" className="size-3.5" />
                Mobile · 390px
              </>
            ),
          },
        ]}
        value={state.viewport}
        onChange={(value) => updateField("viewport", value)}
      />
    </>
  );

  return (
    <PreviewWorkspace
      title="YouTube Community Post Previewer"
      description="Preview Community posts, image carousels, polls, and quizzes in YouTube light or dark theme, on desktop or mobile widths."
      badge={state.viewport === "desktop" ? "Desktop · 612px" : "Mobile · 390px"}
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="youtube-community-post.png"
      onShare={buildShareLink}
      onReset={reset}
      onApplyBrand={handleApplyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}
