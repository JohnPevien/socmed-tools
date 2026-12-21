import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import {
  BadgeCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  FileText,
  Globe,
  Heart,
  Image as ImageIcon,
  Lightbulb,
  Link2,
  Lock,
  Maximize2,
  MessageSquare,
  Monitor,
  Moon,
  PartyPopper,
  Plus,
  Repeat2,
  SendHorizonal,
  Smartphone,
  Sun,
  ThumbsUp,
  Trash2,
  Upload,
  Users,
  type LucideIcon,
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
import type { PdfPageImage } from "./pdf-pages";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  LINKEDIN_MAX_CHARS,
  MAX_SLIDES,
  appendSlides,
  clampSlideCount,
  computeLinkedInFold,
  formatLinkedInCount,
  parseSlideCountInput,
  tokenizeLinkedInText,
  truncateHeadline,
  type LinkedInToken,
  type LinkedInViewport,
} from "./helpers";

type ConnectionDegree = "1st" | "2nd" | "3rd+";
type AudienceKind = "globe" | "users" | "lock";
type AttachmentKind = "none" | "document" | "image" | "link-card";
type LinkedInTheme = "light" | "dark";
type ReactionKind = "like" | "celebrate" | "insightful" | "support";
type SlideAspect = "1:1" | "4:5" | "16:9";

interface CarouselSlide {
  id: string;
  kind: "text" | "image";
  title: string;
  body: string;
  accent: string;
  imageDataUrl: string;
}

interface LinkedInPreviewerState extends Record<string, unknown> {
  authorName: string;
  headline: string;
  connectionDegree: ConnectionDegree;
  audience: AudienceKind;
  timestamp: string;
  verified: boolean;
  avatarDataUrl: string;
  postBody: string;
  viewport: LinkedInViewport;
  theme: LinkedInTheme;
  attachmentType: AttachmentKind;
  documentTitle: string;
  slideAspect: SlideAspect;
  slides: CarouselSlide[];
  imageDataUrl: string;
  imageAlt: string;
  linkTitle: string;
  linkDomain: string;
  linkImageDataUrl: string;
  reactionType: ReactionKind;
  reactionCount: number;
  commentCount: number;
  repostCount: number;
}

const SLIDE_ACCENTS = ["#0a66c2", "#7b61ff", "#e8590c", "#0e9f6e", "#d6336c", "#111827"];

const DEFAULT_POST_BODY = [
  "I rewrote our onboarding flow over one weekend and measured everything.",
  "Activation jumped 38% in two weeks while setup tickets fell by a third.",
  "Here is the exact checklist we used, step by step.",
  "First, we deleted every optional field from signup and watched completion climb before touching anything else.",
  "Second, we moved the template picker to after the first win, not before it.",
  "",
  "Steal the checklist, then tell me what you would test first.",
  "#buildinpublic #productdesign",
].join("\n");

const DEFAULT_STATE: LinkedInPreviewerState = {
  authorName: "Maya Chen",
  headline: "Staff Product Designer | Building calm onboarding flows for distributed teams",
  connectionDegree: "2nd",
  audience: "globe",
  timestamp: "2h",
  verified: false,
  avatarDataUrl: "",
  postBody: DEFAULT_POST_BODY,
  viewport: "desktop",
  theme: "light",
  attachmentType: "document",
  documentTitle: "Onboarding, Rewritten — A Field Guide",
  slideAspect: "1:1",
  slides: [
    {
      id: "slide-1",
      kind: "text",
      title: "From signup to first win in one weekend",
      body: "We deleted every optional field, moved the template picker after the aha moment, and measured each step before changing a thing.",
      accent: "#0a66c2",
      imageDataUrl: "",
    },
    {
      id: "slide-2",
      kind: "text",
      title: "The only metric that predicted retention",
      body: "Accounts that invited a teammate in week one retained at 3.2x the rate of solo accounts. Everything else was noise.",
      accent: "#7b61ff",
      imageDataUrl: "",
    },
    {
      id: "slide-3",
      kind: "text",
      title: "Two experiments we killed (and why)",
      body: "Gamified badges lifted clicks but not activation. The concierge onboarding call worked — it just did not scale past 40 seats.",
      accent: "#e8590c",
      imageDataUrl: "",
    },
    {
      id: "slide-4",
      kind: "text",
      title: "Steal the checklist",
      body: "1. Remove optional fields\n2. First win before setup\n3. Invite prompt at the aha\n\nSave this for your next onboarding pass.",
      accent: "#0e9f6e",
      imageDataUrl: "",
    },
  ],
  imageDataUrl: "",
  imageAlt: "",
  linkTitle: "The calm onboarding playbook",
  linkDomain: "example.com",
  linkImageDataUrl: "",
  reactionType: "like",
  reactionCount: 1247,
  commentCount: 89,
  repostCount: 12,
};

