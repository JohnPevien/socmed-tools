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

/* `Object.hasOwn` is ES2022 but the app lib targets ES2020; declare it here
   so the native runtime implementation can be called with types. */
declare global {
  interface ObjectConstructor {
    hasOwn(target: object, property: string): boolean;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function setOwnValue(target: Record<string, unknown>, key: string, value: unknown): void {
  Object.defineProperty(target, key, {
    value,
    writable: true,
    enumerable: true,
    configurable: true,
  });
}

function validatedArrayValue(defVal: unknown[], incVal: unknown): unknown {
  if (!Array.isArray(incVal)) return defVal;
  if (defVal.length === 0) return [...incVal];
  const sample: unknown = defVal[0];
  if (typeof sample === "string") {
    return incVal.filter((item): item is string => typeof item === "string");
  }
  if (typeof sample === "number") {
    return incVal.filter(
      (item): item is number => typeof item === "number" && Number.isFinite(item),
    );
  }
  if (typeof sample === "boolean") {
    return incVal.filter((item): item is boolean => typeof item === "boolean");
  }
  if (sample === null) {
    return incVal.filter((item) => item === null || typeof item === "string");
  }
  if (isPlainObject(sample)) {
    return incVal.filter(isPlainObject).map((item) => ({ ...item }));
  }
  if (Array.isArray(sample)) {
    return incVal.filter((item) => Array.isArray(item));
  }
  return defVal;
}

function validatedValue(defVal: unknown, incVal: unknown): unknown {
  if (defVal === null) {
    return incVal === null || typeof incVal === "string" ? incVal : defVal;
  }
  if (typeof defVal === "string") {
    return typeof incVal === "string" ? incVal : defVal;
  }
  if (typeof defVal === "number") {
    return typeof incVal === "number" && Number.isFinite(incVal) ? incVal : defVal;
  }
  if (typeof defVal === "boolean") {
    return typeof incVal === "boolean" ? incVal : defVal;
  }
  if (Array.isArray(defVal)) {
    return validatedArrayValue(defVal, incVal);
  }
  if (isPlainObject(defVal)) {
    return isPlainObject(incVal) ? mergeHydratedState(defVal, incVal) : defVal;
  }
  return defVal;
}

/**
 * Merge decoded share/draft state onto `defaultState`, accepting each
 * incoming value only when its runtime type matches the default's type.
 * Only own keys of the defaults are considered (unknown and prototype
 * keys are ignored); any mismatch falls back to the default, so a
 * crafted share link cannot inject wrongly-typed values into tool state.
 */
export function mergeHydratedState<T extends Record<string, unknown>>(
  defaultState: T,
  incoming: Record<string, unknown>,
): T {
  const result: Record<string, unknown> = {};
  for (const key of Object.keys(defaultState)) {
    const defVal: unknown = defaultState[key];
    if (key === "__proto__" || key === "constructor" || key === "prototype") {
      setOwnValue(result, key, defVal);
      continue;
    }
    if (
      incoming === null ||
      typeof incoming !== "object" ||
      Array.isArray(incoming) ||
      !Object.hasOwn(incoming, key)
    ) {
      setOwnValue(result, key, defVal);
      continue;
    }
    setOwnValue(result, key, validatedValue(defVal, incoming[key]));
  }
  return result as T;
}

/**
 * Resolve state for `toolId` from a location hash: share state only
 * applies when the hash's tool id matches `toolId`; otherwise fall
 * through to the `socmed:draft:<toolId>` local draft, then defaults
 * (share/draft values are merged onto the defaults after runtime type
 * validation via `mergeHydratedState`).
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
      return { merged: mergeHydratedState(defaultState, shared), fromShare: true };
    }
  }
  const draft = loadLocalDraft<Record<string, unknown> | null>(
    `socmed:draft:${toolId}`,
    null,
  );
  if (draft && typeof draft === "object") {
    return { merged: mergeHydratedState(defaultState, draft), fromShare: false };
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
 * (share/draft values are merged onto the defaults after runtime type
 * validation via `mergeHydratedState`).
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
  const pendingSaveRef = useRef<{ toolId: string; state: T } | null>(null);

  useEffect(() => {
    return () => {
      const pending = pendingSaveRef.current;
      if (!pending) return;
      pendingSaveRef.current = null;
      saveLocalDraft(
        `socmed:draft:${pending.toolId}`,
        stripLargeMediaForStorage(pending.state) as T,
      );
    };
  }, []);

  useEffect(() => {
    if (initial.fromShare && !dirtyRef.current) return;
    const timer = window.setTimeout(() => {
      pendingSaveRef.current = null;
      saveLocalDraft(
        `socmed:draft:${toolId}`,
        stripLargeMediaForStorage(state) as T,
      );
    }, 300);
    pendingSaveRef.current = { toolId, state };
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
