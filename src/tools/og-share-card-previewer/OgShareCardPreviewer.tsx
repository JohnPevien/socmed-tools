import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Check,
  CheckCheck,
  ChevronDown,
  CircleCheck,
  CircleX,
  Copy,
  Image as ImageIcon,
  Link2,
  Moon,
  Sun,
  TriangleAlert,
} from "lucide-react";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import {
  ImageDropzone,
  type ImageDropzoneMeta,
} from "@/components/shared/ImageDropzone";
import { CharCountBar } from "@/components/shared/CharCountBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToolState } from "@/lib/use-tool-state";
import { useBrandProfile } from "@/lib/brand-context";
import { platformSpecs } from "@/data/platform-specs";
import { cn } from "@/lib/utils";
import {
  auditOgData,
  extractDomain,
  generateMetaTagsHtml,
  normalizeHexColor,
  parseHtmlMetaTags,
  type AuditItem,
  type ImageDimensions,
  type TwitterCardType,
} from "./helpers";

type PlatformView =
  | "all"
  | "facebook"
  | "x"
  | "linkedin"
  | "slack"
  | "discord"
  | "whatsapp"
  | "imessage";

type OgToolState = {
  title: string;
  description: string;
  url: string;
  siteName: string;
  imageUrl: string;
  imageDataUrl: string;
  faviconDataUrl: string;
  twitterCard: TwitterCardType;
  discordAccent: string;
  activePlatform: PlatformView;
  darkMode: boolean;
};

const DEFAULT_STATE: OgToolState = {
  title: "The Future of Social Media Preview Tools",
  description:
    "See exactly how your link will look before you share it — Open Graph previews for every major platform, generated entirely in your browser.",
  url: "https://www.example.com/blog/social-preview-tools",
  siteName: "Example Blog",
  imageUrl: "",
  imageDataUrl: "",
  faviconDataUrl: "",
  twitterCard: "summary_large_image",
  discordAccent: "#5865f2",
  activePlatform: "all",
  darkMode: false,
};

const PLATFORM_BUTTONS: { id: PlatformView; label: string }[] = [
  { id: "all", label: "All 7 Platforms" },
  { id: "facebook", label: "Facebook" },
  { id: "x", label: "X" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "slack", label: "Slack" },
  { id: "discord", label: "Discord" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "imessage", label: "iMessage" },
];

const ALL_VIEWS: PlatformView[] = PLATFORM_BUTTONS.map((item) => item.id);

const DISCORD_ACCENT_PRESETS = [
  "#5865f2",
  "#e74c3c",
  "#2ecc71",
  "#e67e22",
  "#9b59b6",
  "#1abc9c",
];

interface CardData {
  title: string;
  description: string;
  url: string;
  domain: string;
  siteName: string;
  imageSrc: string;
  faviconSrc: string;
  twitterCard: TwitterCardType;
  discordAccent: string;
  dark: boolean;
}

function OgImage({ src, className }: { src: string; className?: string }) {
  if (src) {
    return <img src={src} alt="" className={cn("object-cover", className)} />;
  }
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex items-center justify-center bg-gradient-to-br from-indigo-500 via-purple-500 to-rose-500 text-white",
        className,
      )}
    >
      <span className="flex flex-col items-center gap-1 opacity-90">
        <ImageIcon className="size-6" aria-hidden="true" />
        <span className="text-[11px] font-semibold tracking-widest">
          1200 × 630
        </span>
      </span>
    </div>
  );
}

function Favicon({
  src,
  siteName,
  className,
}: {
  src: string;
  siteName: string;
  className?: string;
}) {
  if (src) {
    return (
      <img
        src={src}
        alt=""
        className={cn("shrink-0 rounded object-cover", className)}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded bg-indigo-100 font-bold text-indigo-700",
        className,
      )}
    >
      {(siteName.trim().charAt(0) || "W").toUpperCase()}
    </span>
  );
}

