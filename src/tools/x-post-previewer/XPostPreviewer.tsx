import { useRef, type CSSProperties, type ReactNode } from "react";
import {
  BarChart3,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Repeat2,
  Share,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { CharCountBar } from "@/components/shared/CharCountBar";
import { ImageDropzone } from "@/components/shared/ImageDropzone";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  calculatePollPercentages,
  countXCharacters,
  formatCompactCount,
  tokenizeXText,
} from "./helpers";

/* ------------------------------------------------------------------ */
/* Types & defaults                                                    */
/* ------------------------------------------------------------------ */

type XTheme = "light" | "dim" | "dark";
type VerifiedKind = "none" | "blue" | "gold" | "gray";
type AttachmentType = "none" | "images" | "poll" | "quote" | "link-card";
type LinkCardKind = "summary_large_image" | "summary";

interface XImageSlot {
  src: string;
  alt: string;
}

interface PollOptionState {
  label: string;
  votes: number;
}

interface TweetState {
  id: string;
  text: string;
  attachmentType: AttachmentType;
  images: XImageSlot[];
  pollOptions: PollOptionState[];
  pollTimeLeft: string;
  pollEnded: boolean;
  quoteName: string;
  quoteHandle: string;
  quoteAvatar: string;
  quoteVerified: VerifiedKind;
  quoteTimestamp: string;
  quoteText: string;
  linkCardKind: LinkCardKind;
  linkImage: string;
  linkDomain: string;
  linkTitle: string;
  linkDescription: string;
}

interface EngagementState {
  replies: number;
  reposts: number;
  likes: number;
  bookmarks: number;
  views: number;
}

type XPostState = {
  theme: XTheme;
  displayName: string;
  handle: string;
  avatarUrl: string;
  verified: VerifiedKind;
  timestamp: string;
  premium: boolean;
  showThreadCounter: boolean;
  showEngagement: boolean;
  engagement: EngagementState;
  tweets: TweetState[];
  activeTweetId: string;
};

const X_FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const X_ACCENT = "#1d9bf0";

interface XThemeTokens {
  label: string;
  bg: string;
  text: string;
  muted: string;
  border: string;
  faintBg: string;
}

const THEME_TOKENS: Record<XTheme, XThemeTokens> = {
  light: {
    label: "Light",
    bg: "#ffffff",
    text: "#0f1419",
    muted: "#536471",
    border: "#eff3f4",
    faintBg: "#f7f9f9",
  },
  dim: {
    label: "Dim",
    bg: "#15202b",
    text: "#f7f9f9",
    muted: "#8899a6",
    border: "#38444d",
    faintBg: "#1e2732",
  },
  dark: {
    label: "Lights Out",
    bg: "#000000",
    text: "#e7e9ea",
    muted: "#71767b",
    border: "#2f3336",
    faintBg: "#16181c",
  },
};

const VERIFIED_COLORS: Record<Exclude<VerifiedKind, "none">, string> = {
  blue: "#1d9bf0",
  gold: "#cf9b00",
  gray: "#828a8f",
};

function createId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `tweet-${Math.random().toString(36).slice(2, 10)}`;
}

const emptyImages = (): XImageSlot[] => [{ src: "", alt: "" }];

function createTweet(text = ""): TweetState {
  return {
    id: createId(),
    text,
    attachmentType: "none",
    images: emptyImages(),
    pollOptions: [
      { label: "Yes, absolutely", votes: 842 },
      { label: "Not yet", votes: 217 },
      { label: "Show me the thread first", votes: 96 },
    ],
    pollTimeLeft: "23 hours left",
    pollEnded: false,
    quoteName: "Maya Chen",
    quoteHandle: "mayabuilds",
    quoteAvatar: "",
    quoteVerified: "blue",
    quoteTimestamp: "Mar 4",
    quoteText: "The preview alone sold me on this. Shipping mine this week.",
    linkCardKind: "summary_large_image",
    linkImage: "",
    linkDomain: "example.com",
    linkTitle: "How we rebuilt our launch page in a weekend",
    linkDescription:
      "The full breakdown: the drafts, the deletes, and the one section that doubled signups.",
  };
}

const FIRST_TWEET_ID = "first-tweet";

const DEFAULT_STATE: XPostState = {
  theme: "light",
  displayName: "Alex Rivera",
  handle: "alexbuilds",
  avatarUrl: "",
  verified: "blue",
  timestamp: "2h",
  premium: false,
  showThreadCounter: true,
  showEngagement: true,
  engagement: { replies: 48, reposts: 312, likes: 2841, bookmarks: 517, views: 184000 },
  tweets: [
    {
      ...createTweet(
        "We rebuilt our landing page in a weekend and signups jumped 38%. No agency, no six-week roadmap — just drafts, deletes, and one honest A/B test. Thread with the full breakdown 👇 #buildinpublic @maya",
      ),
      id: FIRST_TWEET_ID,
    },
  ],
  activeTweetId: FIRST_TWEET_ID,
};

