import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import {
  buildShareUrl,
  decodeShareState,
  parseToolHash,
} from "./share-state";
import { clearLocalDraft, loadLocalDraft, saveLocalDraft } from "./storage";

/** Drafts omit `data:` strings longer than this (and all `blob:` URLs). */
export const MAX_DATA_URL_LENGTH_FOR_DRAFT = 150_000;

function stripLargeMediaForStorage(value: unknown): unknown {
  if (typeof value === "string") {
    if (value.startsWith("blob:")) return "";
    if (value.startsWith("data:") && value.length > MAX_DATA_URL_LENGTH_FOR_DRAFT) return "";
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => stripLargeMediaForStorage(item));
  }
  if (typeof value === "object" && value !== null) {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      out[key] = stripLargeMediaForStorage(entry);
    }
    return out;
  }
  return value;
}

export interface Hydration<T> {
  merged: T;
  fromShare: boolean;
}

/**
 * Resolve state for `toolId` from a location hash: share state only
 * applies when the hash's tool id matches `toolId`; otherwise fall
 * through to the `socmed:draft:<toolId>` local draft, then defaults
 * (share/draft values are shallow-merged onto the defaults).
 */
export function hydrateToolState<T extends Record<string, unknown>>(
  toolId: string,
  defaultState: T,
  hash: string,
): Hydration<T> {
  const { toolId: hashToolId, encodedState } = parseToolHash(hash);
  if (hashToolId === toolId && encodedState) {
    const shared = decodeShareState<Record<string, unknown>>(encodedState);
    if (shared && typeof shared === "object") {
      return { merged: { ...defaultState, ...shared }, fromShare: true };
    }
  }
  const draft = loadLocalDraft<Record<string, unknown> | null>(
    `socmed:draft:${toolId}`,
    null,
  );
  if (draft && typeof draft === "object") {
    return { merged: { ...defaultState, ...draft }, fromShare: false };
  }
  return { merged: { ...defaultState }, fromShare: false };
}

function hydrate<T extends Record<string, unknown>>(toolId: string, defaultState: T): Hydration<T> {
  const hash = typeof window !== "undefined" ? window.location.hash : "";
  return hydrateToolState(toolId, defaultState, hash);
}

export interface UseToolStateReturn<T extends Record<string, unknown>> {
  state: T;
  setState: Dispatch<SetStateAction<T>>;
  updateField: <K extends keyof T>(field: K, value: T[K]) => void;
  reset: () => void;
  buildShareLink: () => { url: string; truncated: boolean };
  hydratedFromShare: boolean;
}

/**
 * Zero-DB state hook for a single previewer tool.
 * Hydrates from the URL hash `?s=` share state first, else the
 * `socmed:draft:<toolId>` localStorage draft, else `defaultState`
 * (share/draft values are shallow-merged onto the defaults).
 * Updates are persisted back to the draft key, debounced ~300ms,
 * with large `data:` strings and `blob:` URLs omitted. Share-hydrated
 * state is not persisted until the user edits state or resets.
 */
export function useToolState<T extends Record<string, unknown>>(
  toolId: string,
  defaultState: T,
): UseToolStateReturn<T> {
  const defaultRef = useRef<T>(defaultState);
  useEffect(() => {
    defaultRef.current = defaultState;
  }, [defaultState]);

  const [initial] = useState<Hydration<T>>(() => hydrate(toolId, defaultState));
  const [state, setState] = useState<T>(initial.merged);
  const dirtyRef = useRef(false);

  useEffect(() => {
    if (initial.fromShare && !dirtyRef.current) return;
    const timer = window.setTimeout(() => {
      saveLocalDraft(
        `socmed:draft:${toolId}`,
        stripLargeMediaForStorage(state) as T,
      );
    }, 300);
    return () => window.clearTimeout(timer);
  }, [state, toolId, initial.fromShare]);

  const wrappedSetState: Dispatch<SetStateAction<T>> = useCallback(
    (action) => {
      dirtyRef.current = true;
      setState(action);
    },
    [],
  );

  const updateField = useCallback(<K extends keyof T>(field: K, value: T[K]) => {
    dirtyRef.current = true;
    setState((prev) => ({ ...prev, [field]: value }));
  }, []);

  const reset = useCallback(() => {
    dirtyRef.current = true;
    clearLocalDraft(`socmed:draft:${toolId}`);
    setState({ ...defaultRef.current });
  }, [toolId]);

  const buildShareLink = useCallback(() => {
    return buildShareUrl(toolId, state);
  }, [toolId, state]);

  return {
    state,
    setState: wrappedSetState,
    updateField,
    reset,
    buildShareLink,
    hydratedFromShare: initial.fromShare,
  };
}
