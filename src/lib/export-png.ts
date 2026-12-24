import { snapdom } from "@zumer/snapdom";

export interface ExportPngOptions {
  scale?: number;
  backgroundColor?: string;
}

export function sanitizePngFilename(filename: string): string {
  const base = filename
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/\.png$/i, "");
  const safeBase = base.length > 0 ? base : "socmed-export";
  return `${safeBase}.png`;
}

function triggerDownload(href: string, filename: string): void {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export async function exportElementToPng(
  element: HTMLElement,
  filename: string,
  options?: ExportPngOptions,
): Promise<void> {
  if (!element) {
    throw new Error("exportElementToPng: element is required");
  }
  const safeFilename = sanitizePngFilename(filename);
  const capture = await snapdom(element, {
    scale: options?.scale ?? 1,
    backgroundColor: options?.backgroundColor ?? null,
    format: "png",
    invalidate: true,
  });
  const blob = await capture.toBlob({ format: "png" });
  const url = URL.createObjectURL(blob);
  try {
    triggerDownload(url, safeFilename);
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