/* ------------------------------------------------------------------ */
/* Small preview primitives                                            */
/* ------------------------------------------------------------------ */

function VerifiedBadge({ kind, size = 18 }: { kind: VerifiedKind; size?: number }) {
  if (kind === "none") return null;
  const color = VERIFIED_COLORS[kind];
  return (
    <svg
      aria-label={`Verified (${kind})`}
      role="img"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className="shrink-0"
    >
      <path
        fill={color}
        d="M22.25 12c0-1.43-.98-2.63-2.25-3.07.06-.5.06-1.02-.06-1.57-.16-.7-.59-1.31-1.24-1.69-.65-.38-1.41-.48-2.17-.29-.47.12-.99.06-1.45-.17-.7-.34-1.26-.95-1.55-1.7-.3-.76-1.02-1.26-1.83-1.26-.81 0-1.53.5-1.83 1.26-.29.75-.85 1.36-1.55 1.7-.46.23-.98.29-1.45.17-.76-.19-1.52-.09-2.17.29-.65.38-1.08.99-1.24 1.69-.12.55-.12 1.07-.06 1.57C1.98 9.37 1 10.57 1 12s.98 2.63 2.25 3.07c-.06.5-.06 1.02.06 1.57.16.7.59 1.31 1.24 1.69.65.38 1.41.48 2.17.29.47-.12.99-.06 1.45.17.7.34 1.26.95 1.55 1.7.3.76 1.02 1.26 1.83 1.26.81 0 1.53-.5 1.83-1.26.29-.75.85-1.36 1.55-1.7.46-.23.98-.29 1.45-.17.76.19 1.52.09 2.17-.29.65-.38 1.08-.99 1.24-1.69.12-.55.12-1.07.06-1.57 1.27-.44 2.25-1.64 2.25-3.07Z"
      />
      <path
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m8.4 12.3 2.3 2.3 4.9-5.1"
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
  tokens: XThemeTokens;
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
        backgroundColor: tokens.border,
        color: tokens.muted,
        fontSize: size * 0.42,
      }}
      className="flex shrink-0 select-none items-center justify-center rounded-full font-bold"
    >
      {initial}
    </span>
  );
}

function formatHandle(handle: string): string {
  const clean = handle.trim().replace(/^@+/, "");
  return clean ? `@${clean}` : "";
}

/** Render post text with #hashtags, @mentions, and URLs in X accent blue. */
function RichText({ text }: { text: string }) {
  const tokens = tokenizeXText(text);
  return (
    <>
      {tokens.map((token, index) =>
        token.type === "text" ? (
          <span key={index}>{token.value}</span>
        ) : (
          <span key={index} style={{ color: X_ACCENT }}>
            {token.value}
          </span>
        ),
      )}
    </>
  );
}

function ImageCell({ image, className }: { image: XImageSlot; className: string }) {
  return (
    <div className={cn("relative overflow-hidden", className)}>
      {image.src ? (
        <img src={image.src} alt={image.alt} className="h-full w-full object-cover" />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center bg-neutral-300/40 text-xs"
          style={{ color: "#71767b" }}
        >
          Image preview
        </div>
      )}
      {image.alt.trim() ? (
        <span className="absolute bottom-2 left-2 rounded bg-black/70 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">
          ALT
        </span>
      ) : null}
    </div>
  );
}

function ImageGridPreview({ images, tokens }: { images: XImageSlot[]; tokens: XThemeTokens }) {
  const filled = images.filter((image) => image.src || image.alt.trim());
  const shown = (filled.length > 0 ? filled : images).slice(0, 4);
  if (shown.length === 0) return null;
  const frame: CSSProperties = {
    borderColor: tokens.border,
    backgroundColor: tokens.border,
  };
  if (shown.length === 1) {
    return (
      <div className="mt-3 overflow-hidden rounded-2xl border" style={frame}>
        <ImageCell image={shown[0]} className="aspect-[16/9] w-full" />
      </div>
    );
  }
  if (shown.length === 2) {
    return (
      <div className="mt-3 flex gap-[2px] overflow-hidden rounded-2xl border" style={frame}>
        {shown.map((image, index) => (
          <ImageCell key={index} image={image} className="aspect-[7/8] w-1/2" />
        ))}
      </div>
    );
  }
  if (shown.length === 3) {
    return (
      <div
        className="mt-3 grid grid-cols-2 gap-[2px] overflow-hidden rounded-2xl border"
        style={frame}
      >
        <ImageCell image={shown[0]} className="row-span-2 h-full" />
        <ImageCell image={shown[1]} className="aspect-[16/9]" />
        <ImageCell image={shown[2]} className="aspect-[16/9]" />
      </div>
    );
  }
  return (
    <div
      className="mt-3 grid grid-cols-2 gap-[2px] overflow-hidden rounded-2xl border"
      style={frame}
    >
      {shown.map((image, index) => (
        <ImageCell key={index} image={image} className="aspect-[16/9]" />
      ))}
    </div>
  );
}

