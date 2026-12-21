import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Link2, RotateCcw, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ExportPngButton } from "./ExportPngButton";
import { cn } from "@/lib/utils";

export interface PreviewWorkspaceProps {
  title: string;
  description: string;
  badge?: string;
  controls: ReactNode;
  preview: ReactNode;
  previewRef: RefObject<HTMLElement | null>;
  exportFilename: string;
  onShare?: () => { url: string; truncated: boolean };
  onReset?: () => void;
  onApplyBrand?: () => void;
  toolbarExtra?: ReactNode;
  previewBgClassName?: string;
}

const CHECKER_STYLE = {
  backgroundImage: [
    "linear-gradient(45deg, rgb(0 0 0 / 0.06) 25%, transparent 25%)",
    "linear-gradient(-45deg, rgb(0 0 0 / 0.06) 25%, transparent 25%)",
    "linear-gradient(45deg, transparent 75%, rgb(0 0 0 / 0.06) 75%)",
    "linear-gradient(-45deg, transparent 75%, rgb(0 0 0 / 0.06) 75%)",
  ].join(", "),
  backgroundSize: "20px 20px",
  backgroundPosition: "0 0, 0 10px, 10px -10px, -10px 0px",
} as const;

/**
 * Standard 2-column studio layout shared by every previewer tool:
 * controls on the left, checkered capture canvas on the right, with a
 * top action bar (Apply Brand / Share Link / Export PNG / Reset).
 */
export function PreviewWorkspace({
  title,
  description,
  badge,
  controls,
  preview,
  previewRef,
  exportFilename,
  onShare,
  onReset,
  onApplyBrand,
  toolbarExtra,
  previewBgClassName,
}: PreviewWorkspaceProps) {
  const [exportScale, setExportScale] = useState(1);
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const noticeTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (noticeTimer.current !== null) window.clearTimeout(noticeTimer.current);
    };
  }, []);

  const showNotice = (message: string) => {
    setShareNotice(message);
    if (noticeTimer.current !== null) window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setShareNotice(null), 4000);
  };

  const handleShare = async () => {
    if (!onShare) return;
    const { url, truncated } = onShare();
    const suffix = truncated
      ? " Large images were left out of the link so it stays short."
      : "";
    try {
      if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
        throw new Error("Clipboard unavailable");
      }
      await navigator.clipboard.writeText(url);
      showNotice(`Link copied to clipboard.${suffix}`);
    } catch {
      showNotice(`Copy this link: ${url}${suffix}`);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="border-b bg-card px-4 py-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold leading-tight tracking-tight">{title}</h1>
              {badge ? <Badge variant="secondary">{badge}</Badge> : null}
            </div>
            <p className="mt-0.5 max-w-xl text-sm text-muted-foreground">{description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onApplyBrand ? (
              <Button variant="outline" size="sm" onClick={onApplyBrand}>
                <User aria-hidden="true" />
                Apply Brand
              </Button>
            ) : null}
            {onShare ? (
              <Button variant="outline" size="sm" onClick={handleShare}>
                <Link2 aria-hidden="true" />
                Share Link
              </Button>
            ) : null}
            <div className="flex items-center gap-1">
              <div
                role="group"
                aria-label="Export scale"
                className="inline-flex items-center rounded-md border bg-muted p-0.5"
              >
                {[1, 2].map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={exportScale === value}
                    onClick={() => setExportScale(value)}
                    className={cn(
                      "rounded px-2 py-0.5 text-xs font-medium text-muted-foreground transition-colors",
                      exportScale === value &&
                        "bg-background text-foreground shadow-sm",
                    )}
                  >
                    {value}x
                  </button>
                ))}
              </div>
              <ExportPngButton
                targetRef={previewRef}
                filename={exportFilename}
                scale={exportScale}
                label="Export PNG"
              />
            </div>
            {onReset ? (
              <Button variant="ghost" size="sm" onClick={onReset}>
                <RotateCcw aria-hidden="true" />
                Reset
              </Button>
            ) : null}
          </div>
        </div>
        {shareNotice ? (
          <p aria-live="polite" className="mt-2 break-all text-xs text-muted-foreground">
            {shareNotice}
          </p>
        ) : null}
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        <aside className="w-full shrink-0 border-b bg-card/50 lg:h-full lg:w-[400px] lg:overflow-y-auto lg:border-b-0 lg:border-r xl:w-[430px]">
          <div className="space-y-4 p-4">{controls}</div>
        </aside>

        <section className="flex min-w-0 shrink-0 flex-col lg:min-h-0 lg:flex-1 lg:shrink" aria-label="Preview">
          {toolbarExtra ? (
            <>
              <div className="flex flex-wrap items-center gap-2 px-4 py-2">
                {toolbarExtra}
              </div>
              <Separator />
            </>
          ) : null}
          <div
            className="min-h-0 flex-1 overflow-auto p-4 sm:p-6"
            style={CHECKER_STYLE}
          >
            <div className={cn("mx-auto flex w-fit justify-center", previewBgClassName)}>
              {preview}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
