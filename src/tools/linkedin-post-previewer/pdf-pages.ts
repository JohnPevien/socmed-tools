import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

/**
 * Lazy PDF page rasterizer for LinkedIn document carousels.
 *
 * This module is imported dynamically by the upload handler, so pdfjs-dist
 * (and its worker) only load when a user actually drops a PDF. Pages render
 * to JPEG data URLs at about 1080px wide, capped at MAX_SLIDES pages.
 */

export const PDF_MAX_PAGES = 20;
export const PDF_TARGET_WIDTH = 1080;

export interface PdfPageImage {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
}

/** 1-based page numbers to render: every page, capped at `maxPages`. */
export function pdfPagesToRender(numPages: number, maxPages = PDF_MAX_PAGES): number[] {
  if (!Number.isFinite(numPages) || numPages <= 0) return [];
  const capped = Math.min(Math.floor(numPages), Math.max(Math.floor(maxPages), 0));
  return Array.from({ length: capped }, (_, index) => index + 1);
}

export async function rasterizePdf(
  file: File,
  options?: { maxPages?: number; targetWidth?: number; quality?: number },
): Promise<PdfPageImage[]> {
  const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist");
  GlobalWorkerOptions.workerSrc = workerUrl;
  const targetWidth = options?.targetWidth ?? PDF_TARGET_WIDTH;
  const quality = options?.quality ?? 0.85;
  const data = await file.arrayBuffer();
  const loadingTask = getDocument({ data });
  const pdf = await loadingTask.promise;
  try {
    const pages: PdfPageImage[] = [];
    for (const pageNumber of pdfPagesToRender(pdf.numPages, options?.maxPages)) {
      const page = await pdf.getPage(pageNumber);
      try {
        const baseViewport = page.getViewport({ scale: 1 });
        const scale = targetWidth / baseViewport.width;
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas is not available in this browser.");
        await page.render({ canvas, canvasContext: context, viewport }).promise;
        pages.push({
          pageNumber,
          dataUrl: canvas.toDataURL("image/jpeg", quality),
          width: canvas.width,
          height: canvas.height,
        });
      } finally {
        page.cleanup();
      }
    }
    return pages;
  } finally {
    await loadingTask.destroy();
  }
}
