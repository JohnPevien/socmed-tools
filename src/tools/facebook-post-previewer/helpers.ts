export type AttachmentType = "none" | "photos" | "link-card";

export function parseEngagementCount(value: string): number {
  const raw = typeof value === "string" ? value : value == null ? "" : String(value);
  const parsed = Number(raw.replace(/,/g, "").trim());
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatEngagementCount(value: string): string {
  const parsed = parseEngagementCount(value);
  if (parsed <= 0) return "0";
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(parsed);
}

export interface FacebookCaptionSplit {
  visible: string;
  hidden: string;
  isTruncated: boolean;
}

export function splitFacebookCaption(text: string, foldAt: number): FacebookCaptionSplit {
  if (foldAt <= 0) {
    return { visible: "", hidden: text, isTruncated: text.length > 0 };
  }
  if (text.length <= foldAt) {
    return { visible: text, hidden: "", isTruncated: false };
  }
  return {
    visible: text.slice(0, foldAt),
    hidden: text.slice(foldAt),
    isTruncated: true,
  };
}

export type CollageLayout = "none" | "single" | "double" | "triple" | "quad" | "five-plus";

export interface CollageSummary {
  visibleCount: number;
  overflowCount: number;
  layout: CollageLayout;
}

export function getCollageSummary(photoCount: number): CollageSummary {
  const count = Number.isFinite(photoCount) ? Math.max(0, Math.floor(photoCount)) : 0;
  if (count === 0) {
    return { visibleCount: 0, overflowCount: 0, layout: "none" };
  }
  if (count === 1) {
    return { visibleCount: 1, overflowCount: 0, layout: "single" };
  }
  if (count === 2) {
    return { visibleCount: 2, overflowCount: 0, layout: "double" };
  }
  if (count === 3) {
    return { visibleCount: 3, overflowCount: 0, layout: "triple" };
  }
  if (count === 4) {
    return { visibleCount: 4, overflowCount: 0, layout: "quad" };
  }
  return { visibleCount: 5, overflowCount: count - 5, layout: "five-plus" };
}

export function isEligibleForColoredBackground(
  text: string,
  attachmentType: AttachmentType | string,
): boolean {
  return attachmentType === "none" && text.trim().length > 0 && text.length <= 130;
}

export function formatDomainLabel(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  try {
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const host = new URL(withScheme).hostname;
    return host.replace(/^www\./i, "").toUpperCase();
  } catch {
    const withoutScheme = trimmed
      .replace(/^[a-z][a-z0-9+.-]*:\/\//i, "")
      .replace(/^www\./i, "");
    const host = withoutScheme.split(/[/?#:\s]/)[0] ?? "";
    return host.toUpperCase();
  }
}
