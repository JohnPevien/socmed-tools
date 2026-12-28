import { useMemo, useRef, useState, type ReactNode } from "react";
import {
  AlignJustify,
  ArrowBigDown,
  ArrowBigUp,
  Award,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Eye,
  FileText,
  LayoutGrid,
  Link2,
  List,
  MessageSquare,
  Minus,
  Moon,
  Pin,
  Plus,
  Share2,
  Sun,
} from "lucide-react";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { ImageDropzone } from "@/components/shared/ImageDropzone";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import { platformSpecs } from "@/data/platform-specs";
import { cn } from "@/lib/utils";
import {
  parseMarkdownBlocks,
  type InlineToken,
  type MarkdownBlock,
} from "./markdown";
import {
  FLAIR_PRESETS,
  formatRedditScore,
  getFlairPreset,
  getLinkDomain,
  normalizeRedditUser,
  normalizeSubreddit,
} from "./helpers";

type ViewMode = "card" | "classic" | "compact";
type ThemeMode = "light" | "dark";
type PostType = "text" | "image" | "link";

interface RedditPostState extends Record<string, unknown> {
  subreddit: string;
  author: string;
  authorAvatarDataUrl: string;
  timestamp: string;
  title: string;
  body: string;
  flairText: string;
  flairPreset: string;
  flairDarkText: boolean;
  postType: PostType;
  imageDataUrl: string;
  linkUrl: string;
  score: number;
  commentsCount: number;
  awardsCount: number;
  userVote: number;
  isOC: boolean;
  isSpoiler: boolean;
  isNSFW: boolean;
  isPinned: boolean;
  subredditIconColor: string;
  subredditIconDataUrl: string;
  viewMode: ViewMode;
  theme: ThemeMode;
  expanded: boolean;
}

const DEFAULT_BODY = [
  "## What changed",
  "",
  "I rebuilt the **settings panel** with *zero* new dependencies and ~~one regrettable regex~~ a small parser instead.",
  "",
  "- Safe Markdown rendering as React nodes",
  "- `npm test` covers the parser and helpers",
  "",
  "> Ship the previewer, not the prototype.",
  "",
  "Docs: [example.com](https://example.com)",
].join("\n");

const DEFAULT_STATE: RedditPostState = {
  subreddit: "webdev",
  author: "frontenddev",
  authorAvatarDataUrl: "",
  timestamp: "3 hr. ago",
  title: "Showcase: I built a tiny Markdown-driven post previewer",
  body: DEFAULT_BODY,
  flairText: "Showcase",
  flairPreset: "blue",
  flairDarkText: false,
  postType: "text",
  imageDataUrl: "",
  linkUrl: "https://example.com/blog/markdown-previewer",
  score: 1400,
  commentsCount: 128,
  awardsCount: 3,
  userVote: 0,
  isOC: true,
  isSpoiler: false,
  isNSFW: false,
  isPinned: false,
  subredditIconColor: "#ff4500",
  subredditIconDataUrl: "",
  viewMode: "card",
  theme: "light",
  expanded: true,
};

const TITLE_MAX = platformSpecs.reddit.title.maxCharacters;

const SUBREDDIT_ICON_COLORS = ["#ff4500", "#0079d3", "#46d160", "#7193ff", "#ffb000", "#1a1a1b"];

interface ThemeTokens {
  page: string;
  card: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
  link: string;
  votePill: string;
}

const THEMES: Record<ThemeMode, ThemeTokens> = {
  light: {
    page: "#dae0e6",
    card: "#ffffff",
    surface: "#f6f7f8",
    text: "#1a1a1b",
    muted: "#7c7c7c",
    border: "#e5e7ea",
    link: "#0079d3",
    votePill: "#f6f7f8",
  },
  dark: {
    page: "#0e1113",
    card: "#1a1a1b",
    surface: "#272729",
    text: "#d7dadc",
    muted: "#818384",
    border: "#343536",
    link: "#4fbcff",
    votePill: "#272729",
  },
};

