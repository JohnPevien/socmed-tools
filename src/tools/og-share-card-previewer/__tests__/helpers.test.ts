import { describe, expect, it } from "vitest";
import {
  auditOgData,
  decodeHtmlEntities,
  escapeHtmlAttribute,
  extractDomain,
  generateMetaTagsHtml,
  normalizeHexColor,
  parseHtmlMetaTags,
} from "../helpers";

describe("parseHtmlMetaTags", () => {
  it("extracts all OG fields from double-quoted property-first tags", () => {
    const parsed = parseHtmlMetaTags(`
      <meta property="og:title" content="My Great Post" />
      <meta property="og:description" content="A short summary." />
      <meta property="og:image" content="https://example.com/og.jpg" />
      <meta property="og:url" content="https://example.com/post" />
      <meta property="og:site_name" content="Example Blog" />
      <meta name="twitter:card" content="summary" />
    `);
    expect(parsed).toEqual({
      title: "My Great Post",
      description: "A short summary.",
      url: "https://example.com/post",
      siteName: "Example Blog",
      image: "https://example.com/og.jpg",
      twitterCard: "summary",
    });
  });

  it("handles content-first attribute order with single quotes", () => {
    const parsed = parseHtmlMetaTags(
      "<meta content='Reversed Title' property='og:title' />" +
        "<meta content='Reversed summary.' property='og:description' />",
    );
    expect(parsed.title).toBe("Reversed Title");
    expect(parsed.description).toBe("Reversed summary.");
  });

  it("handles uppercase tag, attribute, and key casing", () => {
    const parsed = parseHtmlMetaTags(
      '<META PROPERTY="OG:TITLE" CONTENT="Shouty Title" />',
    );
    expect(parsed.title).toBe("Shouty Title");
  });

  it("falls back to the document <title> and meta description", () => {
    const parsed = parseHtmlMetaTags(
      "<title>Doc Title Here</title>" +
        '<meta name="description" content="Doc summary here." />',
    );
    expect(parsed.title).toBe("Doc Title Here");
    expect(parsed.description).toBe("Doc summary here.");
  });

  it("prefers og tags over twitter tags and <title> regardless of order", () => {
    const parsed = parseHtmlMetaTags(
      '<meta name="twitter:title" content="Twitter Title" />' +
        "<title>Document Title</title>" +
        '<meta property="og:title" content="OG Title" />' +
        '<meta name="twitter:description" content="Twitter summary." />' +
        '<meta property="og:description" content="OG summary." />',
    );
    expect(parsed.title).toBe("OG Title");
    expect(parsed.description).toBe("OG summary.");
  });

  it("uses twitter fallbacks when og tags are absent", () => {
    const parsed = parseHtmlMetaTags(
      '<meta name="twitter:title" content="Tweet Title" />' +
        '<meta name="twitter:description" content="Tweet summary." />' +
        '<meta name="twitter:image" content="https://example.com/tw.jpg" />',
    );
    expect(parsed.title).toBe("Tweet Title");
    expect(parsed.description).toBe("Tweet summary.");
    expect(parsed.image).toBe("https://example.com/tw.jpg");
  });

  it("accepts og:image:url as an image fallback", () => {
    const parsed = parseHtmlMetaTags(
      '<meta property="og:image:url" content="https://example.com/secure.jpg" />',
    );
    expect(parsed.image).toBe("https://example.com/secure.jpg");
  });

  it("decodes HTML entities in attribute values and <title>", () => {
    const parsed = parseHtmlMetaTags(
      '<meta property="og:title" content="Tom &amp; Jerry &quot;Special&quot; &#8212; Part &#x32;" />' +
        "<title>Fish &amp; Chips &#39;Best&#39;</title>",
    );
    expect(parsed.title).toBe('Tom & Jerry "Special" — Part 2');
    const fallback = parseHtmlMetaTags("<title>Fish &amp; Chips</title>");
    expect(fallback.title).toBe("Fish & Chips");
  });

  it("keeps the first occurrence when a tag is duplicated", () => {
    const parsed = parseHtmlMetaTags(
      '<meta property="og:title" content="First" />' +
        '<meta property="og:title" content="Second" />',
    );
    expect(parsed.title).toBe("First");
  });

  it("returns undefined twitterCard when absent and validates present values", () => {
    expect(
      parseHtmlMetaTags('<meta property="og:title" content="Hi" />').twitterCard,
    ).toBeUndefined();
    expect(
      parseHtmlMetaTags('<meta name="twitter:card" content="player" />').twitterCard,
    ).toBe("summary_large_image");
    expect(
      parseHtmlMetaTags('<meta name="twitter:card" content="summary" />').twitterCard,
    ).toBe("summary");
    expect(
      parseHtmlMetaTags(
        '<meta name="twitter:card" content="summary_large_image" />',
      ).twitterCard,
    ).toBe("summary_large_image");
  });

  it("returns undefined twitterCard when twitter:card is absent from pasted HTML", () => {
    expect(parseHtmlMetaTags('<meta property="og:title" content="Hi" />').twitterCard).toBeUndefined();
    expect(parseHtmlMetaTags("").twitterCard).toBeUndefined();
    expect(parseHtmlMetaTags("<p>no meta here</p>").twitterCard).toBeUndefined();
  });

  it("parses a literal > inside a double-quoted attribute value", () => {
    const parsed = parseHtmlMetaTags(
      '<meta property="og:title" content="A > B testing" />' +
        '<meta property="og:description" content="After the quote." />',
    );
    expect(parsed.title).toBe("A > B testing");
    expect(parsed.description).toBe("After the quote.");
  });

  it("parses a literal > inside a single-quoted attribute value", () => {
    const parsed = parseHtmlMetaTags(
      "<meta property='og:title' content='A > B testing' />" +
        "<meta property='og:description' content='After the quote.' />",
    );
    expect(parsed.title).toBe("A > B testing");
    expect(parsed.description).toBe("After the quote.");
  });

  it("parses a <title> tag whose quoted attribute contains a literal >", () => {
    const parsed = parseHtmlMetaTags(
      '<title data-note="a > b">Quoted Title</title>',
    );
    expect(parsed.title).toBe("Quoted Title");
  });

  it("returns empty fields for empty or tag-free input", () => {
    expect(parseHtmlMetaTags("")).toEqual({
      title: "",
      description: "",
      url: "",
      siteName: "",
      image: "",
      twitterCard: undefined,
    });
    expect(parseHtmlMetaTags("<p>no meta here</p>").title).toBe("");
  });
});