const REACTION_META: Record<ReactionKind, { label: string; icon: LucideIcon; color: string }> = {
  like: { label: "Like", icon: ThumbsUp, color: "#378fe9" },
  celebrate: { label: "Celebrate", icon: PartyPopper, color: "#6dae4f" },
  insightful: { label: "Insightful", icon: Lightbulb, color: "#df704d" },
  support: { label: "Support", icon: Heart, color: "#b04f9e" },
};

const AUDIENCE_META: Record<AudienceKind, { label: string; icon: LucideIcon }> = {
  globe: { label: "Anyone", icon: Globe },
  users: { label: "Connections only", icon: Users },
  lock: { label: "Only me", icon: Lock },
};

function makeSlideId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function makeTextSlide(index: number): CarouselSlide {
  return {
    id: makeSlideId(),
    kind: "text",
    title: `Slide ${index + 1}`,
    body: "",
    accent: SLIDE_ACCENTS[index % SLIDE_ACCENTS.length],
    imageDataUrl: "",
  };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(reader.error ?? new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  const initials = parts.map((part) => part.charAt(0).toUpperCase()).join("");
  return initials || "?";
}

interface SegmentedOption {
  value: string;
  label: string;
  icon?: LucideIcon;
}

function SegmentedControl({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: SegmentedOption[];
  onChange: (value: string) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center rounded-md border bg-muted p-0.5"
    >
      {options.map((option) => {
        const Icon = option.icon;
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium text-muted-foreground transition-colors",
              selected && "bg-background text-foreground shadow-sm",
            )}
          >
            {Icon ? <Icon aria-hidden="true" className="size-3.5" /> : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function ControlSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg border bg-card p-3">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function FieldLabel({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <Label htmlFor={htmlFor} className="mb-1.5 block text-xs text-muted-foreground">
      {children}
    </Label>
  );
}

function renderToken(token: LinkedInToken, linkColor: string, key: number): ReactNode {
  if (token.kind === "text") return <span key={key}>{token.value}</span>;
  return (
    <span
      key={key}
      className={token.kind === "url" ? "break-all" : undefined}
      style={{ color: linkColor, fontWeight: token.kind === "url" ? 400 : 600 }}
    >
      {token.value}
    </span>
  );
}

function parseCountInput(raw: string): number {
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? Math.max(0, Math.floor(parsed)) : 0;
}

export default function LinkedInPostPreviewer() {
  const { state, setState, updateField, reset, buildShareLink } = useToolState(
    "linkedin-post-previewer",
    DEFAULT_STATE,
  );
  const { profile } = useBrandProfile();
  const previewRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<HTMLDivElement>(null);
  const slideUploadRef = useRef<HTMLInputElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const [pagesInput, setPagesInput] = useState(() => String(DEFAULT_STATE.slides.length));
  const [slideUploadError, setSlideUploadError] = useState<string | null>(null);

  const hasAttachment = state.attachmentType !== "none";
  const fold = useMemo(
    () => computeLinkedInFold(state.postBody, state.viewport, hasAttachment),
    [state.postBody, state.viewport, hasAttachment],
  );
  const headline = useMemo(
    () => truncateHeadline(state.headline, state.viewport),
    [state.headline, state.viewport],
  );
  const showFolded = fold.isTruncated && !expanded;
  const visibleTokens = useMemo(
    () => tokenizeLinkedInText(showFolded ? fold.visibleText : state.postBody),
    [showFolded, fold.visibleText, state.postBody],
  );

  const slides = state.slides;
  const safeSlideIndex =
    slides.length > 0 ? Math.min(slideIndex, slides.length - 1) : 0;
  const currentSlide = slides[safeSlideIndex] as CarouselSlide | undefined;

  // Keep the Pages text in sync when the slide count changes externally
  // (add/remove/upload/reset). While the field is cleared mid-edit the
  // count does not change, so this does not fight the user's typing.
  useEffect(() => {
    setPagesInput(String(slides.length));
  }, [slides.length]);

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
      authorName: profile.displayName || prev.authorName,
      headline: profile.headline || prev.headline,
      avatarDataUrl: profile.avatarDataUrl || prev.avatarDataUrl,
      verified: hasBrandFields ? profile.verified : prev.verified,
    }));
  };

  const handleReset = () => {
    reset();
    setSlideIndex(0);
    setExpanded(false);
    setPagesInput(String(DEFAULT_STATE.slides.length));
  };

  const updateSlide = (id: string, patch: Partial<CarouselSlide>) => {
    updateField(
      "slides",
      state.slides.map((slide) => (slide.id === id ? { ...slide, ...patch } : slide)),
    );
  };

  const setSlideCount = (target: number) => {
    const clamped = clampSlideCount(target);
    if (clamped > slides.length) {
      const additions = Array.from({ length: clamped - slides.length }, (_, offset) =>
        makeTextSlide(slides.length + offset),
      );
      updateField("slides", appendSlides(slides, additions));
    } else if (clamped < slides.length) {
      updateField("slides", slides.slice(0, clamped));
      setSlideIndex((prev) => Math.min(prev, Math.max(0, clamped - 1)));
    }
  };

  const handlePagesChange = (raw: string) => {
    setPagesInput(raw);
    const parsed = parseSlideCountInput(raw);
    if (parsed === null) return;
    setSlideCount(parsed);
  };

  const handlePagesBlur = () => {
    if (parseSlideCountInput(pagesInput) === null) {
      setPagesInput(String(slides.length));
    }
  };

  const removeSlide = (id: string) => {
    const next = slides.filter((slide) => slide.id !== id);
    updateField("slides", next);
    setSlideIndex((prev) => Math.min(prev, Math.max(0, next.length - 1)));
  };

  const moveSlide = (id: string, direction: -1 | 1) => {
    const index = slides.findIndex((slide) => slide.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= slides.length) return;
    const next = [...slides];
    const current = next[index] as CarouselSlide;
    next[index] = next[target] as CarouselSlide;
    next[target] = current;
    updateField("slides", next);
  };

  const handleSlideUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;
    setSlideUploadError(null);
    const newSlides: CarouselSlide[] = [];
    const failures: string[] = [];
    let rasterizePdf: ((file: File) => Promise<PdfPageImage[]>) | null = null;
    for (const file of files) {
      const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
      if (isPdf) {
        try {
          rasterizePdf ??= (await import("./pdf-pages")).rasterizePdf;
          const pages = await rasterizePdf(file);
          if (pages.length === 0) {
            failures.push(file.name);
            continue;
          }
          for (const page of pages) {
            newSlides.push({
              id: makeSlideId(),
              kind: "image" as const,
              title: `${file.name} — page ${page.pageNumber}`,
              body: "",
              accent: SLIDE_ACCENTS[0] as string,
              imageDataUrl: page.dataUrl,
            });
          }
        } catch {
          failures.push(file.name);
        }
      } else if (file.type.startsWith("image/")) {
        try {
          const dataUrl = await readFileAsDataUrl(file);
          if (dataUrl) {
            newSlides.push({
              id: makeSlideId(),
              kind: "image" as const,
              title: file.name,
              body: "",
              accent: SLIDE_ACCENTS[0] as string,
              imageDataUrl: dataUrl,
            });
          } else {
            failures.push(file.name);
          }
        } catch {
          failures.push(file.name);
        }
      } else {
        failures.push(file.name);
      }
    }
    if (newSlides.length > 0) {
      setState((prev) => ({
        ...prev,
        slides: appendSlides(prev.slides, newSlides),
      }));
    }
    if (failures.length > 0) {
      setSlideUploadError(
        `Could not add ${failures.length === 1 ? failures[0] : `${failures.length} files`} — only images and unlocked, uncorrupted PDFs can be added as slides.`,
      );
    }
  };

  const toggleFullscreen = () => {
    const element = viewerRef.current;
    if (!element) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    } else {
      void element.requestFullscreen().catch(() => undefined);
    }
  };

  const dark = state.theme === "dark";
  const t = dark
    ? {
        canvas: "#000000",
        card: "#1b1f23",
        text: "#ffffff",
        subtext: "rgba(255,255,255,0.6)",
        border: "rgba(255,255,255,0.12)",
        footer: "#24282d",
        link: "#70b5f9",
        placeholder: "rgba(255,255,255,0.08)",
      }
    : {
        canvas: "#f4f2ee",
        card: "#ffffff",
        text: "#191919",
        subtext: "rgba(0,0,0,0.6)",
        border: "rgba(0,0,0,0.08)",
        footer: "#f4f2ee",
        link: "#0a66c2",
        placeholder: "rgba(0,0,0,0.05)",
      };

  const authorControls = (
    <ControlSection title="Author">
      <ImageDropzone
        label="Author avatar"
        compact
        value={state.avatarDataUrl || null}
        onChange={(url) => updateField("avatarDataUrl", url ?? "")}
      />
      <div>
        <FieldLabel htmlFor="li-author-name">Full name</FieldLabel>
        <Input
          id="li-author-name"
          value={state.authorName}
          onChange={(event) => updateField("authorName", event.target.value)}
          placeholder="Maya Chen"
        />
      </div>
      <div>
        <FieldLabel htmlFor="li-author-headline">Headline</FieldLabel>
        <Textarea
          id="li-author-headline"
          rows={2}
          value={state.headline}
          onChange={(event) => updateField("headline", event.target.value)}
          placeholder="Staff Product Designer | Building calm software"
        />
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <span className="text-xs tabular-nums text-muted-foreground">
            {state.headline.length} chars · {state.viewport} limit {headline.limit}
          </span>
          {headline.isTruncated ? (
            <Badge variant="destructive">Truncated on {state.viewport}</Badge>
          ) : null}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <FieldLabel htmlFor="li-degree">Connection</FieldLabel>
          <Select
            id="li-degree"
            value={state.connectionDegree}
            onChange={(event) =>
              updateField("connectionDegree", event.target.value as ConnectionDegree)
            }
          >
            <option value="1st">1st</option>
            <option value="2nd">2nd</option>
            <option value="3rd+">3rd+</option>
          </Select>
        </div>
        <div>
          <FieldLabel htmlFor="li-audience">Audience</FieldLabel>
          <Select
            id="li-audience"
            value={state.audience}
            onChange={(event) => updateField("audience", event.target.value as AudienceKind)}
          >
            <option value="globe">Anyone</option>
            <option value="users">Connections only</option>
            <option value="lock">Only me</option>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-2 items-end gap-3">
        <div>
          <FieldLabel htmlFor="li-timestamp">Timestamp</FieldLabel>
          <Input
            id="li-timestamp"
            value={state.timestamp}
            onChange={(event) => updateField("timestamp", event.target.value)}
            placeholder="2h"
          />
        </div>
        <div className="flex items-center justify-between rounded-md border px-3 py-2">
          <span className="text-xs font-medium">Verified badge</span>
          <Switch
            aria-label="Verified badge"
            checked={state.verified}
            onCheckedChange={(value) => updateField("verified", value)}
          />
        </div>
      </div>
    </ControlSection>
  );

  const foldReasonLabel =
    fold.foldReason === "char-limit"
      ? "character limit"
      : fold.foldReason === "line-break"
        ? "line break"
        : fold.foldReason === "attachment"
          ? "attachment tightening"
          : "";

  const bodyControls = (
    <ControlSection title="Post body">
      <Textarea
        aria-label="Post body"
        rows={8}
        value={state.postBody}
        onChange={(event) => updateField("postBody", event.target.value)}
        placeholder="Write your post…"
      />
      <CharCountBar
        current={state.postBody.length}
        max={LINKEDIN_MAX_CHARS}
        foldAt={fold.foldAt}
        label={`Post body (${state.viewport})`}
      />
      <p className="text-xs text-muted-foreground">
        {fold.isTruncated
          ? `Folds on ${state.viewport} after ${fold.foldAt} chars / ${fold.lineLimit} lines (${foldReasonLabel}).`
          : "No fold — the whole post fits the preview."}
      </p>
      <p className="text-xs text-muted-foreground">
        Tip: click …see more in the preview to expand the post.
      </p>
    </ControlSection>
  );

  const slideEditors = slides.map((slide, index) => (
    <div key={slide.id} className="space-y-2 rounded-md border p-2">
      <div className="flex items-center gap-1.5">
        <span className="text-xs font-semibold tabular-nums">#{index + 1}</span>
        <Badge variant="secondary">{slide.kind === "text" ? "Text slide" : "Image"}</Badge>
        <span className="flex-1" />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="size-7 p-0"
          aria-label={`Move slide ${index + 1} up`}
          disabled={index === 0}
          onClick={() => moveSlide(slide.id, -1)}
        >
          <ChevronUp aria-hidden="true" className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="size-7 p-0"
          aria-label={`Move slide ${index + 1} down`}
          disabled={index === slides.length - 1}
          onClick={() => moveSlide(slide.id, 1)}
        >
          <ChevronDown aria-hidden="true" className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="size-7 p-0 text-destructive hover:text-destructive"
          aria-label={`Remove slide ${index + 1}`}
          onClick={() => removeSlide(slide.id)}
        >
          <Trash2 aria-hidden="true" className="size-4" />
        </Button>
      </div>
      {slide.kind === "text" ? (
        <>
          <Input
            aria-label={`Slide ${index + 1} title`}
            value={slide.title}
            onChange={(event) => updateSlide(slide.id, { title: event.target.value })}
            placeholder="Slide title"
          />
          <Textarea
            aria-label={`Slide ${index + 1} body`}
            rows={3}
            value={slide.body}
            onChange={(event) => updateSlide(slide.id, { body: event.target.value })}
            placeholder="Slide body text…"
          />
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Accent</span>
            {SLIDE_ACCENTS.map((accent) => (
              <button
                key={accent}
                type="button"
                aria-label={`Slide accent ${accent}`}
                aria-pressed={slide.accent === accent}
                onClick={() => updateSlide(slide.id, { accent })}
                className={cn(
                  "size-6 rounded-full border border-black/10",
                  slide.accent === accent && "ring-2 ring-ring ring-offset-1",
                )}
                style={{ backgroundColor: accent }}
              />
            ))}
            <input
              type="color"
              aria-label={`Slide ${index + 1} custom accent color`}
              value={slide.accent}
              onChange={(event) => updateSlide(slide.id, { accent: event.target.value })}
              className="h-7 w-9 cursor-pointer rounded border bg-transparent p-0"
            />
          </div>
        </>
      ) : slide.imageDataUrl ? (
        <img
          src={slide.imageDataUrl}
          alt={slide.title}
          className="max-h-28 w-full rounded bg-muted object-contain"
        />
      ) : null}
    </div>
  ));

  const attachmentControls = (
    <ControlSection title="Attachment">
      <SegmentedControl
        label="Attachment type"
        value={state.attachmentType}
        options={[
          { value: "none", label: "None" },
          { value: "document", label: "Document" },
          { value: "image", label: "Image" },
          { value: "link-card", label: "Link card" },
        ]}
        onChange={(value) => updateField("attachmentType", value as AttachmentKind)}
      />
      {state.attachmentType === "document" ? (
        <>
          <div>
            <FieldLabel htmlFor="li-doc-title">Document title</FieldLabel>
            <Input
              id="li-doc-title"
              value={state.documentTitle}
              onChange={(event) => updateField("documentTitle", event.target.value)}
              placeholder="Quarterly field guide"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="li-doc-pages">Pages</FieldLabel>
              <Input
                id="li-doc-pages"
                type="number"
                min={1}
                max={MAX_SLIDES}
                value={pagesInput}
                onChange={(event) => handlePagesChange(event.target.value)}
                onBlur={handlePagesBlur}
              />
            </div>
            <div>
              <span className="mb-1.5 block text-xs text-muted-foreground">Slide aspect</span>
              <SegmentedControl
                label="Slide aspect"
                value={state.slideAspect}
                options={[
                  { value: "1:1", label: "1:1" },
                  { value: "4:5", label: "4:5" },
                  { value: "16:9", label: "16:9" },
                ]}
                onChange={(value) => updateField("slideAspect", value as SlideAspect)}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={slides.length >= MAX_SLIDES}
              onClick={() =>
                updateField("slides", appendSlides(slides, [makeTextSlide(slides.length)]))
              }
            >
              <Plus aria-hidden="true" />
              Add text slide
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={slides.length >= MAX_SLIDES}
              onClick={() => slideUploadRef.current?.click()}
            >
              <Upload aria-hidden="true" />
              Upload pages
            </Button>
            <input
              ref={slideUploadRef}
              type="file"
              accept="image/*,application/pdf,.pdf"
              multiple
              className="sr-only"
              aria-hidden="true"
              tabIndex={-1}
              onChange={handleSlideUpload}
            />
            {slideUploadError ? (
              <p role="alert" className="text-xs text-destructive">
                {slideUploadError}
              </p>
            ) : null}
          </div>
          {slides.length > 0 ? (
            <div className="space-y-2">{slideEditors}</div>
          ) : (
            <p className="text-xs text-muted-foreground">
              No slides yet. Add a text slide, upload slide images, or drop a PDF to render its pages.
            </p>
          )}
        </>
      ) : state.attachmentType === "image" ? (
        <>
          <ImageDropzone
            label="Post image"
            hint="Drag & drop or click to browse"
            value={state.imageDataUrl || null}
            onChange={(url) => updateField("imageDataUrl", url ?? "")}
          />
          <div>
            <FieldLabel htmlFor="li-image-alt">Alt text</FieldLabel>
            <Input
              id="li-image-alt"
              value={state.imageAlt}
              onChange={(event) => updateField("imageAlt", event.target.value)}
              placeholder="Describe the image for screen readers"
            />
          </div>
        </>
      ) : state.attachmentType === "link-card" ? (
        <>
          <ImageDropzone
            label="Link thumbnail (1.91:1)"
            compact
            value={state.linkImageDataUrl || null}
            onChange={(url) => updateField("linkImageDataUrl", url ?? "")}
          />
          <div>
            <FieldLabel htmlFor="li-link-title">Link title</FieldLabel>
            <Input
              id="li-link-title"
              value={state.linkTitle}
              onChange={(event) => updateField("linkTitle", event.target.value)}
              placeholder="Article headline"
            />
          </div>
          <div>
            <FieldLabel htmlFor="li-link-domain">Domain</FieldLabel>
            <Input
              id="li-link-domain"
              value={state.linkDomain}
              onChange={(event) => updateField("linkDomain", event.target.value)}
              placeholder="example.com"
            />
          </div>
        </>
      ) : null}
    </ControlSection>
  );

  const reactionsControls = (
    <ControlSection title="Reactions & counts">
      <span className="mb-1.5 block text-xs text-muted-foreground">Top reaction</span>
      <SegmentedControl
        label="Top reaction"
        value={state.reactionType}
        options={[
          { value: "like", label: "Like", icon: ThumbsUp },
          { value: "celebrate", label: "Celebrate", icon: PartyPopper },
          { value: "insightful", label: "Insightful", icon: Lightbulb },
          { value: "support", label: "Support", icon: Heart },
        ]}
        onChange={(value) => updateField("reactionType", value as ReactionKind)}
      />
      <div className="grid grid-cols-3 gap-3">
        <div>
          <FieldLabel htmlFor="li-reaction-count">Reactions</FieldLabel>
          <Input
            id="li-reaction-count"
            type="number"
            min={0}
            value={state.reactionCount}
            onChange={(event) =>
              updateField("reactionCount", parseCountInput(event.target.value))
            }
          />
        </div>
        <div>
          <FieldLabel htmlFor="li-comment-count">Comments</FieldLabel>
          <Input
            id="li-comment-count"
            type="number"
            min={0}
            value={state.commentCount}
            onChange={(event) =>
              updateField("commentCount", parseCountInput(event.target.value))
            }
          />
        </div>
        <div>
          <FieldLabel htmlFor="li-repost-count">Reposts</FieldLabel>
          <Input
            id="li-repost-count"
            type="number"
            min={0}
            value={state.repostCount}
            onChange={(event) =>
              updateField("repostCount", parseCountInput(event.target.value))
            }
          />
        </div>
      </div>
    </ControlSection>
  );

  const controls = (
    <>
      {authorControls}
      {bodyControls}
      {attachmentControls}
      {reactionsControls}
    </>
  );

  const toolbarExtra = (
    <div className="flex flex-wrap items-center gap-2 py-1">
      <SegmentedControl
        label="Viewport"
        value={state.viewport}
        options={[
          { value: "desktop", label: "Desktop", icon: Monitor },
          { value: "mobile", label: "Mobile", icon: Smartphone },
        ]}
        onChange={(value) => updateField("viewport", value as LinkedInViewport)}
      />
      <SegmentedControl
        label="Theme"
        value={state.theme}
        options={[
          { value: "light", label: "Light", icon: Sun },
          { value: "dark", label: "Dark", icon: Moon },
        ]}
        onChange={(value) => updateField("theme", value as LinkedInTheme)}
      />
      <SegmentedControl
        label="Post fold"
        value={expanded ? "expanded" : "folded"}
        options={[
          { value: "folded", label: "Folded" },
          { value: "expanded", label: "Expanded" },
        ]}
        onChange={(value) => setExpanded(value === "expanded")}
      />
      {showFolded ? (
        <span className="text-xs text-muted-foreground">
          Preview folded — click …see more in the post to expand.
        </span>
      ) : null}
    </div>
  );

  const AudienceIcon = AUDIENCE_META[state.audience].icon;
  const primaryReaction = REACTION_META[state.reactionType];
  const secondaryReaction =
    state.reactionType === "like" ? REACTION_META.celebrate : REACTION_META.like;
  const PrimaryReactionIcon = primaryReaction.icon;
  const SecondaryReactionIcon = secondaryReaction.icon;
  const progressPercent =
    slides.length > 0 ? ((safeSlideIndex + 1) / slides.length) * 100 : 0;

  const documentPreview = (
    <div className="mt-3">
      <div className="flex items-center gap-2">
        <FileText
          aria-hidden="true"
          className="size-5 shrink-0"
          style={{ color: t.link }}
        />
        <span
          className="min-w-0 flex-1 truncate text-sm font-semibold"
          style={{ color: t.text }}
          title={state.documentTitle}
        >
          {state.documentTitle || "Untitled document"}
        </span>
        <span className="shrink-0 text-xs tabular-nums" style={{ color: t.subtext }}>
          {slides.length} {slides.length === 1 ? "page" : "pages"}
        </span>
      </div>
      <div
        ref={viewerRef}
        className="@container relative mt-2 overflow-hidden rounded-md bg-black"
        style={{ aspectRatio: state.slideAspect.replace(":", " / ") }}
      >
        {currentSlide ? (
          currentSlide.kind === "image" && currentSlide.imageDataUrl ? (
            <img
              src={currentSlide.imageDataUrl}
              alt={currentSlide.title}
              className="absolute inset-0 h-full w-full object-contain"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col overflow-hidden bg-white p-[7%] text-neutral-900">
              <div
                className="h-[1.5cqw] min-h-1 w-[14cqw] rounded-full"
                style={{ backgroundColor: currentSlide.accent }}
              />
              <h4 className="mt-[6%] text-[6.5cqw] font-bold leading-tight">
                {currentSlide.title || "Untitled slide"}
              </h4>
              <p className="mt-[4%] whitespace-pre-line text-[3.8cqw] leading-relaxed text-neutral-700">
                {currentSlide.body}
              </p>
              <span
                className="mt-auto text-[3.2cqw] font-semibold tabular-nums"
                style={{ color: currentSlide.accent }}
              >
                {safeSlideIndex + 1} / {slides.length}
              </span>
            </div>
          )
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/50">
            <FileText aria-hidden="true" className="size-10" />
            <span className="px-4 text-center text-sm">
              No slides yet — add a text slide or upload exported PDF pages.
            </span>
          </div>
        )}
        <button
          type="button"
          aria-label="Previous slide"
          disabled={safeSlideIndex === 0}
          onClick={() => setSlideIndex(Math.max(0, safeSlideIndex - 1))}
          className="absolute left-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white transition hover:bg-black/75 disabled:pointer-events-none disabled:opacity-0"
        >
          <ChevronLeft aria-hidden="true" className="size-5" />
        </button>
        <button
          type="button"
          aria-label="Next slide"
          disabled={safeSlideIndex >= slides.length - 1}
          onClick={() =>
            setSlideIndex(Math.min(Math.max(0, slides.length - 1), safeSlideIndex + 1))
          }
          className="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white transition hover:bg-black/75 disabled:pointer-events-none disabled:opacity-0"
        >
          <ChevronRight aria-hidden="true" className="size-5" />
        </button>
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-black/60 px-3 py-2 text-white">
          <span className="shrink-0 text-xs tabular-nums">
            Slide {slides.length > 0 ? safeSlideIndex + 1 : 0} / {slides.length}
          </span>
          <div
            role="progressbar"
            aria-label="Slide progress"
            aria-valuemin={0}
            aria-valuemax={slides.length}
            aria-valuenow={slides.length > 0 ? safeSlideIndex + 1 : 0}
            className="h-1 flex-1 overflow-hidden rounded-full bg-white/25"
          >
            <div
              className="h-full rounded-full bg-white transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <button
            type="button"
            aria-label="Toggle fullscreen"
            onClick={toggleFullscreen}
            className="shrink-0 rounded p-0.5 transition hover:bg-white/15"
          >
            <Maximize2 aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );

  const imagePreview = (
    <div className="mt-3">
      {state.imageDataUrl ? (
        <img
          src={state.imageDataUrl}
          alt={state.imageAlt}
          className="w-full rounded-md object-cover"
        />
      ) : (
        <div
          className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-md"
          style={{ backgroundColor: t.placeholder, color: t.subtext }}
        >
          <ImageIcon aria-hidden="true" className="size-10 opacity-60" />
          <span className="text-sm">No image uploaded</span>
        </div>
      )}
    </div>
  );

  const linkPreview = (
    <div
      className="mt-3 overflow-hidden rounded-md border"
      style={{ borderColor: t.border }}
    >
      <div className="relative aspect-[1.91/1] w-full" style={{ backgroundColor: t.footer }}>
        {state.linkImageDataUrl ? (
          <img
            src={state.linkImageDataUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{ color: t.subtext }}
          >
            <Link2 aria-hidden="true" className="size-10 opacity-50" />
          </div>
        )}
      </div>
      <div className="px-3 py-2.5" style={{ backgroundColor: t.footer }}>
        <p
          className="line-clamp-2 text-sm font-semibold leading-snug"
          style={{ color: t.text }}
        >
          {state.linkTitle || "Untitled link"}
        </p>
        <p className="mt-0.5 flex items-center gap-1 text-xs" style={{ color: t.subtext }}>
          <span className="truncate">{state.linkDomain || "example.com"}</span>
          <ExternalLink aria-hidden="true" className="size-3 shrink-0" />
        </p>
      </div>
    </div>
  );

  const countsBar = (
    <div
      className="mt-3 flex items-center justify-between text-[13px]"
      style={{ color: t.subtext }}
    >
      <span className="flex items-center gap-1.5">
        <span className="flex -space-x-1.5">
          <span
            className="flex size-5 items-center justify-center rounded-full"
            style={{
              backgroundColor: primaryReaction.color,
              boxShadow: `0 0 0 2px ${t.card}`,
            }}
          >
            <PrimaryReactionIcon aria-hidden="true" className="size-3 text-white" />
          </span>
          <span
            className="flex size-5 items-center justify-center rounded-full"
            style={{
              backgroundColor: secondaryReaction.color,
              boxShadow: `0 0 0 2px ${t.card}`,
            }}
          >
            <SecondaryReactionIcon aria-hidden="true" className="size-3 text-white" />
          </span>
        </span>
        <span className="tabular-nums">{formatLinkedInCount(state.reactionCount)}</span>
      </span>
      <span className="flex items-center gap-1 tabular-nums">
        <span>{formatLinkedInCount(state.commentCount)} comments</span>
        <span aria-hidden="true">•</span>
        <span>{formatLinkedInCount(state.repostCount)} reposts</span>
      </span>
    </div>
  );

  const actionButtonClass = cn(
    "flex flex-1 items-center justify-center gap-1.5 rounded py-1.5 text-sm font-medium transition-colors",
    dark ? "hover:bg-white/10" : "hover:bg-black/5",
  );

  const actionBar = (
    <div className="mt-2 flex border-t pt-1" style={{ borderColor: t.border }}>
      <button type="button" className={actionButtonClass} style={{ color: primaryReaction.color }}>
        <PrimaryReactionIcon aria-hidden="true" className="size-5" />
        {primaryReaction.label}
      </button>
      <button type="button" className={actionButtonClass} style={{ color: t.subtext }}>
        <MessageSquare aria-hidden="true" className="size-5" />
        Comment
      </button>
      <button type="button" className={actionButtonClass} style={{ color: t.subtext }}>
        <Repeat2 aria-hidden="true" className="size-5" />
        Repost
      </button>
      <button type="button" className={actionButtonClass} style={{ color: t.subtext }}>
        <SendHorizonal aria-hidden="true" className="size-5" />
        Send
      </button>
    </div>
  );

  const preview = (
    <div
      ref={previewRef}
      className="p-2 sm:p-3"
      style={{
        width: state.viewport === "mobile" ? 360 : 555,
        backgroundColor: t.canvas,
      }}
    >
      <div
        className="rounded-lg shadow-sm"
        style={{ backgroundColor: t.card, border: `1px solid ${t.border}` }}
      >
        <div className="px-3 py-3">
          <div className="flex items-start gap-3">
            {state.avatarDataUrl ? (
              <img
                src={state.avatarDataUrl}
                alt=""
                className="size-12 shrink-0 rounded-full object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="flex size-12 shrink-0 items-center justify-center rounded-full text-base font-semibold text-white"
                style={{ backgroundColor: "#0a66c2" }}
              >
                {initialsOf(state.authorName)}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span
                  className="truncate text-base font-semibold leading-tight"
                  style={{ color: t.text }}
                >
                  {state.authorName || "Your name"}
                </span>
                {state.verified ? (
                  <BadgeCheck
                    aria-label="Verified"
                    className="size-4 shrink-0"
                    style={{ color: t.link }}
                  />
                ) : null}
                <span
                  className="shrink-0 rounded-full border px-1.5 py-px text-[11px] font-medium leading-tight"
                  style={{ borderColor: t.border, color: t.subtext }}
                >
                  {state.connectionDegree}
                </span>
              </div>
              <p
                className="line-clamp-2 text-[13px] leading-snug"
                style={{ color: t.subtext }}
                title={state.headline}
              >
                {headline.display}
              </p>
              <p
                className="mt-0.5 flex items-center gap-1 text-xs"
                style={{ color: t.subtext }}
              >
                <span>{state.timestamp || "now"}</span>
                <span aria-hidden="true">•</span>
                <AudienceIcon aria-hidden="true" className="size-3.5" />
                <span className="sr-only">{AUDIENCE_META[state.audience].label}</span>
              </p>
            </div>
            <span
              className="flex shrink-0 items-center gap-0.5 pt-0.5 text-sm font-semibold"
              style={{ color: t.link }}
            >
              <Plus aria-hidden="true" className="size-4" />
              Follow
            </span>
          </div>

          <div
            className="mt-2.5 whitespace-pre-wrap break-words text-[15px] leading-[1.45]"
            style={{ color: t.text }}
          >
            {visibleTokens.map((token, index) => renderToken(token, t.link, index))}
            {showFolded ? (
              <>
                {" "}
                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  className="font-medium hover:underline"
                  style={{ color: t.subtext }}
                >
                  ...see more
                </button>
              </>
            ) : null}
          </div>

          {state.attachmentType === "document"
            ? documentPreview
            : state.attachmentType === "image"
              ? imagePreview
              : state.attachmentType === "link-card"
                ? linkPreview
                : null}

          {countsBar}
          {actionBar}
        </div>
      </div>
    </div>
  );

  return (
    <PreviewWorkspace
      title="LinkedIn Post & Document Previewer"
      description="Simulate the …see more fold, headline truncation, link cards, and PDF document carousels before you publish."
      badge="LinkedIn"
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="linkedin-post-preview.png"
      onShare={buildShareLink}
      onReset={handleReset}
      onApplyBrand={handleApplyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}
