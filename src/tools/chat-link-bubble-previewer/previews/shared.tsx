import type { CSSProperties } from "react";
import { Check, CheckCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChatReadStatus } from "../helpers";

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0]?.charAt(0) ?? "?";
  const second = parts.length > 1 ? (parts[1]?.charAt(0) ?? "") : "";
  return `${first}${second}`.toUpperCase();
}

export function Avatar({
  name,
  className,
  style,
}: {
  name: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white",
        className,
      )}
      style={style}
    >
      {initialsFor(name)}
    </span>
  );
}

export function ReadTicks({
  status,
  readColor,
  mutedColor,
}: {
  status: ChatReadStatus;
  readColor: string;
  mutedColor: string;
}) {
  if (status === "sent") {
    return (
      <Check aria-label="Sent" className="size-[15px] shrink-0" style={{ color: mutedColor }} />
    );
  }
  return (
    <CheckCheck
      aria-label={status === "read" ? "Read" : "Delivered"}
      className="size-4 shrink-0"
      style={{ color: status === "read" ? readColor : mutedColor }}
    />
  );
}