describe("decodeHtmlEntities and escapeHtmlAttribute", () => {
  it("decodes named, decimal, and hex entities in a single pass", () => {
    expect(decodeHtmlEntities("Tom &amp; Jerry")).toBe("Tom & Jerry");
    expect(decodeHtmlEntities("&amp;lt;")).toBe("&lt;");
    expect(decodeHtmlEntities("&#65;&#x42;")).toBe("AB");
    expect(decodeHtmlEntities("&unknown;")).toBe("&unknown;");
  });

  it("escapes &, double quote, <, and > for attribute values", () => {
    expect(escapeHtmlAttribute('a & "b" <c>')).toBe(
      "a &amp; &quot;b&quot; &lt;c&gt;",
    );
  });
});

describe("generateMetaTagsHtml", () => {
  it("emits an escaped snippet in a stable order", () => {
    const html = generateMetaTagsHtml({
      title: "My Great Post",
      description: "A short summary.",
      url: "https://example.com/post",
      siteName: "Example Blog",
      image: "https://example.com/og.jpg",
      twitterCard: "summary_large_image",
    });
    expect(html).toBe(
      [
        '<meta property="og:title" content="My Great Post" />',
        '<meta property="og:description" content="A short summary." />',
        '<meta property="og:image" content="https://example.com/og.jpg" />',
        '<meta property="og:url" content="https://example.com/post" />',
        '<meta property="og:site_name" content="Example Blog" />',
        '<meta name="twitter:card" content="summary_large_image" />',
        '<meta name="twitter:title" content="My Great Post" />',
        '<meta name="twitter:description" content="A short summary." />',
        '<meta name="twitter:image" content="https://example.com/og.jpg" />',
      ].join("\n"),
    );
  });

  it("escapes markup so a hostile title cannot break out of the attribute", () => {
    const html = generateMetaTagsHtml({
      title: '"><script>alert(1)</script>',
      description: "Fish & Chips",
    });
    expect(html).toContain(
      '<meta property="og:title" content="&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;" />',
    );
    expect(html).toContain(
      '<meta property="og:description" content="Fish &amp; Chips" />',
    );
    expect(html).not.toContain("<script>");
  });

  it("omits empty fields but always emits twitter:card", () => {
    const html = generateMetaTagsHtml({ title: "Only Title" });
    expect(html).toBe(
      [
        '<meta property="og:title" content="Only Title" />',
        '<meta name="twitter:card" content="summary_large_image" />',
        '<meta name="twitter:title" content="Only Title" />',
      ].join("\n"),
    );
  });

  it("preserves the summary card and normalizes invalid card values", () => {
    expect(generateMetaTagsHtml({ twitterCard: "summary" })).toContain(
      '<meta name="twitter:card" content="summary" />',
    );
    expect(generateMetaTagsHtml({ twitterCard: "player" })).toContain(
      '<meta name="twitter:card" content="summary_large_image" />',
    );
    expect(generateMetaTagsHtml({})).toBe(
      '<meta name="twitter:card" content="summary_large_image" />',
    );
  });
});