function FacebookCard({ data }: { data: CardData }) {
  const { dark } = data;
  return (
    <article
      className={cn(
        "w-full overflow-hidden rounded-lg border shadow-sm",
        dark
          ? "border-[#3e4042] bg-[#242526] text-[#e4e6eb]"
          : "border-[#dddfe2] bg-white text-[#1c1e21]",
      )}
    >
      <OgImage src={data.imageSrc} className="aspect-[1200/630] w-full" />
      <div className={cn("px-3 py-2.5", dark ? "bg-[#3a3b3c]" : "bg-[#f0f2f5]")}>
        <p
          className={cn(
            "text-[11px] uppercase tracking-wide",
            dark ? "text-[#b0b3b8]" : "text-[#606770]",
          )}
        >
          {data.domain}
        </p>
        <h3 className="text-[17px] font-bold leading-snug line-clamp-2">{data.title}</h3>
        <p
          className={cn("text-sm line-clamp-1", dark ? "text-[#b0b3b8]" : "text-[#606770]")}
        >
          {data.description}
        </p>
      </div>
    </article>
  );
}

function XCard({ data }: { data: CardData }) {
  const { dark } = data;
  const shell = cn(
    "w-full overflow-hidden shadow-sm",
    dark
      ? "border-[#2f3336] bg-black text-white"
      : "border-[#cfd9de] bg-white text-[#0f1419]",
  );
  const muted = dark ? "text-[#71767b]" : "text-[#536471]";
  if (data.twitterCard === "summary") {
    return (
      <article className={cn(shell, "flex h-[124px] rounded-2xl border")}>
        <OgImage src={data.imageSrc} className="h-full w-28 shrink-0 sm:w-32" />
        <div className="min-w-0 flex-1 px-3 py-2.5">
          <h3 className="text-[15px] font-bold leading-snug line-clamp-2">{data.title}</h3>
          <p className={cn("text-sm line-clamp-2", muted)}>{data.description}</p>
          <p className={cn("mt-0.5 text-sm", muted)}>{data.domain}</p>
        </div>
      </article>
    );
  }
  return (
    <article className={cn(shell, "rounded-2xl border")}>
      <div className="relative">
        <OgImage src={data.imageSrc} className="aspect-[1200/630] w-full" />
        <span className="absolute bottom-2 left-2 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white">
          {data.domain}
        </span>
      </div>
      <div className="px-3 py-2.5">
        <h3 className="text-[15px] font-bold leading-snug line-clamp-1">{data.title}</h3>
        <p className={cn("text-sm line-clamp-1", muted)}>{data.description}</p>
        <p className={cn("text-sm", muted)}>{data.domain}</p>
      </div>
    </article>
  );
}

function LinkedInCard({ data }: { data: CardData }) {
  const { dark } = data;
  return (
    <article
      className={cn(
        "w-full overflow-hidden rounded-lg border shadow-sm",
        dark
          ? "border-[#3e4042] bg-[#242526] text-[#e4e6eb]"
          : "border-[#e0e0e0] bg-white text-[#191919]",
      )}
    >
      <OgImage src={data.imageSrc} className="aspect-[1200/630] w-full" />
      <div
        className={cn(
          "border-t px-3 py-2.5",
          dark ? "border-[#3e4042]" : "border-[#e8e8e8]",
        )}
      >
        <h3 className="text-[16px] font-semibold leading-snug line-clamp-1">{data.title}</h3>
        <p
          className={cn(
            "text-[11px] uppercase tracking-wide",
            dark ? "text-[#a3a3a3]" : "text-[#666666]",
          )}
        >
          {data.domain}
        </p>
      </div>
    </article>
  );
}

function SlackCard({ data }: { data: CardData }) {
  const { dark } = data;
  return (
    <article
      className={cn(
        "flex w-full gap-3 rounded-lg border p-3 shadow-sm",
        dark
          ? "border-[#3f4143] bg-[#232428] text-[#d1d2d3]"
          : "border-[#dddddd] bg-white text-[#1d1c1d]",
      )}
    >
      <span aria-hidden="true" className="w-1 shrink-0 rounded-full bg-[#1264a3]" />
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[13px] font-bold">
            <Favicon src={data.faviconSrc} siteName={data.siteName} className="size-4 text-[10px]" />
            <span className="truncate">{data.siteName}</span>
          </p>
          <h3
            className={cn(
              "mt-0.5 text-[15px] font-bold leading-snug line-clamp-2",
              dark ? "text-[#4aa3ff]" : "text-[#0562c7]",
            )}
          >
            {data.title}
          </h3>
          <p className={cn("text-[13px] leading-snug line-clamp-3", dark ? "text-[#ababad]" : "text-[#616061]")}>
            {data.description}
          </p>
        </div>
        <OgImage src={data.imageSrc} className="size-20 shrink-0 rounded-md" />
      </div>
    </article>
  );
}