function renderInlineTokens(tokens: InlineToken[], theme: ThemeTokens, keyPrefix: string): ReactNode {
  return tokens.map((token, index) => {
    const key = `${keyPrefix}-${index}`;
    switch (token.type) {
      case "text":
        return <span key={key}>{token.text}</span>;
      case "bold":
        return <strong key={key}>{renderInlineTokens(token.children, theme, key)}</strong>;
      case "italic":
        return <em key={key}>{renderInlineTokens(token.children, theme, key)}</em>;
      case "strikethrough":
        return <s key={key}>{renderInlineTokens(token.children, theme, key)}</s>;
      case "code":
        return (
          <code
            key={key}
            className="rounded px-1 py-0.5 font-mono text-[0.85em]"
            style={{ backgroundColor: theme.surface }}
          >
            {token.text}
          </code>
        );
      case "link":
        if (token.href === null) {
          return <span key={key}>{renderInlineTokens(token.children, theme, key)}</span>;
        }
        return (
          <a
            key={key}
            href={token.href}
            target="_blank"
            rel="noreferrer noopener"
            style={{ color: theme.link }}
            className="hover:underline"
          >
            {renderInlineTokens(token.children, theme, key)}
          </a>
        );
    }
  });
}

function MarkdownBody({ body, theme }: { body: string; theme: ThemeTokens }) {
  const blocks = useMemo(() => parseMarkdownBlocks(body), [body]);
  if (blocks.length === 0) {
    return (
      <p className="text-sm italic" style={{ color: theme.muted }}>
        Nothing to preview yet — write some Markdown.
      </p>
    );
  }
  return (
    <div className="space-y-3 text-sm leading-relaxed" style={{ color: theme.text }}>
      {blocks.map((block, index) => (
        <MarkdownBlockView key={index} block={block} theme={theme} />
      ))}
    </div>
  );
}

function MarkdownBlockView({ block, theme }: { block: MarkdownBlock; theme: ThemeTokens }) {
  const prefix = `${block.type}`;
  switch (block.type) {
    case "heading":
      if (block.level === 1) {
        return <h3 className="text-lg font-bold">{renderInlineTokens(block.tokens, theme, prefix)}</h3>;
      }
      if (block.level === 2) {
        return <h4 className="text-base font-bold">{renderInlineTokens(block.tokens, theme, prefix)}</h4>;
      }
      return <h5 className="text-sm font-bold">{renderInlineTokens(block.tokens, theme, prefix)}</h5>;
    case "paragraph":
      return <p>{renderInlineTokens(block.tokens, theme, prefix)}</p>;
    case "codeBlock":
      return (
        <pre
          className="overflow-x-auto rounded-md p-3 font-mono text-xs leading-relaxed"
          style={{ backgroundColor: theme.surface, color: theme.text }}
        >
          <code>{block.text}</code>
        </pre>
      );
    case "blockquote":
      return (
        <blockquote
          className="border-l-4 pl-3 italic"
          style={{ borderColor: theme.border, color: theme.muted }}
        >
          <p>{renderInlineTokens(block.tokens, theme, prefix)}</p>
        </blockquote>
      );
    case "unorderedList":
      return (
        <ul className="list-disc space-y-1 pl-5">
          {block.items.map((item, itemIndex) => (
            <li key={itemIndex}>{renderInlineTokens(item, theme, `${prefix}-${itemIndex}`)}</li>
          ))}
        </ul>
      );
    case "orderedList":
      return (
        <ol className="list-decimal space-y-1 pl-5">
          {block.items.map((item, itemIndex) => (
            <li key={itemIndex}>{renderInlineTokens(item, theme, `${prefix}-${itemIndex}`)}</li>
          ))}
        </ol>
      );
  }
}

function SubredditIcon({
  state,
  sizeClass,
}: {
  state: RedditPostState;
  sizeClass: string;
}) {
  if (state.subredditIconDataUrl) {
    return (
      <img
        src={state.subredditIconDataUrl}
        alt=""
        className={cn("shrink-0 rounded-full object-cover", sizeClass)}
      />
    );
  }
  const letter = (normalizeSubreddit(state.subreddit).charAt(0) || "r").toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={cn("flex shrink-0 items-center justify-center rounded-full font-bold text-white", sizeClass)}
      style={{ backgroundColor: state.subredditIconColor }}
    >
      {letter}
    </span>
  );
}

function FlairPill({ state, small = false }: { state: RedditPostState; small?: boolean }) {
  const flairText = state.flairText.trim();
  if (!flairText) return null;
  const preset = getFlairPreset(state.flairPreset);
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center whitespace-nowrap rounded-full font-medium",
        small ? "px-1.5 py-px text-[10px] leading-4" : "px-2 py-0.5 text-xs",
      )}
      style={{
        backgroundColor: preset.background,
        color: state.flairDarkText ? "#1a1a1b" : "#ffffff",
      }}
    >
      {flairText}
    </span>
  );
}

