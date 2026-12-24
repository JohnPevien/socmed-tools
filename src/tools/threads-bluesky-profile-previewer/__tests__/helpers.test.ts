import { describe, expect, it } from "vitest";
import {
  BLUESKY_BIO_LIMIT,
  THREADS_BIO_LIMIT,
  countBioMetrics,
  formatBlueskyHandle,
  formatProfileDomain,
  formatThreadsHandle,
} from "../helpers";

describe("countBioMetrics limits", () => {
  it("reports zero metrics for an empty bio", () => {
    expect(countBioMetrics("")).toEqual({
      threadsChars: 0,
      threadsOver: false,
      blueskyGraphemes: 0,
      blueskyOver: false,
      lineCount: 0,
    });
  });

  it("counts a short single-line bio", () => {
    expect(countBioMetrics("Hello")).toEqual({
      threadsChars: 5,
      threadsOver: false,
      blueskyGraphemes: 5,
      blueskyOver: false,
      lineCount: 1,
    });
  });

  it("flags Threads over-limit past 150 chars but not Bluesky", () => {
    expect(THREADS_BIO_LIMIT).toBe(150);
    expect(countBioMetrics("a".repeat(150)).threadsOver).toBe(false);
    const metrics = countBioMetrics("a".repeat(151));
    expect(metrics.threadsChars).toBe(151);
    expect(metrics.threadsOver).toBe(true);
    expect(metrics.blueskyGraphemes).toBe(151);
    expect(metrics.blueskyOver).toBe(false);
  });

  it("flags Bluesky over-limit past 256 graphemes", () => {
    expect(BLUESKY_BIO_LIMIT).toBe(256);
    expect(countBioMetrics("b".repeat(256)).blueskyOver).toBe(false);
    const metrics = countBioMetrics("b".repeat(257));
    expect(metrics.blueskyGraphemes).toBe(257);
    expect(metrics.blueskyOver).toBe(true);
    expect(metrics.threadsOver).toBe(true);
  });

  it("counts emoji graphemes as single Bluesky units", () => {
    const family = countBioMetrics("👨‍👩‍👧‍👦");
    expect(family.blueskyGraphemes).toBe(1);
    expect(family.threadsChars).toBe(7);
    const thumbsUp = countBioMetrics("👍🏽");
    expect(thumbsUp.blueskyGraphemes).toBe(1);
    expect(thumbsUp.threadsChars).toBe(2);
  });

  it("keeps 256 emoji graphemes within the Bluesky limit", () => {
    expect(countBioMetrics("👍".repeat(256)).blueskyOver).toBe(false);
    expect(countBioMetrics("👍".repeat(257)).blueskyOver).toBe(true);
  });

  it("counts lines across LF and CRLF breaks", () => {
    expect(countBioMetrics("one\ntwo\nthree").lineCount).toBe(3);
    expect(countBioMetrics("one\r\ntwo").lineCount).toBe(2);
  });
});

describe("formatBlueskyHandle", () => {
  it("appends .bsky.social when no dot is present", () => {
    expect(formatBlueskyHandle("alice")).toBe("alice.bsky.social");
    expect(formatBlueskyHandle("@alice")).toBe("alice.bsky.social");
  });

  it("keeps custom domains as-is and lowercases", () => {
    expect(formatBlueskyHandle("alice.dev")).toBe("alice.dev");
    expect(formatBlueskyHandle("@Alice.Dev")).toBe("alice.dev");
    expect(formatBlueskyHandle("alice.bsky.social")).toBe("alice.bsky.social");
  });

  it("strips surrounding whitespace and protocol noise", () => {
    expect(formatBlueskyHandle("  alice  ")).toBe("alice.bsky.social");
    expect(formatBlueskyHandle("https://alice.dev/")).toBe("alice.dev");
    expect(formatBlueskyHandle("")).toBe("");
  });
});

describe("formatThreadsHandle", () => {
  it("strips leading @ and invalid whitespace", () => {
    expect(formatThreadsHandle("@jordan")).toBe("jordan");
    expect(formatThreadsHandle("@@jordan")).toBe("jordan");
    expect(formatThreadsHandle("  @jordan creates  ")).toBe("jordancreates");
    expect(formatThreadsHandle("jordan")).toBe("jordan");
    expect(formatThreadsHandle("")).toBe("");
  });
});

describe("formatProfileDomain", () => {
  it("strips protocol, www, and trailing slashes for display", () => {
    expect(formatProfileDomain("https://www.example.com/")).toBe("example.com");
    expect(formatProfileDomain("http://example.com")).toBe("example.com");
    expect(formatProfileDomain("example.com")).toBe("example.com");
  });

  it("keeps paths while trimming noise", () => {
    expect(formatProfileDomain("https://example.com/blog/")).toBe("example.com/blog");
    expect(formatProfileDomain("  example.com/about  ")).toBe("example.com/about");
    expect(formatProfileDomain("")).toBe("");
  });
});
