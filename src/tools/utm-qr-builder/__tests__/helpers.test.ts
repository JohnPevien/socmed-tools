import { describe, expect, it } from "vitest";
import {
  PLATFORM_PRESETS,
  buildUtmUrl,
  computeHexContrastRatio,
  normalizeUtmValue,
  parseUtmUrl,
  type UtmInput,
} from "../helpers";

const BASE_INPUT: UtmInput = {
  baseUrl: "https://example.com/landing",
  utmSource: "instagram",
  utmMedium: "social-bio",
  utmCampaign: "spring-launch",
  utmTerm: "",
  utmContent: "",
  normalizeSlug: true,
};

describe("normalizeUtmValue", () => {
  it("trims whitespace only when normalization is off", () => {
    expect(normalizeUtmValue("  Instagram Bio  ", false)).toBe("Instagram Bio");
  });

  it("lowercases and converts spaces to hyphens when normalization is on", () => {
    expect(normalizeUtmValue("  Instagram Bio  ", true)).toBe("instagram-bio");
    expect(normalizeUtmValue("Spring  Sale Launch", true)).toBe("spring-sale-launch");
  });

  it("returns an empty string for blank input", () => {
    expect(normalizeUtmValue("   ", true)).toBe("");
    expect(normalizeUtmValue("", false)).toBe("");
  });
});

describe("buildUtmUrl", () => {
  it("builds a full UTM URL and reports the applied params", () => {
    const result = buildUtmUrl(BASE_INPUT);
    expect(result.error).toBeNull();
    expect(result.url).toBe(
      "https://example.com/landing?utm_source=instagram&utm_medium=social-bio&utm_campaign=spring-launch",
    );
    expect(result.params).toEqual({
      utm_source: "instagram",
      utm_medium: "social-bio",
      utm_campaign: "spring-launch",
    });
  });

  it("preserves existing query params and hash fragments", () => {
    const result = buildUtmUrl({
      ...BASE_INPUT,
      baseUrl: "https://example.com/landing?ref=nav&plan=pro#pricing",
    });
    expect(result.error).toBeNull();
    expect(result.url).toBe(
      "https://example.com/landing?ref=nav&plan=pro&utm_source=instagram&utm_medium=social-bio&utm_campaign=spring-launch#pricing",
    );
  });

  it("normalizes values when slug normalization is on", () => {
    const result = buildUtmUrl({
      ...BASE_INPUT,
      utmSource: "Instagram",
      utmCampaign: "Spring Launch",
    });
    expect(result.params).toEqual({
      utm_source: "instagram",
      utm_medium: "social-bio",
      utm_campaign: "spring-launch",
    });
  });

  it("keeps original casing when normalization is off", () => {
    const result = buildUtmUrl({
      ...BASE_INPUT,
      utmSource: "Instagram",
      utmCampaign: "Spring Launch",
      normalizeSlug: false,
    });
    expect(result.url).toContain("utm_source=Instagram");
    expect(result.url).toContain("utm_campaign=Spring+Launch");
  });

  it("includes utm_term and utm_content when provided", () => {
    const result = buildUtmUrl({
      ...BASE_INPUT,
      utmTerm: "running shoes",
      utmContent: "bio-link",
    });
    expect(result.params.utm_term).toBe("running-shoes");
    expect(result.params.utm_content).toBe("bio-link");
  });

  it("overwrites stale UTM params already on the base URL", () => {
    const result = buildUtmUrl({
      ...BASE_INPUT,
      baseUrl: "https://example.com/page?utm_source=old-source&utm_medium=old-medium",
    });
    expect(result.url).not.toContain("old-source");
    expect(result.url).not.toContain("old-medium");
    expect(result.url).toContain("utm_source=instagram");
  });

  it("removes a stale UTM param when its field is emptied", () => {
    const result = buildUtmUrl({
      ...BASE_INPUT,
      baseUrl: "https://example.com/page?utm_term=stale",
      utmTerm: "   ",
    });
    expect(result.url).not.toContain("utm_term");
    expect(result.params.utm_term).toBeUndefined();
  });

  it("rejects an empty destination URL", () => {
    const result = buildUtmUrl({ ...BASE_INPUT, baseUrl: "  " });
    expect(result.url).toBeNull();
    expect(result.error).toBe("Enter a destination URL to build your campaign link.");
    expect(result.params).toEqual({});
  });

  it("rejects a malformed destination URL", () => {
    const result = buildUtmUrl({ ...BASE_INPUT, baseUrl: "not a url" });
    expect(result.url).toBeNull();
    expect(result.error).toContain("not valid");
  });

  it("rejects non-http(s) protocols", () => {
    const result = buildUtmUrl({ ...BASE_INPUT, baseUrl: "ftp://example.com/file" });
    expect(result.url).toBeNull();
    expect(result.error).toBe("Destination URL must start with http:// or https://.");
  });
});

