import { describe, expect, it } from "vitest";
import {
  LINKEDIN_CAMERA_ZONE,
  LINKEDIN_DESKTOP_BLOCKED_ZONE,
  LINKEDIN_MOBILE_BLOCKED_ZONE,
  evaluateLinkedInBanner,
  evaluateLinkedInHeadshot,
  getFrameRingStyle,
  getLinkedInSafeZoneRect,
} from "../helpers";

describe("evaluateLinkedInBanner", () => {
  it("treats the recommended 1584×396 upload as ideal", () => {
    expect(evaluateLinkedInBanner(1584, 396)).toEqual({
      width: 1584,
      height: 396,
      aspectRatio: 4,
      targetWidth: 1584,
      targetHeight: 396,
      targetAspectRatio: 4,
      isAtLeastTargetSize: true,
      hasCorrectAspect: true,
      isIdeal: true,
      status: "ideal",
      issues: [],
    });
  });

  it("treats a 2x upload (3168×792) as ideal", () => {
    expect(evaluateLinkedInBanner(3168, 792)).toEqual({
      width: 3168,
      height: 792,
      aspectRatio: 4,
      targetWidth: 1584,
      targetHeight: 396,
      targetAspectRatio: 4,
      isAtLeastTargetSize: true,
      hasCorrectAspect: true,
      isIdeal: true,
      status: "ideal",
      issues: [],
    });
  });

  it("accepts aspect ratios within 2% of 4:1 (1610×400)", () => {
    const audit = evaluateLinkedInBanner(1610, 400);
    expect(audit.aspectRatio).toBe(4.03);
    expect(audit.hasCorrectAspect).toBe(true);
    expect(audit.isIdeal).toBe(true);
    expect(audit.status).toBe("ideal");
    expect(audit.issues).toEqual([]);
  });

  it("flags a correct-ratio but small banner as low-res only (1200×300)", () => {
    expect(evaluateLinkedInBanner(1200, 300)).toEqual({
      width: 1200,
      height: 300,
      aspectRatio: 4,
      targetWidth: 1584,
      targetHeight: 396,
      targetAspectRatio: 4,
      isAtLeastTargetSize: false,
      hasCorrectAspect: true,
      isIdeal: false,
      status: "low-res",
      issues: ["Below the recommended 1584 × 396 — LinkedIn will upscale a 1200 × 300 banner and soften it."],
    });
  });

  it("flags a large but off-ratio banner as aspect-mismatch only (1584×1080)", () => {
    expect(evaluateLinkedInBanner(1584, 1080)).toEqual({
      width: 1584,
      height: 1080,
      aspectRatio: 1.47,
      targetWidth: 1584,
      targetHeight: 396,
      targetAspectRatio: 4,
      isAtLeastTargetSize: true,
      hasCorrectAspect: false,
      isIdeal: false,
      status: "aspect-mismatch",
      issues: [
        "Aspect ratio 1.47:1 differs from the recommended 4:1 — LinkedIn will crop the edges, so keep text away from them.",
      ],
    });
  });

  it("rejects ratios outside the 2% tolerance (1650×400 is 4.13:1)", () => {
    const audit = evaluateLinkedInBanner(1650, 400);
    expect(audit.aspectRatio).toBe(4.13);
    expect(audit.hasCorrectAspect).toBe(false);
    expect(audit.isIdeal).toBe(false);
    expect(audit.status).toBe("aspect-mismatch");
  });

  it("flags a small off-ratio banner with both issues (800×600)", () => {
    expect(evaluateLinkedInBanner(800, 600)).toEqual({
      width: 800,
      height: 600,
      aspectRatio: 1.33,
      targetWidth: 1584,
      targetHeight: 396,
      targetAspectRatio: 4,
      isAtLeastTargetSize: false,
      hasCorrectAspect: false,
      isIdeal: false,
      status: "low-res-and-aspect-mismatch",
      issues: [
        "Below the recommended 1584 × 396 — LinkedIn will upscale a 800 × 600 banner and soften it.",
        "Aspect ratio 1.33:1 differs from the recommended 4:1 — LinkedIn will crop the edges, so keep text away from them.",
      ],
    });
  });

  it("treats missing dimensions as empty", () => {
    expect(evaluateLinkedInBanner(0, 0)).toEqual({
      width: 0,
      height: 0,
      aspectRatio: 0,
      targetWidth: 1584,
      targetHeight: 396,
      targetAspectRatio: 4,
      isAtLeastTargetSize: false,
      hasCorrectAspect: false,
      isIdeal: false,
      status: "empty",
      issues: ["Upload a banner to audit it against the recommended 1584 × 396 (4:1)."],
    });
    expect(evaluateLinkedInBanner(0, 396).status).toBe("empty");
    expect(evaluateLinkedInBanner(1584, 0).status).toBe("empty");
  });

  it("audits as empty when the image is gone but stale dimensions remain", () => {
    const audit = evaluateLinkedInBanner(1584, 396, false);
    expect(audit.status).toBe("empty");
    expect(audit.isIdeal).toBe(false);
    expect(audit.width).toBe(0);
    expect(audit.height).toBe(0);
  });
});

