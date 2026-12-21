import { useRef, type ReactNode } from "react";
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Globe,
  Heart,
  HeartHandshake,
  ImagePlus,
  Laugh,
  Lock,
  MessageCircle,
  Monitor,
  Moon,
  Plus,
  Smartphone,
  Sparkles,
  Sun,
  ThumbsUp,
  Trash2,
  Upload,
  Users,
  X,
  CornerUpRight,
  type LucideIcon,
} from "lucide-react";
import { CharCountBar } from "@/components/shared/CharCountBar";
import { ImageDropzone } from "@/components/shared/ImageDropzone";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { platformSpecs } from "@/data/platform-specs";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  formatDomainLabel,
  formatEngagementCount,
  getCollageSummary,
  isEligibleForColoredBackground,
  parseEngagementCount,
  splitFacebookCaption,
  type AttachmentType,
} from "./helpers";

type ThemeMode = "light" | "dark";
type ViewportMode = "desktop" | "mobile";
type Audience = "public" | "friends" | "only-me";
type LinkCardLayout = "large" | "square";
type ColoredBackgroundId = "none" | "red" | "purple" | "blue" | "teal" | "orange";
type LinkCta = "none" | "learn-more" | "shop-now" | "sign-up";
type ReactionId = "like" | "love" | "care" | "haha" | "wow";
type TripleLayout = "wide-top" | "tall-left";
type QuadLayout = "grid-2x2" | "top-plus-3";

interface PhotoItem {
  id: string;
  src: string;
  label: string;
}

type FacebookPostState = {
  theme: ThemeMode;
  viewport: ViewportMode;
  pageName: string;
  avatarDataUrl: string;
  verified: boolean;
  timestamp: string;
  audience: Audience;
  sponsored: boolean;
  caption: string;
  captionExpanded: boolean;
  coloredBackground: ColoredBackgroundId;
  attachmentType: AttachmentType;
  photos: PhotoItem[];
  tripleLayout: TripleLayout;
  quadLayout: QuadLayout;
  linkUrl: string;
  linkDomain: string;
  linkTitle: string;
  linkDescription: string;
  linkLayout: LinkCardLayout;
  linkImageDataUrl: string;
  linkCta: LinkCta;
  selectedReactions: ReactionId[];
  reactionCount: string;
  commentCount: string;
  shareCount: string;
};

const FOLD_AT = platformSpecs.facebook.post.foldAt;
const MAX_CHARACTERS = platformSpecs.facebook.post.maxCharacters;
const MAX_PHOTOS = 8;

const DEFAULT_CAPTION =
  "We opened the studio doors at sunrise, chased the last of the golden light down to the harbor, and somehow fit an entire morning of coffee, film swaps, and laughter into a single roll. Every frame from today's walk is in this set — the quiet streets before the rush, the boats still bobbing in place, and that one unscripted moment under the awning when the rain briefly gave up. Swipe through the whole collage, save your favorites, and tell us which shopfront you would move into first. Full notes and print details are linked below. #goldenhour #onlocation #harborwalk";

const DEFAULT_STATE: FacebookPostState = {
  theme: "light",
  viewport: "desktop",
  pageName: "Golden Hour Studio",
  avatarDataUrl: "",
  verified: true,
  timestamp: "2h",
  audience: "public",
  sponsored: false,
  caption: DEFAULT_CAPTION,
  captionExpanded: false,
  coloredBackground: "none",
  attachmentType: "photos",
  photos: [
    { id: "demo-1", src: "", label: "Golden hour" },
    { id: "demo-2", src: "", label: "Harbor boats" },
    { id: "demo-3", src: "", label: "Old town street" },
    { id: "demo-4", src: "", label: "Market awning" },
    { id: "demo-5", src: "", label: "Last light" },
  ],
  tripleLayout: "wide-top",
  quadLayout: "grid-2x2",
  linkUrl: "https://www.example.com/new-collection",
  linkDomain: "EXAMPLE.COM",
  linkTitle: "The New Collection Is Here",
  linkDescription:
    "Small-batch prints shot on the coast this spring. Free shipping on orders over $75 through Sunday.",
  linkLayout: "large",
  linkImageDataUrl: "",
  linkCta: "shop-now",
  selectedReactions: ["like", "love", "haha"],
  reactionCount: "128",
  commentCount: "24",
  shareCount: "9",
};

const DEMO_GRADIENTS = [
  "linear-gradient(135deg,#f97316,#db2777)",
  "linear-gradient(135deg,#0ea5e9,#2563eb)",
  "linear-gradient(135deg,#8b5cf6,#ec4899)",
  "linear-gradient(135deg,#10b981,#0d9488)",
  "linear-gradient(135deg,#f59e0b,#ef4444)",
  "linear-gradient(135deg,#6366f1,#06b6d4)",
  "linear-gradient(135deg,#84cc16,#059669)",
  "linear-gradient(135deg,#e11d48,#7c3aed)",
];

