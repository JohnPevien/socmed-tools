import { describe, expect, it } from "vitest";
import { isSafeUrl, parseInlineTokens, parseMarkdownBlocks } from "../markdown";
import {
  FLAIR_PRESETS,
  formatRedditScore,
  getFlairPreset,
  getLinkDomain,
  normalizeRedditUser,
  normalizeSubreddit,
} from "../helpers";

describe("isSafeUrl", () => {
  it("allows http, https, and mailto URLs", () => {
    expect(isSafeUrl("https://example.com/post")).toBe(true);
    expect(isSafeUrl("http://example.com")).toBe(true);
    expect(isSafeUrl("mailto:hello@example.com")).toBe(true);
    expect(isSafeUrl("  https://example.com/padded  ")).toBe(true);
  });

  it("rejects javascript:, data:, and other schemes", () => {
    expect(isSafeUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeUrl("JaVaScRiPt:alert(document.cookie)")).toBe(false);
    expect(isSafeUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeUrl("vbscript:msgbox(1)")).toBe(false);
    expect(isSafeUrl("file:///etc/passwd")).toBe(false);
  });

  it("rejects relative, protocol-relative, empty, and whitespace URLs", () => {
    expect(isSafeUrl("/r/webdev")).toBe(false);
    expect(isSafeUrl("//evil.example.com/path")).toBe(false);
    expect(isSafeUrl("example.com")).toBe(false);
    expect(isSafeUrl("")).toBe(false);
    expect(isSafeUrl("https://exa mple.com")).toBe(false);
  });
});

describe("parseInlineTokens", () => {
  it("returns a single text token for plain text", () => {
    expect(parseInlineTokens("hello world")).toEqual([
      { type: "text", text: "hello world" },
    ]);
  });

  it("parses bold, italic, and strikethrough", () => {
    expect(parseInlineTokens("a **bold** b *italic* c ~~gone~~ d")).toEqual([
      { type: "text", text: "a " },
      { type: "bold", children: [{ type: "text", text: "bold" }] },
      { type: "text", text: " b " },
      { type: "italic", children: [{ type: "text", text: "italic" }] },
      { type: "text", text: " c " },
      { type: "strikethrough", children: [{ type: "text", text: "gone" }] },
      { type: "text", text: " d" },
    ]);
  });

  it("parses nested italic inside bold", () => {
    expect(parseInlineTokens("**bold *and italic* end**")).toEqual([
      {
        type: "bold",
        children: [
          { type: "text", text: "bold " },
          { type: "italic", children: [{ type: "text", text: "and italic" }] },
          { type: "text", text: " end" },
        ],
      },
    ]);
  });

  it("parses inline code without interpreting its contents", () => {
    expect(parseInlineTokens("run `npm **test**` now")).toEqual([
      { type: "text", text: "run " },
      { type: "code", text: "npm **test**" },
      { type: "text", text: " now" },
    ]);
  });

  it("keeps unmatched delimiters as literal text", () => {
    expect(parseInlineTokens("a **unclosed and *also open")).toEqual([
      { type: "text", text: "a **unclosed and *also open" },
    ]);
  });

  it("keeps raw HTML as inert text (no element parsing)", () => {
    expect(parseInlineTokens("<script>alert(1)</script>")).toEqual([
      { type: "text", text: "<script>alert(1)</script>" },
    ]);
    expect(parseInlineTokens('<img src=x onerror="alert(1)">')).toEqual([
      { type: "text", text: '<img src=x onerror="alert(1)">' },
    ]);
  });

  it("parses safe links and neutralizes unsafe ones to href null", () => {
    expect(parseInlineTokens("see [the docs](https://example.com/docs)")).toEqual([
      { type: "text", text: "see " },
      {
        type: "link",
        href: "https://example.com/docs",
        children: [{ type: "text", text: "the docs" }],
      },
    ]);
    expect(parseInlineTokens("[click](javascript:alert)")).toEqual([
      {
        type: "link",
        href: null,
        children: [{ type: "text", text: "click" }],
      },
    ]);
    // A ")" inside the URL ends the link early; the href stays null either way.
    expect(parseInlineTokens("[click](javascript:alert(1))")).toEqual([
      {
        type: "link",
        href: null,
        children: [{ type: "text", text: "click" }],
      },
      { type: "text", text: ")" },
    ]);
    expect(parseInlineTokens("[mail](mailto:a@example.com)")).toEqual([
      {
        type: "link",
        href: "mailto:a@example.com",
        children: [{ type: "text", text: "mail" }],
      },
    ]);
  });
});

