/**
 * Zero-DB persistence helpers.
 * Drafts and the brand profile live in `localStorage`; large avatar/media
 * blobs live in IndexedDB (`socmed-tools-db`, store `blobs`) so the
 * localStorage quota is never blown by images.
 */

export function loadLocalDraft<T>(key: string, fallback: T): T {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    if (raw === null || raw === undefined) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || parsed === undefined) return fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function saveLocalDraft<T>(key: string, value: T): boolean {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function clearLocalDraft(key: string): void {
  try {
    globalThis.localStorage?.removeItem(key);
  } catch {
    // Storage unavailable (private mode, SSR) — nothing to clear.
  }
}

/* ------------------------------------------------------------------ */
/* IndexedDB blob store                                                */
/* ------------------------------------------------------------------ */

const DB_NAME = "socmed-tools-db";
const DB_VERSION = 1;
const BLOB_STORE = "blobs";

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === "undefined") {
        resolve(null);
        return;
      }
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(BLOB_STORE)) {
          db.createObjectStore(BLOB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB request failed"));
  });
}

export async function saveBlob(key: string, blob: Blob): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    await requestToPromise(
      db.transaction(BLOB_STORE, "readwrite").objectStore(BLOB_STORE).put(blob, key),
    );
  } catch {
    // Gracefully degrade when IndexedDB is unavailable or full.
  } finally {
    db.close();
  }
}

export async function loadBlob(key: string): Promise<Blob | null> {
  const db = await openDb();
  if (!db) return null;
  try {
    const result = await requestToPromise(
      db.transaction(BLOB_STORE, "readonly").objectStore(BLOB_STORE).get(key),
    );
    return result instanceof Blob ? result : null;
  } catch {
    return null;
  } finally {
    db.close();
  }
}

export async function deleteBlob(key: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    await requestToPromise(
      db.transaction(BLOB_STORE, "readwrite").objectStore(BLOB_STORE).delete(key),
    );
  } catch {
    // Gracefully degrade when IndexedDB is unavailable.
  } finally {
    db.close();
  }
}

export async function listBlobKeys(prefix?: string): Promise<string[]> {
  const db = await openDb();
  if (!db) return [];
  try {
    const keys = await requestToPromise(
      db.transaction(BLOB_STORE, "readonly").objectStore(BLOB_STORE).getAllKeys(),
    );
    return keys
      .filter((key): key is string => typeof key === "string")
      .filter((key) => !prefix || key.startsWith(prefix));
  } catch {
    return [];
  } finally {
    db.close();
  }
}

/* ------------------------------------------------------------------ */
/* Brand profile                                                       */
/* ------------------------------------------------------------------ */

export interface BrandProfile {
  displayName: string;
  handle: string;
  headline: string;
  bio: string;
  website: string;
  location: string;
  verified: boolean;
  avatarDataUrl: string;
}

export const DEFAULT_BRAND_PROFILE: BrandProfile = {
  displayName: "",
  handle: "",
  headline: "",
  bio: "",
  website: "",
  location: "",
  verified: false,
  avatarDataUrl: "",
};

export const BRAND_PROFILE_STORAGE_KEY = "socmed:brand-profile";
export const BRAND_AVATAR_BLOB_KEY = "socmed:brand-avatar";

export function loadBrandProfile(): BrandProfile {
  const stored = loadLocalDraft<Partial<BrandProfile>>(BRAND_PROFILE_STORAGE_KEY, {});
  return { ...DEFAULT_BRAND_PROFILE, ...stored };
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob | null> {
  try {
    const response = await fetch(dataUrl);
    return await response.blob();
  } catch {
    return null;
  }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve) => {
    try {
      if (typeof FileReader === "undefined") {
        resolve("");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
      reader.onerror = () => resolve("");
      reader.readAsDataURL(blob);
    } catch {
      resolve("");
    }
  });
}

/**
 * Persist the text profile fields to localStorage. The avatar image is
 * kept out of localStorage: a `data:` avatar is copied to the IndexedDB
 * blob store (async, fire-and-forget) and an empty avatar clears it.
 */
export function saveBrandProfile(profile: BrandProfile): void {
  const { avatarDataUrl, ...textFields } = profile;
  const stored: Partial<BrandProfile> = {
    ...textFields,
    // Small data URLs may ride along; large ones live in IndexedDB only.
    avatarDataUrl:
      avatarDataUrl.startsWith("data:") && avatarDataUrl.length > 150_000
        ? ""
        : avatarDataUrl,
  };
  saveLocalDraft(BRAND_PROFILE_STORAGE_KEY, stored);
  void (async () => {
    if (avatarDataUrl.startsWith("data:") && avatarDataUrl.length > 150_000) {
      const blob = await dataUrlToBlob(avatarDataUrl);
      if (blob) {
        await saveBlob(BRAND_AVATAR_BLOB_KEY, blob);
        return;
      }
    }
    // Empty avatar, or a small/non-empty avatar stored directly in
    // localStorage: clear any stale IndexedDB blob so an old large
    // avatar can never resurrect over the newer stored avatar.
    await deleteBlob(BRAND_AVATAR_BLOB_KEY);
  })();
}

/** Load the stored avatar image (IndexedDB blob first, then localStorage). */
export async function loadBrandAvatarDataUrl(): Promise<string> {
  const blob = await loadBlob(BRAND_AVATAR_BLOB_KEY);
  if (blob) {
    return blobToDataUrl(blob);
  }
  return loadBrandProfile().avatarDataUrl;
}