const COLORED_BACKGROUNDS: { id: ColoredBackgroundId; label: string; background: string }[] = [
  { id: "red", label: "Red", background: "#e41e3f" },
  { id: "purple", label: "Purple gradient", background: "linear-gradient(135deg,#7b2ff7,#c026d3)" },
  { id: "blue", label: "Blue", background: "#1877f2" },
  { id: "teal", label: "Teal gradient", background: "linear-gradient(135deg,#0d9488,#38bdf8)" },
  { id: "orange", label: "Orange gradient", background: "linear-gradient(135deg,#f97316,#ef4444)" },
];

const AUDIENCE_META: Record<Audience, { label: string; Icon: LucideIcon }> = {
  public: { label: "Public", Icon: Globe },
  friends: { label: "Friends", Icon: Users },
  "only-me": { label: "Only me", Icon: Lock },
};

const LINK_CTA_LABELS: Record<Exclude<LinkCta, "none">, string> = {
  "learn-more": "Learn More",
  "shop-now": "Shop Now",
  "sign-up": "Sign Up",
};

interface ReactionDef {
  id: ReactionId;
  label: string;
  Icon: LucideIcon;
  background: string;
  foreground: string;
}

const REACTION_DEFS: ReactionDef[] = [
  { id: "like", label: "Like", Icon: ThumbsUp, background: "#1877f2", foreground: "#ffffff" },
  { id: "love", label: "Love", Icon: Heart, background: "#f33e58", foreground: "#ffffff" },
  { id: "care", label: "Care", Icon: HeartHandshake, background: "#fb923c", foreground: "#ffffff" },
  { id: "haha", label: "Haha", Icon: Laugh, background: "#f7b928", foreground: "#713f12" },
  { id: "wow", label: "Wow", Icon: Sparkles, background: "#f7b928", foreground: "#713f12" },
];

interface FacebookPalette {
  frame: string;
  card: string;
  text: string;
  secondary: string;
  divider: string;
  footerTint: string;
  ctaBackground: string;
  ctaText: string;
  ring: string;
}

const PALETTES: Record<ThemeMode, FacebookPalette> = {
  light: {
    frame: "#f0f2f5",
    card: "#ffffff",
    text: "#050505",
    secondary: "#65676b",
    divider: "#e4e6eb",
    footerTint: "#f0f2f5",
    ctaBackground: "#e4e6eb",
    ctaText: "#050505",
    ring: "#ffffff",
  },
  dark: {
    frame: "#18191a",
    card: "#242526",
    text: "#e4e6eb",
    secondary: "#b0b3b8",
    divider: "#3e4042",
    footerTint: "#3a3b3c",
    ctaBackground: "#4e4f50",
    ctaText: "#e4e6eb",
    ring: "#242526",
  },
};

const LINK_BLUE = "#1877f2";

let photoIdCounter = 0;

/** Unique photo id: UUID when available, otherwise a monotonic counter. */
function nextPhotoId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  photoIdCounter += 1;
  return `${prefix}-${Date.now()}-${photoIdCounter}`;
}