function StatusTags({ state, small = false }: { state: RedditPostState; small?: boolean }) {
  const textSize = small ? "text-[10px]" : "text-xs";
  return (
    <>
      {state.isPinned ? (
        <span
          className={cn("inline-flex shrink-0 items-center gap-1 font-semibold text-[#46d160]", textSize)}
        >
          <Pin aria-hidden="true" className={small ? "size-3" : "size-3.5"} />
          Pinned
        </span>
      ) : null}
      {state.isOC ? (
        <span
          className={cn(
            "inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-1.5 py-px font-semibold text-white",
            textSize,
          )}
          style={{ backgroundColor: "#0079d3" }}
        >
          OC
        </span>
      ) : null}
      {state.isSpoiler ? (
        <span
          className={cn(
            "inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-1.5 py-px font-semibold",
            textSize,
          )}
          style={{ color: "#1a1a1b", backgroundColor: "#edeff1", borderColor: "#d3d6da" }}
        >
          Spoiler
        </span>
      ) : null}
      {state.isNSFW ? (
        <span
          className={cn(
            "inline-flex shrink-0 items-center whitespace-nowrap gap-1",
            textSize,
          )}
        >
          <span
            className="rounded px-1 py-px font-bold text-white"
            style={{ backgroundColor: "#d93900" }}
          >
            18+
          </span>
          <span className="font-semibold" style={{ color: "#d93900" }}>
            NSFW
          </span>
        </span>
      ) : null}
    </>
  );
}

interface PreviewActions {
  onVote: (direction: 1 | -1) => void;
  onToggleExpanded: () => void;
  onRevealMedia: () => void;
}

function VotePill({
  state,
  theme,
  onVote,
  compact = false,
}: {
  state: RedditPostState;
  theme: ThemeTokens;
  onVote: (direction: 1 | -1) => void;
  compact?: boolean;
}) {
  const displayScore = state.score + state.userVote;
  const upActive = state.userVote === 1;
  const downActive = state.userVote === -1;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full",
        compact ? "gap-0.5 px-1 py-0.5" : "gap-1 px-2 py-1",
      )}
      style={{ backgroundColor: theme.votePill, color: theme.text }}
    >
      <button
        type="button"
        aria-label="Upvote"
        aria-pressed={upActive}
        onClick={() => onVote(1)}
        className="inline-flex items-center justify-center rounded-full p-0.5 hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0079d3]"
        style={upActive ? { color: "#ff4500" } : undefined}
      >
        <ArrowBigUp aria-hidden="true" className={compact ? "size-4" : "size-5"} />
      </button>
      <span className={cn("font-bold tabular-nums", compact ? "text-xs" : "text-sm")}>
        {formatRedditScore(displayScore)}
      </span>
      <button
        type="button"
        aria-label="Downvote"
        aria-pressed={downActive}
        onClick={() => onVote(-1)}
        className="inline-flex items-center justify-center rounded-full p-0.5 hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0079d3]"
        style={downActive ? { color: "#7193ff" } : undefined}
      >
        <ArrowBigDown aria-hidden="true" className={compact ? "size-4" : "size-5"} />
      </button>
    </span>
  );
}

function ActionBar({
  state,
  theme,
  showAward = true,
}: {
  state: RedditPostState;
  theme: ThemeTokens;
  showAward?: boolean;
}) {
  const chipClass =
    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold hover:bg-black/10 transition-colors";
  return (
    <div className="flex flex-wrap items-center gap-1" style={{ color: theme.muted }}>
      <span className={chipClass}>
        <MessageSquare aria-hidden="true" className="size-4" />
        {formatRedditScore(state.commentsCount)} comments
      </span>
      <span className={chipClass}>
        <Share2 aria-hidden="true" className="size-4" />
        Share
      </span>
      {showAward && state.awardsCount > 0 ? (
        <span className={chipClass}>
          <Award aria-hidden="true" className="size-4" />
          {state.awardsCount}
        </span>
      ) : null}
      <span className={chipClass}>
        <Bookmark aria-hidden="true" className="size-4" />
        Save
      </span>
    </div>
  );
}

function needsBlur(state: RedditPostState): boolean {
  return state.isSpoiler || state.isNSFW;
}

