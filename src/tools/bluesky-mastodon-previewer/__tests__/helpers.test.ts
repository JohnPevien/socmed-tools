import { describe, expect, it } from "vitest";
import {
  auditAltText,
  countBlueskyGraphemes,
  countMastodonChars,
  formatPlatformHandle,
  imagesWithSrc,
} from "../helpers";

describe("countBlueskyGraphemes", () => {
  it("counts empty and plain ASCII text", () => {
    expect(countBlueskyGraphemes("")).toBe(0);
    expect(countBlueskyGraphemes("hello")).toBe(5);
  });

  it("counts a multi-codepoint family emoji as one grapheme", () => {
    expect(countBlueskyGraphemes("👨‍👩‍👧‍👦")).toBe(1);
    expect(countBlueskyGraphemes("Hi 👨‍👩‍👧‍👦 there")).toBe(10);
  });

  it("counts flags, skin tones, and combining marks as one grapheme", () => {
    expect(countBlueskyGraphemes("🇺🇸")).toBe(1);
    expect(countBlueskyGraphemes("👍🏽")).toBe(1);
    expect(countBlueskyGraphemes("é")).toBe(1);
    expect(countBlueskyGraphemes("👍🏽👍")).toBe(2);
  });
});

describe("countMastodonChars", () => {
  it("counts empty and plain text", () => {
    expect(countMastodonChars("")).toBe(0);
    expect(countMastodonChars("hello")).toBe(5);
    expect(countMastodonChars("👨‍👩‍👧‍👦")).toBe(1);
  });

  it("counts every URL as 23 characters regardless of length", () => {
    expect(countMastodonChars("https://a.b/c")).toBe(23);
    expect(
      countMastodonChars("See https://example.com/a/very/long/path/that/keeps/going"),
    ).toBe(27);
    expect(countMastodonChars("https://a.com/x and https://b.com/y/z")).toBe(51);
  });

  it("does not count trailing sentence punctuation as part of a URL", () => {
    expect(countMastodonChars("Link: https://example.com/post.")).toBe(30);
  });

  it("strips the @instance domain from remote mentions", () => {
    expect(countMastodonChars("@alice@mastodon.social hello")).toBe(12);
    expect(countMastodonChars("@alice hello")).toBe(12);
    expect(
      countMastodonChars("@bob@fosstodon.org check https://example.org/some/long/url"),
    ).toBe(34);
  });
});

describe("auditAltText", () => {
  it("returns zeros for no images", () => {
    expect(auditAltText([])).toEqual({ total: 0, withAlt: 0, missingCount: 0 });
  });

  it("counts images with and without alt text", () => {
    expect(auditAltText([{ altText: "A cat asleep" }, { altText: "" }])).toEqual({
      total: 2,
      withAlt: 1,
      missingCount: 1,
    });
    expect(
      auditAltText([{ altText: "One" }, { altText: "Two" }, { altText: "Three" }]),
    ).toEqual({ total: 3, withAlt: 3, missingCount: 0 });
  });

  it("treats whitespace-only alt text as missing and accepts alt as a fallback field", () => {
    expect(auditAltText([{ altText: "   " }, { alt: "A dog running" }])).toEqual({
      total: 2,
      withAlt: 1,
      missingCount: 1,
    });
  });
});

describe("formatPlatformHandle", () => {
  it("adds .bsky.social to bare Bluesky handles", () => {
    expect(formatPlatformHandle("alice", "bluesky")).toBe("alice.bsky.social");
    expect(formatPlatformHandle("@alice.bsky.social", "bluesky")).toBe(
      "alice.bsky.social",
    );
    expect(formatPlatformHandle("  @alice  ", "bluesky")).toBe("alice.bsky.social");
  });

  it("keeps custom Bluesky domains and honors an explicit domain", () => {
    expect(formatPlatformHandle("alice.example.com", "bluesky")).toBe(
      "alice.example.com",
    );
    expect(formatPlatformHandle("alice", "bluesky", "example.com")).toBe(
      "alice.example.com",
    );
  });

  it("formats Mastodon handles as @user@instance", () => {
    expect(formatPlatformHandle("alice", "mastodon")).toBe("@alice@mastodon.social");
    expect(formatPlatformHandle("@alice", "mastodon", "fosstodon.org")).toBe(
      "@alice@fosstodon.org",
    );
  });

  it("keeps the instance embedded in a full Mastodon handle", () => {
    expect(formatPlatformHandle("alice@mastodon.social", "mastodon")).toBe(
      "@alice@mastodon.social",
    );
    expect(
      formatPlatformHandle("@alice@fosstodon.org", "mastodon", "mastodon.social"),
    ).toBe("@alice@fosstodon.org");
  });

  it("accepts capitalized platform names and empty handles", () => {
    expect(formatPlatformHandle("alice", "Bluesky")).toBe("alice.bsky.social");
    expect(formatPlatformHandle("alice", "Mastodon")).toBe("@alice@mastodon.social");
    expect(formatPlatformHandle("", "mastodon")).toBe("");
    expect(formatPlatformHandle("", "bluesky")).toBe("");
  });
});

describe("imagesWithSrc", () => {
  it("drops empty image slots and keeps loaded images in order", () => {
    const images = [
      { id: "a", src: "", altText: "" },
      { id: "b", src: "data:image/png;base64,AAA", altText: "Bee" },
      { id: "c", src: "", altText: "placeholder alt" },
      { id: "d", src: "data:image/png;base64,BBB", altText: "" },
    ];
    expect(imagesWithSrc(images).map((image) => image.id)).toEqual(["b", "d"]);
    expect(imagesWithSrc([])).toEqual([]);
    expect(imagesWithSrc([{ id: "x", src: "", altText: "" }])).toEqual([]);
  });
});
