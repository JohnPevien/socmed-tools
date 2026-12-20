import { describe, expect, it } from "vitest";
import {
  computeLinkedInFold,
  formatLinkedInCount,
  linkedInCharFoldAt,
  linkedInLineLimit,
  tokenizeLinkedInText,
  truncateHeadline,
} from "../helpers";

const CHAR_TEXT =
  "I stopped leading with the announcement and started leading with the lesson instead. The data team rewrote the first three lines, tested two hooks against real search queries, and watched saves climb while reach stayed flat. Here is the exact before and after, plus the checklist we now run before every post goes live.";

const DESKTOP_VISIBLE =
  "I stopped leading with the announcement and started leading with the lesson instead. The data team rewrote the first three lines, tested two hooks against real search queries, and watched saves climb while reac";

const MOBILE_VISIBLE =
  "I stopped leading with the announcement and started leading with the lesson instead. The data team rewrote the first three lines, tested two";

const HOOK_TEXT =
  "I rewrote our onboarding flow.\nConversion jumped 38% in two weeks.\nHere is the exact checklist we used.\nSteal it below.";

const THREE_LINES =
  "Line one states the hook plainly.\nLine two adds the proof and numbers.\nLine three delivers the payoff.";

const HEADLINE = "Staff Product Designer | Building calm onboarding flows for distributed teams";
const HEADLINE_MOBILE =
  "Staff Product Designer | Building calm onboarding flows for";

describe("linkedInCharFoldAt / linkedInLineLimit", () => {
  it("uses 210 chars on desktop and 140 on mobile", () => {
    expect(linkedInCharFoldAt("desktop")).toBe(210);
    expect(linkedInCharFoldAt("mobile")).toBe(140);
  });

  it("allows 3 lines, tightening to 2 with an attachment", () => {
    expect(linkedInLineLimit(false)).toBe(3);
    expect(linkedInLineLimit(true)).toBe(2);
  });
});

describe("computeLinkedInFold", () => {
  it("does not truncate short text on either viewport", () => {
    expect(computeLinkedInFold("Short and sweet.", "desktop", false)).toEqual({
      visibleText: "Short and sweet.",
      isTruncated: false,
      foldReason: "none",
      foldAt: 210,
      lineLimit: 3,
    });
    expect(computeLinkedInFold("Short and sweet.", "mobile", false)).toEqual({
      visibleText: "Short and sweet.",
      isTruncated: false,
      foldReason: "none",
      foldAt: 140,
      lineLimit: 3,
    });
  });

  it("treats empty text as not truncated", () => {
    expect(computeLinkedInFold("", "mobile", true)).toEqual({
      visibleText: "",
      isTruncated: false,
      foldReason: "none",
      foldAt: 140,
      lineLimit: 2,
    });
  });

  it("folds a long single line at 210 chars on desktop", () => {
    expect(DESKTOP_VISIBLE).toHaveLength(210);
    expect(computeLinkedInFold(CHAR_TEXT, "desktop", false)).toEqual({
      visibleText: DESKTOP_VISIBLE,
      isTruncated: true,
      foldReason: "char-limit",
      foldAt: 210,
      lineLimit: 3,
    });
  });

  it("folds the same long line earlier at 140 chars on mobile", () => {
    expect(MOBILE_VISIBLE).toHaveLength(140);
    expect(computeLinkedInFold(CHAR_TEXT, "mobile", false)).toEqual({
      visibleText: MOBILE_VISIBLE,
      isTruncated: true,
      foldReason: "char-limit",
      foldAt: 140,
      lineLimit: 3,
    });
  });

  it("does not truncate text that ends exactly at the char fold", () => {
    expect(computeLinkedInFold(DESKTOP_VISIBLE, "desktop", false)).toEqual({
      visibleText: DESKTOP_VISIBLE,
      isTruncated: false,
      foldReason: "none",
      foldAt: 210,
      lineLimit: 3,
    });
  });

  it("folds after 3 lines when the hook spans four short lines (desktop)", () => {
    expect(computeLinkedInFold(HOOK_TEXT, "desktop", false)).toEqual({
      visibleText:
        "I rewrote our onboarding flow.\nConversion jumped 38% in two weeks.\nHere is the exact checklist we used.",
      isTruncated: true,
      foldReason: "line-break",
      foldAt: 210,
      lineLimit: 3,
    });
  });

  it("applies the same 3-line fold on mobile when chars fit", () => {
    expect(computeLinkedInFold(HOOK_TEXT, "mobile", false)).toEqual({
      visibleText:
        "I rewrote our onboarding flow.\nConversion jumped 38% in two weeks.\nHere is the exact checklist we used.",
      isTruncated: true,
      foldReason: "line-break",
      foldAt: 140,
      lineLimit: 3,
    });
  });

  it("leaves a three-line post unfolded without an attachment", () => {
    expect(computeLinkedInFold(THREE_LINES, "desktop", false)).toEqual({
      visibleText: THREE_LINES,
      isTruncated: false,
      foldReason: "none",
      foldAt: 210,
      lineLimit: 3,
    });
  });

  it("tightens to 2 lines when an attachment is present", () => {
    expect(computeLinkedInFold(THREE_LINES, "desktop", true)).toEqual({
      visibleText: "Line one states the hook plainly.\nLine two adds the proof and numbers.",
      isTruncated: true,
      foldReason: "attachment",
      foldAt: 210,
      lineLimit: 2,
    });
    expect(computeLinkedInFold(THREE_LINES, "mobile", true)).toEqual({
      visibleText: "Line one states the hook plainly.\nLine two adds the proof and numbers.",
      isTruncated: true,
      foldReason: "attachment",
      foldAt: 140,
      lineLimit: 2,
    });
  });

  it("tightens the four-line hook to 2 lines with an attachment", () => {
    expect(computeLinkedInFold(HOOK_TEXT, "desktop", true)).toEqual({
      visibleText: "I rewrote our onboarding flow.\nConversion jumped 38% in two weeks.",
      isTruncated: true,
      foldReason: "attachment",
      foldAt: 210,
      lineLimit: 2,
    });
  });
});

