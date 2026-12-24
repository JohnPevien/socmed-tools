import { useEffect, useRef, useState, type RefObject } from "react";
import { Check, Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { exportElementToPng } from "@/lib/export-png";
import { cn } from "@/lib/utils";

export interface ExportPngButtonProps {
  targetRef: RefObject<HTMLElement | null>;
  filename: string;
  scale?: number;
  label?: string;
  className?: string;
}

type ExportStatus = "idle" | "loading" | "success" | "error";

/**
 * PNG export button with loading spinner, success checkmark, and inline
 * error feedback. When `scale` is not controlled by the caller it renders
 * its own 1x/2x toggle; when `scale` is provided (e.g. by
 * PreviewWorkspace) the toggle is hidden and the prop wins.
 */
export function ExportPngButton({
  targetRef,
  filename,
  scale,
  label = "Export PNG",
  className,
}: ExportPngButtonProps) {
  const [internalScale, setInternalScale] = useState(1);
  const [status, setStatus] = useState<ExportStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const effectiveScale = scale ?? internalScale;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleExport = async () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    const element = targetRef.current;
    if (!element) {
      setStatus("error");
      setErrorMessage("Nothing to export yet — the preview is not ready.");
      return;
    }
    setStatus("loading");
    setErrorMessage(null);
    try {
      await exportElementToPng(element, filename, { scale: effectiveScale });
      setStatus("success");
      timerRef.current = window.setTimeout(() => setStatus("idle"), 2000);
    } catch (error) {
      setStatus("error");
      setErrorMessage(
        error instanceof Error ? error.message : "Export failed. Please try again.",
      );
    }
  };

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {scale === undefined ? (
        <div
          role="group"
          aria-label="Export scale"
          className="inline-flex items-center rounded-md border bg-muted p-0.5"
        >
          {[1, 2].map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={internalScale === value}
              onClick={() => setInternalScale(value)}
              className={cn(
                "rounded px-2 py-0.5 text-xs font-medium text-muted-foreground transition-colors",
                internalScale === value &&
                  "bg-background text-foreground shadow-sm",
              )}
            >
              {value}x
            </button>
          ))}
        </div>
      ) : null}
      <Button onClick={handleExport} disabled={status === "loading"} aria-live="polite">
        {status === "loading" ? (
          <Loader2 aria-hidden="true" className="animate-spin" />
        ) : status === "success" ? (
          <Check aria-hidden="true" />
        ) : (
          <Download aria-hidden="true" />
        )}
        {status === "loading" ? "Exporting…" : status === "success" ? "Saved!" : label}
      </Button>
      {status === "error" && errorMessage ? (
        <span role="alert" className="max-w-56 text-xs text-destructive">
          {errorMessage}
        </span>
      ) : null}
    </div>
  );
}