describe("parseUtmUrl", () => {
  it("extracts the base URL and UTM fields, keeping other params and hash", () => {
    const parsed = parseUtmUrl(
      "https://example.com/landing?ref=nav&utm_source=instagram&utm_medium=social-bio&utm_campaign=spring-launch&utm_term=shoes&utm_content=bio#top",
    );
    expect(parsed.error).toBeNull();
    expect(parsed.baseUrl).toBe("https://example.com/landing?ref=nav#top");
    expect(parsed.utmSource).toBe("instagram");
    expect(parsed.utmMedium).toBe("social-bio");
    expect(parsed.utmCampaign).toBe("spring-launch");
    expect(parsed.utmTerm).toBe("shoes");
    expect(parsed.utmContent).toBe("bio");
  });

  it("round-trips a built URL back to the same fields", () => {
    const built = buildUtmUrl({
      ...BASE_INPUT,
      utmTerm: "running shoes",
      utmContent: "bio-link",
    });
    expect(built.url).not.toBeNull();
    const parsed = parseUtmUrl(built.url ?? "");
    expect(parsed.error).toBeNull();
    expect(parsed.baseUrl).toBe("https://example.com/landing");
    expect(parsed.utmSource).toBe("instagram");
    expect(parsed.utmMedium).toBe("social-bio");
    expect(parsed.utmCampaign).toBe("spring-launch");
    expect(parsed.utmTerm).toBe("running-shoes");
    expect(parsed.utmContent).toBe("bio-link");
  });

  it("fills missing UTM fields with empty strings", () => {
    const parsed = parseUtmUrl("https://example.com/page?utm_source=tiktok");
    expect(parsed.utmSource).toBe("tiktok");
    expect(parsed.utmMedium).toBe("");
    expect(parsed.utmCampaign).toBe("");
    expect(parsed.baseUrl).toBe("https://example.com/page");
  });

  it("returns an error and empty fields for invalid input", () => {
    const parsed = parseUtmUrl("not a url");
    expect(parsed.error).not.toBeNull();
    expect(parsed.baseUrl).toBe("");
    expect(parsed.utmSource).toBe("");
  });

  it("returns an error for an empty string", () => {
    const parsed = parseUtmUrl("   ");
    expect(parsed.error).toBe("Enter a destination URL to build your campaign link.");
  });
});

describe("computeHexContrastRatio", () => {
  it("returns 21 for black on white", () => {
    expect(computeHexContrastRatio("#000000", "#ffffff")).toBe(21);
    expect(computeHexContrastRatio("#ffffff", "#000000")).toBe(21);
  });

  it("returns a ratio below 3 for two similar grays", () => {
    const ratio = computeHexContrastRatio("#777777", "#888888");
    expect(ratio).toBeLessThan(3);
    expect(ratio).toBeGreaterThan(1);
  });

  it("returns 1 for identical colors", () => {
    expect(computeHexContrastRatio("#336699", "#336699")).toBe(1);
  });

  it("accepts three-digit hex shorthand", () => {
    expect(computeHexContrastRatio("#000", "#fff")).toBe(21);
  });

  it("returns 1 for invalid hex input", () => {
    expect(computeHexContrastRatio("not-a-color", "#ffffff")).toBe(1);
    expect(computeHexContrastRatio("#000000", "")).toBe(1);
  });
});

describe("PLATFORM_PRESETS", () => {
  it("exposes the seven one-click platform presets", () => {
    expect(PLATFORM_PRESETS.map((preset) => preset.label)).toEqual([
      "Instagram Bio",
      "TikTok Bio",
      "LinkedIn Post",
      "X Post",
      "YouTube Description",
      "Email Newsletter",
      "Print / Flyer QR",
    ]);
  });

  it("fills sensible source and medium defaults without touching the base URL", () => {
    const instagram = PLATFORM_PRESETS.find((preset) => preset.id === "instagram-bio");
    expect(instagram?.apply(BASE_INPUT)).toEqual({
      ...BASE_INPUT,
      utmSource: "instagram",
      utmMedium: "social-bio",
    });
    const print = PLATFORM_PRESETS.find((preset) => preset.id === "print-flyer-qr");
    expect(print?.apply(BASE_INPUT).utmSource).toBe("print-qr");
    expect(print?.apply(BASE_INPUT).utmMedium).toBe("qr-code");
  });
});