describe("truncateHeadline", () => {
  it("keeps short headlines intact on both viewports", () => {
    expect(truncateHeadline("Product Designer", "desktop")).toEqual({
      display: "Product Designer",
      isTruncated: false,
      limit: 120,
    });
    expect(truncateHeadline("Product Designer", "mobile")).toEqual({
      display: "Product Designer",
      isTruncated: false,
      limit: 60,
    });
  });

  it("keeps a 77-char headline intact on desktop (120 limit)", () => {
    expect(HEADLINE).toHaveLength(77);
    expect(truncateHeadline(HEADLINE, "desktop")).toEqual({
      display: HEADLINE,
      isTruncated: false,
      limit: 120,
    });
  });

  it("truncates the same headline on mobile (60 limit)", () => {
    expect(HEADLINE_MOBILE).toHaveLength(59);
    expect(truncateHeadline(HEADLINE, "mobile")).toEqual({
      display: HEADLINE_MOBILE,
      isTruncated: true,
      limit: 60,
    });
  });

  it("does not truncate a headline that fits the mobile limit exactly", () => {
    expect(truncateHeadline("Staff Product Designer | Building calm onboarding flows forx", "mobile")).toEqual({
      display: "Staff Product Designer | Building calm onboarding flows forx",
      isTruncated: false,
      limit: 60,
    });
    expect(truncateHeadline("Staff Product Designer | Building calm onboarding flows forxy", "mobile")).toEqual({
      display: "Staff Product Designer | Building calm onboarding flows forx",
      isTruncated: true,
      limit: 60,
    });
  });
});

describe("tokenizeLinkedInText", () => {
  it("splits hashtags, URLs, and mentions from plain text", () => {
    expect(
      tokenizeLinkedInText(
        "Loving this #buildinpublic thread — see https://example.com/post and say thanks @maya",
      ),
    ).toEqual([
      { kind: "text", value: "Loving this " },
      { kind: "hashtag", value: "#buildinpublic" },
      { kind: "text", value: " thread — see " },
      { kind: "url", value: "https://example.com/post" },
      { kind: "text", value: " and say thanks " },
      { kind: "mention", value: "@maya" },
    ]);
  });

  it("returns a single text token for plain text", () => {
    expect(tokenizeLinkedInText("Just plain text.")).toEqual([
      { kind: "text", value: "Just plain text." },
    ]);
  });

  it("returns no tokens for empty text", () => {
    expect(tokenizeLinkedInText("")).toEqual([]);
  });

  it("tokenizes a lone hashtag and a www URL", () => {
    expect(tokenizeLinkedInText("#launch")).toEqual([
      { kind: "hashtag", value: "#launch" },
    ]);
    expect(tokenizeLinkedInText("Docs at www.example.com/guide today")).toEqual([
      { kind: "text", value: "Docs at " },
      { kind: "url", value: "www.example.com/guide" },
      { kind: "text", value: " today" },
    ]);
  });
});

describe("formatLinkedInCount", () => {
  it("groups thousands with commas", () => {
    expect(formatLinkedInCount(0)).toBe("0");
    expect(formatLinkedInCount(7)).toBe("7");
    expect(formatLinkedInCount(999)).toBe("999");
    expect(formatLinkedInCount(1247)).toBe("1,247");
    expect(formatLinkedInCount(12500)).toBe("12,500");
    expect(formatLinkedInCount(1000000)).toBe("1,000,000");
  });

  it("clamps negative and non-finite counts to zero", () => {
    expect(formatLinkedInCount(-5)).toBe("0");
    expect(formatLinkedInCount(Number.NaN)).toBe("0");
  });
});