describe("parseMarkdownBlocks", () => {
  it("parses headings at levels 1-3 and leaves #### as a paragraph", () => {
    expect(parseMarkdownBlocks("# One\n\n## Two **bold**\n\n### Three\n\n#### Four")).toEqual([
      { type: "heading", level: 1, tokens: [{ type: "text", text: "One" }] },
      {
        type: "heading",
        level: 2,
        tokens: [
          { type: "text", text: "Two " },
          { type: "bold", children: [{ type: "text", text: "bold" }] },
        ],
      },
      { type: "heading", level: 3, tokens: [{ type: "text", text: "Three" }] },
      { type: "paragraph", tokens: [{ type: "text", text: "#### Four" }] },
    ]);
  });

  it("parses multi-line paragraphs separated by blank lines", () => {
    expect(parseMarkdownBlocks("first line\nsecond line\n\nnew para")).toEqual([
      {
        type: "paragraph",
        tokens: [{ type: "text", text: "first line\nsecond line" }],
      },
      { type: "paragraph", tokens: [{ type: "text", text: "new para" }] },
    ]);
  });

  it("parses blockquotes across consecutive lines", () => {
    expect(parseMarkdownBlocks("> quoted **bold**\n> second line\n\nafter")).toEqual([
      {
        type: "blockquote",
        tokens: [
          { type: "text", text: "quoted " },
          { type: "bold", children: [{ type: "text", text: "bold" }] },
          { type: "text", text: " second line" },
        ],
      },
      { type: "paragraph", tokens: [{ type: "text", text: "after" }] },
    ]);
  });

  it("parses unordered and ordered lists", () => {
    expect(parseMarkdownBlocks("- one\n- two `code`\n\n1. first\n2. second")).toEqual([
      {
        type: "unorderedList",
        items: [
          [{ type: "text", text: "one" }],
          [
            { type: "text", text: "two " },
            { type: "code", text: "code" },
          ],
        ],
      },
      {
        type: "orderedList",
        items: [
          [{ type: "text", text: "first" }],
          [{ type: "text", text: "second" }],
        ],
      },
    ]);
  });

  it("parses fenced code blocks with and without a language", () => {
    expect(parseMarkdownBlocks("```ts\nconst x = **not bold**;\n```\n\n```\nplain\n```")).toEqual([
      { type: "codeBlock", language: "ts", text: "const x = **not bold**;" },
      { type: "codeBlock", language: "", text: "plain" },
    ]);
  });

  it("treats an unclosed fence as a code block to end of input", () => {
    expect(parseMarkdownBlocks("```js\nlet a = 1;")).toEqual([
      { type: "codeBlock", language: "js", text: "let a = 1;" },
    ]);
  });

  it("returns no blocks for empty or whitespace-only input", () => {
    expect(parseMarkdownBlocks("")).toEqual([]);
    expect(parseMarkdownBlocks("\n\n  \n")).toEqual([]);
  });
});

describe("normalizeSubreddit", () => {
  it("strips r/, /r/…/, #, and whitespace", () => {
    expect(normalizeSubreddit("webdev")).toBe("webdev");
    expect(normalizeSubreddit("r/webdev")).toBe("webdev");
    expect(normalizeSubreddit("/r/WebDev/")).toBe("WebDev");
    expect(normalizeSubreddit("  r/reactjs  ")).toBe("reactjs");
    expect(normalizeSubreddit("#r/javascript")).toBe("javascript");
  });

  it("extracts the subreddit from reddit URLs and drops trailing paths", () => {
    expect(normalizeSubreddit("https://www.reddit.com/r/webdev/comments/abc/title/")).toBe("webdev");
    expect(normalizeSubreddit("r/webdev/comments/abc")).toBe("webdev");
  });
});

describe("normalizeRedditUser", () => {
  it("strips u/, /u/…/, @, and whitespace", () => {
    expect(normalizeRedditUser("johnpevien")).toBe("johnpevien");
    expect(normalizeRedditUser("u/johnpevien")).toBe("johnpevien");
    expect(normalizeRedditUser("/u/John_Doe/")).toBe("John_Doe");
    expect(normalizeRedditUser("@someone")).toBe("someone");
    expect(normalizeRedditUser("  u/spez  ")).toBe("spez");
  });

  it("extracts the username from reddit user URLs", () => {
    expect(normalizeRedditUser("https://www.reddit.com/user/spez/")).toBe("spez");
  });
});

describe("formatRedditScore", () => {
  it("formats plain, k, and m scores Reddit-style", () => {
    expect(formatRedditScore(0)).toBe("0");
    expect(formatRedditScore(42)).toBe("42");
    expect(formatRedditScore(950)).toBe("950");
    expect(formatRedditScore(1000)).toBe("1k");
    expect(formatRedditScore(1400)).toBe("1.4k");
    expect(formatRedditScore(12500)).toBe("12.5k");
    expect(formatRedditScore(999949)).toBe("999.9k");
    expect(formatRedditScore(1000000)).toBe("1m");
    expect(formatRedditScore(2340000)).toBe("2.3m");
  });

  it("truncates fractions and handles negatives and invalid input", () => {
    expect(formatRedditScore(1499)).toBe("1.4k");
    expect(formatRedditScore(-1400)).toBe("-1.4k");
    expect(formatRedditScore(Number.NaN)).toBe("0");
    expect(formatRedditScore(Number.POSITIVE_INFINITY)).toBe("0");
  });
});

describe("flair presets and link domains", () => {
  it("exposes the six flair presets with expected contrast defaults", () => {
    expect(FLAIR_PRESETS.map((preset) => preset.id)).toEqual([
      "blue",
      "orange",
      "green",
      "purple",
      "red",
      "neutral",
    ]);
    expect(getFlairPreset("green")).toEqual({
      id: "green",
      label: "Green",
      background: "#46d160",
      darkTextRecommended: true,
    });
    expect(getFlairPreset("missing")).toBe(FLAIR_PRESETS[0]);
  });

  it("extracts display domains and rejects junk", () => {
    expect(getLinkDomain("https://www.example.com/path?q=1")).toBe("example.com");
    expect(getLinkDomain("http://blog.example.org/post")).toBe("blog.example.org");
    expect(getLinkDomain("mailto:hello@example.com")).toBe("Email");
    expect(getLinkDomain("not a url")).toBe("");
    expect(getLinkDomain("")).toBe("");
  });
});
