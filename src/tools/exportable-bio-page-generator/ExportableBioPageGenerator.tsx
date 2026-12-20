import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  AtSign,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Github,
  Instagram,
  Linkedin,
  Mail,
  Monitor,
  Music2,
  Plus,
  Smartphone,
  Trash2,
  Twitter,
  Wind,
  Youtube,
  type LucideIcon,
} from "lucide-react";
import { ImageDropzone } from "@/components/shared/ImageDropzone";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  BIO_BUTTON_RADII,
  BIO_PAGE_THEMES,
  DEFAULT_STATE,
  SOCIAL_PLATFORM_DEFS,
  createBioLink,
  estimateByteSize,
  formatHandle,
  generateStandaloneBioHtml,
  resolveAvatarSrc,
  resolveBioColors,
  sanitizeHref,
  type BioLink,
  type BioPageState,
  type ButtonRadius,
  type ButtonStyle,
  type SocialKey,
} from "./html-generator";

const SOCIAL_ICONS: Record<SocialKey, LucideIcon> = {
  x: Twitter,
  instagram: Instagram,
  youtube: Youtube,
  tiktok: Music2,
  linkedin: Linkedin,
  github: Github,
  threads: AtSign,
  bluesky: Wind,
  email: Mail,
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

const COLOR_FIELDS: Array<{
  key: "backgroundColor" | "cardColor" | "textColor";
  label: string;
}> = [
  { key: "backgroundColor", label: "Background" },
  { key: "cardColor", label: "Card & button" },
  { key: "textColor", label: "Text" },
];

const RADIUS_OPTIONS: ButtonRadius[] = ["Sharp", "Rounded", "Pill"];
const STYLE_OPTIONS: ButtonStyle[] = ["Solid", "Outline", "Soft Shadow"];

type CopyStatus = "idle" | "copied" | "error";

export default function ExportableBioPageGenerator() {
  const { state, setState, updateField, reset, buildShareLink } =
    useToolState<BioPageState>("exportable-bio-page-generator", DEFAULT_STATE);
  const { profile: brandProfile } = useBrandProfile();
  const previewRef = useRef<HTMLElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const html = useMemo(() => generateStandaloneBioHtml(state), [state]);
  const byteSize = useMemo(() => estimateByteSize(html), [html]);
  const sizeKb = (byteSize / 1024).toFixed(1);
  const colors = resolveBioColors(state);
  const avatarSrc = resolveAvatarSrc(state);
  const radiusPx = BIO_BUTTON_RADII[state.buttonRadius] ?? BIO_BUTTON_RADII.Rounded;

  const validLinks = state.links.filter(
    (link) => link.enabled && sanitizeHref(link.url) !== null,
  );
  const validSocials = SOCIAL_PLATFORM_DEFS.map((def) => {
    const entry = state.socials.find((social) => social.key === def.key);
    const href = entry?.enabled ? sanitizeHref(entry.url ?? "") : null;
    return href ? { def, href } : null;
  }).filter((entry): entry is { def: (typeof SOCIAL_PLATFORM_DEFS)[number]; href: string } =>
    Boolean(entry),
  );

  const applyBrand = () => {
    setState((prev) => ({
      ...prev,
      displayName: brandProfile.displayName.trim()
        ? brandProfile.displayName
        : prev.displayName,
      handle: brandProfile.handle.trim() ? brandProfile.handle : prev.handle,
      bio: brandProfile.bio.trim() ? brandProfile.bio : prev.bio,
      badge: brandProfile.location.trim() ? brandProfile.location : prev.badge,
      avatarDataUrl: brandProfile.avatarDataUrl
        ? brandProfile.avatarDataUrl
        : prev.avatarDataUrl,
    }));
  };

  const updateLink = (id: string, patch: Partial<BioLink>) => {
    setState((prev) => ({
      ...prev,
      links: prev.links.map((link) => (link.id === id ? { ...link, ...patch } : link)),
    }));
  };

  const moveLink = (id: string, direction: -1 | 1) => {
    setState((prev) => {
      const index = prev.links.findIndex((link) => link.id === id);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= prev.links.length) return prev;
      const links = [...prev.links];
      const [moved] = links.splice(index, 1);
      if (!moved) return prev;
      links.splice(nextIndex, 0, moved);
      return { ...prev, links };
    });
  };

  const removeLink = (id: string) => {
    setState((prev) => ({ ...prev, links: prev.links.filter((link) => link.id !== id) }));
  };

  const addLink = () => {
    setState((prev) => ({ ...prev, links: [...prev.links, createBioLink()] }));
  };

  const updateSocial = (key: SocialKey, patch: Partial<{ enabled: boolean; url: string }>) => {
    setState((prev) => {
      const existing = SOCIAL_PLATFORM_DEFS.map((def) => {
        const found = prev.socials.find((social) => social.key === def.key);
        return found
          ? { ...found, ...(def.key === key ? patch : {}) }
          : { key: def.key, enabled: def.key === key ? (patch.enabled ?? false) : false, url: def.key === key ? (patch.url ?? "") : "" };
      });
      return { ...prev, socials: existing };
    });
  };

  const applyTheme = (themeId: string) => {
    const theme = BIO_PAGE_THEMES.find((entry) => entry.id === themeId);
    if (!theme) return;
    setState((prev) => ({
      ...prev,
      themeId: theme.id,
      backgroundColor: theme.backgroundColor,
      cardColor: theme.cardColor,
      textColor: theme.textColor,
    }));
  };

  const downloadHtml = () => {
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "index.html";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const flashCopyStatus = (status: CopyStatus) => {
    setCopyStatus(status);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopyStatus("idle"), 2500);
  };

  const copyHtml = async () => {
    try {
      if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
        throw new Error("Clipboard unavailable");
      }
      await navigator.clipboard.writeText(html);
      flashCopyStatus("copied");
    } catch {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = html;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand("copy");
        textarea.remove();
        if (!ok) throw new Error("Copy failed");
        flashCopyStatus("copied");
      } catch {
        flashCopyStatus("error");
      }
    }
  };

  const toolbarExtra = (
    <>
      <Button size="sm" onClick={downloadHtml}>
        <Download aria-hidden="true" />
        Download index.html
      </Button>
      <Button variant="outline" size="sm" onClick={() => void copyHtml()}>
        {copyStatus === "copied" ? (
          <Check aria-hidden="true" />
        ) : (
          <Copy aria-hidden="true" />
        )}
        {copyStatus === "copied" ? "Copied!" : "Copy HTML Code"}
      </Button>
      <div
        role="group"
        aria-label="Preview viewport"
        className="inline-flex items-center rounded-md border bg-muted p-0.5"
      >
        <button
          type="button"
          aria-pressed={state.viewport === "mobile"}
          onClick={() => updateField("viewport", "mobile")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors",
            state.viewport === "mobile" && "bg-background text-foreground shadow-sm",
          )}
        >
          <Smartphone aria-hidden="true" className="size-3.5" />
          Mobile
        </button>
        <button
          type="button"
          aria-pressed={state.viewport === "desktop"}
          onClick={() => updateField("viewport", "desktop")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors",
            state.viewport === "desktop" && "bg-background text-foreground shadow-sm",
          )}
        >
          <Monitor aria-hidden="true" className="size-3.5" />
          Desktop
        </button>
      </div>
      <Badge variant="secondary">{sizeKb} KB single file</Badge>
      {copyStatus === "error" ? (
        <span role="alert" className="text-xs text-destructive">
          Copy failed — use Download index.html instead.
        </span>
      ) : null}
    </>
  );

  const controls = (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>
            Avatar is embedded in the exported file as a data URL — no upload, no server.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <ImageDropzone
            value={state.avatarDataUrl || null}
            onChange={(dataUrl) => updateField("avatarDataUrl", dataUrl ?? "")}
            label="Add avatar"
            hint="Drag & drop or click — embedded in index.html"
          />
          <div className="space-y-1.5">
            <Label htmlFor="bio-display-name">Display name</Label>
            <Input
              id="bio-display-name"
              value={state.displayName}
              onChange={(event) => updateField("displayName", event.target.value)}
              placeholder="Alex Rivera"
              autoComplete="off"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bio-handle">Handle</Label>
            <Input
              id="bio-handle"
              value={state.handle}
              onChange={(event) => updateField("handle", event.target.value)}
              placeholder="@alexrivera"
              autoComplete="off"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bio-bio">Bio</Label>
            <Textarea
              id="bio-bio"
              value={state.bio}
              onChange={(event) => updateField("bio", event.target.value)}
              placeholder="A line or two about you."
              rows={3}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bio-badge">Location / role badge</Label>
            <Input
              id="bio-badge"
              value={state.badge}
              onChange={(event) => updateField("badge", event.target.value)}
              placeholder="Designer · Portland"
              autoComplete="off"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Use Apply Brand in the toolbar to pull name, handle, bio, location, and avatar
            from your brand profile.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Theme</CardTitle>
          <CardDescription>Pick a preset, then fine-tune the colors below.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Theme presets">
            {BIO_PAGE_THEMES.map((theme) => {
              const selected = state.themeId === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => applyTheme(theme.id)}
                  className={cn(
                    "rounded-lg border-2 p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    selected ? "border-primary" : "border-transparent",
                  )}
                  style={{ backgroundColor: theme.backgroundColor }}
                >
                  <span className="mb-2 flex items-center gap-1.5" aria-hidden="true">
                    <span
                      className="size-4 rounded-full border"
                      style={{ backgroundColor: theme.cardColor, borderColor: theme.borderColor }}
                    />
                    <span
                      className="size-4 rounded-full"
                      style={{ backgroundColor: theme.accentColor }}
                    />
                    <span
                      className="size-4 rounded-full"
                      style={{ backgroundColor: theme.textColor }}
                    />
                  </span>
                  <span
                    className="block text-xs font-semibold leading-tight"
                    style={{ color: theme.textColor }}
                  >
                    {theme.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            {COLOR_FIELDS.map((field) => {
              const rawValue = state[field.key];
              const validHex = HEX_COLOR_RE.test(rawValue);
              return (
                <div key={field.key} className="flex items-center gap-2">
                  <Label htmlFor={`bio-color-${field.key}`} className="w-24 shrink-0">
                    {field.label}
                  </Label>
                  <input
                    type="color"
                    aria-label={`${field.label} color picker`}
                    value={colors[field.key]}
                    onChange={(event) => updateField(field.key, event.target.value)}
                    className="h-9 w-10 shrink-0 cursor-pointer rounded-md border border-input bg-background p-0.5"
                  />
                  <Input
                    id={`bio-color-${field.key}`}
                    value={rawValue}
                    onChange={(event) => updateField(field.key, event.target.value)}
                    aria-invalid={!validHex}
                    placeholder="#ffffff"
                    autoComplete="off"
                    className="font-mono text-xs"
                  />
                </div>
              );
            })}
            <p className="text-xs text-muted-foreground">
              Hex colors only — anything else falls back to the preset color in the export.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label>Button radius</Label>
            <div
              role="group"
              aria-label="Button radius"
              className="inline-flex items-center rounded-md border bg-muted p-0.5"
            >
              {RADIUS_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={state.buttonRadius === option}
                  onClick={() => updateField("buttonRadius", option)}
                  className={cn(
                    "rounded px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors",
                    state.buttonRadius === option &&
                      "bg-background text-foreground shadow-sm",
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Button style</Label>
            <div
              role="group"
              aria-label="Button style"
              className="inline-flex items-center rounded-md border bg-muted p-0.5"
            >
              {STYLE_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={state.buttonStyle === option}
                  onClick={() => updateField("buttonStyle", option)}
                  className={cn(
                    "rounded px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors",
                    state.buttonStyle === option &&
                      "bg-background text-foreground shadow-sm",
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Links</CardTitle>
          <CardDescription>
            Only enabled links with a safe URL are published. Allowed: http:, https:,
            mailto:, or a bare domain like example.com.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {state.links.map((link, index) => {
            const href = link.url.trim() ? sanitizeHref(link.url) : null;
            const urlInvalid = Boolean(link.url.trim()) && href === null;
            return (
              <div
                key={link.id}
                className={cn(
                  "space-y-2.5 rounded-lg border p-3",
                  !link.enabled && "opacity-60",
                )}
              >
                <div className="flex items-center gap-2">
                  <Switch
                    checked={link.enabled}
                    onCheckedChange={(checked) => updateLink(link.id, { enabled: checked })}
                    aria-label={`Enable link ${index + 1}`}
                  />
                  <span className="text-sm font-medium">Link {index + 1}</span>
                  {link.featured ? <Badge>Featured</Badge> : null}
                  <span className="ml-auto flex items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      disabled={index === 0}
                      onClick={() => moveLink(link.id, -1)}
                      aria-label={`Move link ${index + 1} up`}
                    >
                      <ChevronUp aria-hidden="true" className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      disabled={index === state.links.length - 1}
                      onClick={() => moveLink(link.id, 1)}
                      aria-label={`Move link ${index + 1} down`}
                    >
                      <ChevronDown aria-hidden="true" className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 text-destructive hover:text-destructive"
                      onClick={() => removeLink(link.id)}
                      aria-label={`Remove link ${index + 1}`}
                    >
                      <Trash2 aria-hidden="true" className="size-4" />
                    </Button>
                  </span>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`link-title-${link.id}`}>Title</Label>
                  <Input
                    id={`link-title-${link.id}`}
                    value={link.title}
                    onChange={(event) => updateLink(link.id, { title: event.target.value })}
                    placeholder="My website"
                    autoComplete="off"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`link-subtitle-${link.id}`}>Subtitle (optional)</Label>
                  <Input
                    id={`link-subtitle-${link.id}`}
                    value={link.subtitle}
                    onChange={(event) =>
                      updateLink(link.id, { subtitle: event.target.value })
                    }
                    placeholder="Portfolio and writing"
                    autoComplete="off"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`link-url-${link.id}`}>URL</Label>
                  <Input
                    id={`link-url-${link.id}`}
                    value={link.url}
                    onChange={(event) => updateLink(link.id, { url: event.target.value })}
                    placeholder="example.com or https://example.com"
                    aria-invalid={urlInvalid}
                    autoComplete="off"
                  />
                  {!link.url.trim() ? (
                    <p className="text-xs text-muted-foreground">
                      Empty URL — this link is omitted from the export.
                    </p>
                  ) : urlInvalid ? (
                    <p role="alert" className="text-xs text-destructive">
                      Invalid or unsafe URL — use http:, https:, mailto:, or a bare domain
                      like example.com. It is omitted from the export.
                    </p>
                  ) : (
                    <p className="break-all text-xs text-emerald-600 dark:text-emerald-400">
                      Exports as {href}
                    </p>
                  )}
                </div>
                <div className="flex items-end gap-3">
                  <div className="w-24 space-y-1.5">
                    <Label htmlFor={`link-emoji-${link.id}`}>Icon / emoji</Label>
                    <Input
                      id={`link-emoji-${link.id}`}
                      value={link.emoji}
                      onChange={(event) =>
                        updateLink(link.id, { emoji: event.target.value })
                      }
                      placeholder="🚀"
                      autoComplete="off"
                    />
                  </div>
                  <div className="flex items-center gap-2 pb-1.5">
                    <Switch
                      checked={link.featured}
                      onCheckedChange={(checked) =>
                        updateLink(link.id, { featured: checked })
                      }
                      aria-label={`Feature link ${index + 1}`}
                    />
                    <Label>Featured</Label>
                  </div>
                </div>
              </div>
            );
          })}
          <Button variant="outline" size="sm" onClick={addLink} className="w-full">
            <Plus aria-hidden="true" />
            Add link
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Social icons</CardTitle>
          <CardDescription>
            Toggle a network and paste its URL. Email accepts a bare address or mailto:.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {SOCIAL_PLATFORM_DEFS.map((def) => {
            const entry = state.socials.find((social) => social.key === def.key) ?? {
              key: def.key,
              enabled: false,
              url: "",
            };
            const Icon = SOCIAL_ICONS[def.key];
            const invalid =
              entry.enabled && Boolean(entry.url.trim()) && sanitizeHref(entry.url) === null;
            return (
              <div key={def.key} className="space-y-1">
                <div className="flex items-center gap-2">
                  <Icon
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                  <Label htmlFor={`social-url-${def.key}`} className="w-[70px] shrink-0">
                    {def.label}
                  </Label>
                  <Input
                    id={`social-url-${def.key}`}
                    value={entry.url}
                    onChange={(event) =>
                      updateSocial(def.key, { url: event.target.value })
                    }
                    placeholder={def.placeholder}
                    aria-invalid={invalid}
                    autoComplete="off"
                  />
                  <Switch
                    checked={entry.enabled}
                    onCheckedChange={(checked) =>
                      updateSocial(def.key, { enabled: checked })
                    }
                    aria-label={`Show ${def.label} icon`}
                  />
                </div>
                {invalid ? (
                  <p role="alert" className="pl-[92px] text-xs text-destructive">
                    Invalid or unsafe URL — this icon is omitted from the export.
                  </p>
                ) : null}
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Export file</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-2xl font-semibold tabular-nums">{sizeKb} KB</p>
          <p className="text-sm text-muted-foreground">
            {sizeKb} KB single file — ready for GitHub Pages / Cloudflare Pages / Netlify
            Drop
          </p>
          <p className="text-sm text-muted-foreground">
            {validLinks.length} published {validLinks.length === 1 ? "link" : "links"} ·{" "}
            {validSocials.length} social {validSocials.length === 1 ? "icon" : "icons"} ·
            avatar {avatarSrc ? "embedded" : "not set"}
          </p>
          <p className="text-xs text-muted-foreground">
            Download index.html, then drop that single file into a GitHub Pages repo,
            Netlify Drop, Cloudflare Pages, or any static host. Inline CSS and SVG only —
            zero external requests, zero database.
          </p>
        </CardContent>
      </Card>
    </>
  );

  const initials = state.displayName.trim()
    ? state.displayName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("")
    : "?";

  const previewButtonStyle = (featured: boolean): CSSProperties => ({
    backgroundColor: state.buttonStyle === "Outline" ? "transparent" : colors.cardColor,
    color: colors.textColor,
    border:
      state.buttonStyle === "Outline"
        ? `1.5px solid ${colors.accentColor}`
        : `1px solid ${featured ? colors.accentColor : colors.borderColor}`,
    borderRadius: radiusPx,
    boxShadow:
      state.buttonStyle === "Soft Shadow"
        ? "0 10px 24px rgb(0 0 0 / 0.14)"
        : featured
          ? `0 0 0 1px ${colors.accentColor}`
          : undefined,
  });

  const preview = (
    <main
      ref={previewRef}
      style={{
        width: state.viewport === "mobile" ? 375 : 560,
        backgroundColor: colors.backgroundColor,
        color: colors.textColor,
      }}
      className="max-w-full overflow-hidden rounded-2xl shadow-lg"
    >
      <div className="px-5 py-10 text-center sm:px-6">
        {avatarSrc ? (
          <img
            src={avatarSrc}
            alt={state.displayName.trim() ? `${state.displayName.trim()} avatar` : "Profile avatar"}
            className="mx-auto mb-4 size-24 rounded-full object-cover"
            style={{ border: `1px solid ${colors.borderColor}` }}
            width={96}
            height={96}
          />
        ) : (
          <div
            aria-hidden="true"
            className="mx-auto mb-4 flex size-24 items-center justify-center rounded-full text-[32px] font-bold"
            style={{ backgroundColor: colors.accentColor, color: colors.backgroundColor }}
          >
            {initials}
          </div>
        )}
        <h1 className="text-2xl font-bold leading-tight">
          {state.displayName.trim() || formatHandle(state.handle) || "Link in Bio"}
        </h1>
        {formatHandle(state.handle) ? (
          <p style={{ color: colors.mutedColor }}>{formatHandle(state.handle)}</p>
        ) : null}
        {state.badge.trim() ? (
          <span
            className="mt-2.5 inline-block rounded-full px-3 py-0.5 text-[13px]"
            style={{ border: `1px solid ${colors.borderColor}`, color: colors.mutedColor }}
          >
            {state.badge.trim()}
          </span>
        ) : null}
        {state.bio.trim() ? (
          <p className="mx-auto mt-3.5 max-w-[420px] whitespace-pre-wrap text-[15px]">
            {state.bio.trim()}
          </p>
        ) : null}

        {validSocials.length > 0 ? (
          <nav aria-label="Social links">
            <ul className="mt-5 flex flex-wrap justify-center gap-2.5">
              {validSocials.map(({ def, href }) => {
                const Icon = SOCIAL_ICONS[def.key];
                const external = href.startsWith("http://") || href.startsWith("https://");
                return (
                  <li key={def.key}>
                    <a
                      href={href}
                      {...(external
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : {})}
                      aria-label={def.label}
                      className="inline-flex size-[42px] items-center justify-center rounded-full transition-opacity hover:opacity-80"
                      style={{
                        backgroundColor: colors.cardColor,
                        color: colors.textColor,
                        border: `1px solid ${colors.borderColor}`,
                      }}
                    >
                      <Icon aria-hidden="true" className="size-[19px]" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        ) : null}

        <nav aria-label="Links">
          {validLinks.length > 0 ? (
            <ul className="mt-6 flex flex-col gap-3 text-left">
              {validLinks.map((link) => {
                const href = sanitizeHref(link.url) ?? "";
                const external = href.startsWith("http://") || href.startsWith("https://");
                return (
                  <li key={link.id}>
                    <a
                      href={href}
                      {...(external
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : {})}
                      className="flex flex-col gap-0.5 px-[18px] py-3.5 transition-transform hover:-translate-y-px"
                      style={previewButtonStyle(link.featured)}
                    >
                      <span className="flex flex-wrap items-center gap-1.5 text-base font-semibold">
                        {link.emoji.trim() ? (
                          <span aria-hidden="true">{link.emoji}</span>
                        ) : null}
                        <span>{link.title.trim() || href}</span>
                        {link.featured ? (
                          <span
                            className="text-[11px] font-bold uppercase tracking-wide"
                            style={{ color: colors.accentColor }}
                          >
                            Featured
                          </span>
                        ) : null}
                      </span>
                      {link.subtitle.trim() ? (
                        <span
                          className="text-[13px]"
                          style={{ color: colors.mutedColor }}
                        >
                          {link.subtitle}
                        </span>
                      ) : null}
                    </a>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p
              className="mt-6 rounded-[14px] border border-dashed px-4 py-[18px] text-sm"
              style={{ borderColor: colors.borderColor, color: colors.mutedColor }}
            >
              No links yet. Add an enabled link with a valid URL to publish it here.
            </p>
          )}
        </nav>

        <p className="mt-[30px] text-xs" style={{ color: colors.mutedColor }}>
          Single-file HTML — no database, host it anywhere.
        </p>
      </div>
    </main>
  );

  return (
    <PreviewWorkspace
      title="Exportable HTML Bio Page Generator"
      description="Design a link-in-bio page and download one self-contained index.html — inline CSS, no database, host it free anywhere."
      badge="Single-file HTML"
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="bio-page-preview"
      onShare={buildShareLink}
      onReset={reset}
      onApplyBrand={applyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}