const CAPTION_TOKEN_RE = /(#[^\s#]+|https?:\/\/[^\s]+|www\.[^\s]+)/g;

/** Render caption text with hashtags and links as blue tokens (no HTML injection). */
function renderCaptionTokens(text: string) {
  const parts = text.split(CAPTION_TOKEN_RE);
  return parts.map((part, index) => {
    if (part.startsWith("#")) {
      return (
        <span key={index} style={{ color: LINK_BLUE }} className="font-medium">
          {part}
        </span>
      );
    }
    if (/^(https?:\/\/|www\.)/.test(part)) {
      return (
        <span key={index} style={{ color: LINK_BLUE }}>
          {part}
        </span>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

function ControlSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Field({ id, label, children }: { id?: string; label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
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
      <Label>{label}</Label>
      <Switch aria-label={label} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

function SegButton({
  active,
  disabled,
  onClick,
  children,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

export default function FacebookPostPreviewer() {
  const previewRef = useRef<HTMLDivElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const { state, setState, updateField, reset, buildShareLink } =
    useToolState("facebook-post-previewer", DEFAULT_STATE);
  const { profile } = useBrandProfile();

  const palette = PALETTES[state.theme] ?? PALETTES.light;
  const captionSplit = splitFacebookCaption(state.caption, FOLD_AT);
  const isTruncated = captionSplit.isTruncated;
  const visibleCaption = state.captionExpanded ? state.caption : captionSplit.visible;
  const coloredEligible = isEligibleForColoredBackground(state.caption, state.attachmentType);
  const activeColored =
    coloredEligible && state.coloredBackground !== "none"
      ? COLORED_BACKGROUNDS.find((entry) => entry.id === state.coloredBackground)
      : undefined;
  const collage = getCollageSummary(state.photos.length);
  const audienceMeta = AUDIENCE_META[state.audience] ?? AUDIENCE_META.public;
  const AudienceIcon = audienceMeta.Icon;
  const initials =
    state.pageName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase() ?? "")
      .join("") || "FB";

  const applyBrand = () => {
    const hasBrandFields = Boolean(
      profile.displayName ||
        profile.handle ||
        profile.headline ||
        profile.bio ||
        profile.website ||
        profile.location ||
        profile.avatarDataUrl,
    );
    setState((prev) => {
      const next = { ...prev };
      if (profile.displayName.trim()) next.pageName = profile.displayName.trim();
      if (profile.avatarDataUrl) next.avatarDataUrl = profile.avatarDataUrl;
      if (hasBrandFields) next.verified = profile.verified;
      return next;
    });
  };

  const toggleReaction = (id: ReactionId) => {
    setState((prev) => ({
      ...prev,
      selectedReactions: prev.selectedReactions.includes(id)
        ? prev.selectedReactions.filter((entry) => entry !== id)
        : [...prev.selectedReactions, id],
    }));
  };

  const handleLinkUrlChange = (value: string) => {
    setState((prev) => ({ ...prev, linkUrl: value, linkDomain: formatDomainLabel(value) }));
  };

  const addDemoPhoto = () => {
    setState((prev) => {
      if (prev.photos.length >= MAX_PHOTOS) return prev;
      return {
        ...prev,
        photos: [
          ...prev.photos,
          { id: nextPhotoId("demo"), src: "", label: `Photo ${prev.photos.length + 1}` },
        ],
      };
    });
  };

  const handlePhotoFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const imageFiles = Array.from(files).filter((file) => file.type.startsWith("image/"));
    if (imageFiles.length === 0) return;
    void Promise.allSettled(
      imageFiles.map(
        (file) =>
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result === "string" && reader.result) {
                resolve(reader.result);
              } else {
                reject(new Error(`Could not read ${file.name}`));
              }
            };
            reader.onerror = () =>
              reject(reader.error ?? new Error(`Could not read ${file.name}`));
            reader.readAsDataURL(file);
          }),
      ),
    ).then((results) => {
      const entries: { id: string; src: string; label: string }[] = [];
      results.forEach((result, index) => {
        if (result.status !== "fulfilled" || !result.value) return;
        const file = imageFiles[index];
        if (!file) return;
        entries.push({
          id: nextPhotoId("upload"),
          src: result.value,
          label: file.name.replace(/\.[^.]+$/, "").slice(0, 28),
        });
      });
      if (entries.length === 0) return;
      setState((prev) => {
        const available = MAX_PHOTOS - prev.photos.length;
        if (available <= 0) return prev;
        const additions = entries.slice(0, available).map((entry, idx) => ({
          id: entry.id,
          src: entry.src,
          label: entry.label || `Photo ${prev.photos.length + idx + 1}`,
        }));
        return { ...prev, photos: [...prev.photos, ...additions] };
      });
    });
  };

  const movePhoto = (index: number, direction: -1 | 1) => {
    setState((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.photos.length) return prev;
      const photos = [...prev.photos];
      const current = photos[index];
      const swap = photos[target];
      if (!current || !swap) return prev;
      photos[index] = swap;
      photos[target] = current;
      return { ...prev, photos };
    });
  };

  const removePhoto = (id: string) => {
    setState((prev) => ({ ...prev, photos: prev.photos.filter((photo) => photo.id !== id) }));
  };

  const controls = (
    <>
      <ControlSection title="Author & Page">
        <ImageDropzone
          label="Page avatar"
          hint="Drag & drop or click to browse"
          compact
          value={state.avatarDataUrl || null}
          onChange={(dataUrl) => updateField("avatarDataUrl", dataUrl ?? "")}
        />
        <Field id="fb-page-name" label="Page / Person name">
          <Input
            id="fb-page-name"
            value={state.pageName}
            onChange={(event) => updateField("pageName", event.target.value)}
            placeholder="Your page name"
          />
        </Field>
        <SwitchRow
          label="Verified blue badge"
          checked={state.verified}
          onCheckedChange={(checked) => updateField("verified", checked)}
        />
        <SwitchRow
          label="Sponsored post"
          checked={state.sponsored}
          onCheckedChange={(checked) => updateField("sponsored", checked)}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field id="fb-timestamp" label="Timestamp">
            <Input
              id="fb-timestamp"
              value={state.timestamp}
              onChange={(event) => updateField("timestamp", event.target.value)}
              placeholder="2h"
            />
          </Field>
          <Field id="fb-audience" label="Audience">
            <Select
              id="fb-audience"
              value={state.audience}
              onChange={(event) => updateField("audience", event.target.value as Audience)}
            >
              <option value="public">Public</option>
              <option value="friends">Friends</option>
              <option value="only-me">Only me</option>
            </Select>
          </Field>
        </div>
        <p className="text-xs text-muted-foreground">
          Use Apply Brand in the toolbar to pull the name, avatar, and verified status from your
          brand profile.
        </p>
      </ControlSection>

      <ControlSection title="Post Text">
        <Field id="fb-caption" label="Status text">
          <Textarea
            id="fb-caption"
            rows={6}
            value={state.caption}
            onChange={(event) => updateField("caption", event.target.value)}
            placeholder="Write your Facebook post… Use #hashtags and paste links to see them highlighted."
          />
        </Field>
        <CharCountBar
          label="Post text"
          current={state.caption.length}
          max={MAX_CHARACTERS}
          foldAt={FOLD_AT}
        />
        <Field label="See more fold">
          <div className="inline-flex items-center gap-1 self-start rounded-md border bg-muted p-0.5">
            <SegButton
              active={!state.captionExpanded}
              disabled={!isTruncated}
              onClick={() => updateField("captionExpanded", false)}
            >
              Folded
            </SegButton>
            <SegButton
              active={state.captionExpanded}
              disabled={!isTruncated}
              onClick={() => updateField("captionExpanded", true)}
            >
              Expanded
            </SegButton>
          </div>
        </Field>
        <p className="text-xs text-muted-foreground">
          {isTruncated
            ? `The preview folds after ${FOLD_AT} characters — click “See more” in the preview to expand it.`
            : `The preview folds after ${FOLD_AT} characters. Keep typing to pass the fold point.`}
        </p>
      </ControlSection>

      <ControlSection title="Colored Background">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Colored background">
          <button
            type="button"
            aria-pressed={state.coloredBackground === "none"}
            onClick={() => updateField("coloredBackground", "none")}
            className={cn(
              "rounded-md border px-2.5 py-1.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-50",
              state.coloredBackground === "none"
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-background text-muted-foreground hover:bg-accent",
            )}
          >
            None
          </button>
          {COLORED_BACKGROUNDS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              aria-label={entry.label}
              aria-pressed={state.coloredBackground === entry.id}
              disabled={!coloredEligible}
              onClick={() => updateField("coloredBackground", entry.id)}
              style={{ background: entry.background }}
              className={cn(
                "size-8 rounded-md shadow-sm disabled:cursor-not-allowed disabled:opacity-40",
                state.coloredBackground === entry.id &&
                  "ring-2 ring-ring ring-offset-2 ring-offset-background",
              )}
            />
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          {coloredEligible
            ? "Facebook shows solid and gradient backgrounds on short text-only posts (up to 130 characters, no attachment)."
            : "Unlocks with text of 130 characters or fewer and no photo or link attachment."}
        </p>
      </ControlSection>

      <ControlSection title="Attachment">
        <div className="grid grid-cols-3 gap-1 rounded-md border bg-muted p-1" role="group" aria-label="Attachment type">
          {(
            [
              { value: "none", label: "None" },
              { value: "photos", label: "Photos" },
              { value: "link-card", label: "Link card" },
            ] as { value: AttachmentType; label: string }[]
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={state.attachmentType === option.value}
              onClick={() => updateField("attachmentType", option.value)}
              className={cn(
                "rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
                state.attachmentType === option.value
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        {state.attachmentType === "photos" ? (
          <>
            <p className="text-xs text-muted-foreground">
              {state.photos.length} of {MAX_PHOTOS} photos · showing {collage.visibleCount}
              {collage.overflowCount > 0 ? ` · +${collage.overflowCount} in the overflow counter` : ""}
            </p>
            {state.photos.length === 3 ? (
              <Field id="fb-triple-layout" label="3-photo layout">
                <Select
                  id="fb-triple-layout"
                  value={state.tripleLayout}
                  onChange={(event) => updateField("tripleLayout", event.target.value as TripleLayout)}
                >
                  <option value="wide-top">Wide top + 2 square bottom</option>
                  <option value="tall-left">Tall left + 2 stacked right</option>
                </Select>
              </Field>
            ) : null}
            {state.photos.length === 4 ? (
              <Field id="fb-quad-layout" label="4-photo layout">
                <Select
                  id="fb-quad-layout"
                  value={state.quadLayout}
                  onChange={(event) => updateField("quadLayout", event.target.value as QuadLayout)}
                >
                  <option value="grid-2x2">2 × 2 grid</option>
                  <option value="top-plus-3">Wide top + 3 bottom</option>
                </Select>
              </Field>
            ) : null}
            <ul className="space-y-2">
              {state.photos.map((photo, index) => (
                <li key={photo.id} className="flex items-center gap-2 rounded-md border bg-background px-2 py-1.5">
                  {photo.src ? (
                    <img src={photo.src} alt="" className="size-10 shrink-0 rounded object-cover" />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex size-10 shrink-0 items-center justify-center rounded"
                      style={{ background: DEMO_GRADIENTS[index % DEMO_GRADIENTS.length] }}
                    >
                      <ImagePlus className="size-4 text-white/90" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1 truncate text-xs font-medium">
                    {index + 1}. {photo.label}
                  </span>
                  <button
                    type="button"
                    aria-label={`Move ${photo.label} earlier`}
                    disabled={index === 0}
                    onClick={() => movePhoto(index, -1)}
                    className="inline-flex size-6 items-center justify-center rounded hover:bg-accent disabled:opacity-40"
                  >
                    <ChevronLeft aria-hidden="true" className="size-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${photo.label} later`}
                    disabled={index === state.photos.length - 1}
                    onClick={() => movePhoto(index, 1)}
                    className="inline-flex size-6 items-center justify-center rounded hover:bg-accent disabled:opacity-40"
                  >
                    <ChevronRight aria-hidden="true" className="size-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${photo.label}`}
                    onClick={() => removePhoto(photo.id)}
                    className="inline-flex size-6 items-center justify-center rounded hover:bg-accent"
                  >
                    <X aria-hidden="true" className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={state.photos.length >= MAX_PHOTOS}
                onClick={() => photoInputRef.current?.click()}
              >
                <Upload aria-hidden="true" />
                Upload photos
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={state.photos.length >= MAX_PHOTOS}
                onClick={addDemoPhoto}
              >
                <Plus aria-hidden="true" />
                Add demo photo
              </Button>
              {state.photos.length > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => updateField("photos", [])}
                >
                  <Trash2 aria-hidden="true" />
                  Clear
                </Button>
              ) : null}
            </div>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              aria-label="Upload photos"
              onChange={(event) => {
                handlePhotoFiles(event.target.files);
                event.target.value = "";
              }}
            />
            <p className="text-xs text-muted-foreground">
              Upload up to {MAX_PHOTOS} photos or add clean demo placeholders. Five or more collapse
              into the +N counter on the fifth tile.
            </p>
          </>
        ) : null}

        {state.attachmentType === "link-card" ? (
          <>
            <Field label="Link card layout">
              <div className="inline-flex items-center gap-1 self-start rounded-md border bg-muted p-0.5">
                <SegButton
                  active={state.linkLayout === "large"}
                  onClick={() => updateField("linkLayout", "large")}
                >
                  Large 1.91:1
                </SegButton>
                <SegButton
                  active={state.linkLayout === "square"}
                  onClick={() => updateField("linkLayout", "square")}
                >
                  Square
                </SegButton>
              </div>
            </Field>
            <Field id="fb-link-url" label="Link URL">
              <Input
                id="fb-link-url"
                value={state.linkUrl}
                onChange={(event) => handleLinkUrlChange(event.target.value)}
                placeholder="https://www.example.com/article"
              />
            </Field>
            <Field id="fb-link-domain" label="Domain label">
              <Input
                id="fb-link-domain"
                value={state.linkDomain}
                onChange={(event) => updateField("linkDomain", event.target.value)}
                placeholder="EXAMPLE.COM"
              />
            </Field>
            <Field id="fb-link-title" label="Link title">
              <Input
                id="fb-link-title"
                value={state.linkTitle}
                onChange={(event) => updateField("linkTitle", event.target.value)}
                placeholder="Link headline"
              />
            </Field>
            <Field id="fb-link-description" label="Link description">
              <Textarea
                id="fb-link-description"
                rows={3}
                value={state.linkDescription}
                onChange={(event) => updateField("linkDescription", event.target.value)}
                placeholder="One or two sentences shown under the link title."
              />
            </Field>
            <Field id="fb-link-cta" label="Call-to-action button">
              <Select
                id="fb-link-cta"
                value={state.linkCta}
                onChange={(event) => updateField("linkCta", event.target.value as LinkCta)}
              >
                <option value="none">None</option>
                <option value="learn-more">Learn More</option>
                <option value="shop-now">Shop Now</option>
                <option value="sign-up">Sign Up</option>
              </Select>
            </Field>
            <ImageDropzone
              label="Link card image"
              hint="Shown in the large banner or square thumbnail"
              compact
              value={state.linkImageDataUrl || null}
              onChange={(dataUrl) => updateField("linkImageDataUrl", dataUrl ?? "")}
            />
          </>
        ) : null}
      </ControlSection>

      <ControlSection title="Reactions & Engagement">
        <Field label="Reaction cluster">
          <div className="flex flex-wrap gap-1.5">
            {REACTION_DEFS.map((def) => {
              const selected = state.selectedReactions.includes(def.id);
              return (
                <button
                  key={def.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleReaction(def.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                    selected
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "bg-background text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="flex size-4 items-center justify-center rounded-full"
                    style={{ background: def.background, color: def.foreground }}
                  >
                    <def.Icon className="size-2.5" />
                  </span>
                  {def.label}
                </button>
              );
            })}
          </div>
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field id="fb-reaction-count" label="Reactions">
            <Input
              id="fb-reaction-count"
              inputMode="numeric"
              value={state.reactionCount}
              onChange={(event) => updateField("reactionCount", event.target.value)}
              placeholder="0"
            />
          </Field>
          <Field id="fb-comment-count" label="Comments">
            <Input
              id="fb-comment-count"
              inputMode="numeric"
              value={state.commentCount}
              onChange={(event) => updateField("commentCount", event.target.value)}
              placeholder="0"
            />
          </Field>
          <Field id="fb-share-count" label="Shares">
            <Input
              id="fb-share-count"
              inputMode="numeric"
              value={state.shareCount}
              onChange={(event) => updateField("shareCount", event.target.value)}
              placeholder="0"
            />
          </Field>
        </div>
        <p className="text-xs text-muted-foreground">
          Counts render in Facebook's compact style (for example 1.2K). Clicking Like in the preview
          toggles your reaction.
        </p>
      </ControlSection>
    </>
  );

  const renderPhotoTile = (
    photo: PhotoItem,
    index: number,
    wrapperClassName: string,
    overflowCount?: number,
  ) => (
    <div key={photo.id} className={cn("relative overflow-hidden bg-neutral-300", wrapperClassName)}>
      {photo.src ? (
        <img
          src={photo.src}
          alt={photo.label}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div
          className="absolute inset-0 flex items-end justify-start p-2"
          style={{ background: DEMO_GRADIENTS[index % DEMO_GRADIENTS.length] }}
        >
          <span className="rounded bg-black/35 px-1.5 py-0.5 text-[11px] font-medium text-white">
            {photo.label}
          </span>
        </div>
      )}
      {overflowCount !== undefined && overflowCount > 0 ? (
        <div className="absolute inset-0 flex items-center justify-center bg-black/55 text-2xl font-bold text-white">
          +{overflowCount}
        </div>
      ) : null}
    </div>
  );

  const renderCollage = () => {
    const photos = state.photos;
    if (photos.length === 0) {
      return (
        <div
          className="flex aspect-video w-full items-center justify-center border-y border-dashed px-4 text-center text-sm"
          style={{ color: palette.secondary, borderColor: palette.divider }}
        >
          <span className="inline-flex items-center gap-2">
            <ImagePlus aria-hidden="true" className="size-4" />
            Add photos in the controls to preview the collage
          </span>
        </div>
      );
    }
    const visible = photos.slice(0, collage.visibleCount);
    if (collage.layout === "single") {
      const photo = visible[0];
      return photo ? renderPhotoTile(photo, 0, "aspect-[4/3] w-full") : null;
    }
    if (collage.layout === "double") {
      return (
        <div className="grid w-full grid-cols-2 gap-[2px]">
          {visible.map((photo, index) => renderPhotoTile(photo, index, "aspect-square w-full"))}
        </div>
      );
    }
    if (collage.layout === "triple") {
      if (state.tripleLayout === "tall-left") {
        const [first, second, third] = visible;
        return (
          <div className="flex aspect-[16/10] w-full gap-[2px]">
            {first ? (
              <div className="w-1/2">{renderPhotoTile(first, 0, "h-full w-full")}</div>
            ) : null}
            <div className="flex w-1/2 flex-col gap-[2px]">
              {second ? renderPhotoTile(second, 1, "min-h-0 flex-1") : null}
              {third ? renderPhotoTile(third, 2, "min-h-0 flex-1") : null}
            </div>
          </div>
        );
      }
      const [first, second, third] = visible;
      return (
        <div className="flex w-full flex-col gap-[2px]">
          {first ? renderPhotoTile(first, 0, "aspect-[16/9] w-full") : null}
          <div className="grid grid-cols-2 gap-[2px]">
            {second ? renderPhotoTile(second, 1, "aspect-[4/3] w-full") : null}
            {third ? renderPhotoTile(third, 2, "aspect-[4/3] w-full") : null}
          </div>
        </div>
      );
    }
    if (collage.layout === "quad") {
      if (state.quadLayout === "top-plus-3") {
        const [first, ...rest] = visible;
        return (
          <div className="flex w-full flex-col gap-[2px]">
            {first ? renderPhotoTile(first, 0, "aspect-[16/9] w-full") : null}
            <div className="grid grid-cols-3 gap-[2px]">
              {rest.map((photo, index) =>
                renderPhotoTile(photo, index + 1, "aspect-square w-full"),
              )}
            </div>
          </div>
        );
      }
      return (
        <div className="grid w-full grid-cols-2 gap-[2px]">
          {visible.map((photo, index) => renderPhotoTile(photo, index, "aspect-square w-full"))}
        </div>
      );
    }
    const topRow = visible.slice(0, 2);
    const bottomRow = visible.slice(2, 5);
    return (
      <div className="flex w-full flex-col gap-[2px]">
        <div className="grid grid-cols-2 gap-[2px]">
          {topRow.map((photo, index) => renderPhotoTile(photo, index, "aspect-[4/3] w-full"))}
        </div>
        <div className="grid grid-cols-3 gap-[2px]">
          {bottomRow.map((photo, index) =>
            renderPhotoTile(
              photo,
              index + 2,
              "aspect-square w-full",
              index === 2 ? collage.overflowCount : undefined,
            ),
          )}
        </div>
      </div>
    );
  };

  const domainLabel =
    formatDomainLabel(state.linkDomain) || formatDomainLabel(state.linkUrl);
  const ctaLabel = state.linkCta === "none" ? null : LINK_CTA_LABELS[state.linkCta];

  const linkImage = (className: string) =>
    state.linkImageDataUrl ? (
      <img
        src={state.linkImageDataUrl}
        alt={state.linkTitle || "Link preview"}
        className={cn("h-full w-full object-cover", className)}
      />
    ) : (
      <div
        aria-hidden="true"
        className={cn("flex h-full w-full items-center justify-center", className)}
        style={{ background: DEMO_GRADIENTS[1] }}
      >
        <ImagePlus className="size-8 text-white/80" />
      </div>
    );

  const linkText = (
    <>
      <p
        className="truncate text-xs uppercase tracking-wide"
        style={{ color: palette.secondary }}
      >
        {domainLabel || "EXAMPLE.COM"}
      </p>
      <p className="mt-0.5 line-clamp-2 text-base font-semibold leading-snug">
        {state.linkTitle.trim() || "Link title"}
      </p>
      <p
        className="mt-0.5 line-clamp-2 text-sm leading-snug"
        style={{ color: palette.secondary }}
      >
        {state.linkDescription.trim() || "Link description"}
      </p>
    </>
  );

  const ctaButton = ctaLabel ? (
    <span
      className="inline-flex shrink-0 items-center rounded-md px-3 py-1.5 text-sm font-semibold"
      style={{ background: palette.ctaBackground, color: palette.ctaText }}
    >
      {ctaLabel}
    </span>
  ) : null;

  const renderLinkCard = () =>
    state.linkLayout === "large" ? (
      <div className="px-3 pb-3">
        <div
          className="overflow-hidden rounded-md border"
          style={{ borderColor: palette.divider }}
        >
          <div className="aspect-[1.91/1] w-full">{linkImage("")}</div>
          <div className="px-3 py-2.5" style={{ background: palette.footerTint }}>
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">{linkText}</div>
              {ctaButton}
            </div>
          </div>
        </div>
      </div>
    ) : (
      <div className="px-3 pb-3">
        <div
          className="flex overflow-hidden rounded-md border"
          style={{ borderColor: palette.divider }}
        >
          <div className="aspect-square w-[118px] shrink-0 sm:w-[128px]">
            {linkImage("")}
          </div>
          <div
            className="flex min-w-0 flex-1 flex-col px-3 py-2.5"
            style={{ background: palette.footerTint }}
          >
            {linkText}
            {ctaButton ? <div className="mt-auto pt-2">{ctaButton}</div> : null}
          </div>
        </div>
      </div>
    );

  const selectedReactionDefs = REACTION_DEFS.filter((def) =>
    state.selectedReactions.includes(def.id),
  );
  const reactionTotal = formatEngagementCount(state.reactionCount);
  const commentTotal = formatEngagementCount(state.commentCount);
  const shareTotal = formatEngagementCount(state.shareCount);
  const engagementNotes = [
    parseEngagementCount(state.commentCount) > 0 ? `${commentTotal} comments` : null,
    parseEngagementCount(state.shareCount) > 0 ? `${shareTotal} shares` : null,
  ].filter(Boolean);

  const renderFooter = () => (
    <div>
      <div
        className="flex items-center justify-between gap-3 px-4 py-2.5 text-[15px]"
        style={{ color: palette.secondary }}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          {selectedReactionDefs.length > 0 ? (
            <span className="flex items-center" aria-hidden="true">
              {selectedReactionDefs.map((def, index) => (
                <span
                  key={def.id}
                  className="flex size-[18px] items-center justify-center rounded-full"
                  style={{
                    background: def.background,
                    color: def.foreground,
                    marginLeft: index === 0 ? 0 : -5,
                    boxShadow: `0 0 0 2px ${palette.card}`,
                    zIndex: selectedReactionDefs.length - index,
                  }}
                >
                  <def.Icon className="size-[11px]" />
                </span>
              ))}
            </span>
          ) : null}
          {parseEngagementCount(state.reactionCount) > 0 ? <span>{reactionTotal}</span> : null}
        </div>
        {engagementNotes.length > 0 ? (
          <span className="shrink-0 text-right">{engagementNotes.join(" · ")}</span>
        ) : null}
      </div>
      <div
        className="mx-4 flex border-t pt-1"
        style={{ borderColor: palette.divider }}
      >
        <button
          type="button"
          aria-pressed={state.selectedReactions.includes("like")}
          aria-label="Like"
          onClick={() => toggleReaction("like")}
          className="flex flex-1 items-center justify-center gap-2 rounded-md py-1.5 text-[15px] font-semibold transition-colors hover:bg-black/5"
          style={{
            color: state.selectedReactions.includes("like") ? LINK_BLUE : palette.secondary,
          }}
        >
          <ThumbsUp aria-hidden="true" className="size-5" />
          Like
        </button>
        <span
          className="flex flex-1 items-center justify-center gap-2 py-1.5 text-[15px] font-semibold"
          style={{ color: palette.secondary }}
        >
          <MessageCircle aria-hidden="true" className="size-5" />
          Comment
        </span>
        <span
          className="flex flex-1 items-center justify-center gap-2 py-1.5 text-[15px] font-semibold"
          style={{ color: palette.secondary }}
        >
          <CornerUpRight aria-hidden="true" className="size-5" />
          Share
        </span>
      </div>
    </div>
  );

  const metaParts = [
    state.sponsored ? "Sponsored" : null,
    state.timestamp.trim() || "2h",
  ].filter(Boolean);

  const preview = (
    <div
      ref={previewRef}
      className="rounded-xl p-3 sm:p-4"
      style={{
        width: state.viewport === "desktop" ? 540 : 390,
        maxWidth: "100%",
        background: palette.frame,
      }}
    >
      <article
        className="overflow-hidden rounded-lg shadow-sm"
        style={{ background: palette.card, color: palette.text }}
        aria-label="Facebook post preview"
      >
        <header className="flex items-start gap-2.5 px-4 pt-3">
          {state.avatarDataUrl ? (
            <img
              src={state.avatarDataUrl}
              alt=""
              className="size-10 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
              style={{ background: "linear-gradient(135deg,#1877f2,#7b2ff7)" }}
            >
              {initials}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-1 text-[15px] font-semibold leading-tight">
              <span className="truncate">{state.pageName.trim() || "Your Page"}</span>
              {state.verified ? (
                <BadgeCheck
                  aria-label="Verified page"
                  className="size-4 shrink-0"
                  style={{ fill: LINK_BLUE, color: "#ffffff" }}
                />
              ) : null}
            </p>
            <p
              className="mt-0.5 flex flex-wrap items-center gap-1 text-[13px] leading-tight"
              style={{ color: palette.secondary }}
            >
              <span>{metaParts.join(" · ")}</span>
              <span aria-hidden="true">·</span>
              <AudienceIcon aria-label={audienceMeta.label} className="size-3.5" />
            </p>
          </div>
        </header>

        {activeColored ? (
          <div
            className="mt-3 flex min-h-[220px] items-center justify-center px-8 py-10 text-center"
            style={{ background: activeColored.background }}
          >
            <p className="whitespace-pre-wrap text-[22px] font-semibold leading-snug text-white">
              {state.caption}
            </p>
          </div>
        ) : (
          <div className="px-4 pb-3 pt-2 text-[15px] leading-normal">
            {state.caption.trim() ? (
              <p className="whitespace-pre-wrap">
                {renderCaptionTokens(visibleCaption)}
                {isTruncated && !state.captionExpanded ? (
                  <>
                    {" … "}
                    <button
                      type="button"
                      onClick={() => updateField("captionExpanded", true)}
                      className="font-semibold hover:underline"
                      style={{ color: palette.secondary }}
                    >
                      See more
                    </button>
                  </>
                ) : null}
                {isTruncated && state.captionExpanded ? (
                  <>
                    {" "}
                    <button
                      type="button"
                      onClick={() => updateField("captionExpanded", false)}
                      className="font-semibold hover:underline"
                      style={{ color: palette.secondary }}
                    >
                      See less
                    </button>
                  </>
                ) : null}
              </p>
            ) : (
              <p style={{ color: palette.secondary }}>Write post text to preview it here.</p>
            )}
          </div>
        )}

        {state.attachmentType === "photos" ? renderCollage() : null}
        {state.attachmentType === "link-card" ? renderLinkCard() : null}

        <div className="pb-2">{renderFooter()}</div>
      </article>
    </div>
  );

  const toolbarExtra = (
    <>
      <div className="inline-flex items-center gap-1 rounded-md border bg-muted p-0.5" role="group" aria-label="Facebook theme">
        <SegButton active={state.theme === "light"} onClick={() => updateField("theme", "light")}>
          <Sun aria-hidden="true" className="size-3.5" />
          Light
        </SegButton>
        <SegButton active={state.theme === "dark"} onClick={() => updateField("theme", "dark")}>
          <Moon aria-hidden="true" className="size-3.5" />
          Dark
        </SegButton>
      </div>
      <div className="inline-flex items-center gap-1 rounded-md border bg-muted p-0.5" role="group" aria-label="Preview width">
        <SegButton
          active={state.viewport === "desktop"}
          onClick={() => updateField("viewport", "desktop")}
        >
          <Monitor aria-hidden="true" className="size-3.5" />
          Desktop 540px
        </SegButton>
        <SegButton
          active={state.viewport === "mobile"}
          onClick={() => updateField("viewport", "mobile")}
        >
          <Smartphone aria-hidden="true" className="size-3.5" />
          Mobile 390px
        </SegButton>
      </div>
    </>
  );

  return (
    <PreviewWorkspace
      title="Facebook Post & Link Card Previewer"
      description="Preview a Facebook post with its photo collage or link card, the See more fold, colored status backgrounds, reactions, and light or dark themes."
      badge="Facebook"
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="facebook-post-preview.png"
      onShare={buildShareLink}
      onReset={reset}
      onApplyBrand={applyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}