describe("evaluateLinkedInHeadshot", () => {
  it("accepts a square 400×400 headshot with no issues", () => {
    expect(evaluateLinkedInHeadshot(400, 400)).toEqual({
      width: 400,
      height: 400,
      isSquare: true,
      isAtLeastRecommendedSize: true,
      issues: [],
    });
  });

  it("flags a non-square but large headshot (800×600)", () => {
    expect(evaluateLinkedInHeadshot(800, 600)).toEqual({
      width: 800,
      height: 600,
      isSquare: false,
      isAtLeastRecommendedSize: true,
      issues: ["Photo is 800 × 600, not square — LinkedIn crops profile photos to a circle, so center the face."],
    });
  });

  it("flags a small square headshot (200×200)", () => {
    expect(evaluateLinkedInHeadshot(200, 200)).toEqual({
      width: 200,
      height: 200,
      isSquare: true,
      isAtLeastRecommendedSize: false,
      issues: ["Below the recommended 400 × 400 — small photos look soft at profile size."],
    });
  });

  it("treats missing dimensions as empty", () => {
    expect(evaluateLinkedInHeadshot(0, 0)).toEqual({
      width: 0,
      height: 0,
      isSquare: false,
      isAtLeastRecommendedSize: false,
      issues: ["Upload a headshot — a square 400 × 400 photo stays sharpest."],
    });
  });

  it("audits as empty when the image is gone but stale dimensions remain", () => {
    expect(evaluateLinkedInHeadshot(400, 400, false)).toEqual({
      width: 0,
      height: 0,
      isSquare: false,
      isAtLeastRecommendedSize: false,
      issues: ["Upload a headshot — a square 400 × 400 photo stays sharpest."],
    });
  });
});