function MediaBlock({
  state,
  theme,
  expanded,
  revealed,
  actions,
}: {
  state: RedditPostState;
  theme: ThemeTokens;
  expanded: boolean;
  revealed: boolean;
  actions: PreviewActions;
}) {
  const blurred = needsBlur(state) && !revealed;
  const url = state.linkUrl.trim();
  const domain = getLinkDomain(url);
  const isImageUrl = /\.(png|jpe?g|gif|webp|avif)(\?.*)?$/i.test(url);

  if (state.postType === "image") {
    if (!state.imageDataUrl) {
      return (
        <div
          className="flex items-center gap-2 rounded-lg border border-dashed px-3 py-4 text-sm"
          style={{ borderColor: theme.border, color: theme.muted }}
        >
          <FileText aria-hidden="true" className="size-4 shrink-0" />
          No image uploaded yet — add one in the controls.
        </div>
      );
    }
    return (
      <div className="relative overflow-hidden rounded-lg" style={{ borderColor: theme.border }}>
        <img
          src={state.imageDataUrl}
          alt=""
          className={cn(
            "w-full object-cover",
            expanded ? "max-h-[480px]" : "max-h-72",
            blurred && "blur-xl saturate-150 scale-105",
          )}
        />
        {blurred ? (
          <button
            type="button"
            onClick={actions.onRevealMedia}
            className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
            style={{ backgroundColor: "rgb(0 0 0 / 0.35)" }}
          >
            <Eye aria-hidden="true" className="size-6" />
            <span className="text-sm font-bold">
              {state.isNSFW ? "NSFW" : "Spoiler"} — click to reveal
            </span>
          </button>
        ) : null}
      </div>
    );
  }

  if (state.postType === "link") {
    return (
      <div
        className="flex items-center gap-3 rounded-lg border p-3"
        style={{ backgroundColor: theme.surface, borderColor: theme.border }}
      >
        <span
          className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md"
          style={{ backgroundColor: theme.card }}
        >
          {isImageUrl ? (
            <img src={url} alt="" className={cn("h-full w-full object-cover", blurred && "blur-md")} />
          ) : (
            <Link2 aria-hidden="true" className="size-6" style={{ color: theme.muted }} />
          )}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold" style={{ color: theme.text }}>
            {url || "No link URL yet"}
          </span>
          {domain ? (
            <span
              className="mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
              style={{ backgroundColor: theme.card, color: theme.muted }}
            >
              <Link2 aria-hidden="true" className="size-3" />
              {domain}
            </span>
          ) : url ? (
            <span className="mt-1 block text-xs" style={{ color: "#d93900" }}>
              That URL could not be read as a link.
            </span>
          ) : null}
        </span>
      </div>
    );
  }

  return null;
}

