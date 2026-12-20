import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileCode2,
  History,
  Link2,
  QrCode,
  Save,
  Trash2,
} from "lucide-react";
import QRCode from "qrcode";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { loadLocalDraft, saveLocalDraft } from "@/lib/storage";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  PLATFORM_PRESETS,
  buildUtmUrl,
  computeHexContrastRatio,
  parseUtmUrl,
  type PlatformPreset,
  type UtmInput,
} from "./helpers";

type ErrorCorrectionLevel = "L" | "M" | "Q" | "H";

export type UtmQrState = {
  baseUrl: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmTerm: string;
  utmContent: string;
  normalizeSlug: boolean;
  parseInput: string;
  fgColor: string;
  bgColor: string;
  errorCorrectionLevel: ErrorCorrectionLevel;
  margin: number;
  outputSize: number;
  caption: string;
};

const DEFAULT_STATE: UtmQrState = {
  baseUrl: "https://example.com/landing",
  utmSource: "instagram",
  utmMedium: "social-bio",
  utmCampaign: "spring-launch",
  utmTerm: "",
  utmContent: "",
  normalizeSlug: true,
  parseInput: "",
  fgColor: "#111827",
  bgColor: "#ffffff",
  errorCorrectionLevel: "M",
  margin: 2,
  outputSize: 512,
  caption: "Scan to visit our landing page",
};

const HISTORY_STORAGE_KEY = "socmed:utm-qr-builder:history";
const HISTORY_LIMIT = 15;

interface HistoryItem {
  id: string;
  url: string;
  createdAt: string;
  baseUrl: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmTerm: string;
  utmContent: string;
  normalizeSlug: boolean;
}

function toRgbaHex(hex: string): string {
  const cleaned = hex.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) return `#${cleaned}ff`;
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split("")
      .map((ch) => ch + ch)
      .join("");
    return `#${expanded}ff`;
  }
  if (/^[0-9a-fA-F]{8}$/.test(cleaned)) return `#${cleaned}`;
  return "#000000ff";
}

function downloadBlob(blob: Blob, filename: string): void {
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}