function DiscordCard({ data }: { data: CardData }) {
  return (
    <div className="w-full rounded-xl bg-[#313338] p-4">
      <article className="flex overflow-hidden rounded-md border border-black/40 bg-[#2b2d31] shadow-sm">
        <span
          aria-hidden="true"
          className="w-1 shrink-0"
          style={{ backgroundColor: data.discordAccent }}
        />
        <div className="min-w-0 flex-1 p-3">
          <p className="text-xs font-semibold text-white">{data.siteName}</p>
          <h3 className="mt-0.5 text-[15px] font-semibold leading-snug text-[#00a8fc] line-clamp-2">
            {data.title}
          </h3>
          <p className="text-sm leading-snug text-[#dbdee1] line-clamp-3">{data.description}</p>
          <OgImage
            src={data.imageSrc}
            className="mt-2 aspect-[1200/630] w-full max-w-[400px] rounded-md"
          />
        </div>
      </article>
    </div>
  );
}

function WhatsAppCard({ data }: { data: CardData }) {
  const { dark } = data;
  return (
    <div
      className={cn(
        "flex w-full justify-center rounded-xl p-4",
        dark ? "bg-[#0b141a]" : "bg-[#ece5dd]",
      )}
    >
      <article
        className={cn(
          "w-[340px] max-w-full rounded-lg rounded-tr-none p-1.5 shadow-sm",
          dark ? "bg-[#005c4b]" : "bg-[#d9fdd3]",
        )}
      >
        <div
          className={cn(
            "overflow-hidden rounded-md",
            dark ? "bg-[#1f2c34]" : "bg-white",
          )}
        >
          <OgImage src={data.imageSrc} className="aspect-[1200/630] w-full" />
          <div className="px-2.5 py-2">
            <h3
              className={cn(
                "text-[15px] font-semibold leading-snug line-clamp-2",
                dark ? "text-[#e9edef]" : "text-[#111b21]",
              )}
            >
              {data.title}
            </h3>
            <p
              className={cn(
                "text-[13px] leading-snug line-clamp-2",
                dark ? "text-[#8696a0]" : "text-[#3b4a54]",
              )}
            >
              {data.description}
            </p>
            <p className="mt-0.5 text-[11px] uppercase tracking-wide text-[#8696a0]">
              {data.domain}
            </p>
          </div>
        </div>
        <p
          className={cn(
            "flex items-center gap-1 px-1 pt-1.5 text-xs",
            dark ? "text-[#a5e3d9]" : "text-[#027eb5]",
          )}
        >
          <Link2 className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{data.url.trim() || data.domain}</span>
        </p>
        <p
          className={cn(
            "flex items-center justify-end gap-1 px-1 text-[11px]",
            dark ? "text-[#aebbc2]" : "text-[#667781]",
          )}
        >
          10:24
          <CheckCheck className="size-4 text-[#53bdeb]" aria-hidden="true" />
        </p>
      </article>
    </div>
  );
}

