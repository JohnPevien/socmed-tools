import { describe, expect, it } from "vitest";
import {
  YOUTUBE_SURFACE_TITLE_LIMITS,
  evaluateYouTubeThumbnail,
  normalizeDurationBadge,
  truncateYouTubeTitle,
} from "../helpers";

const LONG_TITLE =
  "I Tried Learning Piano Every Day for 90 Days and This Is What Happened Next";

describe("truncateYouTubeTitle", () => {
  it("exposes the per-surface character budgets", () => {
    expect(YOUTUBE_SURFACE_TITLE_LIMITS).toEqual({
      home: 65,
      sidebar: 50,
      mobile: 58,
      search: 70,
    });
  });

  it("returns short titles untouched on every surface", () => {
    expect(truncateYouTubeTitle("Short title", "home")).toEqual({
      text: "Short title",
      isTruncated: false,
      limit: 65,
    });
    expect(truncateYouTubeTitle("Short title", "sidebar")).toEqual({
      text: "Short title",
      isTruncated: false,
      limit: 50,
    });
    expect(truncateYouTubeTitle("Short title", "mobile")).toEqual({
      text: "Short title",
      isTruncated: false,
      limit: 58,
    });
    expect(truncateYouTubeTitle("Short title", "search")).toEqual({
      text: "Short title",
      isTruncated: false,
      limit: 70,
    });
  });

  it("returns an empty title untouched", () => {
    expect(truncateYouTubeTitle("", "home")).toEqual({
      text: "",
      isTruncated: false,
      limit: 65,
    });
  });

  it("leaves a title exactly at the limit untouched", () => {
    const atSidebarLimit = "a".repeat(50);
    expect(truncateYouTubeTitle(atSidebarLimit, "sidebar")).toEqual({
      text: atSidebarLimit,
      isTruncated: false,
      limit: 50,
    });
  });

  it("truncates a long title on the home surface at ~65 chars", () => {
    const result = truncateYouTubeTitle(LONG_TITLE, "home");
    expect(result.isTruncated).toBe(true);
    expect(result.limit).toBe(65);
    expect(result.text).toBe(
      "I Tried Learning Piano Every Day for 90 Days and This Is What...",
    );
    expect(result.text.length).toBeLessThanOrEqual(65);
  });

  it("truncates the sidebar surface much earlier at ~50 chars", () => {
    const result = truncateYouTubeTitle(LONG_TITLE, "sidebar");
    expect(result.isTruncated).toBe(true);
    expect(result.limit).toBe(50);
    expect(result.text).toBe("I Tried Learning Piano Every Day for 90 Days an...");
    expect(result.text.length).toBeLessThanOrEqual(50);
  });

  it("truncates the mobile surface at ~58 chars", () => {
    const result = truncateYouTubeTitle(LONG_TITLE, "mobile");
    expect(result.isTruncated).toBe(true);
    expect(result.limit).toBe(58);
    expect(result.text).toBe(
      "I Tried Learning Piano Every Day for 90 Days and This I...",
    );
    expect(result.text.length).toBeLessThanOrEqual(58);
  });

  it("truncates the search surface at ~70 chars", () => {
    const result = truncateYouTubeTitle(LONG_TITLE, "search");
    expect(result.isTruncated).toBe(true);
    expect(result.limit).toBe(70);
    expect(result.text).toBe(
      "I Tried Learning Piano Every Day for 90 Days and This Is What Happe...",
    );
    expect(result.text.length).toBeLessThanOrEqual(70);
  });

  it("truncates titles only one character over the limit", () => {
    expect(truncateYouTubeTitle("a".repeat(51), "sidebar")).toEqual({
      text: `${"a".repeat(47)}...`,
      isTruncated: true,
      limit: 50,
    });
  });
});