function PollPreview({ tweet, tokens }: { tweet: TweetState; tokens: XThemeTokens }) {
  const percentages = calculatePollPercentages(tweet.pollOptions);
  const total = tweet.pollOptions.reduce(
    (sum, option) => sum + (Number.isFinite(option.votes) && option.votes > 0 ? option.votes : 0),
    0,
  );
  const maxPercent = Math.max(...percentages, 0);
  return (
    <div className="mt-3">
      <div className="space-y-2">
        {tweet.pollOptions.map((option, index) => {
          const percent = percentages[index] ?? 0;
          const isWinner = total > 0 && percent === maxPercent;
          return (
            <div
              key={index}
              className="relative flex items-center justify-between overflow-hidden rounded-full px-4 py-1.5 text-[15px] leading-5"
              style={{
                border: `1px solid ${isWinner ? X_ACCENT : tokens.border}`,
                color: isWinner ? "#ffffff" : X_ACCENT,
                backgroundColor: isWinner ? X_ACCENT : "transparent",
              }}
            >
              {!isWinner && percent > 0 ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0"
                  style={{ width: `${percent}%`, backgroundColor: `${X_ACCENT}1f` }}
                />
              ) : null}
              <span className="relative truncate">{option.label || `Option ${index + 1}`}</span>
              <span
                className="relative ml-3 shrink-0 tabular-nums"
                style={{ color: isWinner ? "#ffffff" : tokens.muted }}
              >
                {percent}%
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-[15px] leading-5" style={{ color: tokens.muted }}>
        {formatCompactCount(total)} votes
        <span aria-hidden="true"> · </span>
        {tweet.pollEnded ? "Final results" : tweet.pollTimeLeft || "—"}
      </p>
    </div>
  );
}

function QuotePreview({ tweet, tokens }: { tweet: TweetState; tokens: XThemeTokens }) {
  return (
    <div
      className="mt-3 rounded-2xl border p-3"
      style={{ borderColor: tokens.border }}
    >
      <div className="flex items-center gap-2">
        <Avatar src={tweet.quoteAvatar} name={tweet.quoteName} size={32} tokens={tokens} />
        <span className="truncate text-[15px] font-bold" style={{ color: tokens.text }}>
          {tweet.quoteName || "Unknown"}
        </span>
        <VerifiedBadge kind={tweet.quoteVerified} size={16} />
        <span className="truncate text-[15px]" style={{ color: tokens.muted }}>
          {formatHandle(tweet.quoteHandle)}
        </span>
        <span className="shrink-0 text-[15px]" style={{ color: tokens.muted }}>
          · {tweet.quoteTimestamp}
        </span>
      </div>
      <p
        className="mt-1 whitespace-pre-wrap text-[15px] leading-5"
        style={{ color: tokens.text }}
      >
        <RichText text={tweet.quoteText} />
      </p>
    </div>
  );
}

function LinkCardPreview({ tweet, tokens }: { tweet: TweetState; tokens: XThemeTokens }) {
  const domain = tweet.linkDomain.trim() || "example.com";
  if (tweet.linkCardKind === "summary") {
    return (
      <div
        className="mt-3 flex overflow-hidden rounded-2xl border"
        style={{ borderColor: tokens.border }}
      >
        <div
          className="relative w-[124px] shrink-0 self-stretch overflow-hidden"
          style={{ backgroundColor: tokens.faintBg }}
        >
          {tweet.linkImage ? (
            <img src={tweet.linkImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <span
              className="absolute inset-0 flex items-center justify-center px-2 text-center text-xs"
              style={{ color: tokens.muted }}
            >
              Thumbnail
            </span>
          )}
        </div>
        <div className="min-w-0 p-3">
          <p className="truncate text-[13px] leading-4" style={{ color: tokens.muted }}>
            {domain}
          </p>
          <p
            className="mt-0.5 line-clamp-2 text-[15px] leading-5"
            style={{ color: tokens.text }}
          >
            {tweet.linkTitle}
          </p>
          <p
            className="mt-0.5 line-clamp-2 text-[15px] leading-5"
            style={{ color: tokens.muted }}
          >
            {tweet.linkDescription}
          </p>
        </div>
      </div>
    );
  }
  return (
    <div
      className="mt-3 overflow-hidden rounded-2xl border"
      style={{ borderColor: tokens.border }}
    >
      <div className="relative aspect-[1.91/1] w-full" style={{ backgroundColor: tokens.faintBg }}>
        {tweet.linkImage ? (
          <img src={tweet.linkImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <span
            className="absolute inset-0 flex items-center justify-center text-sm"
            style={{ color: tokens.muted }}
          >
            Card image (1.91:1)
          </span>
        )}
        <span className="absolute bottom-3 left-3 rounded-full bg-black/70 px-2.5 py-1 text-[13px] leading-none text-white">
          {domain}
        </span>
      </div>
      <div className="p-3">
        <p className="text-[15px] leading-5" style={{ color: tokens.text }}>
          {tweet.linkTitle}
        </p>
        <p
          className="mt-0.5 line-clamp-2 text-[15px] leading-5"
          style={{ color: tokens.muted }}
        >
          {tweet.linkDescription}
        </p>
      </div>
    </div>
  );
}

function EngagementRow({
  engagement,
  tokens,
}: {
  engagement: EngagementState;
  tokens: XThemeTokens;
}) {
  const items: { icon: ReactNode; value: number; label: string }[] = [
    { icon: <MessageCircle className="size-[18px]" />, value: engagement.replies, label: "Replies" },
    { icon: <Repeat2 className="size-5" />, value: engagement.reposts, label: "Reposts" },
    { icon: <Heart className="size-[18px]" />, value: engagement.likes, label: "Likes" },
    { icon: <BarChart3 className="size-[18px]" />, value: engagement.views, label: "Views" },
  ];
  return (
    <div
      className="mt-4 flex max-w-[425px] items-center justify-between"
      style={{ color: tokens.muted }}
    >
      {items.map((item) => (
        <span
          key={item.label}
          className="flex items-center gap-1 text-[13px] leading-4 tabular-nums"
          aria-label={`${item.label}: ${formatCompactCount(item.value)}`}
        >
          {item.icon}
          {item.value > 0 ? formatCompactCount(item.value) : null}
        </span>
      ))}
      <span className="flex items-center gap-3">
        <Bookmark className="size-[18px]" aria-label={`Bookmarks: ${formatCompactCount(engagement.bookmarks)}`} />
        <Share className="size-[18px]" aria-label="Share" />
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tweet preview (one row in the thread)                               */
/* ------------------------------------------------------------------ */

function TweetPreview({
  state,
  tweet,
  index,
  isLast,
}: {
  state: XPostState;
  tweet: TweetState;
  index: number;
  isLast: boolean;
}) {
  const tokens = THEME_TOKENS[state.theme];
  return (
    <div className="flex gap-3 px-4 py-3" style={{ fontFamily: X_FONT }}>
      <div className="flex shrink-0 flex-col items-center">
        <Avatar src={state.avatarUrl} name={state.displayName} size={40} tokens={tokens} />
        {!isLast ? (
          <span
            aria-hidden="true"
            className="mt-1 w-0.5 flex-1"
            style={{ backgroundColor: tokens.border, minHeight: 28 }}
          />
        ) : null}
      </div>
      <div className="min-w-0 flex-1 pb-1">
        <div className="flex items-center gap-1.5">
          <span
            className="max-w-[240px] truncate text-[15px] font-bold leading-5"
            style={{ color: tokens.text }}
          >
            {state.displayName || "Your name"}
          </span>
          <VerifiedBadge kind={state.verified} />
          <span
            className="truncate text-[15px] leading-5"
            style={{ color: tokens.muted }}
          >
            {formatHandle(state.handle)}
          </span>
          <span className="shrink-0 text-[15px] leading-5" style={{ color: tokens.muted }}>
            · {state.timestamp}
          </span>
          <span className="ml-auto flex shrink-0 items-center gap-2">
            {state.showThreadCounter && state.tweets.length > 1 ? (
              <span className="text-[13px] tabular-nums" style={{ color: tokens.muted }}>
                {index + 1}/{state.tweets.length}
              </span>
            ) : null}
            <MoreHorizontal className="size-[18px]" style={{ color: tokens.muted }} />
          </span>
        </div>
        <p
          className="mt-0.5 whitespace-pre-wrap break-words text-[15px] leading-5"
          style={{ color: tokens.text }}
        >
          <RichText text={tweet.text} />
        </p>
        {tweet.attachmentType === "images" ? (
          <ImageGridPreview images={tweet.images} tokens={tokens} />
        ) : null}
        {tweet.attachmentType === "poll" ? <PollPreview tweet={tweet} tokens={tokens} /> : null}
        {tweet.attachmentType === "quote" ? (
          <QuotePreview tweet={tweet} tokens={tokens} />
        ) : null}
        {tweet.attachmentType === "link-card" ? (
          <LinkCardPreview tweet={tweet} tokens={tokens} />
        ) : null}
        {isLast && state.showEngagement ? (
          <EngagementRow engagement={state.engagement} tokens={tokens} />
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Control helpers                                                     */
/* ------------------------------------------------------------------ */

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg border bg-card p-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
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
      <span className="text-sm">{label}</span>
      <Switch checked={checked} onCheckedChange={onCheckedChange} aria-label={label} />
    </div>
  );
}

const VERIFIED_OPTIONS: { value: VerifiedKind; label: string }[] = [
  { value: "none", label: "None" },
  { value: "blue", label: "Blue (Premium)" },
  { value: "gold", label: "Gold (Organization)" },
  { value: "gray", label: "Gray (Official)" },
];

const ATTACHMENT_OPTIONS: { value: AttachmentType; label: string }[] = [
  { value: "none", label: "None" },
  { value: "images", label: "Images (1–4)" },
  { value: "poll", label: "Poll" },
  { value: "quote", label: "Quote tweet" },
  { value: "link-card", label: "Link card" },
];

function parseCount(raw: string): number {
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/* ------------------------------------------------------------------ */
/* Main tool component                                                 */
/* ------------------------------------------------------------------ */

export default function XPostPreviewer() {
  const { state, setState, updateField, reset, buildShareLink } =
    useToolState<XPostState>("x-post-previewer", DEFAULT_STATE);
  const { profile } = useBrandProfile();
  const previewRef = useRef<HTMLDivElement | null>(null);

  const tokens = THEME_TOKENS[state.theme];
  const activeTweet =
    state.tweets.find((tweet) => tweet.id === state.activeTweetId) ?? state.tweets[0];
  const charLimit = state.premium ? 25000 : 280;
  const charCount = activeTweet ? countXCharacters(activeTweet.text) : 0;

  const updateTweet = (id: string, patch: Partial<TweetState>) => {
    setState((prev) => ({
      ...prev,
      tweets: prev.tweets.map((tweet) =>
        tweet.id === id ? { ...tweet, ...patch } : tweet,
      ),
    }));
  };

  const addTweet = () => {
    const tweet = createTweet("");
    setState((prev) => ({
      ...prev,
      tweets: [...prev.tweets, tweet],
      activeTweetId: tweet.id,
    }));
  };

  const removeTweet = (id: string) => {
    setState((prev) => {
      if (prev.tweets.length <= 1) return prev;
      const tweets = prev.tweets.filter((tweet) => tweet.id !== id);
      return {
        ...prev,
        tweets,
        activeTweetId:
          prev.activeTweetId === id ? tweets[tweets.length - 1].id : prev.activeTweetId,
      };
    });
  };

  const moveTweet = (id: string, direction: -1 | 1) => {
    setState((prev) => {
      const index = prev.tweets.findIndex((tweet) => tweet.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= prev.tweets.length) return prev;
      const tweets = [...prev.tweets];
      const [moved] = tweets.splice(index, 1);
      tweets.splice(target, 0, moved);
      return { ...prev, tweets };
    });
  };

  const applyBrand = () => {
    setState((prev) => ({
      ...prev,
      displayName: profile.displayName || prev.displayName,
      handle: profile.handle || prev.handle,
      avatarUrl: profile.avatarDataUrl || prev.avatarUrl,
      verified: profile.verified ? "blue" : prev.verified,
    }));
  };

  const themeSwitcher = (
    <div
      role="group"
      aria-label="Post theme"
      className="inline-flex items-center rounded-full border bg-muted p-0.5"
    >
      {(Object.keys(THEME_TOKENS) as XTheme[]).map((theme) => (
        <button
          key={theme}
          type="button"
          aria-pressed={state.theme === theme}
          onClick={() => updateField("theme", theme)}
          className={cn(
            "rounded-full px-3 py-1 text-xs font-medium text-muted-foreground transition-colors",
            state.theme === theme && "bg-background text-foreground shadow-sm",
          )}
        >
          {THEME_TOKENS[theme].label}
        </button>
      ))}
    </div>
  );

  const controls = (
    <>
      <Section title="Author">
        <Field label="Display name" htmlFor="x-display-name">
          <Input
            id="x-display-name"
            value={state.displayName}
            onChange={(event) => updateField("displayName", event.target.value)}
            placeholder="Alex Rivera"
          />
        </Field>
        <Field label="Handle" htmlFor="x-handle">
          <Input
            id="x-handle"
            value={state.handle}
            onChange={(event) => updateField("handle", event.target.value)}
            placeholder="@alexbuilds"
          />
        </Field>
        <Field label="Avatar">
          <ImageDropzone
            value={state.avatarUrl || null}
            onChange={(dataUrl) => updateField("avatarUrl", dataUrl ?? "")}
            label="Add avatar"
            compact
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Verified badge" htmlFor="x-verified">
            <Select
              id="x-verified"
              value={state.verified}
              onChange={(event) =>
                updateField("verified", event.target.value as VerifiedKind)
              }
            >
              {VERIFIED_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Timestamp" htmlFor="x-timestamp">
            <Input
              id="x-timestamp"
              value={state.timestamp}
              onChange={(event) => updateField("timestamp", event.target.value)}
              placeholder="2h"
            />
          </Field>
        </div>
        <p className="text-xs text-muted-foreground">
          Use Apply Brand above to pull name, handle, and avatar from your brand profile.
        </p>
      </Section>

      <Section title={state.tweets.length > 1 ? "Thread" : "Post"}>
        <div className="space-y-1.5">
          {state.tweets.map((tweet, index) => {
            const isActive = activeTweet?.id === tweet.id;
            return (
              <div
                key={tweet.id}
                className={cn(
                  "flex items-center gap-1 rounded-md border px-2 py-1.5",
                  isActive && "border-primary/60 bg-accent/50",
                )}
              >
                <button
                  type="button"
                  onClick={() => updateField("activeTweetId", tweet.id)}
                  aria-pressed={isActive}
                  className="min-w-0 flex-1 truncate text-left text-sm font-medium"
                >
                  Tweet {index + 1}
                  <span className="ml-2 font-normal text-muted-foreground">
                    {countXCharacters(tweet.text)} chars
                  </span>
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  disabled={index === 0}
                  onClick={() => moveTweet(tweet.id, -1)}
                  aria-label={`Move tweet ${index + 1} up`}
                >
                  <ChevronUp aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  disabled={index === state.tweets.length - 1}
                  onClick={() => moveTweet(tweet.id, 1)}
                  aria-label={`Move tweet ${index + 1} down`}
                >
                  <ChevronDown aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  disabled={state.tweets.length <= 1}
                  onClick={() => removeTweet(tweet.id)}
                  aria-label={`Remove tweet ${index + 1}`}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            );
          })}
        </div>
        <Button variant="outline" size="sm" onClick={addTweet} className="w-full">
          <Plus aria-hidden="true" />
          Add tweet to thread
        </Button>
        {activeTweet ? (
          <>
            <Field label={`Tweet text`} htmlFor="x-tweet-text">
              <Textarea
                id="x-tweet-text"
                value={activeTweet.text}
                onChange={(event) => updateTweet(activeTweet.id, { text: event.target.value })}
                placeholder="What's happening?"
                rows={5}
              />
            </Field>
            <CharCountBar
              current={charCount}
              max={charLimit}
              label={state.premium ? "Premium post (25,000)" : "Standard post (280) — URLs count as 23"}
            />
          </>
        ) : null}
        <SwitchRow
          label="Premium account (25,000 chars)"
          checked={state.premium}
          onCheckedChange={(checked) => updateField("premium", checked)}
        />
        <SwitchRow
          label="Show thread counter (1/N)"
          checked={state.showThreadCounter}
          onCheckedChange={(checked) => updateField("showThreadCounter", checked)}
        />
      </Section>

      {activeTweet ? (
        <Section title="Attachment (active tweet)">
          <Field label="Attachment type" htmlFor="x-attachment-type">
            <Select
              id="x-attachment-type"
              value={activeTweet.attachmentType}
              onChange={(event) =>
                updateTweet(activeTweet.id, {
                  attachmentType: event.target.value as AttachmentType,
                })
              }
            >
              {ATTACHMENT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>

          {activeTweet.attachmentType === "images" ? (
            <div className="space-y-3">
              {activeTweet.images.map((image, index) => (
                <div key={index} className="space-y-1.5 rounded-md border p-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium">Image {index + 1}</span>
                    {activeTweet.images.length > 1 ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-6"
                        aria-label={`Remove image ${index + 1}`}
                        onClick={() =>
                          updateTweet(activeTweet.id, {
                            images: activeTweet.images.filter((_, i) => i !== index),
                          })
                        }
                      >
                        <Trash2 aria-hidden="true" className="size-3.5" />
                      </Button>
                    ) : null}
                  </div>
                  <ImageDropzone
                    value={image.src || null}
                    onChange={(dataUrl) =>
                      updateTweet(activeTweet.id, {
                        images: activeTweet.images.map((slot, i) =>
                          i === index ? { ...slot, src: dataUrl ?? "" } : slot,
                        ),
                      })
                    }
                    label={`Upload image ${index + 1}`}
                    compact
                  />
                  <Input
                    value={image.alt}
                    onChange={(event) =>
                      updateTweet(activeTweet.id, {
                        images: activeTweet.images.map((slot, i) =>
                          i === index ? { ...slot, alt: event.target.value } : slot,
                        ),
                      })
                    }
                    placeholder="Alt text (shows ALT badge)"
                    aria-label={`Alt text for image ${index + 1}`}
                  />
                </div>
              ))}
              {activeTweet.images.length < 4 ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() =>
                    updateTweet(activeTweet.id, {
                      images: [...activeTweet.images, { src: "", alt: "" }],
                    })
                  }
                >
                  <Plus aria-hidden="true" />
                  Add image ({activeTweet.images.length}/4)
                </Button>
              ) : null}
            </div>
          ) : null}

          {activeTweet.attachmentType === "poll" ? (
            <div className="space-y-3">
              {activeTweet.pollOptions.map((option, index) => (
                <div key={index} className="flex items-start gap-2">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Input
                      value={option.label}
                      onChange={(event) =>
                        updateTweet(activeTweet.id, {
                          pollOptions: activeTweet.pollOptions.map((slot, i) =>
                            i === index ? { ...slot, label: event.target.value } : slot,
                          ),
                        })
                      }
                      placeholder={`Option ${index + 1}`}
                      aria-label={`Poll option ${index + 1} label`}
                    />
                    <Input
                      type="number"
                      min={0}
                      value={option.votes}
                      onChange={(event) =>
                        updateTweet(activeTweet.id, {
                          pollOptions: activeTweet.pollOptions.map((slot, i) =>
                            i === index
                              ? { ...slot, votes: parseCount(event.target.value) }
                              : slot,
                          ),
                        })
                      }
                      aria-label={`Poll option ${index + 1} votes`}
                    />
                  </div>
                  {activeTweet.pollOptions.length > 2 ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 shrink-0"
                      aria-label={`Remove poll option ${index + 1}`}
                      onClick={() =>
                        updateTweet(activeTweet.id, {
                          pollOptions: activeTweet.pollOptions.filter((_, i) => i !== index),
                        })
                      }
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  ) : null}
                </div>
              ))}
              {activeTweet.pollOptions.length < 4 ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() =>
                    updateTweet(activeTweet.id, {
                      pollOptions: [
                        ...activeTweet.pollOptions,
                        { label: "", votes: 0 },
                      ],
                    })
                  }
                >
                  <Plus aria-hidden="true" />
                  Add poll option ({activeTweet.pollOptions.length}/4)
                </Button>
              ) : null}
              <Field label="Time remaining" htmlFor="x-poll-time">
                <Input
                  id="x-poll-time"
                  value={activeTweet.pollTimeLeft}
                  onChange={(event) =>
                    updateTweet(activeTweet.id, { pollTimeLeft: event.target.value })
                  }
                  placeholder="23 hours left"
                />
              </Field>
              <SwitchRow
                label="Poll ended (show final results)"
                checked={activeTweet.pollEnded}
                onCheckedChange={(checked) =>
                  updateTweet(activeTweet.id, { pollEnded: checked })
                }
              />
            </div>
          ) : null}

          {activeTweet.attachmentType === "quote" ? (
            <div className="space-y-3">
              <Field label="Quoted author name" htmlFor="x-quote-name">
                <Input
                  id="x-quote-name"
                  value={activeTweet.quoteName}
                  onChange={(event) =>
                    updateTweet(activeTweet.id, { quoteName: event.target.value })
                  }
                />
              </Field>
              <Field label="Quoted handle" htmlFor="x-quote-handle">
                <Input
                  id="x-quote-handle"
                  value={activeTweet.quoteHandle}
                  onChange={(event) =>
                    updateTweet(activeTweet.id, { quoteHandle: event.target.value })
                  }
                  placeholder="@mayabuilds"
                />
              </Field>
              <Field label="Quoted avatar">
                <ImageDropzone
                  value={activeTweet.quoteAvatar || null}
                  onChange={(dataUrl) =>
                    updateTweet(activeTweet.id, { quoteAvatar: dataUrl ?? "" })
                  }
                  label="Add quoted avatar"
                  compact
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Quoted verified" htmlFor="x-quote-verified">
                  <Select
                    id="x-quote-verified"
                    value={activeTweet.quoteVerified}
                    onChange={(event) =>
                      updateTweet(activeTweet.id, {
                        quoteVerified: event.target.value as VerifiedKind,
                      })
                    }
                  >
                    {VERIFIED_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Quoted timestamp" htmlFor="x-quote-time">
                  <Input
                    id="x-quote-time"
                    value={activeTweet.quoteTimestamp}
                    onChange={(event) =>
                      updateTweet(activeTweet.id, { quoteTimestamp: event.target.value })
                    }
                  />
                </Field>
              </div>
              <Field label="Quoted text" htmlFor="x-quote-text">
                <Textarea
                  id="x-quote-text"
                  value={activeTweet.quoteText}
                  onChange={(event) =>
                    updateTweet(activeTweet.id, { quoteText: event.target.value })
                  }
                  rows={3}
                />
              </Field>
            </div>
          ) : null}

          {activeTweet.attachmentType === "link-card" ? (
            <div className="space-y-3">
              <Field label="Card type" htmlFor="x-link-kind">
                <Select
                  id="x-link-kind"
                  value={activeTweet.linkCardKind}
                  onChange={(event) =>
                    updateTweet(activeTweet.id, {
                      linkCardKind: event.target.value as LinkCardKind,
                    })
                  }
                >
                  <option value="summary_large_image">Summary large image</option>
                  <option value="summary">Summary (thumbnail)</option>
                </Select>
              </Field>
              <Field label="Card image">
                <ImageDropzone
                  value={activeTweet.linkImage || null}
                  onChange={(dataUrl) =>
                    updateTweet(activeTweet.id, { linkImage: dataUrl ?? "" })
                  }
                  label="Add card image"
                  compact
                />
              </Field>
              <Field label="Domain" htmlFor="x-link-domain">
                <Input
                  id="x-link-domain"
                  value={activeTweet.linkDomain}
                  onChange={(event) =>
                    updateTweet(activeTweet.id, { linkDomain: event.target.value })
                  }
                  placeholder="example.com"
                />
              </Field>
              <Field label="Title" htmlFor="x-link-title">
                <Input
                  id="x-link-title"
                  value={activeTweet.linkTitle}
                  onChange={(event) =>
                    updateTweet(activeTweet.id, { linkTitle: event.target.value })
                  }
                />
              </Field>
              <Field label="Description" htmlFor="x-link-desc">
                <Textarea
                  id="x-link-desc"
                  value={activeTweet.linkDescription}
                  onChange={(event) =>
                    updateTweet(activeTweet.id, { linkDescription: event.target.value })
                  }
                  rows={2}
                />
              </Field>
            </div>
          ) : null}
        </Section>
      ) : null}

      <Section title="Engagement">
        <SwitchRow
          label="Show engagement metrics"
          checked={state.showEngagement}
          onCheckedChange={(checked) => updateField("showEngagement", checked)}
        />
        {(
          [
            ["replies", "Replies"],
            ["reposts", "Reposts"],
            ["likes", "Likes"],
            ["bookmarks", "Bookmarks"],
            ["views", "Views"],
          ] as [keyof EngagementState, string][]
        ).map(([key, label]) => (
          <Field key={key} label={label} htmlFor={`x-eng-${key}`}>
            <Input
              id={`x-eng-${key}`}
              type="number"
              min={0}
              value={state.engagement[key]}
              disabled={!state.showEngagement}
              onChange={(event) =>
                setState((prev) => ({
                  ...prev,
                  engagement: { ...prev.engagement, [key]: parseCount(event.target.value) },
                }))
              }
            />
          </Field>
        ))}
      </Section>
    </>
  );

  const preview = (
    <div
      ref={previewRef}
      className="w-[598px] max-w-full overflow-hidden rounded-2xl border shadow-sm"
      style={{
        backgroundColor: tokens.bg,
        borderColor: tokens.border,
        fontFamily: X_FONT,
      }}
    >
      {state.tweets.map((tweet, index) => (
        <TweetPreview
          key={tweet.id}
          state={state}
          tweet={tweet}
          index={index}
          isLast={index === state.tweets.length - 1}
        />
      ))}
    </div>
  );

  return (
    <PreviewWorkspace
      title="X (Tweet) Post Previewer"
      description="Preview a single post or a full thread with polls, quote tweets, link cards, and image grids — switch between light, dim, and lights-out themes."
      badge={state.tweets.length > 1 ? `Thread · ${state.tweets.length} posts` : "Single post"}
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="x-post-preview.png"
      onShare={buildShareLink}
      onReset={reset}
      onApplyBrand={applyBrand}
      toolbarExtra={themeSwitcher}
    />
  );
}
