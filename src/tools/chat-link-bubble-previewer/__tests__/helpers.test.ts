import { describe, expect, it } from "vitest";
import {
  determineWhatsAppCardMode,
  formatChatDomain,
  truncateChatText,
} from "../helpers";

describe("determineWhatsAppCardMode", () => {
  it("returns large for a wide image at least 300px wide", () => {
    expect(determineWhatsAppCardMode(1200, 630)).toBe("large");
    expect(determineWhatsAppCardMode(300, 250)).toBe("large");
    expect(determineWhatsAppCardMode(600, 500)).toBe("large");
  });

  it("returns compact for a narrow wide image under 300px", () => {
    expect(determineWhatsAppCardMode(299, 150)).toBe("compact");
    expect(determineWhatsAppCardMode(200, 100)).toBe("compact");
  });

  it("returns compact for a square or portrait image even when large", () => {
    expect(determineWhatsAppCardMode(1200, 1200)).toBe("compact");
    expect(determineWhatsAppCardMode(800, 1000)).toBe("compact");
    expect(determineWhatsAppCardMode(1200, 1001)).toBe("compact");
  });

  it("returns none when there is no image", () => {
    expect(determineWhatsAppCardMode(null, null)).toBe("none");
    expect(determineWhatsAppCardMode(undefined, undefined)).toBe("none");
    expect(determineWhatsAppCardMode(0, 0)).toBe("none");
    expect(determineWhatsAppCardMode(1200, 0)).toBe("none");
    expect(determineWhatsAppCardMode(0, 630)).toBe("none");
    expect(determineWhatsAppCardMode(null, 630)).toBe("none");
  });
});

describe("formatChatDomain", () => {
  it("strips scheme, www, path, query, and fragment", () => {
    expect(formatChatDomain("https://www.example.com/blog/hello-world?ref=chat#top")).toBe(
      "example.com",
    );
    expect(formatChatDomain("http://www.example.com")).toBe("example.com");
    expect(formatChatDomain("https://example.com/path/to/page")).toBe("example.com");
  });

  it("handles schemeless input and strips www", () => {
    expect(formatChatDomain("www.example.com/blog")).toBe("example.com");
    expect(formatChatDomain("example.com")).toBe("example.com");
    expect(formatChatDomain("blog.example.com/post")).toBe("blog.example.com");
  });

  it("strips ports and normalizes case", () => {
    expect(formatChatDomain("https://WWW.Example.COM:8080/x")).toBe("example.com");
    expect(formatChatDomain("example.com:8080/post")).toBe("example.com");
  });

  it("returns an empty string for empty input", () => {
    expect(formatChatDomain("")).toBe("");
    expect(formatChatDomain("   ")).toBe("");
  });
});

describe("truncateChatText", () => {
  it("returns text unchanged when within the limit", () => {
    expect(truncateChatText("hello", 10)).toBe("hello");
    expect(truncateChatText("hello world", 11)).toBe("hello world");
    expect(truncateChatText("", 5)).toBe("");
  });

  it("truncates at a word boundary with an ellipsis within the limit", () => {
    expect(truncateChatText("hello world from chat", 12)).toBe("hello…");
    expect(truncateChatText("hello world from chat", 12).length).toBeLessThanOrEqual(12);
    expect(truncateChatText("one two three four", 9)).toBe("one two…");
  });

  it("hard-cuts a single long word to exactly the limit", () => {
    expect(truncateChatText("abcdefghijklmnop", 6)).toBe("abcde…");
    expect(truncateChatText("abcdefghijklmnop", 6).length).toBe(6);
  });

  it("handles non-positive and tiny limits", () => {
    expect(truncateChatText("hello", 0)).toBe("");
    expect(truncateChatText("hello", -3)).toBe("");
    expect(truncateChatText("hello", 1)).toBe("…");
    expect(truncateChatText("hello", 2)).toBe("h…");
  });
});