describe("evaluateYouTubeThumbnail", () => {
  const ONE_MB = 1024 * 1024;

  it("passes the ideal 1280x720 thumbnail under 2 MB", () => {
    expect(evaluateYouTubeThumbnail(1280, 720, ONE_MB)).toEqual({
      width: 1280,
      height: 720,
      fileSizeBytes: ONE_MB,
      isIdealSize: true,
      isSixteenByNine: true,
      meetsMinimumWidth: true,
      withinSizeLimit: true,
      status: "ideal",
      issues: [],
    });
  });

  it("accepts exactly 2 MB", () => {
    const result = evaluateYouTubeThumbnail(1280, 720, 2 * ONE_MB);
    expect(result.withinSizeLimit).toBe(true);
    expect(result.status).toBe("ideal");
  });

  it("flags files over 2 MB", () => {
    const result = evaluateYouTubeThumbnail(1280, 720, 2 * ONE_MB + 1);
    expect(result.withinSizeLimit).toBe(false);
    expect(result.status).toBe("needs-work");
    expect(result.issues).toEqual([
      "Over the 2 MB size limit (2.0 MB). Compress the thumbnail before uploading.",
    ]);
  });

  it("accepts a smaller 16:9 thumbnail at or above 640px wide", () => {
    const result = evaluateYouTubeThumbnail(640, 360, 500 * 1024);
    expect(result.isIdealSize).toBe(false);
    expect(result.isSixteenByNine).toBe(true);
    expect(result.meetsMinimumWidth).toBe(true);
    expect(result.status).toBe("acceptable");
    expect(result.issues).toEqual([
      "Usable, but not the ideal 1280×720 — larger thumbnails stay sharp on TV and retina screens.",
    ]);
  });

  it("accepts larger 16:9 thumbnails such as 1920x1080", () => {
    const result = evaluateYouTubeThumbnail(1920, 1080, ONE_MB);
    expect(result.isSixteenByNine).toBe(true);
    expect(result.status).toBe("acceptable");
  });

  it("flags thumbnails narrower than 640px", () => {
    const result = evaluateYouTubeThumbnail(480, 270, 200 * 1024);
    expect(result.meetsMinimumWidth).toBe(false);
    expect(result.isSixteenByNine).toBe(true);
    expect(result.status).toBe("needs-work");
    expect(result.issues).toEqual([
      "Too narrow — 480px wide. YouTube recommends at least 640px (1280×720 ideal).",
    ]);
  });

  it("flags non-16:9 ratios", () => {
    const result = evaluateYouTubeThumbnail(1280, 960, ONE_MB);
    expect(result.isSixteenByNine).toBe(false);
    expect(result.isIdealSize).toBe(false);
    expect(result.status).toBe("needs-work");
    expect(result.issues).toEqual([
      "Not 16:9 — 1280×960 will be cropped or letterboxed. Use 1280×720.",
    ]);
  });

  it("flags square thumbnails with both ratio and width issues when narrow", () => {
    const result = evaluateYouTubeThumbnail(400, 400, ONE_MB);
    expect(result.isSixteenByNine).toBe(false);
    expect(result.meetsMinimumWidth).toBe(false);
    expect(result.status).toBe("needs-work");
    expect(result.issues).toEqual([
      "Not 16:9 — 400×400 will be cropped or letterboxed. Use 1280×720.",
      "Too narrow — 400px wide. YouTube recommends at least 640px (1280×720 ideal).",
    ]);
  });

  it("flags missing dimensions", () => {
    expect(evaluateYouTubeThumbnail(0, 0, 0)).toEqual({
      width: 0,
      height: 0,
      fileSizeBytes: 0,
      isIdealSize: false,
      isSixteenByNine: false,
      meetsMinimumWidth: false,
      withinSizeLimit: true,
      status: "needs-work",
      issues: ["Missing thumbnail dimensions — upload an image to audit it."],
    });
  });

  it("flags a missing image even when stale dimensions remain", () => {
    const result = evaluateYouTubeThumbnail(1280, 720, ONE_MB, false);
    expect(result.status).toBe("needs-work");
    expect(result.isIdealSize).toBe(false);
    expect(result.meetsMinimumWidth).toBe(false);
    expect(result.issues).toEqual([
      "No thumbnail uploaded — upload an image to audit it.",
    ]);
  });

  it("combines a ratio issue and a size issue", () => {
    const result = evaluateYouTubeThumbnail(800, 600, 3 * ONE_MB);
    expect(result.status).toBe("needs-work");
    expect(result.issues).toEqual([
      "Not 16:9 — 800×600 will be cropped or letterboxed. Use 1280×720.",
      "Over the 2 MB size limit (3.0 MB). Compress the thumbnail before uploading.",
    ]);
  });
});

describe("normalizeDurationBadge", () => {
  it("keeps a standard m:ss duration", () => {
    expect(normalizeDurationBadge("12:34")).toBe("12:34");
  });

  it("keeps zero-padded seconds and short durations", () => {
    expect(normalizeDurationBadge("0:45")).toBe("0:45");
    expect(normalizeDurationBadge("0:05")).toBe("0:05");
  });

  it("keeps an h:mm:ss duration", () => {
    expect(normalizeDurationBadge("1:02:03")).toBe("1:02:03");
  });

  it("trims surrounding whitespace", () => {
    expect(normalizeDurationBadge("  12:34  ")).toBe("12:34");
  });

  it("pads single-digit seconds", () => {
    expect(normalizeDurationBadge("12:5")).toBe("12:05");
  });

  it("rolls 75 minutes over into hours", () => {
    expect(normalizeDurationBadge("75:20")).toBe("1:15:20");
  });

  it("rolls 60 minutes exactly into one hour", () => {
    expect(normalizeDurationBadge("60:00")).toBe("1:00:00");
  });

  it("treats a bare number as seconds", () => {
    expect(normalizeDurationBadge("90")).toBe("1:30");
    expect(normalizeDurationBadge("45")).toBe("0:45");
  });

  it("returns an empty string for empty input", () => {
    expect(normalizeDurationBadge("")).toBe("");
    expect(normalizeDurationBadge("   ")).toBe("");
  });

  it("returns an empty string for non-numeric input", () => {
    expect(normalizeDurationBadge("abc")).toBe("");
    expect(normalizeDurationBadge("12:ab")).toBe("");
    expect(normalizeDurationBadge("12-34")).toBe("");
  });

  it("returns an empty string for out-of-range seconds and minutes", () => {
    expect(normalizeDurationBadge("12:60")).toBe("");
    expect(normalizeDurationBadge("1:60:00")).toBe("");
    expect(normalizeDurationBadge("1:00:60")).toBe("");
  });

  it("returns an empty string for negatives and extra segments", () => {
    expect(normalizeDurationBadge("-5:00")).toBe("");
    expect(normalizeDurationBadge("1:2:3:4")).toBe("");
  });
});
