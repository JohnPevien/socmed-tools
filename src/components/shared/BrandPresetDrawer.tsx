import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useBrandProfile } from "@/lib/brand-context";
import {
  DEFAULT_BRAND_PROFILE,
  type BrandProfile,
} from "@/lib/storage";
import { ImageDropzone } from "./ImageDropzone";

/**
 * Slide-over drawer for configuring the shared Brand Profile. Edits are
 * held in a local draft and only applied (and persisted to localStorage /
 * IndexedDB) on Save.
 */
export function BrandPresetDrawer() {
  const {
    profile,
    setProfile,
    isBrandDrawerOpen,
    closeBrandDrawer,
  } = useBrandProfile();
  const [draft, setDraft] = useState<BrandProfile>({ ...DEFAULT_BRAND_PROFILE });
  const wasOpenRef = useRef(false);
  const avatarEditedRef = useRef(false);

  // Sync the draft from the saved profile each time the drawer opens.
  useEffect(() => {
    if (isBrandDrawerOpen && !wasOpenRef.current) {
      avatarEditedRef.current = false;
      setDraft(profile);
    }
    wasOpenRef.current = isBrandDrawerOpen;
  }, [isBrandDrawerOpen, profile]);

  // If the avatar finishes hydrating (from IndexedDB) while the drawer
  // is open and the user hasn't modified the draft avatar yet, sync it
  // so Save cannot overwrite the stored avatar with an empty one.
  useEffect(() => {
    if (!isBrandDrawerOpen || avatarEditedRef.current) return;
    if (profile.avatarDataUrl === draft.avatarDataUrl) return;
    setDraft((prev) =>
      prev.avatarDataUrl === profile.avatarDataUrl
        ? prev
        : { ...prev, avatarDataUrl: profile.avatarDataUrl },
    );
  }, [isBrandDrawerOpen, profile.avatarDataUrl, draft.avatarDataUrl]);

  // Escape closes; background scroll is locked while open.
  useEffect(() => {
    if (!isBrandDrawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeBrandDrawer();
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isBrandDrawerOpen, closeBrandDrawer]);

  if (!isBrandDrawerOpen) return null;

  const update = (patch: Partial<BrandProfile>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleSave = () => {
    setProfile(draft);
    closeBrandDrawer();
  };

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="brand-drawer-title">
      <button
        type="button"
        aria-label="Close brand profile"
        className="absolute inset-0 h-full w-full cursor-default bg-black/50"
        onClick={closeBrandDrawer}
      />
      <div className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-background shadow-xl">
        <div className="flex items-start justify-between gap-3 p-6 pb-4">
          <div>
            <h2 id="brand-drawer-title" className="text-lg font-semibold tracking-tight">
              Brand Profile
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Saved in this browser only. Previewer tools can pull these details
              in with Apply Brand.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={closeBrandDrawer}
            aria-label="Close"
            autoFocus
          >
            <X aria-hidden="true" />
          </Button>
        </div>

        <Separator />

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-6">
          <div className="space-y-2">
            <Label htmlFor="brand-display-name">Display name</Label>
            <Input
              id="brand-display-name"
              value={draft.displayName}
              placeholder="Jane Creator"
              onChange={(event) => update({ displayName: event.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="brand-handle">Handle</Label>
            <Input
              id="brand-handle"
              value={draft.handle}
              placeholder="@janecreator"
              onChange={(event) => update({ handle: event.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="brand-headline">Headline</Label>
            <Input
              id="brand-headline"
              value={draft.headline}
              placeholder="Short professional headline"
              onChange={(event) => update({ headline: event.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="brand-bio">Bio</Label>
            <Textarea
              id="brand-bio"
              rows={3}
              value={draft.bio}
              placeholder="A line or two about the brand"
              onChange={(event) => update({ bio: event.target.value })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="brand-website">Website</Label>
              <Input
                id="brand-website"
                value={draft.website}
                placeholder="example.com"
                onChange={(event) => update({ website: event.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="brand-location">Location</Label>
              <Input
                id="brand-location"
                value={draft.location}
                placeholder="Austin, TX"
                onChange={(event) => update({ location: event.target.value })}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="brand-verified">Verified badge</Label>
            <Switch
              id="brand-verified"
              checked={draft.verified}
              onCheckedChange={(checked) => update({ verified: checked })}
              aria-label="Verified badge"
            />
          </div>

          <div className="space-y-2">
            <Label>Avatar</Label>
            <ImageDropzone
              compact
              label="Add avatar image"
              hint="Square image recommended"
              value={draft.avatarDataUrl || null}
              onChange={(dataUrl) => {
                avatarEditedRef.current = true;
                update({ avatarDataUrl: dataUrl ?? "" });
              }}
            />
          </div>
        </div>

        <Separator />

        <div className="flex items-center justify-between gap-2 p-4">
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              avatarEditedRef.current = true;
              setDraft({ ...DEFAULT_BRAND_PROFILE });
            }}
          >
            Reset fields
          </Button>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" onClick={closeBrandDrawer}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSave}>
              Save Brand
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
