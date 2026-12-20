import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildToolHash, encodeShareState } from "../share-state";
import { hydrateToolState } from "../use-tool-state";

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
