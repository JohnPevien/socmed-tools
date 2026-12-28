import { describe, expect, it } from "vitest";
import {
  computeReelCropBoxes,
  evaluateReelCoverResolution,
} from "../helpers";

describe("computeReelCropBoxes pixel heights", () => {
  it("returns exact 1080-wide pixel heights for all four surfaces", () => {
    const boxes = computeReelCropBoxes(50);
    expect(boxes.reels.pixelHeight).toBe(1920);
    expect(boxes.feed.pixelHeight).toBe(1350);
    expect(boxes.grid3x4.pixelHeight).toBe(1440);
    expect(boxes.grid1x1.pixelHeight).toBe(1080);
  });

  it("never shifts the full 9:16 Reels frame", () => {
    for (const offset of [0, 25, 50, 75, 100]) {
      const boxes = computeReelCropBoxes(offset);
      expect(boxes.reels.pixelTop).toBe(0);
      expect(boxes.reels.topPct).toBe(0);
      expect(boxes.reels.heightPct).toBe(100);
    }
  });
});

describe("computeReelCropBoxes centering at 50% (the default)", () => {
  it("centers each shorter crop in the 1920px master frame", () => {
    const boxes = computeReelCropBoxes(50);
    expect(boxes.feed.pixelTop).toBe(285);
    expect(boxes.grid3x4.pixelTop).toBe(240);
    expect(boxes.grid1x1.pixelTop).toBe(420);
  });

  it("defaults to 50% when no offset is passed", () => {
    expect(computeReelCropBoxes().feed.pixelTop).toBe(285);
    expect(computeReelCropBoxes().grid3x4.pixelTop).toBe(240);
    expect(computeReelCropBoxes().grid1x1.pixelTop).toBe(420);
  });

  it("reports exact normalized percentages at 50%", () => {
    const boxes = computeReelCropBoxes(50);
    expect(boxes.feed.heightPct).toBeCloseTo(70.3125, 10);
    expect(boxes.feed.topPct).toBeCloseTo(14.84375, 10);
    expect(boxes.grid3x4.heightPct).toBeCloseTo(75, 10);
    expect(boxes.grid3x4.topPct).toBeCloseTo(12.5, 10);
    expect(boxes.grid1x1.heightPct).toBeCloseTo(56.25, 10);
    expect(boxes.grid1x1.topPct).toBeCloseTo(21.875, 10);
  });
});

describe("computeReelCropBoxes bounds at 0% and 100%", () => {
  it("pins every crop to the top at 0%", () => {
    const boxes = computeReelCropBoxes(0);
    expect(boxes.feed.pixelTop).toBe(0);
    expect(boxes.grid3x4.pixelTop).toBe(0);
    expect(boxes.grid1x1.pixelTop).toBe(0);
    expect(boxes.feed.topPct).toBe(0);
    expect(boxes.grid3x4.topPct).toBe(0);
    expect(boxes.grid1x1.topPct).toBe(0);
  });

  it("pins every crop to the bottom at 100%", () => {
    const boxes = computeReelCropBoxes(100);
    expect(boxes.feed.pixelTop).toBe(570);
    expect(boxes.grid3x4.pixelTop).toBe(480);
    expect(boxes.grid1x1.pixelTop).toBe(840);
    expect(boxes.feed.pixelTop + boxes.feed.pixelHeight).toBe(1920);
    expect(boxes.grid3x4.pixelTop + boxes.grid3x4.pixelHeight).toBe(1920);
    expect(boxes.grid1x1.pixelTop + boxes.grid1x1.pixelHeight).toBe(1920);
  });

  it("interpolates linearly at 25%", () => {
    const boxes = computeReelCropBoxes(25);
    expect(boxes.feed.pixelTop).toBe(142.5);
    expect(boxes.grid3x4.pixelTop).toBe(120);
    expect(boxes.grid1x1.pixelTop).toBe(210);
  });
});

describe("computeReelCropBoxes clamping", () => {
  it("clamps offsets below 0 to the top bound", () => {
    const boxes = computeReelCropBoxes(-25);
    expect(boxes.feed.pixelTop).toBe(0);
    expect(boxes.grid3x4.pixelTop).toBe(0);
    expect(boxes.grid1x1.pixelTop).toBe(0);
  });

  it("clamps offsets above 100 to the bottom bound", () => {
    const boxes = computeReelCropBoxes(150);
    expect(boxes.feed.pixelTop).toBe(570);
    expect(boxes.grid3x4.pixelTop).toBe(480);
    expect(boxes.grid1x1.pixelTop).toBe(840);
  });

  it("treats a non-finite offset as centered", () => {
    expect(computeReelCropBoxes(Number.NaN).feed.pixelTop).toBe(285);
    expect(computeReelCropBoxes(Number.POSITIVE_INFINITY).grid1x1.pixelTop).toBe(420);
  });
});

describe("evaluateReelCoverResolution", () => {
  it("flags the exact 1080x1920 export as ideal", () => {
    const result = evaluateReelCoverResolution(1080, 1920);
    expect(result.status).toBe("ideal");
    expect(result.isIdeal).toBe(true);
    expect(result.isNineBySixteen).toBe(true);
    expect(result.width).toBe(1080);
    expect(result.height).toBe(1920);
  });

  it("accepts larger exact 9:16 exports", () => {
    const result = evaluateReelCoverResolution(2160, 3840);
    expect(result.status).toBe("acceptable");
    expect(result.isIdeal).toBe(false);
    expect(result.isNineBySixteen).toBe(true);
  });

  it("flags smaller 9:16 exports as low-resolution", () => {
    const result = evaluateReelCoverResolution(540, 960);
    expect(result.status).toBe("low-resolution");
    expect(result.isIdeal).toBe(false);
    expect(result.isNineBySixteen).toBe(true);
  });

  it("flags square and landscape covers as wrong-aspect", () => {
    expect(evaluateReelCoverResolution(1080, 1080).status).toBe("wrong-aspect");
    expect(evaluateReelCoverResolution(1920, 1080).status).toBe("wrong-aspect");
    expect(evaluateReelCoverResolution(1080, 1080).isNineBySixteen).toBe(false);
  });

  it("treats a one-pixel-off height as still 9:16", () => {
    const result = evaluateReelCoverResolution(1080, 1919);
    expect(result.isNineBySixteen).toBe(true);
    expect(result.isIdeal).toBe(false);
  });

  it("reports missing for zero or invalid dimensions", () => {
    expect(evaluateReelCoverResolution(0, 0).status).toBe("missing");
    expect(evaluateReelCoverResolution(0, 1920).status).toBe("missing");
    expect(evaluateReelCoverResolution(1080, 0).status).toBe("missing");
    expect(evaluateReelCoverResolution(0, 0).isIdeal).toBe(false);
    expect(evaluateReelCoverResolution(Number.NaN, 1920).status).toBe("missing");
    const stripped = evaluateReelCoverResolution(1080, 1920, false);
    expect(stripped.status).toBe("missing");
    expect(stripped.isIdeal).toBe(false);
    expect(stripped.width).toBe(0);
  });
});
