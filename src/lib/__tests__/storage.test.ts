import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BRAND_AVATAR_BLOB_KEY,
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

  it("keeps the stored avatar when a large avatar conversion fails", async () => {
    const blobs = new Map<string, Blob>();
    const makeRequest = <T,>(result: T) => {
      const request: Record<string, unknown> = {
        result,
        error: null,
        onsuccess: null,
        onerror: null,
        onblocked: null,
        onupgradeneeded: null,
      };
      queueMicrotask(() => {
        (request.onsuccess as (() => void) | null)?.();
      });
      return request;
    };
    const objectStore = {
      put: (value: Blob, key: string) => {
        blobs.set(key, value);
        return makeRequest(undefined);
      },
      get: (key: string) => makeRequest(blobs.get(key)),
      delete: (key: string) => {
        blobs.delete(key);
        return makeRequest(undefined);
      },
      getAllKeys: () => makeRequest([...blobs.keys()]),
    };
    const db = {
      objectStoreNames: { contains: () => true },
      createObjectStore: () => objectStore,
      transaction: () => ({ objectStore: () => objectStore }),
      close: () => undefined,
    };
    vi.stubGlobal("indexedDB", { open: () => makeRequest(db) });

    const fetchMock = vi.fn(async () => ({
      blob: async () => new Blob(["old avatar"]),
    }));
    vi.stubGlobal("fetch", fetchMock);

    const largeOld = `data:image/png;base64,${"A".repeat(160_000)}`;
    saveBrandProfile({
      ...DEFAULT_BRAND_PROFILE,
      displayName: "Old",
      avatarDataUrl: largeOld,
    });
    await vi.waitFor(() => {
      expect(blobs.has(BRAND_AVATAR_BLOB_KEY)).toBe(true);
    });

    fetchMock.mockRejectedValue(new Error("read failed"));
    const largeNew = `data:image/png;base64,${"B".repeat(160_000)}`;
    saveBrandProfile({
      ...DEFAULT_BRAND_PROFILE,
      displayName: "New",
      avatarDataUrl: largeNew,
    });
    for (let i = 0; i < 10; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }

    const kept = blobs.get(BRAND_AVATAR_BLOB_KEY);
    expect(kept).toBeDefined();
    expect(await kept?.text()).toBe("old avatar");
  });
});
