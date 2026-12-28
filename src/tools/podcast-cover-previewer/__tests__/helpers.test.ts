import { describe, expect, it } from "vitest";
import {
  computeEffectiveAudit,
  evaluatePodcastCoverSpecs,
  formatFileSize,
  getPreviewSizeScaleLabels,
  isAcceptedPodcastFormat,
} from "../helpers";

const MB = 1024 * 1024;
const GB = 1024 * MB;
const FORMAT_ISSUE =
  "Cover format must be PNG, JPG, or WebP — GIF, SVG, and other formats are rejected by Apple Podcasts and Spotify.";

describe("evaluatePodcastCoverSpecs", () => {
  it("marks a 3000×3000 cover under 10 MB as ideal", () => {
    const result = evaluatePodcastCoverSpecs(3000, 3000, 2 * MB);
    expect(result.status).toBe("ideal");
    expect(result.checks.square).toBe(true);
    expect(result.checks.minResolution).toBe(true);
    expect(result.checks.idealResolution).toBe(true);
    expect(result.checks.fileSize).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it("marks a larger-than-ideal square cover as ideal", () => {
    const result = evaluatePodcastCoverSpecs(4000, 4000, 5 * MB);
    expect(result.status).toBe("ideal");
    expect(result.issues).toEqual([]);
  });

  it("marks a 1400×1400 cover as acceptable with a 3000×3000 note", () => {
    const result = evaluatePodcastCoverSpecs(1400, 1400, 1 * MB);
    expect(result.status).toBe("acceptable");
    expect(result.checks.square).toBe(true);
    expect(result.checks.minResolution).toBe(true);
    expect(result.checks.idealResolution).toBe(false);
    expect(result.checks.fileSize).toBe(true);
    expect(result.issues).toEqual([
      "Meets the 1400×1400 minimum. Use 3000×3000 for the recommended size so the art stays crisp on large displays.",
    ]);
  });

  it("marks a mid-size square cover between 1400 and 3000 as acceptable", () => {
    const result = evaluatePodcastCoverSpecs(2000, 2000, 3 * MB);
    expect(result.status).toBe("acceptable");
    expect(result.checks.idealResolution).toBe(false);
  });

  it("rejects a cover below the 1400×1400 minimum", () => {
    const result = evaluatePodcastCoverSpecs(1399, 1399, 1 * MB);
    expect(result.status).toBe("invalid");
    expect(result.checks.square).toBe(true);
    expect(result.checks.minResolution).toBe(false);
    expect(result.checks.idealResolution).toBe(false);
    expect(result.issues).toEqual([
      "Cover is below the 1400×1400 minimum required by Apple Podcasts and Spotify.",
    ]);
  });

  it("rejects a small square cover well below the minimum", () => {
    const result = evaluatePodcastCoverSpecs(800, 800, 500 * 1024);
    expect(result.status).toBe("invalid");
    expect(result.checks.minResolution).toBe(false);
  });

  it("rejects a non-square cover even at full resolution", () => {
    const result = evaluatePodcastCoverSpecs(3000, 2000, 2 * MB);
    expect(result.status).toBe("invalid");
    expect(result.checks.square).toBe(false);
    expect(result.checks.minResolution).toBe(true);
    expect(result.checks.idealResolution).toBe(false);
    expect(result.issues).toEqual([
      "Cover must be square (1:1) — width and height must match exactly.",
    ]);
  });

  it("rejects a portrait non-square cover", () => {
    const result = evaluatePodcastCoverSpecs(2000, 3000, 2 * MB);
    expect(result.status).toBe("invalid");
    expect(result.checks.square).toBe(false);
  });

  it("reports both issues for a small non-square cover", () => {
    const result = evaluatePodcastCoverSpecs(1000, 800, 1 * MB);
    expect(result.status).toBe("invalid");
    expect(result.issues).toEqual([
      "Cover must be square (1:1) — width and height must match exactly.",
      "Cover is below the 1400×1400 minimum required by Apple Podcasts and Spotify.",
    ]);
  });

  it("rejects an oversized file over 10 MB", () => {
    const result = evaluatePodcastCoverSpecs(3000, 3000, 11 * MB);
    expect(result.status).toBe("invalid");
    expect(result.checks.square).toBe(true);
    expect(result.checks.minResolution).toBe(true);
    expect(result.checks.idealResolution).toBe(true);
    expect(result.checks.fileSize).toBe(false);
    expect(result.issues).toEqual([
      "File exceeds the 10 MB maximum for podcast cover art.",
    ]);
  });

  it("accepts a file exactly at the 10 MB limit", () => {
    const result = evaluatePodcastCoverSpecs(3000, 3000, 10 * MB);
    expect(result.status).toBe("ideal");
    expect(result.checks.fileSize).toBe(true);
  });

  it("rejects a file one byte over the 10 MB limit", () => {
    const result = evaluatePodcastCoverSpecs(3000, 3000, 10 * MB + 1);
    expect(result.status).toBe("invalid");
    expect(result.checks.fileSize).toBe(false);
  });

  it("rejects zero dimensions", () => {
    const result = evaluatePodcastCoverSpecs(0, 0, 0);
    expect(result.status).toBe("invalid");
    expect(result.checks.square).toBe(false);
    expect(result.checks.minResolution).toBe(false);
  });

  it("forces invalid when the format is unsupported at ideal dimensions", () => {
    const result = evaluatePodcastCoverSpecs(3000, 3000, 2 * MB, false);
    expect(result.status).toBe("invalid");
    expect(result.checks.square).toBe(true);
    expect(result.checks.minResolution).toBe(true);
    expect(result.checks.idealResolution).toBe(true);
    expect(result.checks.fileSize).toBe(true);
    expect(result.checks.format).toBe(false);
    expect(result.issues).toEqual([FORMAT_ISSUE]);
  });

  it("forces invalid (not acceptable) when the format is unsupported at minimum dimensions", () => {
    const result = evaluatePodcastCoverSpecs(1400, 1400, 1 * MB, false);
    expect(result.status).toBe("invalid");
    expect(result.checks.format).toBe(false);
    expect(result.issues).toEqual([FORMAT_ISSUE]);
  });

  it("forces invalid for a GIF MIME type and filename via the format option object", () => {
    const result = evaluatePodcastCoverSpecs(3000, 3000, 2 * MB, {
      mimeType: "image/gif",
      fileName: "cover.gif",
    });
    expect(result.status).toBe("invalid");
    expect(result.checks.format).toBe(false);
    expect(result.issues).toEqual([FORMAT_ISSUE]);
  });

  it("forces invalid for an SVG MIME type and filename via the format option object", () => {
    const result = evaluatePodcastCoverSpecs(3000, 3000, 2 * MB, {
      mimeType: "image/svg+xml",
      fileName: "cover.svg",
    });
    expect(result.status).toBe("invalid");
    expect(result.checks.format).toBe(false);
    expect(result.issues).toEqual([FORMAT_ISSUE]);
  });

  it("appends the format issue alongside dimensional issues", () => {
    const result = evaluatePodcastCoverSpecs(1000, 800, 1 * MB, false);
    expect(result.status).toBe("invalid");
    expect(result.issues).toEqual([
      "Cover must be square (1:1) — width and height must match exactly.",
      "Cover is below the 1400×1400 minimum required by Apple Podcasts and Spotify.",
      FORMAT_ISSUE,
    ]);
  });

  it("stays ideal when the format is explicitly accepted", () => {
    const result = evaluatePodcastCoverSpecs(3000, 3000, 2 * MB, true);
    expect(result.status).toBe("ideal");
    expect(result.checks.format).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it("defaults the format check to passing when no format option is given", () => {
    const result = evaluatePodcastCoverSpecs(3000, 3000, 2 * MB);
    expect(result.status).toBe("ideal");
    expect(result.checks.format).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it("rejects NaN width", () => {
    const result = evaluatePodcastCoverSpecs(NaN, 3000, 1 * MB);
    expect(result.status).toBe("invalid");
    expect(result.checks.square).toBe(false);
    expect(result.checks.minResolution).toBe(false);
    expect(result.checks.idealResolution).toBe(false);
  });

  it("rejects NaN height", () => {
    const result = evaluatePodcastCoverSpecs(3000, NaN, 1 * MB);
    expect(result.status).toBe("invalid");
    expect(result.checks.square).toBe(false);
    expect(result.checks.minResolution).toBe(false);
    expect(result.checks.idealResolution).toBe(false);
  });

  it("rejects a NaN file size", () => {
    const result = evaluatePodcastCoverSpecs(3000, 3000, NaN);
    expect(result.status).toBe("invalid");
    expect(result.checks.fileSize).toBe(false);
    expect(result.issues).toEqual([
      "File size must be a finite, non-negative number of bytes.",
    ]);
  });

  it("rejects negative dimensions", () => {
    const result = evaluatePodcastCoverSpecs(-3000, -3000, 1 * MB);
    expect(result.status).toBe("invalid");
    expect(result.checks.square).toBe(false);
    expect(result.checks.minResolution).toBe(false);
    expect(result.checks.idealResolution).toBe(false);
  });

  it("rejects a negative file size", () => {
    const result = evaluatePodcastCoverSpecs(3000, 3000, -1);
    expect(result.status).toBe("invalid");
    expect(result.checks.fileSize).toBe(false);
    expect(result.issues).toEqual([
      "File size must be a finite, non-negative number of bytes.",
    ]);
  });

  it("rejects infinite dimensions", () => {
    const result = evaluatePodcastCoverSpecs(Infinity, Infinity, 1 * MB);
    expect(result.status).toBe("invalid");
    expect(result.checks.square).toBe(false);
    expect(result.checks.minResolution).toBe(false);
    expect(result.checks.idealResolution).toBe(false);
  });

  it("rejects an infinite file size", () => {
    const result = evaluatePodcastCoverSpecs(3000, 3000, Infinity);
    expect(result.status).toBe("invalid");
    expect(result.checks.fileSize).toBe(false);
  });
});

describe("isAcceptedPodcastFormat", () => {
  it("accepts PNG by MIME type and extension", () => {
    expect(isAcceptedPodcastFormat("image/png", "cover.png")).toBe(true);
  });

  it("accepts JPG via the jpeg MIME type and .jpg extension", () => {
    expect(isAcceptedPodcastFormat("image/jpeg", "cover.jpg")).toBe(true);
  });

  it("accepts JPEG by MIME type and .jpeg extension", () => {
    expect(isAcceptedPodcastFormat("image/jpeg", "cover.jpeg")).toBe(true);
  });

  it("accepts WebP by MIME type and extension", () => {
    expect(isAcceptedPodcastFormat("image/webp", "cover.webp")).toBe(true);
  });

  it("rejects GIF by MIME type and extension", () => {
    expect(isAcceptedPodcastFormat("image/gif", "cover.gif")).toBe(false);
  });

  it("rejects SVG by MIME type and extension", () => {
    expect(isAcceptedPodcastFormat("image/svg+xml", "cover.svg")).toBe(false);
  });

  it("accepts a .jpg extension when the MIME type is missing", () => {
    expect(isAcceptedPodcastFormat("", "cover.jpg")).toBe(true);
    expect(isAcceptedPodcastFormat(undefined, "cover.jpg")).toBe(true);
    expect(isAcceptedPodcastFormat(null, "cover.jpg")).toBe(true);
  });

  it("accepts png, jpeg, and webp extensions when the MIME type is missing", () => {
    expect(isAcceptedPodcastFormat("", "cover.png")).toBe(true);
    expect(isAcceptedPodcastFormat("", "cover.jpeg")).toBe(true);
    expect(isAcceptedPodcastFormat("", "cover.webp")).toBe(true);
  });

  it("rejects gif and svg extensions when the MIME type is missing", () => {
    expect(isAcceptedPodcastFormat("", "cover.gif")).toBe(false);
    expect(isAcceptedPodcastFormat("", "cover.svg")).toBe(false);
  });

  it("accepts a supported MIME type with no filename", () => {
    expect(isAcceptedPodcastFormat("image/png", "")).toBe(true);
    expect(isAcceptedPodcastFormat("image/jpeg", undefined)).toBe(true);
    expect(isAcceptedPodcastFormat("image/webp", null)).toBe(true);
  });

  it("rejects unsupported MIME types with no filename", () => {
    expect(isAcceptedPodcastFormat("image/gif", "")).toBe(false);
    expect(isAcceptedPodcastFormat("image/svg+xml", undefined)).toBe(false);
  });

  it("rejects when both the MIME type and filename are missing", () => {
    expect(isAcceptedPodcastFormat("", "")).toBe(false);
    expect(isAcceptedPodcastFormat(undefined, undefined)).toBe(false);
    expect(isAcceptedPodcastFormat(null, null)).toBe(false);
  });

  it("accepts the image/jpg MIME alias", () => {
    expect(isAcceptedPodcastFormat("image/jpg", "cover.jpg")).toBe(true);
  });

  it("matches MIME types and extensions case-insensitively", () => {
    expect(isAcceptedPodcastFormat("IMAGE/PNG", "cover.PNG")).toBe(true);
    expect(isAcceptedPodcastFormat("", "COVER.JPG")).toBe(true);
  });
});

describe("computeEffectiveAudit", () => {
  it("forces invalid for a GIF cover at 3000×3000", () => {
    const result = computeEffectiveAudit(3000, 3000, 2 * MB, "image/gif", "cover.gif");
    expect(result.status).toBe("invalid");
    expect(result.checks.format).toBe(false);
    expect(result.issues).toEqual([FORMAT_ISSUE]);
  });

  it("forces invalid for an SVG cover at 3000×3000", () => {
    const result = computeEffectiveAudit(
      3000,
      3000,
      2 * MB,
      "image/svg+xml",
      "cover.svg",
    );
    expect(result.status).toBe("invalid");
    expect(result.checks.format).toBe(false);
    expect(result.issues).toEqual([FORMAT_ISSUE]);
  });

  it("stays ideal for a PNG cover at 3000×3000", () => {
    const result = computeEffectiveAudit(3000, 3000, 2 * MB, "image/png", "cover.png");
    expect(result.status).toBe("ideal");
    expect(result.checks.format).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it("stays ideal for a .jpg cover when the MIME type is missing", () => {
    const result = computeEffectiveAudit(3000, 3000, 2 * MB, "", "cover.jpg");
    expect(result.status).toBe("ideal");
    expect(result.checks.format).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it("accepts a precomputed formatOk boolean", () => {
    const rejected = computeEffectiveAudit(3000, 3000, 2 * MB, false);
    expect(rejected.status).toBe("invalid");
    expect(rejected.checks.format).toBe(false);
    const accepted = computeEffectiveAudit(3000, 3000, 2 * MB, true);
    expect(accepted.status).toBe("ideal");
    expect(accepted.checks.format).toBe(true);
  });
});

describe("getPreviewSizeScaleLabels", () => {
  it("returns the four ladder sizes in platform-specs order", () => {
    expect(getPreviewSizeScaleLabels()).toEqual([
      { size: 300, label: "Full", context: "Detail / Now Playing", dimensionLabel: "300×300" },
      { size: 160, label: "Card", context: "Browse / Top Charts grid", dimensionLabel: "160×160" },
      { size: 64, label: "List", context: "Up Next / Episode list", dimensionLabel: "64×64" },
      { size: 40, label: "Mini-Player", context: "Sticky bottom player bar & CarPlay/watchOS", dimensionLabel: "40×40" },
    ]);
  });

  it("returns exactly the platform preview sizes", () => {
    const labels = getPreviewSizeScaleLabels();
    expect(labels.map((entry) => entry.size)).toEqual([300, 160, 64, 40]);
    expect(labels).toHaveLength(4);
  });
});

describe("formatFileSize", () => {
  it("formats bytes, kilobytes, and megabytes", () => {
    expect(formatFileSize(0)).toBe("0 B");
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(1024)).toBe("1.0 KB");
    expect(formatFileSize(1536)).toBe("1.5 KB");
    expect(formatFileSize(2 * MB)).toBe("2.0 MB");
    expect(formatFileSize(10 * MB)).toBe("10.0 MB");
  });

  it("formats gigabytes", () => {
    expect(formatFileSize(GB)).toBe("1.0 GB");
    expect(formatFileSize(2 * GB)).toBe("2.0 GB");
  });

  it("returns 0 B for NaN, negative, and infinite sizes", () => {
    expect(formatFileSize(NaN)).toBe("0 B");
    expect(formatFileSize(-512)).toBe("0 B");
    expect(formatFileSize(Infinity)).toBe("0 B");
  });
});
