import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildToolHash, encodeShareState } from "../share-state";
import { hydrateToolState, mergeHydratedState } from "../use-tool-state";

function stubLocalStorage(store: Map<string, string>): void {
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => (store.has(key) ? (store.get(key) as string) : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  });
}

const DEFAULTS = { title: "default title", count: 0 };

function shareHash(toolId: string, state: Record<string, unknown>): string {
  const { encoded } = encodeShareState(state);
  if (!encoded) throw new Error("failed to encode test share state");
  return buildToolHash(toolId, encoded);
}

function seedDraft(toolId: string, draft: Record<string, unknown>): void {
  store.set(`socmed:draft:${toolId}`, JSON.stringify(draft));
}

let store: Map<string, string>;

beforeEach(() => {
  store = new Map();
  stubLocalStorage(store);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("hydrateToolState", () => {
  it("ignores share state when the hash toolId does not match", () => {
    seedDraft("tool-b", { title: "draft title", count: 2 });
    const hash = shareHash("tool-a", { title: "shared title", count: 99 });

    const result = hydrateToolState("tool-b", DEFAULTS, hash);

    expect(result.fromShare).toBe(false);
    expect(result.merged).toEqual({ title: "draft title", count: 2 });
  });

  it("falls back to defaults on toolId mismatch when there is no draft", () => {
    const hash = shareHash("tool-a", { title: "shared title", count: 99 });

    const result = hydrateToolState("tool-b", DEFAULTS, hash);

    expect(result.fromShare).toBe(false);
    expect(result.merged).toEqual(DEFAULTS);
  });

  it("uses share state when the hash toolId matches, ahead of the draft", () => {
    seedDraft("tool-a", { title: "draft title", count: 2 });
    const hash = shareHash("tool-a", { title: "shared title" });

    const result = hydrateToolState("tool-a", DEFAULTS, hash);

    expect(result.fromShare).toBe(true);
    expect(result.merged).toEqual({ title: "shared title", count: 0 });
  });

  it("falls back to the local draft when the hash carries no share state", () => {
    seedDraft("tool-a", { title: "draft title", count: 2 });

    const bare = hydrateToolState("tool-a", DEFAULTS, "#/tool/tool-a");
    expect(bare.fromShare).toBe(false);
    expect(bare.merged).toEqual({ title: "draft title", count: 2 });

    const home = hydrateToolState("tool-a", DEFAULTS, "#/");
    expect(home.fromShare).toBe(false);
    expect(home.merged).toEqual({ title: "draft title", count: 2 });
  });

  it("falls back to defaults when there is no share state and no draft", () => {
    const result = hydrateToolState("tool-a", DEFAULTS, "");

    expect(result.fromShare).toBe(false);
    expect(result.merged).toEqual(DEFAULTS);
    expect(result.merged).not.toBe(DEFAULTS);
  });

  it("falls back to the draft when matching share state is corrupt", () => {
    seedDraft("tool-a", { title: "draft title", count: 2 });
    const hash = buildToolHash("tool-a", "!!!not-valid!!!");

    const result = hydrateToolState("tool-a", DEFAULTS, hash);

    expect(result.fromShare).toBe(false);
    expect(result.merged).toEqual({ title: "draft title", count: 2 });
  });
});

describe("mergeHydratedState", () => {
  const MERGE_DEFAULTS = {
    title: "default title",
    count: 3,
    enabled: true,
    avatar: null,
    tags: ["a", "b"],
    scores: [1, 2],
    slides: [{ kind: "text", title: "slide one" }],
    settings: { theme: "light", volume: 5, nested: { deep: "x" } },
  };

  it("accepts correctly typed primitive values", () => {
    const merged = mergeHydratedState(MERGE_DEFAULTS, {
      title: "shared title",
      count: 42,
      enabled: false,
    });

    expect(merged.title).toBe("shared title");
    expect(merged.count).toBe(42);
    expect(merged.enabled).toBe(false);
  });

  it("falls back to defaults for wrong-typed primitives", () => {
    expect(mergeHydratedState(MERGE_DEFAULTS, { title: 123 }).title).toBe(
      "default title",
    );
    expect(mergeHydratedState(MERGE_DEFAULTS, { title: null }).title).toBe(
      "default title",
    );
    expect(mergeHydratedState(MERGE_DEFAULTS, { count: "abc" }).count).toBe(3);
    expect(mergeHydratedState(MERGE_DEFAULTS, { count: NaN }).count).toBe(3);
    expect(mergeHydratedState(MERGE_DEFAULTS, { count: Infinity }).count).toBe(3);
    expect(mergeHydratedState(MERGE_DEFAULTS, { enabled: "true" }).enabled).toBe(
      true,
    );
  });

  it("keeps defaults for missing keys and returns a new object", () => {
    const merged = mergeHydratedState(MERGE_DEFAULTS, {});

    expect(merged).toEqual(MERGE_DEFAULTS);
    expect(merged).not.toBe(MERGE_DEFAULTS);
  });

  it("falls back to defaults when array fields are replaced by null or objects", () => {
    expect(
      mergeHydratedState(MERGE_DEFAULTS, { slides: null }).slides,
    ).toEqual(MERGE_DEFAULTS.slides);
    expect(mergeHydratedState(MERGE_DEFAULTS, { slides: {} }).slides).toEqual(
      MERGE_DEFAULTS.slides,
    );
    expect(mergeHydratedState(MERGE_DEFAULTS, { tags: "a,b" }).tags).toEqual(
      MERGE_DEFAULTS.tags,
    );
  });

  it("keeps only strings in string arrays and finite numbers in number arrays", () => {
    expect(
      mergeHydratedState(MERGE_DEFAULTS, { tags: ["x", 1, null, "y"] }).tags,
    ).toEqual(["x", "y"]);
    expect(
      mergeHydratedState(MERGE_DEFAULTS, { scores: [1, "x", NaN, 2] }).scores,
    ).toEqual([1, 2]);
  });

  it("keeps plain-object array elements (including union variants) and drops non-objects", () => {
    const merged = mergeHydratedState(MERGE_DEFAULTS, {
      slides: [
        { kind: "image", src: "data:image/png;base64,abc" },
        null,
        42,
        "nope",
        { kind: "text", title: "second" },
      ],
    });

    expect(merged.slides).toEqual([
      { kind: "image", src: "data:image/png;base64,abc" },
      { kind: "text", title: "second" },
    ]);
  });

  it("accepts an empty array for an array field", () => {
    expect(mergeHydratedState(MERGE_DEFAULTS, { slides: [] }).slides).toEqual(
      [],
    );
  });

  it("recursively merges plain nested objects, rejecting wrong-typed keys", () => {
    const merged = mergeHydratedState(MERGE_DEFAULTS, {
      settings: { theme: "dark", volume: "loud", nested: { deep: 123 } },
    });

    expect(merged.settings).toEqual({
      theme: "dark",
      volume: 5,
      nested: { deep: "x" },
    });
  });

  it("preserves untouched nested keys for partial plain-object updates", () => {
    const merged = mergeHydratedState(MERGE_DEFAULTS, {
      settings: { theme: "dark" },
    });

    expect(merged.settings).toEqual({
      theme: "dark",
      volume: 5,
      nested: { deep: "x" },
    });
  });

  it("falls back to defaults when a plain-object field is not a plain object", () => {
    expect(
      mergeHydratedState(MERGE_DEFAULTS, { settings: null }).settings,
    ).toEqual(MERGE_DEFAULTS.settings);
    expect(
      mergeHydratedState(MERGE_DEFAULTS, { settings: "dark" }).settings,
    ).toEqual(MERGE_DEFAULTS.settings);
  });

  it("ignores unknown keys", () => {
    const merged = mergeHydratedState(MERGE_DEFAULTS, {
      title: "hi",
      unknownKey: "x",
    });

    expect(merged.title).toBe("hi");
    expect(Object.hasOwn(merged, "unknownKey")).toBe(false);
    expect(merged).toEqual({ ...MERGE_DEFAULTS, title: "hi" });
  });

  it("ignores __proto__ and constructor keys without polluting prototypes", () => {
    const protoPayload = JSON.parse(
      '{"__proto__":{"polluted":true},"title":"hi"}',
    ) as Record<string, unknown>;
    const merged = mergeHydratedState(MERGE_DEFAULTS, protoPayload);

    expect(merged.title).toBe("hi");
    expect(Object.hasOwn(merged, "__proto__")).toBe(false);
    expect(({} as Record<string, unknown>)["polluted"]).toBeUndefined();

    const ctorPayload = JSON.parse(
      '{"constructor":{"prototype":{"polluted":true}}}',
    ) as Record<string, unknown>;
    expect(mergeHydratedState(MERGE_DEFAULTS, ctorPayload)).toEqual(
      MERGE_DEFAULTS,
    );
    expect(({} as Record<string, unknown>)["polluted"]).toBeUndefined();
  });

  it("accepts strings and null for nullable fields, rejecting other types", () => {
    expect(
      mergeHydratedState(MERGE_DEFAULTS, {
        avatar: "data:image/png;base64,abc",
      }).avatar,
    ).toBe("data:image/png;base64,abc");
    expect(mergeHydratedState(MERGE_DEFAULTS, { avatar: null }).avatar).toBeNull();
    expect(mergeHydratedState(MERGE_DEFAULTS, { avatar: 123 }).avatar).toBeNull();
    expect(mergeHydratedState(MERGE_DEFAULTS, { avatar: {} }).avatar).toBeNull();
  });
});

describe("hydrateToolState with crafted state", () => {
  it("falls back to defaults for wrong-typed share values", () => {
    const hash = shareHash("tool-a", { title: 123, count: "x" });

    const result = hydrateToolState("tool-a", DEFAULTS, hash);

    expect(result.fromShare).toBe(true);
    expect(result.merged).toEqual(DEFAULTS);
  });

  it("falls back to defaults for wrong-typed draft values", () => {
    seedDraft("tool-a", { title: null, count: "x" });

    const result = hydrateToolState("tool-a", DEFAULTS, "");

    expect(result.fromShare).toBe(false);
    expect(result.merged).toEqual(DEFAULTS);
  });

  it("still hydrates correctly typed share values", () => {
    const hash = shareHash("tool-a", { title: "shared", count: 7 });

    const result = hydrateToolState("tool-a", DEFAULTS, hash);

    expect(result.fromShare).toBe(true);
    expect(result.merged).toEqual({ title: "shared", count: 7 });
  });
});
