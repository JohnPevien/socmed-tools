import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from "lz-string";

/** `data:` URLs longer than this are stripped from share state. */
export const MAX_DATA_URL_LENGTH_FOR_SHARE = 2048;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null) return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function sanitizeValue(value: unknown, state: { strippedMedia: boolean }): unknown {
  if (typeof value === "string") {
    if (value.startsWith("blob:")) {
      state.strippedMedia = true;
      return "";
    }
    if (value.startsWith("data:") && value.length > MAX_DATA_URL_LENGTH_FOR_SHARE) {
      state.strippedMedia = true;
      return "";
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item, state));
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      out[key] = sanitizeValue(entry, state);
    }
    return out;
  }
  return value;
}

/**
 * Recursively replace oversized `data:` URLs (longer than 2048 chars) and
 * `blob:` URLs with an empty string, so share links stay compact and never
 * leak broken `blob:` URLs. Returns the sanitized value plus whether any
 * media was stripped.
 */
export function sanitizeForShare<T>(value: T): { value: T; strippedMedia: boolean } {
  const state = { strippedMedia: false };
  const sanitized = sanitizeValue(value, state) as T;
  return { value: sanitized, strippedMedia: state.strippedMedia };
}

/**
 * Encode tool state into a compact URL-safe string for `#/tool/<id>?s=...` links.
 * Oversized media is stripped first; `truncated` is true when media was
 * stripped or when the encoded result exceeds `maxLength` (encoded is then null).
 */
export function encodeShareState<T>(
  state: T,
  maxLength?: number,
): { encoded: string | null; truncated: boolean } {
  let value: T;
  let strippedMedia: boolean;
  try {
    ({ value, strippedMedia } = sanitizeForShare(state));
  } catch {
    return { encoded: null, truncated: true };
  }
  let json: string | undefined;
  try {
    json = JSON.stringify(value);
  } catch {
    return { encoded: null, truncated: true };
  }
  if (json === undefined) {
    return { encoded: null, truncated: true };
  }
  let encoded: string;
  try {
    encoded = compressToEncodedURIComponent(json);
  } catch {
    return { encoded: null, truncated: true };
  }
  if (!encoded) {
    return { encoded: null, truncated: true };
  }
  if (maxLength !== undefined && encoded.length > maxLength) {
    return { encoded: null, truncated: true };
  }
  return { encoded, truncated: strippedMedia };
}

/** Decode a share-state string. Returns null on any corrupt input; never throws. */
export function decodeShareState<T>(encoded: string): T | null {
  if (!encoded) return null;
  try {
    const json = decompressFromEncodedURIComponent(encoded);
    if (!json) return null;
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

export interface ParsedToolHash {
  toolId: string | null;
  encodedState: string | null;
}

function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Parse `#/tool/<toolId>` and `#/tool/<toolId>?s=<encoded>` hashes.
 * Home (`#/`, empty) yields `{ toolId: null, encodedState: null }`.
 */
export function parseToolHash(hash: string): ParsedToolHash {
  if (!hash) return { toolId: null, encodedState: null };
  const withoutHash = hash.startsWith("#") ? hash.slice(1) : hash;
  const match = /^\/tool\/([^/?#]+)(?:\?([^#]*))?/.exec(withoutHash);
  if (!match) return { toolId: null, encodedState: null };
  const toolId = safeDecodeURIComponent(match[1] ?? "");
  const query = match[2] ?? "";
  let encodedState: string | null = null;
  if (query) {
    for (const pair of query.split("&")) {
      const eqIndex = pair.indexOf("=");
      const key = eqIndex >= 0 ? pair.slice(0, eqIndex) : pair;
      if (key === "s") {
        const raw = eqIndex >= 0 ? pair.slice(eqIndex + 1) : "";
        encodedState = raw ? safeDecodeURIComponent(raw) : null;
        break;
      }
    }
  }
  return { toolId: toolId || null, encodedState };
}

/** Build `#/tool/<toolId>` with an optional `?s=<encoded>` state param. */
export function buildToolHash(toolId: string, encodedState?: string | null): string {
  const base = `#/tool/${encodeURIComponent(toolId)}`;
  return encodedState ? `${base}?s=${encodedState}` : base;
}

/**
 * Build a full share URL for a tool. When the state cannot be encoded within
 * `maxLength` (or at all), the URL points at the bare tool and
 * `truncated` is true.
 */
export function buildShareUrl<T>(
  toolId: string,
  state: T,
  baseHref?: string,
  maxLength?: number,
): { url: string; truncated: boolean } {
  const { encoded, truncated } = encodeShareState(state, maxLength);
  const base =
    baseHref ??
    (typeof window !== "undefined"
      ? `${window.location.origin}${window.location.pathname}`
      : "");
  return { url: `${base}${buildToolHash(toolId, encoded)}`, truncated };
}
