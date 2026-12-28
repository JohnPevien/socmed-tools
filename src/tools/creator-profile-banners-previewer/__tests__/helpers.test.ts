import { describe, expect, it } from "vitest";
import {
  DISCORD_STATUS_OPTIONS,
  evaluateCreatorAsset,
  getCreatorTargetSpec,
  getDiscordStatusMeta,
} from "../helpers";

describe("getCreatorTargetSpec", () => {
  it("returns the Twitch profile banner target (1200×480)", () => {
    expect(getCreatorTargetSpec("twitch", "profile-banner")).toEqual({
      width: 1200,
      height: 480,
      aspectLabel: "5:2",
      safeMarginPct: 10,
      label: "Twitch Profile Banner",
    });
    expect(getCreatorTargetSpec("twitch")).toEqual({
      width: 1200,
      height: 480,
      aspectLabel: "5:2",
      safeMarginPct: 10,
      label: "Twitch Profile Banner",
    });
  });

  it("returns the Twitch offline screen target (1920×1080)", () => {
    expect(getCreatorTargetSpec("twitch", "offline")).toEqual({
      width: 1920,
      height: 1080,
      aspectLabel: "16:9",
      safeMarginPct: 10,
      label: "Twitch Offline Video Player Banner",
    });
  });

  it("returns the Discord banner target (600×240)", () => {
    expect(getCreatorTargetSpec("discord")).toEqual({
      width: 600,
      height: 240,
      aspectLabel: "5:2",
      safeMarginPct: 6,
      label: "Discord Profile Banner",
    });
    expect(getCreatorTargetSpec("discord", "profile-card")).toEqual({
      width: 600,
      height: 240,
      aspectLabel: "5:2",
      safeMarginPct: 6,
      label: "Discord Profile Banner",
    });
  });

  it("returns the GitHub social preview target (1280×640) with the 80px safe margin", () => {
    expect(getCreatorTargetSpec("github", "social-preview")).toEqual({
      width: 1280,
      height: 640,
      aspectLabel: "2:1",
      safeMarginPct: 6.25,
      label: "GitHub Repository Social Preview",
    });
    expect(getCreatorTargetSpec("github")).toEqual({
      width: 1280,
      height: 640,
      aspectLabel: "2:1",
      safeMarginPct: 6.25,
      label: "GitHub Repository Social Preview",
    });
  });

  it("maps the GitHub profile sidebar to the social-preview spec", () => {
    expect(getCreatorTargetSpec("github", "profile-sidebar")).toEqual({
      width: 1280,
      height: 640,
      aspectLabel: "2:1",
      safeMarginPct: 6.25,
      label: "GitHub Repository Social Preview",
    });
  });
});

describe("evaluateCreatorAsset", () => {
  const twitchBanner = getCreatorTargetSpec("twitch", "profile-banner");
  const twitchOffline = getCreatorTargetSpec("twitch", "offline");
  const discordBanner = getCreatorTargetSpec("discord");
  const githubSocial = getCreatorTargetSpec("github", "social-preview");

  it("rates an exact-size upload ideal for every target", () => {
    expect(evaluateCreatorAsset(1200, 480, twitchBanner)).toEqual({
      status: "ideal",
      aspectDelta: 0,
      message: "Ideal: 1200×480 matches the 1200×480 (5:2) target.",
    });
    expect(evaluateCreatorAsset(1920, 1080, twitchOffline).status).toBe("ideal");
    expect(evaluateCreatorAsset(600, 240, discordBanner).status).toBe("ideal");
    expect(evaluateCreatorAsset(1280, 640, githubSocial).status).toBe("ideal");
  });

  it("rates a 2x upload ideal", () => {
    const result = evaluateCreatorAsset(2400, 960, twitchBanner);
    expect(result.status).toBe("ideal");
    expect(result.aspectDelta).toBe(0);
    expect(result.message).toBe(
      "Ideal: 2400×960 matches the 1200×480 (5:2) target.",
    );
  });

  it("rates a slight upscale acceptable", () => {
    expect(evaluateCreatorAsset(1100, 440, twitchBanner)).toEqual({
      status: "acceptable",
      aspectDelta: 0,
      message:
        "Acceptable: 1100×440 is close to the 1200×480 target with a slight upscale.",
    });
  });

  it("rates full-size art with small aspect drift acceptable", () => {
    const result = evaluateCreatorAsset(1250, 480, twitchBanner);
    expect(result.status).toBe("acceptable");
    expect(result.aspectDelta).toBeCloseTo(0.0417, 3);
    expect(result.message).toBe(
      "Acceptable: 1250×480 meets the size target with a 4.2% aspect drift (minor crop).",
    );
  });

  it("rates a half-size upload low-res", () => {
    expect(evaluateCreatorAsset(600, 240, twitchBanner)).toEqual({
      status: "low-res",
      aspectDelta: 0,
      message:
        "Low-res: 600×240 is well below the 1200×480 target and will look soft when stretched.",
    });
  });

  it("flags aspect mismatch with the drift percentage", () => {
    const result = evaluateCreatorAsset(1200, 630, twitchBanner);
    expect(result.status).toBe("aspect-mismatch");
    expect(result.aspectDelta).toBeCloseTo(0.2381, 3);
    expect(result.message).toBe(
      "Aspect mismatch: 1200×630 is 23.8% off the 1200×480 (5:2) target.",
    );
  });

  it("prefers aspect mismatch over low-res when both apply", () => {
    const result = evaluateCreatorAsset(800, 400, twitchBanner);
    expect(result.status).toBe("aspect-mismatch");
    expect(result.aspectDelta).toBeCloseTo(0.2, 6);
  });

  it("audits against the Discord and GitHub targets too", () => {
    expect(evaluateCreatorAsset(1200, 480, discordBanner).status).toBe("ideal");
    expect(evaluateCreatorAsset(640, 320, githubSocial)).toEqual({
      status: "low-res",
      aspectDelta: 0,
      message:
        "Low-res: 640×320 is well below the 1280×640 target and will look soft when stretched.",
    });
    expect(evaluateCreatorAsset(1920, 1080, githubSocial).status).toBe(
      "aspect-mismatch",
    );
  });

  it("handles missing dimensions gracefully", () => {
    expect(evaluateCreatorAsset(0, 0, twitchBanner)).toEqual({
      status: "low-res",
      aspectDelta: 0,
      message: "No usable image dimensions yet — upload a banner to run the audit.",
    });
    expect(evaluateCreatorAsset(1200, 0, twitchBanner).status).toBe("low-res");
  });
});

describe("getDiscordStatusMeta", () => {
  it("returns label and color for every status", () => {
    expect(getDiscordStatusMeta("online")).toEqual({
      status: "online",
      label: "Online",
      color: "#23a55a",
    });
    expect(getDiscordStatusMeta("idle")).toEqual({
      status: "idle",
      label: "Idle",
      color: "#f0b232",
    });
    expect(getDiscordStatusMeta("dnd")).toEqual({
      status: "dnd",
      label: "Do Not Disturb",
      color: "#f23f43",
    });
    expect(getDiscordStatusMeta("offline")).toEqual({
      status: "offline",
      label: "Offline",
      color: "#80848e",
    });
  });

  it("lists all four statuses in display order", () => {
    expect(DISCORD_STATUS_OPTIONS).toEqual(["online", "idle", "dnd", "offline"]);
  });
});
