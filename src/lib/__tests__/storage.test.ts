import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearLocalDraft,
  DEFAULT_BRAND_PROFILE,
  loadBrandProfile,
  loadLocalDraft,
  saveBrandProfile,
  saveLocalDraft,
} from "../storage";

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

describe("local draft storage", () => {
  let store: Map<string, string>;

  beforeEach(() => {
    store = new Map();
    stubLocalStorage(store);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("round-trips a saved draft", () => {
    const draft = { title: "Draft post", count: 2, flags: { pinned: true } };
    expect(saveLocalDraft("socmed:draft:test", draft)).toBe(true);
    expect(loadLocalDraft("socmed:draft:test", null)).toEqual(draft);
  });

  it("returns the fallback for a missing key", () => {
    const fallback = { title: "fallback" };
    expect(loadLocalDraft("socmed:draft:missing", fallback)).toEqual(fallback);
  });

  it("returns the fallback for corrupt JSON", () => {
    store.set("socmed:draft:bad", "{not valid json");
    expect(loadLocalDraft("socmed:draft:bad", { title: "fallback" })).toEqual({
      title: "fallback",
    });
  });

  it("clearLocalDraft removes the draft so the fallback applies", () => {
    saveLocalDraft("socmed:draft:test", { title: "gone soon" });
    clearLocalDraft("socmed:draft:test");
    expect(loadLocalDraft("socmed:draft:test", { title: "fallback" })).toEqual({
      title: "fallback",
    });
  });

  it("saveLocalDraft returns false (no throw) for unserializable values", () => {
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    expect(saveLocalDraft("socmed:draft:circular", circular)).toBe(false);
  });
});

describe("brand profile storage", () => {
  let store: Map<string, string>;

  beforeEach(() => {
    store = new Map();
    stubLocalStorage(store);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("defaults to an empty, unverified profile", () => {
    expect(DEFAULT_BRAND_PROFILE).toEqual({
      displayName: "",
      handle: "",
      headline: "",
      bio: "",
      website: "",
      location: "",
      verified: false,
      avatarDataUrl: "",
    });
    expect(loadBrandProfile()).toEqual(DEFAULT_BRAND_PROFILE);
  });

  it("persists and reloads text fields plus a small avatar", () => {
    saveBrandProfile({
      displayName: "Jane Creator",
      handle: "@jane",
      headline: "Maker of things",
      bio: "Hello",
      website: "example.com",
      location: "Austin, TX",
      verified: true,
      avatarDataUrl: "data:image/png;base64,iVBORw0KGgo=",
    });
    const loaded = loadBrandProfile();
    expect(loaded.displayName).toBe("Jane Creator");
    expect(loaded.handle).toBe("@jane");
    expect(loaded.headline).toBe("Maker of things");
    expect(loaded.verified).toBe(true);
    expect(loaded.avatarDataUrl).toBe("data:image/png;base64,iVBORw0KGgo=");
  });
});
