import { describe, expect, it } from "vitest";
import { PDF_MAX_PAGES, pdfPagesToRender } from "../pdf-pages";

describe("pdfPagesToRender", () => {
  it("renders every page of a short PDF", () => {
    expect(pdfPagesToRender(1)).toEqual([1]);
    expect(pdfPagesToRender(3)).toEqual([1, 2, 3]);
  });

  it("caps long PDFs at the carousel slide maximum", () => {
    const pages = pdfPagesToRender(45);
    expect(pages).toHaveLength(PDF_MAX_PAGES);
    expect(pages[0]).toBe(1);
    expect(pages[pages.length - 1]).toBe(PDF_MAX_PAGES);
  });

  it("honors an explicit maxPages override", () => {
    expect(pdfPagesToRender(10, 4)).toEqual([1, 2, 3, 4]);
  });

  it("renders nothing for empty or invalid page counts", () => {
    expect(pdfPagesToRender(0)).toEqual([]);
    expect(pdfPagesToRender(-3)).toEqual([]);
    expect(pdfPagesToRender(Number.NaN)).toEqual([]);
    expect(pdfPagesToRender(5, 0)).toEqual([]);
  });
});