function IMessageCard({ data }: { data: CardData }) {
  const { dark } = data;
  return (
    <div
      className={cn(
        "flex w-full justify-center rounded-xl p-4",
        dark ? "bg-black" : "bg-[#f5f5f7]",
      )}
    >
      <article
        className={cn(
          "w-[320px] max-w-full overflow-hidden rounded-[18px] border shadow-sm",
          dark ? "border-[#38383a]" : "border-[#d1d1d6]",
        )}
      >
        <OgImage src={data.imageSrc} className="aspect-[1200/630] w-full" />
        <div className={cn("px-3 py-2.5", dark ? "bg-[#2c2c2e]" : "bg-[#f2f2f7]")}>
          <h3
            className={cn(
              "text-sm font-semibold leading-snug line-clamp-2",
              dark ? "text-white" : "text-black",
            )}
          >
            {data.title}
          </h3>
          <p
            className={cn(
              "mt-0.5 flex items-center gap-1 text-[11px]",
              dark ? "text-[#98989f]" : "text-[#86868b]",
            )}
          >
            <Favicon src={data.faviconSrc} siteName={data.siteName} className="size-3.5 text-[8px]" />
            {data.domain}
          </p>
        </div>
      </article>
    </div>
  );
}

function auditIcon(status: AuditItem["status"]): ReactNode {
  if (status === "pass") {
    return <CircleCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden="true" />;
  }
  if (status === "warn") {
    return <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-500" aria-hidden="true" />;
  }
  return <CircleX className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />;
}