function CardPreview({
  state,
  theme,
  revealed,
  actions,
}: {
  state: RedditPostState;
  theme: ThemeTokens;
  revealed: boolean;
  actions: PreviewActions;
}) {
  const subreddit = normalizeSubreddit(state.subreddit) || "reddit";
  const author = normalizeRedditUser(state.author) || "username";
  return (
    <article
      className="w-[640px] max-w-full overflow-hidden rounded-lg border shadow-sm"
      style={{ backgroundColor: theme.card, borderColor: theme.border, color: theme.text }}
    >
      <div className="px-4 pt-3">
        <div className="flex items-center gap-2">
          <SubredditIcon state={state} sizeClass="size-8 text-sm" />
          <span className="text-xs font-bold hover:underline">r/{subreddit}</span>
          <span className="text-xs" style={{ color: theme.muted }}>
            • Posted by
          </span>
          <span className="inline-flex items-center gap-1 text-xs" style={{ color: theme.muted }}>
            {state.authorAvatarDataUrl ? (
              <img src={state.authorAvatarDataUrl} alt="" className="size-4 rounded-full object-cover" />
            ) : (
              <span
                aria-hidden="true"
                className="flex size-4 items-center justify-center rounded-full text-[9px] font-bold text-white"
                style={{ backgroundColor: "#0079d3" }}
              >
                {(author.charAt(0) || "u").toUpperCase()}
              </span>
            )}
            u/{author}
            {state.timestamp.trim() ? <span>• {state.timestamp.trim()}</span> : null}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-start gap-x-2 gap-y-1">
          <h2 className="text-lg font-semibold leading-snug">{state.title || "Untitled post"}</h2>
          <FlairPill state={state} />
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <StatusTags state={state} />
        </div>
      </div>

      <div className="px-4 py-3">
        {state.expanded ? (
          <div className="space-y-3">
            {state.body.trim() || state.postType !== "text" ? (
              <MarkdownBody body={state.body} theme={theme} />
            ) : null}
            <MediaBlock state={state} theme={theme} expanded revealed={revealed} actions={actions} />
          </div>
        ) : (
          <div className="space-y-3">
            {state.body.trim() ? (
              <p className="line-clamp-3 text-sm leading-relaxed" style={{ color: theme.muted }}>
                {state.body.replace(/[#>*`~-]/g, "").trim()}
              </p>
            ) : null}
            <MediaBlock state={state} theme={theme} expanded={false} revealed={revealed} actions={actions} />
          </div>
        )}
      </div>

      <div
        className="flex flex-wrap items-center gap-2 px-3 py-2"
        style={{ borderTop: `1px solid ${theme.border}` }}
      >
        <VotePill state={state} theme={theme} onVote={actions.onVote} />
        <ActionBar state={state} theme={theme} />
      </div>
    </article>
  );
}

function ClassicPreview({
  state,
  theme,
  revealed,
  actions,
}: {
  state: RedditPostState;
  theme: ThemeTokens;
  revealed: boolean;
  actions: PreviewActions;
}) {
  const subreddit = normalizeSubreddit(state.subreddit) || "reddit";
  const author = normalizeRedditUser(state.author) || "username";
  const thumbUrl = state.postType === "image" ? state.imageDataUrl : "";
  return (
    <article
      className="w-[640px] max-w-full rounded-md border px-3 py-2 shadow-sm"
      style={{ backgroundColor: theme.card, borderColor: theme.border, color: theme.text }}
    >
      <div className="flex items-start gap-3">
        <span
          className="flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded border"
          style={{ backgroundColor: theme.surface, borderColor: theme.border }}
        >
          {thumbUrl ? (
            <img src={thumbUrl} alt="" className={cn("h-full w-full object-cover", needsBlur(state) && !revealed && "blur-md")} />
          ) : state.postType === "link" ? (
            <Link2 aria-hidden="true" className="size-6" style={{ color: theme.muted }} />
          ) : (
            <FileText aria-hidden="true" className="size-6" style={{ color: theme.muted }} />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start gap-x-2 gap-y-1">
            <button
              type="button"
              onClick={actions.onToggleExpanded}
              aria-expanded={state.expanded}
              aria-label={state.expanded ? "Collapse preview" : "Expand preview"}
              className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded border text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0079d3]"
              style={{ borderColor: theme.border, backgroundColor: theme.surface, color: theme.text }}
            >
              {state.expanded ? <Minus aria-hidden="true" className="size-3" /> : <Plus aria-hidden="true" className="size-3" />}
            </button>
            <h2 className="text-base font-semibold leading-snug">{state.title || "Untitled post"}</h2>
            <FlairPill state={state} />
            <StatusTags state={state} />
          </div>
          <p className="mt-0.5 text-xs" style={{ color: theme.muted }}>
            Posted by <span style={{ color: theme.link }}>u/{author}</span>
            {state.timestamp.trim() ? ` ${state.timestamp.trim()}` : ""} to{" "}
            <span className="font-bold" style={{ color: theme.text }}>
              r/{subreddit}
            </span>
          </p>

          {state.expanded ? (
            <div className="mt-2 space-y-3">
              {state.body.trim() ? <MarkdownBody body={state.body} theme={theme} /> : null}
              <MediaBlock state={state} theme={theme} expanded revealed={revealed} actions={actions} />
            </div>
          ) : state.body.trim() ? (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed" style={{ color: theme.muted }}>
              {state.body.replace(/[#>*`~-]/g, "").trim()}
            </p>
          ) : null}

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold" style={{ color: theme.muted }}>
            <VotePill state={state} theme={theme} onVote={actions.onVote} compact />
            <span className="inline-flex items-center gap-1">
              <MessageSquare aria-hidden="true" className="size-3.5" />
              {formatRedditScore(state.commentsCount)} comments
            </span>
            <span className="inline-flex items-center gap-1">
              <Share2 aria-hidden="true" className="size-3.5" /> share
            </span>
            {state.awardsCount > 0 ? (
              <span className="inline-flex items-center gap-1">
                <Award aria-hidden="true" className="size-3.5" /> {state.awardsCount}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}

function CompactPreview({
  state,
  theme,
  revealed,
  actions,
}: {
  state: RedditPostState;
  theme: ThemeTokens;
  revealed: boolean;
  actions: PreviewActions;
}) {
  const subreddit = normalizeSubreddit(state.subreddit) || "reddit";
  const author = normalizeRedditUser(state.author) || "username";
  const thumbUrl = state.postType === "image" ? state.imageDataUrl : "";
  return (
    <article
      className="flex w-[720px] max-w-full items-center gap-2 rounded-md border px-2 py-1.5 shadow-sm"
      style={{ backgroundColor: theme.card, borderColor: theme.border, color: theme.text }}
      title={`r/${subreddit} posted by u/${author}`}
    >
      <VotePill state={state} theme={theme} onVote={actions.onVote} compact />
      <span
        className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded"
        style={{ backgroundColor: theme.surface }}
      >
        {thumbUrl ? (
          <img src={thumbUrl} alt="" className={cn("h-full w-full object-cover", needsBlur(state) && !revealed && "blur-sm")} />
        ) : state.postType === "link" ? (
          <Link2 aria-hidden="true" className="size-4" style={{ color: theme.muted }} />
        ) : null}
      </span>
      <span className="min-w-0 flex-1 truncate text-sm">
        <span className="font-semibold">{state.title || "Untitled post"}</span>{" "}
        <FlairPill state={state} small /> <StatusTags state={state} small />
      </span>
      <span className="hidden shrink-0 truncate text-xs sm:inline" style={{ color: theme.muted }}>
        r/{subreddit} • u/{author}
        {state.timestamp.trim() ? ` • ${state.timestamp.trim()}` : ""}
      </span>
      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold" style={{ color: theme.muted }}>
        <MessageSquare aria-hidden="true" className="size-3.5" />
        {formatRedditScore(state.commentsCount)}
      </span>
    </article>
  );
}
const VIEW_MODES: { id: ViewMode; label: string; Icon: typeof LayoutGrid }[] = [
  { id: "card", label: "Card", Icon: LayoutGrid },
  { id: "classic", label: "Classic", Icon: List },
  { id: "compact", label: "Compact", Icon: AlignJustify },
];

function segmentedClass(active: boolean): string {
  return cn(
    "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40",
    active
      ? "bg-background text-foreground shadow-sm"
      : "text-muted-foreground hover:text-foreground",
  );
}

function parseCount(value: string): number {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

export default function RedditPostPreviewer() {
  const { state, updateField, reset, buildShareLink } = useToolState(
    "reddit-post-previewer",
    DEFAULT_STATE,
  );
  const { profile } = useBrandProfile();
  const previewRef = useRef<HTMLElement | null>(null);
  const [mediaRevealed, setMediaRevealed] = useState(false);
  const theme = THEMES[state.theme];
  const titleLength = state.title.length;
  const linkDomain = getLinkDomain(state.linkUrl);

  const actions: PreviewActions = {
    onVote: (direction) => {
      updateField("userVote", state.userVote === direction ? 0 : direction);
    },
    onToggleExpanded: () => updateField("expanded", !state.expanded),
    onRevealMedia: () => setMediaRevealed(true),
  };

  const handleApplyBrand = () => {
    const brandUser = normalizeRedditUser(profile.handle);
    if (brandUser) updateField("author", brandUser);
    if (profile.avatarDataUrl) updateField("authorAvatarDataUrl", profile.avatarDataUrl);
  };

  const handleReset = () => {
    reset();
    setMediaRevealed(false);
  };

  const setBlurTag = (
    field: "isOC" | "isSpoiler" | "isNSFW" | "isPinned",
    value: boolean,
  ) => {
    updateField(field, value);
    if (field === "isSpoiler" || field === "isNSFW") setMediaRevealed(false);
  };

  const selectFlairPreset = (presetId: string) => {
    const preset = getFlairPreset(presetId);
    updateField("flairPreset", preset.id);
    updateField("flairDarkText", preset.darkTextRecommended);
  };

  const toolbarExtra = (
    <>
      <div
        role="group"
        aria-label="View mode"
        className="inline-flex items-center gap-0.5 rounded-lg border bg-muted p-0.5"
      >
        {VIEW_MODES.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={state.viewMode === id}
            onClick={() => updateField("viewMode", id)}
            className={segmentedClass(state.viewMode === id)}
          >
            <Icon aria-hidden="true" className="size-3.5" />
            {label}
          </button>
        ))}
      </div>
      <div
        role="group"
        aria-label="Feed state"
        className="inline-flex items-center gap-0.5 rounded-lg border bg-muted p-0.5"
      >
        <button
          type="button"
          aria-pressed={!state.expanded}
          disabled={state.viewMode === "compact"}
          onClick={() => updateField("expanded", false)}
          className={segmentedClass(!state.expanded)}
        >
          <ChevronDown aria-hidden="true" className="size-3.5" />
          Feed collapsed
        </button>
        <button
          type="button"
          aria-pressed={state.expanded}
          disabled={state.viewMode === "compact"}
          onClick={() => updateField("expanded", true)}
          className={segmentedClass(state.expanded)}
        >
          <ChevronUp aria-hidden="true" className="size-3.5" />
          Expanded
        </button>
      </div>
      <div
        role="group"
        aria-label="Theme"
        className="inline-flex items-center gap-0.5 rounded-lg border bg-muted p-0.5"
      >
        <button
          type="button"
          aria-pressed={state.theme === "light"}
          onClick={() => updateField("theme", "light")}
          className={segmentedClass(state.theme === "light")}
        >
          <Sun aria-hidden="true" className="size-3.5" />
          Light
        </button>
        <button
          type="button"
          aria-pressed={state.theme === "dark"}
          onClick={() => updateField("theme", "dark")}
          className={segmentedClass(state.theme === "dark")}
        >
          <Moon aria-hidden="true" className="size-3.5" />
          Dark
        </button>
      </div>
    </>
  );

  const controls = (
    <>
      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Post</h2>
        <div className="space-y-1.5">
          <Label htmlFor="reddit-subreddit">Subreddit</Label>
          <div className="flex items-center gap-2">
            <SubredditIcon state={state} sizeClass="size-8 text-sm" />
            <Input
              id="reddit-subreddit"
              value={state.subreddit}
              onChange={(event) => updateField("subreddit", event.target.value)}
              placeholder="webdev"
              aria-describedby="reddit-subreddit-hint"
            />
          </div>
          <p id="reddit-subreddit-hint" className="text-xs text-muted-foreground">
            Shown as r/{normalizeSubreddit(state.subreddit) || "…"} — prefixes like r/ are stripped.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="reddit-author">Author</Label>
            <Input
              id="reddit-author"
              value={state.author}
              onChange={(event) => updateField("author", event.target.value)}
              placeholder="username"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reddit-timestamp">Timestamp</Label>
            <Input
              id="reddit-timestamp"
              value={state.timestamp}
              onChange={(event) => updateField("timestamp", event.target.value)}
              placeholder="3 hr. ago"
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {profile.handle
            ? `Brand author: u/${normalizeRedditUser(profile.handle)} — use Apply Brand to copy it.`
            : "Tip: set a brand handle, then Apply Brand copies it here."}
        </p>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="reddit-title">Title</Label>
            <span
              className={cn(
                "text-xs tabular-nums",
                titleLength >= TITLE_MAX ? "font-semibold text-destructive" : "text-muted-foreground",
              )}
            >
              {titleLength}/{TITLE_MAX}
            </span>
          </div>
          <Textarea
            id="reddit-title"
            rows={2}
            value={state.title}
            maxLength={TITLE_MAX}
            onChange={(event) => updateField("title", event.target.value)}
            placeholder="Post title"
          />
        </div>
      </section>

      <section className="space-y-3 border-t pt-4">
        <h2 className="text-sm font-semibold">Flair &amp; status</h2>
        <div className="space-y-1.5">
          <Label htmlFor="reddit-flair">Flair text</Label>
          <Input
            id="reddit-flair"
            value={state.flairText}
            onChange={(event) => updateField("flairText", event.target.value)}
            placeholder="Showcase"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Flair color</Label>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Flair color">
            {FLAIR_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                aria-pressed={state.flairPreset === preset.id}
                title={preset.label}
                onClick={() => selectFlairPreset(preset.id)}
                className={cn(
                  "size-7 rounded-full border transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  state.flairPreset === preset.id && "ring-2 ring-ring ring-offset-2",
                )}
                style={{ backgroundColor: preset.background }}
              >
                <span className="sr-only">{preset.label}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="reddit-flair-dark">Dark flair text</Label>
          <Switch
            id="reddit-flair-dark"
            checked={state.flairDarkText}
            onCheckedChange={(checked) => updateField("flairDarkText", checked)}
          />
        </div>
        {(
          [
            ["isOC", "OC — original content"],
            ["isSpoiler", "Spoiler (blurs media)"],
            ["isNSFW", "NSFW — 18+ badge (blurs media)"],
            ["isPinned", "Pinned"],
          ] as const
        ).map(([field, label]) => (
          <div key={field} className="flex items-center justify-between">
            <Label htmlFor={`reddit-${field}`}>{label}</Label>
            <Switch
              id={`reddit-${field}`}
              checked={state[field]}
              onCheckedChange={(checked) => setBlurTag(field, checked)}
            />
          </div>
        ))}
      </section>

      <section className="space-y-3 border-t pt-4">
        <h2 className="text-sm font-semibold">Body (Markdown)</h2>
        <Textarea
          id="reddit-body"
          aria-label="Post body (Markdown)"
          rows={9}
          value={state.body}
          onChange={(event) => updateField("body", event.target.value)}
          placeholder={"# Heading\n\nWrite **Markdown** here…"}
          className="font-mono text-xs leading-relaxed"
        />
        <p className="text-xs text-muted-foreground">
          Supports # headings, **bold**, *italic*, ~~strike~~, `code`, ``` fences, &gt; quotes,
          lists, and safe https links. Unsafe URLs such as javascript: render as plain text.
        </p>
      </section>

      <section className="space-y-3 border-t pt-4">
        <h2 className="text-sm font-semibold">Post type &amp; media</h2>
        <div
          role="group"
          aria-label="Post type"
          className="inline-flex items-center gap-0.5 rounded-lg border bg-muted p-0.5"
        >
          {(
            [
              ["text", "Text"],
              ["image", "Image"],
              ["link", "Link"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={state.postType === id}
              onClick={() => updateField("postType", id)}
              className={segmentedClass(state.postType === id)}
            >
              {label}
            </button>
          ))}
        </div>
        {state.postType === "image" ? (
          <div className="space-y-1.5">
            <Label>Post image</Label>
            <ImageDropzone
              value={state.imageDataUrl || null}
              onChange={(dataUrl) => updateField("imageDataUrl", dataUrl ?? "")}
              label="Add post image"
              compact
            />
          </div>
        ) : state.postType === "link" ? (
          <div className="space-y-1.5">
            <Label htmlFor="reddit-link-url">Link URL</Label>
            <Input
              id="reddit-link-url"
              type="url"
              value={state.linkUrl}
              onChange={(event) => updateField("linkUrl", event.target.value)}
              placeholder="https://example.com/article"
            />
            {linkDomain ? (
              <p className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
                <Link2 aria-hidden="true" className="size-3" />
                {linkDomain}
              </p>
            ) : state.linkUrl.trim() ? (
              <p className="text-xs text-destructive">That URL could not be read as a link.</p>
            ) : null}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Text post — the Markdown body is the content. Switch to Image or Link to attach media.
          </p>
        )}
      </section>

      <section className="space-y-3 border-t pt-4">
        <h2 className="text-sm font-semibold">Engagement</h2>
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="reddit-score">Score</Label>
            <Input
              id="reddit-score"
              type="number"
              min={0}
              value={state.score}
              onChange={(event) => updateField("score", parseCount(event.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reddit-comments">Comments</Label>
            <Input
              id="reddit-comments"
              type="number"
              min={0}
              value={state.commentsCount}
              onChange={(event) => updateField("commentsCount", parseCount(event.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reddit-awards">Awards</Label>
            <Input
              id="reddit-awards"
              type="number"
              min={0}
              value={state.awardsCount}
              onChange={(event) => updateField("awardsCount", parseCount(event.target.value))}
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Scores format Reddit-style: {formatRedditScore(state.score)} votes ·{" "}
          {formatRedditScore(state.commentsCount)} comments.
        </p>
      </section>

      <section className="space-y-3 border-t pt-4">
        <h2 className="text-sm font-semibold">Subreddit icon</h2>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Subreddit icon color">
          {SUBREDDIT_ICON_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              aria-pressed={state.subredditIconColor === color}
              aria-label={`Icon color ${color}`}
              title={color}
              onClick={() => updateField("subredditIconColor", color)}
              className={cn(
                "size-7 rounded-full border transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                state.subredditIconColor === color && "ring-2 ring-ring ring-offset-2",
              )}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
        <ImageDropzone
          value={state.subredditIconDataUrl || null}
          onChange={(dataUrl) => updateField("subredditIconDataUrl", dataUrl ?? "")}
          label="Upload subreddit icon"
          hint="Overrides the color circle"
          compact
        />
      </section>
    </>
  );

  const preview = (
    <section
      ref={previewRef}
      aria-label="Reddit post preview"
      className="w-fit max-w-full rounded-xl p-4 sm:p-6"
      style={{ backgroundColor: theme.page }}
    >
      {state.viewMode === "card" ? (
        <CardPreview state={state} theme={theme} revealed={mediaRevealed} actions={actions} />
      ) : state.viewMode === "classic" ? (
        <ClassicPreview state={state} theme={theme} revealed={mediaRevealed} actions={actions} />
      ) : (
        <CompactPreview state={state} theme={theme} revealed={mediaRevealed} actions={actions} />
      )}
    </section>
  );

  return (
    <PreviewWorkspace
      title="Reddit Post Previewer"
      description="Preview a Reddit post with safe Markdown, flair, status tags, and card, classic, or compact layouts in light or dark."
      badge="Reddit"
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="reddit-post.png"
      onShare={buildShareLink}
      onReset={handleReset}
      onApplyBrand={handleApplyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}

