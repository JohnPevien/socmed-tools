import { describe, expect, it } from "vitest";
import {
  evaluatePodcastCoverSpecs,
  formatFileSize,
  getPreviewSizeScaleLabels,
} from "../helpers";

const MB = 1024 * 1024;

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
});