export default function OgShareCardPreviewer() {
  const { profile } = useBrandProfile();
  const { state, setState, updateField, reset, buildShareLink } = useToolState(
    "og-share-card-previewer",
    DEFAULT_STATE,
  );
  const previewRef = useRef<HTMLElement | null>(null);
  const snippetRef = useRef<HTMLTextAreaElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [pasteStatus, setPasteStatus] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const [accentDraft, setAccentDraft] = useState(state.discordAccent);
  const [probe, setProbe] = useState<{
    src: string;
    dims: ImageDimensions | null;
  } | null>(null);

  const view: PlatformView = ALL_VIEWS.includes(state.activePlatform)
    ? state.activePlatform
    : "all";
  const twitterCard: TwitterCardType =
    state.twitterCard === "summary" ? "summary" : "summary_large_image";
  const discordAccent =
    normalizeHexColor(state.discordAccent) ?? "#5865f2";
  const effectiveImageSrc = state.imageDataUrl || state.imageUrl.trim();
  const measuredDims: ImageDimensions | null =
    probe && probe.src === effectiveImageSrc ? probe.dims : null;

  const ogRecommended = platformSpecs.og.image;

  useEffect(() => {
    setAccentDraft(state.discordAccent);
  }, [state.discordAccent]);

  useEffect(() => {
    if (!effectiveImageSrc) return;
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled) {
        setProbe({
          src: effectiveImageSrc,
          dims: { width: img.naturalWidth, height: img.naturalHeight },
        });
      }
    };
    img.onerror = () => {
      if (!cancelled) setProbe({ src: effectiveImageSrc, dims: null });
    };
    img.src = effectiveImageSrc;
    return () => {
      cancelled = true;
    };
  }, [effectiveImageSrc]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const domain = extractDomain(state.url) || "example.com";
  const cardData: CardData = {
    title: state.title.trim() || "Your link title will appear here",
    description:
      state.description.trim() || "Your link description will appear here.",
    url: state.url,
    domain,
    siteName: state.siteName.trim() || domain,
    imageSrc: effectiveImageSrc,
    faviconSrc: state.faviconDataUrl,
    twitterCard,
    discordAccent,
    dark: state.darkMode,
  };

  const audit = useMemo(
    () =>
      auditOgData(
        {
          title: state.title,
          description: state.description,
          url: state.url,
          siteName: state.siteName,
          image: effectiveImageSrc,
          twitterCard,
        },
        measuredDims,
      ),
    [
      state.title,
      state.description,
      state.url,
      state.siteName,
      effectiveImageSrc,
      twitterCard,
      measuredDims,
    ],
  );
  const auditPassCount = audit.filter((item) => item.status === "pass").length;

  const metaHtml = useMemo(
    () =>
      generateMetaTagsHtml({
        title: state.title,
        description: state.description,
        url: state.url,
        siteName: state.siteName,
        image: state.imageUrl.trim(),
        twitterCard,
      }),
    [
      state.title,
      state.description,
      state.url,
      state.siteName,
      state.imageUrl,
      twitterCard,
    ],
  );

  const handleOgImageChange = (
    dataUrl: string | null,
    meta?: ImageDropzoneMeta,
  ) => {
    updateField("imageDataUrl", dataUrl ?? "");
    if (dataUrl && meta && meta.width > 0 && meta.height > 0) {
      setProbe({
        src: dataUrl,
        dims: { width: meta.width, height: meta.height },
      });
    }
  };

  const handleFaviconChange = (dataUrl: string | null) => {
    updateField("faviconDataUrl", dataUrl ?? "");
  };

  const handleImportPaste = () => {
    const parsed = parseHtmlMetaTags(pasteText);
    const patch: Partial<OgToolState> = {};
    let applied = 0;
    if (parsed.twitterCard) {
      patch.twitterCard = parsed.twitterCard;
      applied += 1;
    }
    if (parsed.title) {
      patch.title = parsed.title;
      applied += 1;
    }
    if (parsed.description) {
      patch.description = parsed.description;
      applied += 1;
    }
    if (parsed.url) {
      patch.url = parsed.url;
      applied += 1;
    }
    if (parsed.siteName) {
      patch.siteName = parsed.siteName;
      applied += 1;
    }
    if (parsed.image) {
      applied += 1;
      if (parsed.image.toLowerCase().startsWith("data:")) {
        patch.imageDataUrl = parsed.image;
        patch.imageUrl = "";
      } else {
        patch.imageUrl = parsed.image;
        patch.imageDataUrl = "";
      }
    }
    setState((prev) => ({ ...prev, ...patch }));
    setPasteStatus(
      applied > 0
        ? `Imported ${applied} field${applied === 1 ? "" : "s"} from the pasted HTML.`
        : "No Open Graph or meta tags found in the pasted HTML.",
    );
  };

  const handleApplyBrand = () => {
    const patch: Partial<OgToolState> = {};
    if (profile.displayName.trim()) patch.siteName = profile.displayName;
    if (profile.website.trim()) patch.url = profile.website;
    if (profile.avatarDataUrl) patch.faviconDataUrl = profile.avatarDataUrl;
    if (Object.keys(patch).length > 0) {
      setState((prev) => ({ ...prev, ...patch }));
    }
  };

  const handleCopySnippet = async () => {
    setCopyStatus(null);
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(metaHtml);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      snippetRef.current?.focus();
      snippetRef.current?.select();
      setCopyStatus(
        "Copy failed — the snippet is selected above; copy it manually with Ctrl+C.",
      );
    }
  };

  const handleAccentTextChange = (value: string) => {
    setAccentDraft(value);
    const normalized = normalizeHexColor(value);
    if (normalized) updateField("discordAccent", normalized);
  };

  const handleReset = () => {
    reset();
    setPasteStatus(null);
    setCopyStatus(null);
    setCopied(false);
  };

  const cardBlocks: { id: Exclude<PlatformView, "all">; label: string; node: ReactNode }[] = [
    { id: "facebook", label: "Facebook", node: <FacebookCard data={cardData} /> },
    {
      id: "x",
      label:
        twitterCard === "summary" ? "X — summary" : "X — summary_large_image",
      node: <XCard data={cardData} />,
    },
    { id: "linkedin", label: "LinkedIn", node: <LinkedInCard data={cardData} /> },
    { id: "slack", label: "Slack", node: <SlackCard data={cardData} /> },
    { id: "discord", label: "Discord", node: <DiscordCard data={cardData} /> },
    { id: "whatsapp", label: "WhatsApp", node: <WhatsAppCard data={cardData} /> },
    { id: "imessage", label: "iMessage", node: <IMessageCard data={cardData} /> },
  ];
  const visibleBlocks =
    view === "all" ? cardBlocks : cardBlocks.filter((block) => block.id === view);

  const controls = (
    <>
      <section className="rounded-lg border bg-muted/30 p-3">
        <button
          type="button"
          onClick={() => setPasteOpen((open) => !open)}
          aria-expanded={pasteOpen}
          className="flex w-full items-center justify-between text-left text-sm font-semibold"
        >
          <span>{"Paste <head> HTML meta tags"}</span>
          <ChevronDown
            aria-hidden="true"
            className={cn("size-4 transition-transform", pasteOpen && "rotate-180")}
          />
        </button>
        {pasteOpen ? (
          <div className="mt-3 space-y-2">
            <Textarea
              value={pasteText}
              onChange={(event) => setPasteText(event.target.value)}
              rows={7}
              placeholder={'<meta property="og:title" content="…" />'}
              aria-label="Paste head HTML meta tags"
              className="font-mono text-xs"
            />
            <Button
              size="sm"
              onClick={handleImportPaste}
              disabled={!pasteText.trim()}
            >
              Import meta tags
            </Button>
            {pasteStatus ? (
              <p aria-live="polite" className="text-xs text-muted-foreground">
                {pasteStatus}
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      <div className="space-y-2">
        <Label htmlFor="og-title">og:title</Label>
        <Input
          id="og-title"
          value={state.title}
          onChange={(event) => updateField("title", event.target.value)}
          placeholder="Your link title"
        />
        <CharCountBar current={state.title.trim().length} max={70} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="og-description">og:description</Label>
        <Textarea
          id="og-description"
          value={state.description}
          onChange={(event) => updateField("description", event.target.value)}
          rows={3}
          placeholder="Your link description"
        />
        <CharCountBar current={state.description.trim().length} max={160} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="og-url">Canonical URL (og:url)</Label>
        <Input
          id="og-url"
          value={state.url}
          onChange={(event) => updateField("url", event.target.value)}
          placeholder="https://example.com/page"
          inputMode="url"
        />
        <p className="text-xs text-muted-foreground">
          Displayed domain: <span className="font-medium text-foreground">{domain}</span>
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="og-site-name">og:site_name</Label>
        <Input
          id="og-site-name"
          value={state.siteName}
          onChange={(event) => updateField("siteName", event.target.value)}
          placeholder="Example Blog"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="twitter-card">twitter:card</Label>
        <Select
          id="twitter-card"
          value={twitterCard}
          onChange={(event) =>
            updateField(
              "twitterCard",
              event.target.value === "summary" ? "summary" : "summary_large_image",
            )
          }
          aria-label="Twitter card type"
        >
          <option value="summary_large_image">summary_large_image (wide image)</option>
          <option value="summary">summary (compact square thumbnail)</option>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>OG image</Label>
        <ImageDropzone
          value={state.imageDataUrl || null}
          onChange={handleOgImageChange}
          label="Upload OG image"
          hint={`${ogRecommended.width} × ${ogRecommended.height} (1.91:1) recommended`}
        />
        {measuredDims && state.imageDataUrl ? (
          <p className="text-xs text-muted-foreground">
            Uploaded image: {measuredDims.width} × {measuredDims.height}px — aim for{" "}
            {ogRecommended.width} × {ogRecommended.height} (1.91:1).
          </p>
        ) : null}
        <Input
          value={state.imageUrl}
          onChange={(event) => updateField("imageUrl", event.target.value)}
          placeholder="…or paste an og:image URL (https://…/og.jpg)"
          aria-label="og:image URL"
          inputMode="url"
        />
        {measuredDims && !state.imageDataUrl ? (
          <p className="text-xs text-muted-foreground">
            Image URL measures {measuredDims.width} × {measuredDims.height}px — aim for{" "}
            {ogRecommended.width} × {ogRecommended.height} (1.91:1).
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label>Favicon / site icon</Label>
        <ImageDropzone
          value={state.faviconDataUrl || null}
          onChange={handleFaviconChange}
          label="Upload favicon"
          hint="Shown by Slack and iMessage; a letter tile is used when empty"
          compact
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="discord-accent">Discord embed accent color</Label>
        <div className="flex items-center gap-2">
          <input
            id="discord-accent"
            type="color"
            value={discordAccent}
            onChange={(event) => updateField("discordAccent", event.target.value)}
            className="h-9 w-12 shrink-0 cursor-pointer rounded-md border border-input bg-background p-0.5"
            aria-label="Discord embed accent color picker"
          />
          <Input
            value={accentDraft}
            onChange={(event) => handleAccentTextChange(event.target.value)}
            onBlur={() => setAccentDraft(state.discordAccent)}
            placeholder="#5865f2"
            aria-label="Discord embed accent color hex"
            className="font-mono"
          />
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Accent presets">
          {DISCORD_ACCENT_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => updateField("discordAccent", preset)}
              aria-label={`Use accent ${preset}`}
              aria-pressed={discordAccent === preset}
              className={cn(
                "size-6 rounded-full border shadow-sm",
                discordAccent === preset && "ring-2 ring-ring ring-offset-2",
              )}
              style={{ backgroundColor: preset }}
            />
          ))}
        </div>
      </div>

      <section className="space-y-2 rounded-lg border p-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">OG audit checklist</h2>
          <Badge variant="secondary">
            {auditPassCount}/{audit.length} passed
          </Badge>
        </div>
        <ul className="space-y-2">
          {audit.map((item) => (
            <li key={item.id} className="flex gap-2">
              {auditIcon(item.status)}
              <div className="min-w-0">
                <p className="text-sm font-medium leading-tight">{item.label}</p>
                <p className="text-xs leading-snug text-muted-foreground">{item.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2 rounded-lg border p-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Generated meta tags</h2>
          <Button size="sm" variant="outline" onClick={handleCopySnippet}>
            {copied ? (
              <Check aria-hidden="true" />
            ) : (
              <Copy aria-hidden="true" />
            )}
            {copied ? "Copied" : "Copy snippet"}
          </Button>
        </div>
        <Textarea
          ref={snippetRef}
          value={metaHtml}
          readOnly
          rows={9}
          aria-label="Generated Open Graph meta tag snippet"
          className="font-mono text-xs"
        />
        <p className="text-xs text-muted-foreground">
          Paste into your page{" "}
          <span className="font-mono">{"<head>"}</span>. Uploaded images are
          preview-only — host the image and set its URL above to publish it.
        </p>
        {copyStatus ? (
          <p role="alert" className="text-xs text-destructive">
            {copyStatus}
          </p>
        ) : null}
      </section>
    </>
  );

  const toolbarExtra = (
    <div className="flex flex-wrap items-center gap-1.5">
      {PLATFORM_BUTTONS.map((item) => (
        <Button
          key={item.id}
          size="sm"
          variant={view === item.id ? "default" : "outline"}
          aria-pressed={view === item.id}
          onClick={() => updateField("activePlatform", item.id)}
        >
          {item.label}
        </Button>
      ))}
      <Button
        size="sm"
        variant="outline"
        onClick={() => updateField("darkMode", !state.darkMode)}
        aria-pressed={state.darkMode}
      >
        {state.darkMode ? (
          <Sun aria-hidden="true" />
        ) : (
          <Moon aria-hidden="true" />
        )}
        {state.darkMode ? "Light" : "Dark"}
      </Button>
    </div>
  );

  const preview = (
    <section
      ref={previewRef}
      className={cn(
        "w-[min(1120px,92vw)]",
        view !== "all" && "w-[min(560px,92vw)]",
      )}
    >
      {view === "all" ? (
        <div className="grid items-start gap-8 md:grid-cols-2">
          {visibleBlocks.map((block) => (
            <div key={block.id}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {block.label}
              </p>
              {block.node}
            </div>
          ))}
        </div>
      ) : (
        visibleBlocks.map((block) => (
          <div key={block.id}>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {block.label}
            </p>
            {block.node}
          </div>
        ))
      )}
    </section>
  );

  return (
    <PreviewWorkspace
      title="OG / Link Share Card Previewer"
      description="Preview how a link renders on Facebook, X, LinkedIn, Slack, Discord, WhatsApp, and iMessage — paste existing head meta tags to import them, audit the result, then copy production-ready Open Graph HTML."
      badge="7 platforms"
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="og-share-card-preview"
      onShare={buildShareLink}
      onReset={handleReset}
      onApplyBrand={handleApplyBrand}
      toolbarExtra={toolbarExtra}
      previewBgClassName={cn(
        "rounded-xl p-4",
        state.darkMode ? "bg-neutral-900/80" : "bg-white/60",
      )}
    />
  );
}



