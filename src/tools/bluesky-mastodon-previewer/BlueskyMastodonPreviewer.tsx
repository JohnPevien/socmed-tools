import { useRef, useState } from "react";
import {
  BadgeCheck,
  Bookmark,
  ChevronDown,
  Eye,
  EyeOff,
  Globe,
  Heart,
  Image as ImageIcon,
  Link2,
  Lock,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Repeat2,
  Share2,
  Star,
  Trash2,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
import { platformSpecs } from "@/data/platform-specs";
import { cn } from "@/lib/utils";
import {
  auditAltText,
  countBlueskyGraphemes,
  countMastodonChars,
  formatPlatformHandle,
  type PreviewPlatform,
} from "./helpers";

type BlueskyTheme = "light" | "dim" | "dark";
type MastodonTheme = "light" | "dark";
type Visibility = "Public" | "Unlisted" | "Followers-only";
type EmbedMode = "none" | "quote" | "link";

interface PreviewImage {
  id: string;
  src: string;
  altText: string;
}

type PreviewerState = {
  platform: PreviewPlatform;
  sideBySide: boolean;
  blueskyTheme: BlueskyTheme;
  mastodonTheme: MastodonTheme;
  displayName: string;
  handle: string;
  blueskyDomain: string;
  mastodonInstance: string;
  avatarDataUrl: string;
  verified: boolean;
  timestamp: string;
  text: string;
  cwEnabled: boolean;
  cwText: string;
  cwExpanded: boolean;
  visibility: Visibility;
  images: PreviewImage[];
  embedMode: EmbedMode;
  quoteAuthorName: string;
  quoteHandle: string;
  quoteTimestamp: string;
  quoteText: string;
  quoteThumbnail: string;
  linkTitle: string;
  linkDescription: string;
  linkDomain: string;
  linkThumbnail: string;
  replyCount: string;
  repostCount: string;
  likeCount: string;
};

const DEFAULT_STATE: PreviewerState = {
  platform: "bluesky",
  sideBySide: false,
  blueskyTheme: "light",
  mastodonTheme: "dark",
  displayName: "Alice Rivera",
  handle: "alice",
  blueskyDomain: "bsky.social",
  mastodonInstance: "mastodon.social",
  avatarDataUrl: "",
  verified: true,
  timestamp: "2h",
  text: "Shipping our fediverse launch today! 🎉 Huge thanks to @alice.bsky.social and the whole community — details at https://example.com/launch #BuildInPublic #Fediverse",
  cwEnabled: false,
  cwText: "Launch spoilers",
  cwExpanded: false,
  visibility: "Public",
  images: [{ id: "img-1", src: "", altText: "" }],
  embedMode: "none",
  quoteAuthorName: "Ada Lovelace",
  quoteHandle: "ada.bsky.social",
  quoteTimestamp: "5h",
  quoteText:
    "Bridges between Bluesky and Mastodon make it easy to follow friends anywhere. The two networks are stronger together. #Fediverse",
  quoteThumbnail: "",
  linkTitle: "Bridging Bluesky and Mastodon: a practical guide",
  linkDescription:
    "How cross-posting, bridges, and shared alt-text habits help one post travel across the open social web.",
  linkDomain: "example.com",
  linkThumbnail: "",
  replyCount: "128",
  repostCount: "342",
  likeCount: "1.2K",
};

const BLUESKY_LIMIT = platformSpecs.bluesky.characterLimits.max;
const MASTODON_LIMIT = platformSpecs.mastodon.characterLimits.max;

interface Palette {
  card: string;
  text: string;
  muted: string;
  border: string;
  accent: string;
  chip: string;
}

const BLUESKY_PALETTES: Record<BlueskyTheme, Palette> = {
  light: {
    card: "bg-white",
    text: "text-[#0f1419]",
    muted: "text-[#536471]",
    border: "border-[#e1e8ed]",
    accent: "text-[#208bfe]",
    chip: "bg-[#f7f9fa]",
  },
  dim: {
    card: "bg-[#15202b]",
    text: "text-[#f7f9f9]",
    muted: "text-[#8899a6]",
    border: "border-[#38444d]",
    accent: "text-[#1d9bf0]",
    chip: "bg-[#1d2c3d]",
  },
  dark: {
    card: "bg-black",
    text: "text-white",
    muted: "text-[#71767b]",
    border: "border-[#2f3336]",
    accent: "text-[#1d9bf0]",
    chip: "bg-[#16181c]",
  },
};

const MASTODON_PALETTES: Record<MastodonTheme, Palette> = {
  light: {
    card: "bg-white",
    text: "text-[#282c37]",
    muted: "text-[#606984]",
    border: "border-[#d9dae0]",
    accent: "text-[#6364ff]",
    chip: "bg-[#e9ebee]",
  },
  dark: {
    card: "bg-[#313543]",
    text: "text-[#d9e1e8]",
    muted: "text-[#9baec8]",
    border: "border-[#42485a]",
    accent: "text-[#858afa]",
    chip: "bg-[#282c37]",
  },
};

const RICH_TEXT_PATTERN = /(https?:\/\/[^\s]+|@[A-Za-z0-9_.-]+(?:@[A-Za-z0-9.-]+)?|#[A-Za-z0-9_]+)/g;

function RichText({ text, accentClass }: { text: string; accentClass: string }) {
  const parts = text.split(RICH_TEXT_PATTERN).filter((part) => part.length > 0);
  return (
    <span className="whitespace-pre-wrap break-words">
      {parts.map((part, index) => {
        const isLink = /^https?:\/\//.test(part);
        const isMention = part.startsWith("@");
        const isHashtag = part.startsWith("#");
        if (isLink || isMention || isHashtag) {
          return (
            <span key={index} className={cn("cursor-pointer hover:underline", accentClass)}>
              {part}
            </span>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </span>
  );
}

function Avatar({
  src,
  name,
  sizeClass,
  roundedClass,
}: {
  src: string;
  name: string;
  sizeClass: string;
  roundedClass: string;
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
  if (src) {
    return (
      <img
        src={src}
        alt=""
        className={cn("shrink-0 object-cover", sizeClass, roundedClass)}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 select-none items-center justify-center bg-[#6364ff] font-semibold text-white",
        sizeClass,
        roundedClass,
      )}
    >
      {initials || "?"}
    </span>
  );
}

function ImageGrid({
  images,
  palette,
  expandedAltId,
  onToggleAlt,
}: {
  images: PreviewImage[];
  palette: Palette;
  expandedAltId: string | null;
  onToggleAlt: (imageId: string) => void;
}) {
  if (images.length === 0) return null;
  return (
    <div
      className={cn(
        "mt-3 grid gap-[2px] overflow-hidden rounded-2xl border",
        palette.border,
        images.length === 1 && "grid-cols-1",
        images.length >= 2 && "grid-cols-2",
      )}
    >
      {images.map((image, index) => {
        const hasAlt = image.altText.trim().length > 0;
        const expanded = expandedAltId === image.id;
        return (
          <div
            key={image.id}
            className={cn(
              "relative overflow-hidden",
              images.length === 1 && "aspect-[16/10] max-h-80 w-full",
              images.length === 2 && "aspect-[4/3]",
              images.length === 3 && index === 0 && "row-span-2 aspect-auto h-full min-h-48",
              images.length === 3 && index > 0 && "aspect-[4/3]",
              images.length === 4 && "aspect-square",
            )}
          >
            {image.src ? (
              <img
                src={image.src}
                alt={image.altText}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-gradient-to-br from-[#208bfe]/25 via-[#6364ff]/20 to-slate-400/25 text-slate-500">
                <ImageIcon aria-hidden="true" className="size-8" />
                <span className="text-xs font-medium">Image {index + 1} preview</span>
              </span>
            )}
            {hasAlt ? (
              <button
                type="button"
                aria-expanded={expanded}
                aria-label={
                  expanded
                    ? `Hide alt text for image ${index + 1}`
                    : `View alt text for image ${index + 1}`
                }
                onClick={() => onToggleAlt(image.id)}
                className="absolute bottom-2 left-2 z-10 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white hover:bg-black/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                ALT
              </button>
            ) : null}
            {expanded && hasAlt ? (
              <p
                role="note"
                aria-label={`Alt text for image ${index + 1}`}
                className="absolute inset-x-2 bottom-9 z-10 max-h-28 overflow-auto rounded-lg bg-black/85 p-2 text-xs leading-snug text-white"
              >
                {image.altText}
              </p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function QuoteCard({
  state,
  palette,
}: {
  state: PreviewerState;
  palette: Palette;
}) {
  const handle = formatPlatformHandle(state.quoteHandle, "bluesky");
  return (
    <div className={cn("mt-3 rounded-2xl border p-3", palette.border)}>
      <div className="flex items-start gap-2">
        <Avatar src="" name={state.quoteAuthorName} sizeClass="size-8 text-xs" roundedClass="rounded-full" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-x-1.5 text-[15px] leading-tight">
            <span className={cn("font-bold", palette.text)}>{state.quoteAuthorName}</span>
            <span className={cn("truncate text-sm", palette.muted)}>@{handle}</span>
            <span className={cn("text-sm", palette.muted)}>· {state.quoteTimestamp}</span>
          </p>
          <p className={cn("mt-1 text-[15px] leading-snug", palette.text)}>
            <RichText text={state.quoteText} accentClass={palette.accent} />
          </p>
        </div>
        {state.quoteThumbnail ? (
          <img
            src={state.quoteThumbnail}
            alt=""
            className="h-16 w-20 shrink-0 rounded-xl border border-black/10 object-cover"
          />
        ) : null}
      </div>
    </div>
  );
}

function LinkCard({
  state,
  palette,
}: {
  state: PreviewerState;
  palette: Palette;
}) {
  const domain = state.linkDomain
    .replace(/^https?:\/\//i, "")
    .split("/")[0]
    .trim();
  return (
    <div
      className={cn(
        "mt-3 flex overflow-hidden rounded-2xl border",
        palette.border,
        palette.chip,
      )}
    >
      {state.linkThumbnail ? (
        <img src={state.linkThumbnail} alt="" className="w-28 shrink-0 object-cover sm:w-32" />
      ) : (
        <span
          aria-hidden="true"
          className="flex w-28 shrink-0 items-center justify-center bg-gradient-to-br from-[#208bfe]/30 to-[#6364ff]/30 text-slate-500 sm:w-32"
        >
          <Link2 className="size-6" />
        </span>
      )}
      <div className="min-w-0 p-3">
        <p className={cn("text-[15px] font-semibold leading-snug", palette.text)}>
          {state.linkTitle}
        </p>
        <p className={cn("mt-0.5 line-clamp-2 text-sm leading-snug", palette.muted)}>
          {state.linkDescription}
        </p>
        <p className={cn("mt-1 flex items-center gap-1 text-xs", palette.muted)}>
          <Link2 aria-hidden="true" className="size-3.5" />
          {domain}
        </p>
      </div>
    </div>
  );
}

function BlueskyCard({
  state,
  expandedAltId,
  onToggleAlt,
}: {
  state: PreviewerState;
  expandedAltId: string | null;
  onToggleAlt: (imageId: string) => void;
}) {
  const palette = BLUESKY_PALETTES[state.blueskyTheme];
  const handle = formatPlatformHandle(state.handle, "bluesky", state.blueskyDomain);
  const actionClass = cn("flex items-center gap-1.5 text-sm", palette.muted);
  return (
    <article
      aria-label="Bluesky post preview"
      className={cn("w-full rounded-2xl border p-4 sm:w-[560px]", palette.card, palette.border)}
    >
      <div className="flex items-start gap-3">
        <Avatar src={state.avatarDataUrl} name={state.displayName} sizeClass="size-10 text-sm" roundedClass="rounded-full" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
            <span className={cn("text-[17px] font-bold", palette.text)}>{state.displayName}</span>
            {state.verified ? (
              <BadgeCheck aria-label="Verified" className="size-4 translate-y-0.5 fill-[#208bfe] text-white" />
            ) : null}
            <span className={cn("truncate text-[15px]", palette.muted)}>@{handle}</span>
            <span className={cn("text-[15px]", palette.muted)}>· {state.timestamp}</span>
            <MoreHorizontal aria-hidden="true" className={cn("ml-auto size-5 shrink-0", palette.muted)} />
          </p>
          <p className={cn("mt-1 text-[15px] leading-snug", palette.text)}>
            <RichText text={state.text} accentClass={palette.accent} />
          </p>
          <ImageGrid images={state.images} palette={palette} expandedAltId={expandedAltId} onToggleAlt={onToggleAlt} />
          {state.embedMode === "quote" ? <QuoteCard state={state} palette={palette} /> : null}
          {state.embedMode === "link" ? <LinkCard state={state} palette={palette} /> : null}
          <div className="mt-3 flex items-center justify-between pr-2">
            <span className={actionClass}>
              <MessageCircle aria-hidden="true" className="size-[18px]" />
              {state.replyCount}
            </span>
            <span className={actionClass}>
              <Repeat2 aria-hidden="true" className="size-5" />
              {state.repostCount}
            </span>
            <span className={actionClass}>
              <Heart aria-hidden="true" className="size-[18px]" />
              {state.likeCount}
            </span>
            <Share2 aria-hidden="true" className={cn("size-[18px]", palette.muted)} />
            <Bookmark aria-hidden="true" className={cn("size-[18px]", palette.muted)} />
          </div>
        </div>
      </div>
    </article>
  );
}

const VISIBILITY_ICONS: Record<Visibility, typeof Globe> = {
  Public: Globe,
  Unlisted: Users,
  "Followers-only": Lock,
};

function MastodonCard({
  state,
  expandedAltId,
  onToggleAlt,
  onToggleCw,
}: {
  state: PreviewerState;
  expandedAltId: string | null;
  onToggleAlt: (imageId: string) => void;
  onToggleCw: () => void;
}) {
  const palette = MASTODON_PALETTES[state.mastodonTheme];
  const handle = formatPlatformHandle(state.handle, "mastodon", state.mastodonInstance);
  const VisibilityIcon = VISIBILITY_ICONS[state.visibility];
  const actionClass = cn("flex items-center gap-1.5 text-sm", palette.muted);
  return (
    <article
      aria-label="Mastodon post preview"
      className={cn("w-full rounded-2xl border p-4 sm:w-[560px]", palette.card, palette.border)}
    >
      <div className="flex items-start gap-3">
        <Avatar src={state.avatarDataUrl} name={state.displayName} sizeClass="size-11 text-sm" roundedClass="rounded-lg" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
            <span className={cn("text-[17px] font-bold", palette.text)}>{state.displayName}</span>
            <span className={cn("truncate text-sm", palette.muted)}>{handle}</span>
            <span className={cn("ml-auto flex items-center gap-1 text-xs", palette.muted)}>
              <VisibilityIcon aria-hidden="true" className="size-3.5" />
              {state.timestamp} · {state.visibility}
            </span>
          </p>
          {state.cwEnabled ? (
            <div className={cn("mt-2 rounded-lg px-3 py-2", palette.chip)}>
              <div className="flex items-center gap-2">
                {state.cwExpanded ? (
                  <Eye aria-hidden="true" className={cn("size-4 shrink-0", palette.muted)} />
                ) : (
                  <EyeOff aria-hidden="true" className={cn("size-4 shrink-0", palette.muted)} />
                )}
                <p className={cn("min-w-0 flex-1 truncate text-sm", palette.text)}>
                  <span className="font-semibold">Content warning: </span>
                  {state.cwText || "Sensitive content"}
                </p>
                <button
                  type="button"
                  aria-expanded={state.cwExpanded}
                  onClick={onToggleCw}
                  className={cn(
                    "flex shrink-0 items-center gap-0.5 rounded-md border px-2 py-0.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6364ff]",
                    palette.border,
                    palette.text,
                  )}
                >
                  {state.cwExpanded ? "Show less" : "Show more"}
                  <ChevronDown
                    aria-hidden="true"
                    className={cn("size-3.5 transition-transform", state.cwExpanded && "rotate-180")}
                  />
                </button>
              </div>
              {!state.cwExpanded ? (
                <p className={cn("mt-1.5 text-xs italic", palette.muted)}>
                  Content is hidden behind this warning.
                </p>
              ) : null}
            </div>
          ) : null}
          {(!state.cwEnabled || state.cwExpanded) ? (
            <>
              <p className={cn("mt-2 text-[15px] leading-snug", palette.text)}>
                <RichText text={state.text} accentClass={palette.accent} />
              </p>
              <ImageGrid images={state.images} palette={palette} expandedAltId={expandedAltId} onToggleAlt={onToggleAlt} />
              {state.embedMode === "quote" ? <QuoteCard state={state} palette={palette} /> : null}
              {state.embedMode === "link" ? <LinkCard state={state} palette={palette} /> : null}
            </>
          ) : null}
          <div className="mt-3 flex items-center gap-6">
            <span className={actionClass}>
              <MessageCircle aria-hidden="true" className="size-[18px]" />
              {state.replyCount}
            </span>
            <span className={actionClass}>
              <Repeat2 aria-hidden="true" className="size-5" />
              {state.repostCount}
            </span>
            <span className={actionClass}>
              <Star aria-hidden="true" className="size-[18px]" />
              {state.likeCount}
            </span>
            <Bookmark aria-hidden="true" className={cn("size-[18px]", palette.muted)} />
            <MoreHorizontal aria-hidden="true" className={cn("size-5", palette.muted)} />
          </div>
        </div>
      </div>
    </article>
  );
}

function newImageId(): string {
  return `img-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function BlueskyMastodonPreviewer() {
  const { state, updateField, setState, reset, buildShareLink, hydratedFromShare } =
    useToolState("bluesky-mastodon-previewer", DEFAULT_STATE);
  const { profile, openBrandDrawer } = useBrandProfile();
  const previewRef = useRef<HTMLDivElement | null>(null);
  const [expandedAltId, setExpandedAltId] = useState<string | null>(null);

  const blueskyCount = countBlueskyGraphemes(state.text);
  const mastodonCount = countMastodonChars(state.text);
  const altAudit = auditAltText(state.images);
  const showBlueskyBar = state.sideBySide || state.platform === "bluesky";
  const showMastodonBar = state.sideBySide || state.platform === "mastodon";
  const fitsMastodonNotBluesky =
    blueskyCount > BLUESKY_LIMIT && mastodonCount <= MASTODON_LIMIT;

  const toggleAlt = (imageId: string) =>
    setExpandedAltId((prev) => (prev === imageId ? null : imageId));

  const updateImage = (imageId: string, patch: Partial<PreviewImage>) =>
    updateField(
      "images",
      state.images.map((image) => (image.id === imageId ? { ...image, ...patch } : image)),
    );

  const applyBrand = () => {
    const brandUser = profile.handle.trim().replace(/^@+/, "").split("@")[0] ?? "";
    setState((prev) => ({
      ...prev,
      displayName: profile.displayName.trim() ? profile.displayName : prev.displayName,
      handle: brandUser || prev.handle,
      avatarDataUrl: profile.avatarDataUrl || prev.avatarDataUrl,
    }));
    if (!profile.displayName && !profile.handle && !profile.avatarDataUrl) {
      openBrandDrawer();
    }
  };

  const setPlatform = (platform: PreviewPlatform) => updateField("platform", platform);

  const toolbarExtra = (
    <>
      <div
        role="group"
        aria-label="Platform"
        className="inline-flex items-center rounded-md border bg-muted p-0.5"
      >
        {(["bluesky", "mastodon"] as PreviewPlatform[]).map((platform) => (
          <button
            key={platform}
            type="button"
            aria-pressed={!state.sideBySide && state.platform === platform}
            onClick={() => setPlatform(platform)}
            className={cn(
              "rounded px-2.5 py-1 text-xs font-medium capitalize text-muted-foreground transition-colors",
              !state.sideBySide &&
                state.platform === platform &&
                "bg-background text-foreground shadow-sm",
            )}
          >
            {platform}
          </button>
        ))}
      </div>
      {state.sideBySide ? (
        <>
          <Label htmlFor="bsky-theme" className="text-xs text-muted-foreground">
            Bluesky theme
          </Label>
          <Select
            id="bsky-theme"
            aria-label="Bluesky theme"
            className="h-8 w-28 text-xs"
            value={state.blueskyTheme}
            onChange={(e) => updateField("blueskyTheme", e.target.value as BlueskyTheme)}
          >
            <option value="light">Light</option>
            <option value="dim">Dim</option>
            <option value="dark">Dark</option>
          </Select>
          <Label htmlFor="mastodon-theme" className="text-xs text-muted-foreground">
            Mastodon theme
          </Label>
          <Select
            id="mastodon-theme"
            aria-label="Mastodon theme"
            className="h-8 w-28 text-xs"
            value={state.mastodonTheme}
            onChange={(e) => updateField("mastodonTheme", e.target.value as MastodonTheme)}
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </Select>
        </>
      ) : state.platform === "bluesky" ? (
        <>
          <Label htmlFor="bsky-theme" className="text-xs text-muted-foreground">
            Theme
          </Label>
          <Select
            id="bsky-theme"
            aria-label="Bluesky theme"
            className="h-8 w-28 text-xs"
            value={state.blueskyTheme}
            onChange={(e) => updateField("blueskyTheme", e.target.value as BlueskyTheme)}
          >
            <option value="light">Light</option>
            <option value="dim">Dim</option>
            <option value="dark">Dark</option>
          </Select>
        </>
      ) : (
        <>
          <Label htmlFor="mastodon-theme" className="text-xs text-muted-foreground">
            Theme
          </Label>
          <Select
            id="mastodon-theme"
            aria-label="Mastodon theme"
            className="h-8 w-28 text-xs"
            value={state.mastodonTheme}
            onChange={(e) => updateField("mastodonTheme", e.target.value as MastodonTheme)}
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </Select>
        </>
      )}
      <div className="ml-auto flex items-center gap-2">
        <Label htmlFor="side-by-side" className="text-xs font-medium">
          Side by side
        </Label>
        <Switch
          id="side-by-side"
          aria-label="Side by side comparison"
          checked={state.sideBySide}
          onCheckedChange={(checked) => updateField("sideBySide", checked)}
        />
      </div>
    </>
  );

  const controls = (
    <>
      {hydratedFromShare ? (
        <p className="rounded-md border bg-muted px-3 py-2 text-xs text-muted-foreground">
          Opened from a shared link — your edits now save as a local draft.
        </p>
      ) : null}

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Post copy</h2>
        <Label htmlFor="post-text">Text</Label>
        <Textarea
          id="post-text"
          rows={5}
          value={state.text}
          onChange={(e) => updateField("text", e.target.value)}
          placeholder="Write your post… try a hashtag, a mention, or a link."
        />
        {showBlueskyBar ? (
          <CharCountBar
            current={blueskyCount}
            max={BLUESKY_LIMIT}
            label="Bluesky graphemes"
          />
        ) : null}
        {showMastodonBar ? (
          <CharCountBar
            current={mastodonCount}
            max={MASTODON_LIMIT}
            label="Mastodon characters"
          />
        ) : null}
        {showMastodonBar ? (
          <p className="text-xs text-muted-foreground">
            Mastodon counts each URL as 23 characters and ignores the @instance
            domain in mentions.
          </p>
        ) : null}
        {fitsMastodonNotBluesky ? (
          <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
            This fits Mastodon (500) but is over the Bluesky limit (300 graphemes).
          </p>
        ) : null}
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Author</h2>
        <Label htmlFor="display-name">Display name</Label>
        <Input
          id="display-name"
          value={state.displayName}
          onChange={(e) => updateField("displayName", e.target.value)}
          placeholder="Alice Rivera"
        />
        <Label htmlFor="handle">Handle</Label>
        <Input
          id="handle"
          value={state.handle}
          onChange={(e) => updateField("handle", e.target.value)}
          placeholder="alice"
        />
        {showBlueskyBar ? (
          <>
            <Label htmlFor="bluesky-domain">Bluesky domain</Label>
            <Input
              id="bluesky-domain"
              value={state.blueskyDomain}
              onChange={(e) => updateField("blueskyDomain", e.target.value)}
              placeholder="bsky.social"
            />
          </>
        ) : null}
        {showMastodonBar ? (
          <>
            <Label htmlFor="mastodon-instance">Mastodon instance</Label>
            <Input
              id="mastodon-instance"
              value={state.mastodonInstance}
              onChange={(e) => updateField("mastodonInstance", e.target.value)}
              placeholder="mastodon.social"
            />
          </>
        ) : null}
        <Label htmlFor="timestamp">Timestamp</Label>
        <Input
          id="timestamp"
          value={state.timestamp}
          onChange={(e) => updateField("timestamp", e.target.value)}
          placeholder="2h"
        />
        {showBlueskyBar ? (
          <div className="flex items-center justify-between pt-1">
            <Label htmlFor="verified">Verified badge (Bluesky)</Label>
            <Switch
              id="verified"
              aria-label="Show verified badge"
              checked={state.verified}
              onCheckedChange={(checked) => updateField("verified", checked)}
            />
          </div>
        ) : null}
        <Label>Avatar</Label>
        <ImageDropzone
          compact
          label="Add avatar image"
          value={state.avatarDataUrl || null}
          onChange={(dataUrl) => updateField("avatarDataUrl", dataUrl ?? "")}
        />
      </section>

      {showMastodonBar ? (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold">Mastodon settings</h2>
          <div className="flex items-center justify-between">
            <Label htmlFor="cw-toggle">Content warning (CW)</Label>
            <Switch
              id="cw-toggle"
              aria-label="Enable content warning"
              checked={state.cwEnabled}
              onCheckedChange={(checked) => updateField("cwEnabled", checked)}
            />
          </div>
          <Label htmlFor="cw-text">Warning text</Label>
          <Input
            id="cw-text"
            value={state.cwText}
            disabled={!state.cwEnabled}
            onChange={(e) => updateField("cwText", e.target.value)}
            placeholder="Launch spoilers"
          />
          <p className="text-xs text-muted-foreground">
            Readers tap “Show more” on the preview banner to reveal the post.
          </p>
          <Label htmlFor="visibility">Visibility</Label>
          <Select
            id="visibility"
            aria-label="Post visibility"
            value={state.visibility}
            onChange={(e) => updateField("visibility", e.target.value as Visibility)}
          >
            <option value="Public">Public</option>
            <option value="Unlisted">Unlisted</option>
            <option value="Followers-only">Followers-only</option>
          </Select>
        </section>
      ) : null}

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Images ({state.images.length}/4)</h2>
          <Badge variant={altAudit.missingCount > 0 ? "destructive" : "secondary"}>
            ALT {altAudit.withAlt}/{altAudit.total}
          </Badge>
        </div>
        {altAudit.missingCount > 0 ? (
          <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
            Missing ALT text — Fediverse/Bluesky communities rely on alt text!
            {altAudit.missingCount > 1
              ? ` (${altAudit.missingCount} images need alt text)`
              : ""}
          </p>
        ) : null}
        {state.images.map((image, index) => (
          <div key={image.id} className="space-y-1.5 rounded-md border p-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">Image {index + 1}</span>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Remove image ${index + 1}`}
                onClick={() =>
                  updateField(
                    "images",
                    state.images.filter((entry) => entry.id !== image.id),
                  )
                }
              >
                <Trash2 aria-hidden="true" />
                Remove
              </Button>
            </div>
            <ImageDropzone
              compact
              label={`Add image ${index + 1}`}
              value={image.src || null}
              onChange={(dataUrl) => updateImage(image.id, { src: dataUrl ?? "" })}
            />
            <Label htmlFor={`alt-${image.id}`}>Alt text for image {index + 1}</Label>
            <Textarea
              id={`alt-${image.id}`}
              rows={2}
              value={image.altText}
              onChange={(e) => updateImage(image.id, { altText: e.target.value })}
              placeholder="Describe the image for people who cannot see it…"
            />
          </div>
        ))}
        <Button
          variant="outline"
          size="sm"
          disabled={state.images.length >= 4}
          onClick={() =>
            updateField("images", [
              ...state.images,
              { id: newImageId(), src: "", altText: "" },
            ])
          }
        >
          <Plus aria-hidden="true" />
          Add image
        </Button>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Quote / embed card</h2>
        <Label htmlFor="embed-mode">Card type</Label>
        <Select
          id="embed-mode"
          aria-label="Embed card type"
          value={state.embedMode}
          onChange={(e) => updateField("embedMode", e.target.value as EmbedMode)}
        >
          <option value="none">None</option>
          <option value="quote">Quote post</option>
          <option value="link">External link card</option>
        </Select>
        {state.embedMode === "quote" ? (
          <>
            <Label htmlFor="quote-name">Quoted author name</Label>
            <Input
              id="quote-name"
              value={state.quoteAuthorName}
              onChange={(e) => updateField("quoteAuthorName", e.target.value)}
            />
            <Label htmlFor="quote-handle">Quoted handle</Label>
            <Input
              id="quote-handle"
              value={state.quoteHandle}
              onChange={(e) => updateField("quoteHandle", e.target.value)}
              placeholder="ada.bsky.social"
            />
            <Label htmlFor="quote-timestamp">Quoted timestamp</Label>
            <Input
              id="quote-timestamp"
              value={state.quoteTimestamp}
              onChange={(e) => updateField("quoteTimestamp", e.target.value)}
            />
            <Label htmlFor="quote-text">Quoted text</Label>
            <Textarea
              id="quote-text"
              rows={3}
              value={state.quoteText}
              onChange={(e) => updateField("quoteText", e.target.value)}
            />
            <Label>Quoted thumbnail (optional)</Label>
            <ImageDropzone
              compact
              label="Add quote thumbnail"
              value={state.quoteThumbnail || null}
              onChange={(dataUrl) => updateField("quoteThumbnail", dataUrl ?? "")}
            />
          </>
        ) : null}
        {state.embedMode === "link" ? (
          <>
            <Label htmlFor="link-title">Link title</Label>
            <Input
              id="link-title"
              value={state.linkTitle}
              onChange={(e) => updateField("linkTitle", e.target.value)}
            />
            <Label htmlFor="link-desc">Link description</Label>
            <Textarea
              id="link-desc"
              rows={2}
              value={state.linkDescription}
              onChange={(e) => updateField("linkDescription", e.target.value)}
            />
            <Label htmlFor="link-domain">Link domain</Label>
            <Input
              id="link-domain"
              value={state.linkDomain}
              onChange={(e) => updateField("linkDomain", e.target.value)}
              placeholder="example.com"
            />
            <Label>Link thumbnail (optional)</Label>
            <ImageDropzone
              compact
              label="Add link thumbnail"
              value={state.linkThumbnail || null}
              onChange={(dataUrl) => updateField("linkThumbnail", dataUrl ?? "")}
            />
          </>
        ) : null}
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Engagement counts</h2>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <Label htmlFor="reply-count">Replies</Label>
            <Input
              id="reply-count"
              value={state.replyCount}
              onChange={(e) => updateField("replyCount", e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="repost-count">Reposts / boosts</Label>
            <Input
              id="repost-count"
              value={state.repostCount}
              onChange={(e) => updateField("repostCount", e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="like-count">Likes / favourites</Label>
            <Input
              id="like-count"
              value={state.likeCount}
              onChange={(e) => updateField("likeCount", e.target.value)}
            />
          </div>
        </div>
      </section>
    </>
  );

  const preview = (
    <div
      ref={previewRef}
      className={cn(
        "flex items-start justify-center gap-6",
        state.sideBySide ? "flex-col xl:flex-row" : "flex-col",
      )}
    >
      {state.sideBySide || state.platform === "bluesky" ? (
        <div className="space-y-2">
          {state.sideBySide ? (
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Bluesky
              <Badge variant="secondary">{blueskyCount} / {BLUESKY_LIMIT} graphemes</Badge>
            </p>
          ) : null}
          <BlueskyCard state={state} expandedAltId={expandedAltId} onToggleAlt={toggleAlt} />
        </div>
      ) : null}
      {state.sideBySide || state.platform === "mastodon" ? (
        <div className="space-y-2">
          {state.sideBySide ? (
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Mastodon
              <Badge variant="secondary">{mastodonCount} / {MASTODON_LIMIT} chars</Badge>
            </p>
          ) : null}
          <MastodonCard
            state={state}
            expandedAltId={expandedAltId}
            onToggleAlt={toggleAlt}
            onToggleCw={() => updateField("cwExpanded", !state.cwExpanded)}
          />
        </div>
      ) : null}
    </div>
  );

  return (
    <PreviewWorkspace
      title="Bluesky & Mastodon Post Previewer"
      description="Preview the same post on Bluesky and Mastodon — grapheme vs character limits, themes, content warnings, embeds, and alt text."
      badge={
        state.sideBySide
          ? "Side by side"
          : state.platform === "bluesky"
            ? `Bluesky · ${BLUESKY_LIMIT} graphemes`
            : `Mastodon · ${MASTODON_LIMIT} chars`
      }
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename={
        state.sideBySide
          ? "bluesky-vs-mastodon-post.png"
          : `${state.platform}-post-preview.png`
      }
      onShare={buildShareLink}
      onReset={() => {
        reset();
        setExpandedAltId(null);
      }}
      onApplyBrand={applyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}
