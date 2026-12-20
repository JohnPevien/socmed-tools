import { describe, expect, it } from "vitest";
import { platformSpecs } from "../../data/platform-specs";

describe("platform banner and image dimensions", () => {
  it("matches X and LinkedIn banner sizes", () => {
    expect(platformSpecs.x.banner.width).toBe(1500);
    expect(platformSpecs.x.banner.height).toBe(500);
    expect(platformSpecs.linkedin.banner.width).toBe(1584);
    expect(platformSpecs.linkedin.banner.height).toBe(396);
  });

  it("matches YouTube channel banner sizes incl. mobile safe area", () => {
    expect(platformSpecs.youtube.channelBanner.tv.width).toBe(2560);
    expect(platformSpecs.youtube.channelBanner.tv.height).toBe(1440);
    expect(platformSpecs.youtube.channelBanner.desktop.width).toBe(2560);
    expect(platformSpecs.youtube.channelBanner.desktop.height).toBe(423);
    expect(platformSpecs.youtube.channelBanner.tablet.width).toBe(1855);
    expect(platformSpecs.youtube.channelBanner.mobileSafe.width).toBe(1546);
    expect(platformSpecs.youtube.channelBanner.mobileSafe.height).toBe(423);
  });

  it("matches Facebook cover sizes for desktop and mobile", () => {
    expect(platformSpecs.facebook.cover.desktop.width).toBe(820);
    expect(platformSpecs.facebook.cover.desktop.height).toBe(312);
    expect(platformSpecs.facebook.cover.mobile.width).toBe(640);
    expect(platformSpecs.facebook.cover.mobile.height).toBe(360);
  });

  it("matches vertical video sizes for Reels, TikTok, and Shorts", () => {
    expect(platformSpecs.instagram.reels).toMatchObject({ width: 1080, height: 1920 });
    expect(platformSpecs.tiktok.video).toMatchObject({ width: 1080, height: 1920 });
    expect(platformSpecs.youtube.shorts).toMatchObject({ width: 1080, height: 1920 });
    expect(platformSpecs.instagram.feed.aspectRatios).toEqual(["1:1", "4:5", "3:4"]);
  });

  it("matches podcast, Twitch, Discord, GitHub, and OG sizes", () => {
    expect(platformSpecs.podcast.cover.width).toBe(3000);
    expect(platformSpecs.podcast.cover.height).toBe(3000);
    expect(platformSpecs.podcast.cover.previewSizes).toEqual([300, 160, 64, 40]);
    expect(platformSpecs.twitch.banner).toMatchObject({ width: 1200, height: 480 });
    expect(platformSpecs.twitch.offline).toMatchObject({ width: 1920, height: 1080 });
    expect(platformSpecs.discord.banner).toMatchObject({ width: 600, height: 240 });
    expect(platformSpecs.github.socialPreview).toMatchObject({ width: 1280, height: 640 });
    expect(platformSpecs.og.image).toMatchObject({ width: 1200, height: 630 });
  });
});

describe("character limits and fold thresholds", () => {
  it("matches X, Threads, Bluesky, Mastodon, and Reddit limits", () => {
    expect(platformSpecs.x.characterLimits.standard).toBe(280);
    expect(platformSpecs.x.characterLimits.premium).toBe(25000);
    expect(platformSpecs.threads.characterLimits.max).toBe(500);
    expect(platformSpecs.bluesky.characterLimits.max).toBe(300);
    expect(platformSpecs.mastodon.characterLimits.max).toBe(500);
    expect(platformSpecs.reddit.title.maxCharacters).toBe(300);
    expect(platformSpecs.tiktok.bio.maxCharacters).toBe(80);
  });

  it("matches Instagram, LinkedIn, and Facebook caption limits and folds", () => {
    expect(platformSpecs.instagram.caption.maxCharacters).toBe(2200);
    expect(platformSpecs.instagram.caption.foldAt).toBe(125);
    expect(platformSpecs.linkedin.post.maxCharacters).toBe(3000);
    expect(platformSpecs.linkedin.post.mobileFoldAt).toBe(140);
    expect(platformSpecs.linkedin.post.desktopFoldAt).toBe(210);
    expect(platformSpecs.linkedin.headline.desktop).toBe(120);
    expect(platformSpecs.linkedin.headline.mobile).toBe(60);
    expect(platformSpecs.facebook.post.maxCharacters).toBe(63206);
    expect(platformSpecs.facebook.post.foldAt).toBe(480);
  });

  it("matches Google SERP title and description budgets", () => {
    expect(platformSpecs.googleSerp.title.maxCharacters).toBe(60);
    expect(platformSpecs.googleSerp.title.maxWidthPx).toBe(600);
    expect(platformSpecs.googleSerp.description.maxCharacters).toBe(158);
    expect(platformSpecs.googleSerp.description.maxWidthPx).toBe(920);
  });

  it("keeps every dimension and limit positive", () => {
    const values: number[] = [
      platformSpecs.x.banner.width,
      platformSpecs.linkedin.banner.width,
      platformSpecs.youtube.channelBanner.tv.width,
      platformSpecs.instagram.caption.maxCharacters,
      platformSpecs.facebook.post.maxCharacters,
      platformSpecs.og.image.width,
    ];
    for (const value of values) {
      expect(value).toBeGreaterThan(0);
    }
  });
});