describe("extractDomain", () => {
  it("strips www, scheme, path, and port, and lowercases the host", () => {
    expect(extractDomain("https://www.example.com/blog/post?a=1")).toBe(
      "example.com",
    );
    expect(extractDomain("HTTPS://WWW.Example.COM/Path")).toBe("example.com");
    expect(extractDomain("https://example.com:8080/x")).toBe("example.com");
    expect(extractDomain("http://blog.example.co.uk/post")).toBe(
      "blog.example.co.uk",
    );
  });

  it("handles scheme-less and protocol-relative input", () => {
    expect(extractDomain("example.com/blog")).toBe("example.com");
    expect(extractDomain("//www.example.com/x")).toBe("example.com");
    expect(extractDomain("www.example.com")).toBe("example.com");
  });

  it("handles scheme-less host:port inputs without treating the host as a protocol", () => {
    expect(extractDomain("localhost:3000/post")).toBe("localhost");
    expect(extractDomain("example.com:8080/blog")).toBe("example.com");
  });

  it("returns an empty string when no domain can be found", () => {
    expect(extractDomain("")).toBe("");
    expect(extractDomain("   ")).toBe("");
    expect(extractDomain("/just/a/path")).toBe("");
  });
});

describe("normalizeHexColor", () => {
  it("normalizes 3- and 6-digit hex with or without #", () => {
    expect(normalizeHexColor("#5865F2")).toBe("#5865f2");
    expect(normalizeHexColor("#ABC")).toBe("#aabbcc");
    expect(normalizeHexColor("5865f2")).toBe("#5865f2");
    expect(normalizeHexColor(" #fff ")).toBe("#ffffff");
  });

  it("rejects invalid colors", () => {
    expect(normalizeHexColor("blurple")).toBeNull();
    expect(normalizeHexColor("#12345")).toBeNull();
    expect(normalizeHexColor("")).toBeNull();
  });
});

describe("auditOgData", () => {
  const goodData = {
    title: "A perfectly sized title",
    description: "A concise description that fits comfortably.",
    url: "https://example.com/post",
    siteName: "Example Blog",
    image: "https://example.com/og.jpg",
    twitterCard: "summary_large_image",
  };

  it("passes every check for well-formed data with a 1200×630 image", () => {
    const items = auditOgData(goodData, { width: 1200, height: 630 });
    expect(items.map((item) => item.id)).toEqual([
      "title",
      "description",
      "image-aspect",
      "https-url",
      "site-name",
    ]);
    expect(items.every((item) => item.status === "pass")).toBe(true);
  });

  it("fails missing title, description, image, and URL", () => {
    const items = auditOgData({ title: "", description: "", url: "", image: "" });
    const byId = new Map(items.map((item) => [item.id, item.status]));
    expect(byId.get("title")).toBe("fail");
    expect(byId.get("description")).toBe("fail");
    expect(byId.get("image-aspect")).toBe("fail");
    expect(byId.get("https-url")).toBe("fail");
    expect(byId.get("site-name")).toBe("warn");
  });

  it("warns on over-long title and description", () => {
    const items = auditOgData({
      ...goodData,
      title: "x".repeat(71),
      description: "y".repeat(161),
    });
    const byId = new Map(items.map((item) => [item.id, item.status]));
    expect(byId.get("title")).toBe("warn");
    expect(byId.get("description")).toBe("warn");
  });

  it("warns on HTTP and scheme-less URLs", () => {
    const http = auditOgData({ ...goodData, url: "http://example.com/post" });
    expect(http.find((item) => item.id === "https-url")?.status).toBe("warn");
    const bare = auditOgData({ ...goodData, url: "example.com/post" });
    expect(bare.find((item) => item.id === "https-url")?.status).toBe("warn");
  });

  it("warns on off-aspect and undersized images", () => {
    const square = auditOgData(goodData, { width: 800, height: 800 });
    expect(square.find((item) => item.id === "image-aspect")?.status).toBe("warn");
    const small = auditOgData(goodData, { width: 300, height: 157 });
    expect(small.find((item) => item.id === "image-aspect")?.status).toBe("warn");
    const unmeasured = auditOgData(goodData, null);
    expect(unmeasured.find((item) => item.id === "image-aspect")?.status).toBe(
      "warn",
    );
  });
});