describe("safe-zone rectangles", () => {
  it("pins the blocked zones and camera zone in banner percentages", () => {
    expect(LINKEDIN_DESKTOP_BLOCKED_ZONE).toEqual({
      left: 2,
      top: 50,
      width: 19,
      height: 50,
      right: 21,
      bottom: 100,
    });
    expect(LINKEDIN_MOBILE_BLOCKED_ZONE).toEqual({
      left: 4,
      top: 42,
      width: 30,
      height: 58,
      right: 34,
      bottom: 100,
    });
    expect(LINKEDIN_CAMERA_ZONE).toEqual({
      left: 93,
      top: 3,
      width: 5,
      height: 16,
      right: 98,
      bottom: 19,
    });
  });

  it("returns the desktop safe rect (clears the desktop circle)", () => {
    expect(getLinkedInSafeZoneRect("desktop")).toEqual({
      left: 22,
      top: 6,
      width: 69,
      height: 88,
      right: 91,
      bottom: 94,
    });
  });

  it("returns the mobile safe rect (clears the wider mobile circle)", () => {
    expect(getLinkedInSafeZoneRect("mobile")).toEqual({
      left: 35,
      top: 6,
      width: 56,
      height: 88,
      right: 91,
      bottom: 94,
    });
  });

  it("returns the universal safe rect (visible on both viewports)", () => {
    expect(getLinkedInSafeZoneRect("universal")).toEqual({
      left: 35,
      top: 20,
      width: 60,
      height: 74,
      right: 95,
      bottom: 94,
    });
  });

  it("keeps every safe rect clear of the blocked zones it must avoid", () => {
    const desktop = getLinkedInSafeZoneRect("desktop");
    const mobile = getLinkedInSafeZoneRect("mobile");
    const universal = getLinkedInSafeZoneRect("universal");

    // Desktop safe starts right after the desktop circle; mobile/universal
    // start after the wider mobile circle.
    expect(desktop.left).toBe(LINKEDIN_DESKTOP_BLOCKED_ZONE.right + 1);
    expect(mobile.left).toBe(LINKEDIN_MOBILE_BLOCKED_ZONE.right + 1);
    expect(universal.left).toBe(mobile.left);

    // The universal rect drops below the edit button, so it may run wider.
    expect(universal.top).toBe(LINKEDIN_CAMERA_ZONE.bottom + 1);
    expect(universal.right).toBeGreaterThan(mobile.right);

    // Desktop and mobile rects stop before the edit-button column.
    expect(desktop.right).toBeLessThan(LINKEDIN_CAMERA_ZONE.left);
    expect(mobile.right).toBeLessThan(LINKEDIN_CAMERA_ZONE.left);

    // Mobile leaves less horizontal room than desktop.
    expect(mobile.width).toBeLessThan(desktop.width);

    // All rects stay inside the banner.
    for (const rect of [desktop, mobile, universal]) {
      expect(rect.left).toBeGreaterThanOrEqual(0);
      expect(rect.top).toBeGreaterThanOrEqual(0);
      expect(rect.right).toBeLessThanOrEqual(100);
      expect(rect.bottom).toBeLessThanOrEqual(100);
    }
  });
});

describe("getFrameRingStyle", () => {
  it("returns a transparent ring for no frame", () => {
    expect(getFrameRingStyle("none")).toEqual({
      frame: "none",
      label: "No frame",
      hashtag: "",
      ringColor: "transparent",
      ringWidthPx: 0,
      badgeText: "",
      badgeBackground: "transparent",
      badgeColor: "transparent",
    });
  });

  it("returns the green #OPENTOWORK ring and badge", () => {
    expect(getFrameRingStyle("open-to-work")).toEqual({
      frame: "open-to-work",
      label: "#OPENTOWORK",
      hashtag: "#OPENTOWORK",
      ringColor: "#057642",
      ringWidthPx: 5,
      badgeText: "#OPENTOWORK",
      badgeBackground: "#057642",
      badgeColor: "#ffffff",
    });
  });

  it("returns the purple #HIRING ring and badge", () => {
    expect(getFrameRingStyle("hiring")).toEqual({
      frame: "hiring",
      label: "#HIRING",
      hashtag: "#HIRING",
      ringColor: "#7b2d8b",
      ringWidthPx: 5,
      badgeText: "#HIRING",
      badgeBackground: "#7b2d8b",
      badgeColor: "#ffffff",
    });
  });

  it("gives both framed variants the same ring thickness", () => {
    expect(getFrameRingStyle("open-to-work").ringWidthPx).toBe(5);
    expect(getFrameRingStyle("hiring").ringWidthPx).toBe(5);
    expect(getFrameRingStyle("open-to-work").ringColor).not.toBe(getFrameRingStyle("hiring").ringColor);
  });
});
