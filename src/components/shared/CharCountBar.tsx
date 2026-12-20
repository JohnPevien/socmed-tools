import { cn } from "@/lib/utils";

export interface CharCountBarProps {
  current: number;
  max: number;
  foldAt?: number;
  label?: string;
  className?: string;
}

/**
 * Character usage bar with safe / approaching / over-limit states and an
 * optional marker at the platform "fold" threshold (where a feed truncates
 * the caption behind a "see more" prompt).
 */
export function CharCountBar({ current, max, foldAt, label, className }: CharCountBarProps) {
  const safeMax = max > 0 ? max : 1;
  const percent = Math.min(100, Math.round((current / safeMax) * 100));
  const overLimit = current > max;
  const approaching = !overLimit && percent >= 80;
  const foldPercent =
    foldAt !== undefined && max > 0 ? Math.min(100, (foldAt / max) * 100) : null;

  return (
    <div className={cn("w-full", className)}>
      {label ? (
        <div className="mb-1 flex items-center justify-between text-xs">
          <span className="font-medium text-muted-foreground">{label}</span>
        </div>
      ) : null}
      <div className="flex items-center gap-2">
        <div
          role="progressbar"
          aria-label={label ?? "Character count"}
          aria-valuemin={0}
          aria-valuemax={max}
          aria-valuenow={Math.min(current, max)}
          aria-valuetext={`${current} of ${max} characters${overLimit ? ", over limit" : ""}`}
          className="relative h-2 flex-1 overflow-hidden rounded-full bg-secondary"
        >
          <div
            className={cn(
              "h-full rounded-full transition-all",
              overLimit ? "bg-destructive" : approaching ? "bg-amber-500" : "bg-emerald-500",
            )}
            style={{ width: `${percent}%` }}
          />
          {foldPercent !== null ? (
            <span
              aria-hidden="true"
              title={`Fold at ${foldAt} characters`}
              className="absolute inset-y-0 w-0.5 bg-foreground/70"
              style={{ left: `${foldPercent}%` }}
            />
          ) : null}
        </div>
        <span
          className={cn(
            "shrink-0 text-xs tabular-nums",
            overLimit ? "font-semibold text-destructive" : "text-muted-foreground",
          )}
        >
          {current} / {max}
          {overLimit ? ` (+${current - max} over)` : ""}
        </span>
      </div>
      {foldAt !== undefined ? (
        <p className="mt-1 text-xs text-muted-foreground">
          Preview folds after {foldAt} characters
        </p>
      ) : null}
    </div>
  );
}
