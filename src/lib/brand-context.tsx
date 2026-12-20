import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_BRAND_PROFILE,
  loadBrandAvatarDataUrl,
  loadBrandProfile,
  saveBrandProfile,
  type BrandProfile,
} from "./storage";

export interface BrandContextValue {
  profile: BrandProfile;
  setProfile: (profile: BrandProfile) => void;
  updateProfile: (patch: Partial<BrandProfile>) => void;
  resetProfile: () => void;
  isBrandDrawerOpen: boolean;
  openBrandDrawer: () => void;
  closeBrandDrawer: () => void;
  setBrandDrawerOpen: (open: boolean) => void;
}

const BrandContext = createContext<BrandContextValue | null>(null);

export function BrandProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfileState] = useState<BrandProfile>(() => loadBrandProfile());
  const [isBrandDrawerOpen, setBrandDrawerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Load the avatar image from IndexedDB once on mount (localStorage only
  // holds the text fields plus small avatars).
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const avatarDataUrl = await loadBrandAvatarDataUrl();
        if (!cancelled && avatarDataUrl) {
          setProfileState((prev) =>
            prev.avatarDataUrl ? prev : { ...prev, avatarDataUrl },
          );
        }
      } finally {
        if (!cancelled) setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist after hydration so the initial render cannot wipe the stored avatar.
  useEffect(() => {
    if (!hydrated) return;
    saveBrandProfile(profile);
  }, [profile, hydrated]);

  const setProfile = useCallback((next: BrandProfile) => {
    setProfileState(next);
  }, []);

  const updateProfile = useCallback((patch: Partial<BrandProfile>) => {
    setProfileState((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetProfile = useCallback(() => {
    setProfileState({ ...DEFAULT_BRAND_PROFILE });
  }, []);

  const openBrandDrawer = useCallback(() => setBrandDrawerOpen(true), []);
  const closeBrandDrawer = useCallback(() => setBrandDrawerOpen(false), []);

  const value: BrandContextValue = {
    profile,
    setProfile,
    updateProfile,
    resetProfile,
    isBrandDrawerOpen,
    openBrandDrawer,
    closeBrandDrawer,
    setBrandDrawerOpen,
  };

  return <BrandContext.Provider value={value}>{children}</BrandContext.Provider>;
}

export function useBrandProfile(): BrandContextValue {
  const ctx = useContext(BrandContext);
  if (!ctx) {
    throw new Error("useBrandProfile must be used within BrandProfileProvider");
  }
  return ctx;
}