function downloadDataUrl(dataUrl: string, filename: string): void {
  const anchor = document.createElement("a");
  anchor.href = dataUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

function loadHistory(): HistoryItem[] {
  const stored = loadLocalDraft<HistoryItem[]>(HISTORY_STORAGE_KEY, []);
  return Array.isArray(stored) ? stored : [];
}

export default function UtmQrBuilder() {
  const { state, setState, updateField, reset, buildShareLink } = useToolState(
    "utm-qr-builder",
    DEFAULT_STATE,
  );
  const previewRef = useRef<HTMLDivElement | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [qrError, setQrError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyNotice, setCopyNotice] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(() => loadHistory());

  const utmInput: UtmInput = useMemo(
    () => ({
      baseUrl: state.baseUrl,
      utmSource: state.utmSource,
      utmMedium: state.utmMedium,
      utmCampaign: state.utmCampaign,
      utmTerm: state.utmTerm,
      utmContent: state.utmContent,
      normalizeSlug: state.normalizeSlug,
    }),
    [state],
  );

  const built = useMemo(() => buildUtmUrl(utmInput), [utmInput]);
  const contrastRatio = useMemo(
    () => computeHexContrastRatio(state.fgColor, state.bgColor),
    [state.fgColor, state.bgColor],
  );
  const lowContrast = contrastRatio < 3.0;
  const paramEntries = Object.entries(built.params);

  const qrOptions = useMemo(
    () => ({
      errorCorrectionLevel: state.errorCorrectionLevel,
      margin: state.margin,
      width: state.outputSize,
      color: { dark: toRgbaHex(state.fgColor), light: toRgbaHex(state.bgColor) },
    }),
    [state.errorCorrectionLevel, state.margin, state.outputSize, state.fgColor, state.bgColor],
  );

  useEffect(() => {
    let cancelled = false;
    if (!built.url) {
      setQrDataUrl("");
      setQrError(null);
      return;
    }
    QRCode.toDataURL(built.url, qrOptions)
      .then((dataUrl) => {
        if (cancelled) return;
        setQrDataUrl(dataUrl);
        setQrError(null);
      })
      .catch(() => {
        if (cancelled) return;
        setQrDataUrl("");
        setQrError("Could not generate the QR code for this URL. Try a shorter URL.");
      });
    return () => {
      cancelled = true;
    };
  }, [built.url, qrOptions]);

  const handlePreset = (preset: PlatformPreset) => {
    const next = preset.apply(utmInput);
    setState((prev) => ({
      ...prev,
      utmSource: next.utmSource,
      utmMedium: next.utmMedium,
    }));
  };

  const handleParse = () => {
    const parsed = parseUtmUrl(state.parseInput);
    if (parsed.error) {
      setParseError(parsed.error);
      return;
    }
    setParseError(null);
    setState((prev) => ({
      ...prev,
      baseUrl: parsed.baseUrl,
      utmSource: parsed.utmSource,
      utmMedium: parsed.utmMedium,
      utmCampaign: parsed.utmCampaign,
      utmTerm: parsed.utmTerm,
      utmContent: parsed.utmContent,
    }));
  };

  const handleCopyUrl = async () => {
    if (!built.url) return;
    try {
      await navigator.clipboard.writeText(built.url);
      setCopied(true);
      setCopyNotice(null);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyNotice(built.url);
    }
  };

  const persistHistory = (next: HistoryItem[]) => {
    setHistory(next);
    saveLocalDraft(HISTORY_STORAGE_KEY, next);
  };

  const handleSaveHistory = () => {
    if (!built.url) return;
    const item: HistoryItem = {
      id: `${Date.now()}-${built.url}`,
      url: built.url,
      createdAt: new Date().toISOString(),
      baseUrl: state.baseUrl,
      utmSource: state.utmSource,
      utmMedium: state.utmMedium,
      utmCampaign: state.utmCampaign,
      utmTerm: state.utmTerm,
      utmContent: state.utmContent,
      normalizeSlug: state.normalizeSlug,
    };
    const deduped = [item, ...history.filter((entry) => entry.url !== item.url)];
    persistHistory(deduped.slice(0, HISTORY_LIMIT));
  };

  const handleReloadHistory = (item: HistoryItem) => {
    setState((prev) => ({
      ...prev,
      baseUrl: item.baseUrl,
      utmSource: item.utmSource,
      utmMedium: item.utmMedium,
      utmCampaign: item.utmCampaign,
      utmTerm: item.utmTerm,
      utmContent: item.utmContent,
      normalizeSlug: item.normalizeSlug,
    }));
  };

  const handleDeleteHistory = (id: string) => {
    persistHistory(history.filter((entry) => entry.id !== id));
  };

  const handleCopyHistory = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopyNotice(null);
    } catch {
      setCopyNotice(url);
    }
  };

  const handleDownloadSvg = async () => {
    if (!built.url) return;
    try {
      const svg = await QRCode.toString(built.url, {
        type: "svg",
        errorCorrectionLevel: state.errorCorrectionLevel,
        margin: state.margin,
        width: state.outputSize,
        color: { dark: toRgbaHex(state.fgColor), light: toRgbaHex(state.bgColor) },
      });
      downloadBlob(new Blob([svg], { type: "image/svg+xml" }), "utm-qr-code.svg");
    } catch {
      setQrError("Could not generate the SVG QR code. Try a shorter URL.");
    }
  };

  const handleDownloadPng = async () => {
    if (!built.url) return;
    try {
      const dataUrl = await QRCode.toDataURL(built.url, qrOptions);
      downloadDataUrl(dataUrl, "utm-qr-code.png");
    } catch {
      setQrError("Could not generate the PNG QR code. Try a shorter URL.");
    }
  };

  const utmField = (
    id: string,
    label: string,
    field: "utmSource" | "utmMedium" | "utmCampaign" | "utmTerm" | "utmContent",
    placeholder: string,
  ) => (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={state[field]}
        placeholder={placeholder}
        onChange={(event) => updateField(field, event.target.value)}
      />
    </div>
  );

  const controls = (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Link2 aria-hidden="true" className="size-4" /> Destination &amp; UTM
            parameters
          </CardTitle>
          <CardDescription>
            Existing query params and hash fragments on the base URL are kept.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="utm-base-url">Destination Base URL</Label>
            <Input
              id="utm-base-url"
              value={state.baseUrl}
              placeholder="https://example.com/landing"
              inputMode="url"
              aria-invalid={built.error ? "true" : undefined}
              onChange={(event) => updateField("baseUrl", event.target.value)}
            />
            {built.error ? (
              <p role="alert" className="text-xs text-destructive">
                {built.error}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>One-click platform presets</Label>
            <div className="flex flex-wrap gap-1.5">
              {PLATFORM_PRESETS.map((preset) => (
                <Button
                  key={preset.id}
                  variant="outline"
                  size="sm"
                  onClick={() => handlePreset(preset)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {utmField("utm-source", "utm_source", "utmSource", "instagram")}
            {utmField("utm-medium", "utm_medium", "utmMedium", "social-bio")}
            {utmField("utm-campaign", "utm_campaign", "utmCampaign", "spring-launch")}
            {utmField("utm-term", "utm_term (optional)", "utmTerm", "running shoes")}
            {utmField("utm-content", "utm_content (optional)", "utmContent", "bio-link")}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <Label htmlFor="utm-normalize">Lowercase &amp; kebab-case</Label>
              <p className="mt-1 text-xs text-muted-foreground">
                Normalizes <code>Instagram</code> to <code>instagram</code> so GA4
                does not split one source into two.
              </p>
            </div>
            <Switch
              id="utm-normalize"
              checked={state.normalizeSlug}
              onCheckedChange={(checked) => updateField("normalizeSlug", checked)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Generated URL</CardTitle>
          <CardDescription>Updates live as you edit.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            readOnly
            aria-label="Generated UTM URL"
            value={built.url ?? ""}
            placeholder="Fix the destination URL above to generate the campaign link."
            className="min-h-20 break-all"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              onClick={handleCopyUrl}
              disabled={!built.url}
              aria-live="polite"
            >
              {copied ? (
                <Check aria-hidden="true" />
              ) : (
                <Copy aria-hidden="true" />
              )}
              {copied ? "Copied!" : "Copy URL"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSaveHistory}
              disabled={!built.url}
            >
              <Save aria-hidden="true" /> Save to history
            </Button>
          </div>
          {copyNotice ? (
            <p role="alert" className="break-all text-xs text-muted-foreground">
              Clipboard unavailable — copy this URL manually: {copyNotice}
            </p>
          ) : null}
          {paramEntries.length > 0 ? (
            <div className="flex flex-wrap gap-1.5" aria-label="UTM parameters">
              {paramEntries.map(([key, value]) => (
                <Badge key={key} variant="secondary">
                  {key}={value}
                </Badge>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>URL Parser Mode</CardTitle>
          <CardDescription>
            Paste an existing UTM URL to decode it into the fields above.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="utm-parse-input">Existing UTM URL</Label>
            <Textarea
              id="utm-parse-input"
              value={state.parseInput}
              placeholder="https://example.com/page?utm_source=instagram&utm_medium=social-bio&utm_campaign=spring-launch"
              inputMode="url"
              aria-invalid={parseError ? "true" : undefined}
              onChange={(event) => {
                updateField("parseInput", event.target.value);
                setParseError(null);
              }}
            />
            {parseError ? (
              <p role="alert" className="text-xs text-destructive">
                {parseError}
              </p>
            ) : null}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleParse}
            disabled={!state.parseInput.trim()}
          >
            <Link2 aria-hidden="true" /> Parse URL into fields
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <QrCode aria-hidden="true" className="size-4" /> QR code styling
          </CardTitle>
          <CardDescription>Generated locally for your campaign URL.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="qr-fg-color">Foreground color</Label>
              <div className="flex items-center gap-2">
                <input
                  id="qr-fg-color"
                  type="color"
                  value={state.fgColor}
                  className="h-9 w-10 cursor-pointer rounded-md border border-input bg-background p-0.5"
                  onChange={(event) => updateField("fgColor", event.target.value)}
                />
                <Input
                  aria-label="Foreground hex"
                  value={state.fgColor}
                  onChange={(event) => updateField("fgColor", event.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="qr-bg-color">Background color</Label>
              <div className="flex items-center gap-2">
                <input
                  id="qr-bg-color"
                  type="color"
                  value={state.bgColor}
                  className="h-9 w-10 cursor-pointer rounded-md border border-input bg-background p-0.5"
                  onChange={(event) => updateField("bgColor", event.target.value)}
                />
                <Input
                  aria-label="Background hex"
                  value={state.bgColor}
                  onChange={(event) => updateField("bgColor", event.target.value)}
                />
              </div>
            </div>
          </div>
          <p aria-live="polite" className="text-xs text-muted-foreground">
            Contrast ratio: {contrastRatio.toFixed(2)}:1
          </p>
          {lowContrast ? (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              <AlertTriangle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
              Low contrast ({contrastRatio.toFixed(2)}:1) — phone cameras may
              struggle to scan this QR code. Aim for at least 3.0:1.
            </p>
          ) : null}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="qr-ecl">Error correction level</Label>
              <Select
                id="qr-ecl"
                value={state.errorCorrectionLevel}
                onChange={(event) =>
                  updateField(
                    "errorCorrectionLevel",
                    event.target.value as ErrorCorrectionLevel,
                  )
                }
              >
                <option value="L">L — Low (~7%)</option>
                <option value="M">M — Medium (~15%)</option>
                <option value="Q">Q — Quartile (~25%)</option>
                <option value="H">H — High (~30%)</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="qr-size">Output size</Label>
              <Select
                id="qr-size"
                value={String(state.outputSize)}
                onChange={(event) =>
                  updateField("outputSize", Number(event.target.value))
                }
              >
                <option value="256">256px</option>
                <option value="512">512px</option>
                <option value="1024">1024px</option>
              </Select>
            </div>
          </div>
          <Slider
            id="qr-margin"
            label="Quiet zone margin"
            valueLabel={`${state.margin}`}
            min={1}
            max={6}
            step={1}
            value={state.margin}
            onChange={(event) => updateField("margin", Number(event.target.value))}
          />
          <div className="space-y-1.5">
            <Label htmlFor="qr-caption">Caption label (optional)</Label>
            <Input
              id="qr-caption"
              value={state.caption}
              placeholder="Scan to visit our landing page"
              onChange={(event) => updateField("caption", event.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History aria-hidden="true" className="size-4" /> Recent links
          </CardTitle>
          <CardDescription>
            Saved in this browser only (up to {HISTORY_LIMIT}).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No saved links yet. Build a URL and choose “Save to history”.
            </p>
          ) : (
            <ul className="space-y-3">
              {history.map((item) => (
                <li key={item.id} className="space-y-1.5 border-b pb-3 last:border-b-0 last:pb-0">
                  <p className="break-all text-xs text-muted-foreground">{item.url}</p>
                  <div className="flex flex-wrap gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => handleReloadHistory(item)}>
                      Reload
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => void handleCopyHistory(item.url)}>
                      <Copy aria-hidden="true" /> Copy
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Delete saved link"
                      onClick={() => handleDeleteHistory(item.id)}
                    >
                      <Trash2 aria-hidden="true" /> Delete
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );

  const preview = (
    <div
      ref={previewRef}
      className="w-[min(92vw,420px)] rounded-xl border bg-card p-5 text-center shadow-sm"
    >
      <p className="mb-3 flex items-center justify-center gap-2 text-sm font-medium">
        <QrCode aria-hidden="true" className="size-4" /> Campaign QR code
      </p>
      {built.url && qrDataUrl ? (
        <img
          src={qrDataUrl}
          alt="QR code for the generated UTM URL"
          className="mx-auto h-auto w-[min(72vw,320px)]"
        />
      ) : (
        <div
          className={cn(
            "mx-auto flex aspect-square w-[min(72vw,320px)] items-center justify-center rounded-lg border border-dashed bg-muted/40 px-4 text-sm text-muted-foreground",
          )}
        >
          {qrError ?? built.error ?? "Enter a valid destination URL to generate the QR code."}
        </div>
      )}
      {qrError && qrDataUrl ? (
        <p role="alert" className="mt-3 text-xs text-destructive">
          {qrError}
        </p>
      ) : null}
      {state.caption.trim() ? (
        <p className="mt-4 text-sm font-medium text-foreground">{state.caption.trim()}</p>
      ) : null}
      {built.url ? (
        <p className="mt-2 break-all text-xs text-muted-foreground">{built.url}</p>
      ) : null}
    </div>
  );

  const toolbarExtra = (
    <>
      <Button variant="outline" size="sm" onClick={handleDownloadPng} disabled={!built.url}>
        <Download aria-hidden="true" /> Download QR PNG
      </Button>
      <Button variant="outline" size="sm" onClick={() => void handleDownloadSvg()} disabled={!built.url}>
        <FileCode2 aria-hidden="true" /> Download QR SVG
      </Button>
    </>
  );

  return (
    <PreviewWorkspace
      title="UTM Builder & QR Code Generator"
      description="Build a UTM campaign link, normalize slugs, and download a scannable QR code — entirely in your browser."
      badge="UTM + QR"
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="utm-qr-code.png"
      onShare={buildShareLink}
      onReset={reset}
      toolbarExtra={toolbarExtra}
    />
  );
}
