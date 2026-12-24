import { describe, expect, it } from "vitest";
import {
  buildShareUrl,
  buildToolHash,
  decodeShareState,
  encodeShareState,
  parseToolHash,
  sanitizeForShare,
} from "../share-state";

const OVERSIZED_DATA_URL = `data:image/png;base64,${"A".repeat(3000)}`;
const BLOB_URL = "blob:https://example.com/550e8400-e29b-41d4-a716-446655440000";

describe("encodeShareState / decodeShareState round-trip", () => {
  it("preserves structured state exactly", () => {
    const state = {
      title: "Hello Threads",
      count: 3,
      published: true,
      nested: { tags: ["a", "b"], score: 4.5 },
      nothing: null,
    };
    const { encoded, truncated } = encodeShareState(state);
    expect(truncated).toBe(false);
    expect(encoded).not.toBeNull();
    expect(decodeShareState(encoded ?? "")).toEqual(state);
  });

  it("returns truncated with null encoded when over maxLength", () => {
    const result = encodeShareState({ title: "hello world ".repeat(20) }, 5);
    expect(result.encoded).toBeNull();
    expect(result.truncated).toBe(true);
  });
});

describe("media stripping", () => {
  it("strips oversized data: URLs and reports truncated", () => {
    const { encoded, truncated } = encodeShareState({
      name: "x",
      avatar: OVERSIZED_DATA_URL,
    });
    expect(truncated).toBe(true);
    expect(encoded).not.toBeNull();
    const decoded = decodeShareState<{ name: string; avatar: string }>(encoded ?? "");
    expect(decoded).toEqual({ name: "x", avatar: "" });
  });

  it("strips blob: URLs nested in objects and arrays", () => {
    const { value, strippedMedia } = sanitizeForShare({
      cover: BLOB_URL,
      gallery: ["keep-me", BLOB_URL],
      caption: "hi",
    });
    expect(strippedMedia).toBe(true);
    expect(value.cover).toBe("");
    expect(value.gallery).toEqual(["keep-me", ""]);
    expect(value.caption).toBe("hi");
  });

  it("keeps small data: URLs intact", () => {
    const small = "data:image/png;base64,iVBORw0KGgo=";
    const { value, strippedMedia } = sanitizeForShare({ avatar: small });
    expect(strippedMedia).toBe(false);
    expect(value.avatar).toBe(small);
  });

  it("buildShareUrl flags truncation for oversized media", () => {
    const { url, truncated } = buildShareUrl(
      "x-post-previewer",
      { avatar: OVERSIZED_DATA_URL },
      "https://example.com/studio",
    );
    expect(truncated).toBe(true);
    expect(url.startsWith("https://example.com/studio#/tool/x-post-previewer")).toBe(true);
    expect(url).not.toContain("data:image");
  });
});

describe("encodeShareState safety", () => {
  it("returns truncated with null encoded for cyclic state instead of throwing", () => {
    const cyclic: Record<string, unknown> = { title: "loop" };
    cyclic.self = cyclic;
    expect(() => encodeShareState(cyclic)).not.toThrow();
    expect(encodeShareState(cyclic)).toEqual({ encoded: null, truncated: true });

    const cyclicArray: unknown[] = [];
    cyclicArray.push(cyclicArray);
    expect(encodeShareState({ items: cyclicArray })).toEqual({
      encoded: null,
      truncated: true,
    });
  });
});

describe("decodeShareState safety", () => {
  it("returns null for malformed or corrupt input instead of throwing", () => {
    expect(decodeShareState("!!!not-valid!!!")).toBeNull();
    expect(decodeShareState("")).toBeNull();
    expect(decodeShareState("abc")).toBeNull();
  });

  it("returns null for a truncated encoded payload", () => {
    const { encoded } = encodeShareState({ title: "a reasonably long title here" });
    expect(encoded).not.toBeNull();
    const sliced = (encoded ?? "").slice(0, 4);
    expect(decodeShareState(sliced)).toBeNull();
  });
});

describe("parseToolHash / buildToolHash", () => {
  it("parses tool id and encoded state", () => {
    expect(parseToolHash("#/tool/x-post-previewer?s=abc123")).toEqual({
      toolId: "x-post-previewer",
      encodedState: "abc123",
    });
  });

  it("parses a bare tool hash with no state", () => {
    expect(parseToolHash("#/tool/x-post-previewer")).toEqual({
      toolId: "x-post-previewer",
      encodedState: null,
    });
  });

  it("treats home and empty hashes as no tool", () => {
    expect(parseToolHash("#/")).toEqual({ toolId: null, encodedState: null });
    expect(parseToolHash("")).toEqual({ toolId: null, encodedState: null });
    expect(parseToolHash("#")).toEqual({ toolId: null, encodedState: null });
  });

  it("buildToolHash round-trips through parseToolHash", () => {
    const hash = buildToolHash("x-post-previewer", "abc123");
    expect(hash).toBe("#/tool/x-post-previewer?s=abc123");
    expect(parseToolHash(hash)).toEqual({
      toolId: "x-post-previewer",
      encodedState: "abc123",
    });
    expect(buildToolHash("x-post-previewer")).toBe("#/tool/x-post-previewer");
  });
});
