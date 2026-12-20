import { useRef } from "react";
import {
  BadgeCheck,
  Heart,
  Link2,
  MessageCircle,
  Monitor,
  Package,
  Pin,
  Repeat2,
  Share2,
  Smartphone,
} from "lucide-react";
import { CharCountBar } from "@/components/shared/CharCountBar";
import { ImageDropzone } from "@/components/shared/ImageDropzone";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  BLUESKY_BIO_LIMIT,
  THREADS_BIO_LIMIT,
  countBioMetrics,
  formatBlueskyHandle,
  formatProfileDomain,
  formatThreadsHandle,
} from "./helpers";

type ToolState = {
  platformMode: string;
  theme: string;
  viewport: string;
  displayName: string;
  threadsHandle: string;
  blueskyHandle: string;
  verified: boolean;
  avatarDataUrl: string;
  bannerDataUrl: string;
  showSafeZone: boolean;
  bio: string;
  website: string;
  followerCount: string;
  followingCount: string;
  postCount: string;
  showStarterPack: boolean;
  labelsText: string;
  showPinned: boolean;
  pinnedText: string;
  pinnedTimestamp: string;
  pinnedImageDataUrl: string;
};

const DEFAULT_STATE: ToolState = {
  platformMode: "threads",
  theme: "light",
  viewport: "mobile",
  displayName: "Jordan Rivera",
  threadsHandle: "jordancreates",
  blueskyHandle: "jordancreates",
  verified: true,
  avatarDataUrl: "",
  bannerDataUrl: "",
  showSafeZone: true,
  bio: "Photographer & weekend hiker. Sharing trail notes, film scans, and the occasional sunrise from the Pacific Northwest.",
  website: "jordanrivera.dev",
  followerCount: "12.4K",
  followingCount: "342",
  postCount: "1,204",
  showStarterPack: true,
  labelsText: "Photography, Travel",
  showPinned: true,
  pinnedText: "New series from last weekend in Olympic National Park — every frame shot on Portra 400. Full walk-up in the replies.",
  pinnedTimestamp: "2h",
  pinnedImageDataUrl: "",
};

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return parts
    .slice(0, 2)
    .map((part) => (part[0] ?? "").toUpperCase())
    .join("");
}

function Avatar({
  state,
  sizeClass,
  ringClass,
}: {
  state: ToolState;
  sizeClass: string;
  ringClass?: string;
}) {
  if (state.avatarDataUrl) {
    return (
      <img
        src={state.avatarDataUrl}
        alt=""
        className={cn("shrink-0 rounded-full object-cover", sizeClass, ringClass)}
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-violet-600 font-bold text-white",
        sizeClass,
        ringClass,
      )}
    >
      <span className="text-sm">{initialsOf(state.displayName)}</span>
    </div>
  );
}

interface SegmentOption {
  value: string;
  label: string;
}

function SegmentedGroup({
  label,
  options,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  options: SegmentOption[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-2", disabled && "opacity-50")}>
      <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <div
        role="group"
        aria-label={label}
        className="inline-flex items-center rounded-md border bg-muted p-0.5"
      >
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            disabled={disabled}
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors disabled:cursor-not-allowed",
              value === option.value && "bg-background text-foreground shadow-sm",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function platformSurface(platform: "threads" | "bluesky", theme: string) {
  const dark = theme === "dark";
  return {
    dark,
    bg: dark ? (platform === "threads" ? "#101010" : "#161e27") : "#ffffff",
    fg: dark ? "#f5f5f5" : "#0f1419",
    muted: dark ? "rgba(255,255,255,0.62)" : "rgba(15,20,25,0.62)",
    border: dark ? "rgba(255,255,255,0.14)" : "rgba(15,20,25,0.12)",
    link: dark ? "#5eb2f2" : "#0064d1",
  };
}

function PinnedPost({
  state,
  platform,
}: {
  state: ToolState;
  platform: "threads" | "bluesky";
}) {
  const surface = platformSurface(platform, state.theme);
  const handle =
    platform === "threads"
      ? `@${formatThreadsHandle(state.threadsHandle)}`
      : formatBlueskyHandle(state.blueskyHandle);
  const tabs =
    platform === "threads"
      ? ["Threads", "Replies", "Media", "Reposts"]
      : ["Posts", "Replies", "Media", "Feeds"];
  return (
    <div>
      <div
        className="flex gap-1 border-b px-4"
        style={{ borderColor: surface.border }}
        role="tablist"
        aria-label={`${platform === "threads" ? "Threads" : "Bluesky"} profile tabs`}
      >
        {tabs.map((tab, index) => (
          <span
            key={tab}
            role="tab"
            aria-selected={index === 0}
            className="px-2 py-2.5 text-[13px] font-medium"
            style={{
              color: index === 0 ? surface.fg : surface.muted,
              borderBottom: index === 0 ? `2px solid ${surface.fg}` : "2px solid transparent",
              marginBottom: "-1px",
            }}
          >
            {tab}
          </span>
        ))}
      </div>
      <article className="px-4 py-3" aria-label="Pinned post">
        <p
          className="flex items-center gap-1 text-[11px] font-medium"
          style={{ color: surface.muted }}
        >
          <Pin aria-hidden="true" className="size-3" /> Pinned post
        </p>
        <div className="mt-2 flex gap-2.5">
          <Avatar state={state} sizeClass="size-10" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-1.5">
              <span className="truncate text-sm font-bold">{state.displayName || "Name"}</span>
              {state.verified ? (
                <BadgeCheck aria-label="Verified" className="size-4 self-center text-sky-500" />
              ) : null}
              <span className="truncate text-[13px]" style={{ color: surface.muted }}>
                {handle}
              </span>
              <span aria-hidden="true" style={{ color: surface.muted }}>
                ·
              </span>
              <span className="text-[13px]" style={{ color: surface.muted }}>
                {state.pinnedTimestamp || "now"}
              </span>
            </div>
            <p className="mt-0.5 whitespace-pre-wrap break-words text-[15px] leading-snug">
              {state.pinnedText}
            </p>
            {state.pinnedImageDataUrl ? (
              <img
                src={state.pinnedImageDataUrl}
                alt="Pinned post attachment"
                className="mt-2 max-h-56 w-full rounded-xl object-cover"
                style={{ border: `1px solid ${surface.border}` }}
              />
            ) : null}
            <div
              className="mt-2.5 flex items-center gap-5 text-[13px]"
              style={{ color: surface.muted }}
              aria-hidden="true"
            >
              <span className="flex items-center gap-1">
                <MessageCircle className="size-4" /> 48
              </span>
              <span className="flex items-center gap-1">
                <Repeat2 className="size-4" /> 12
              </span>
              <span className="flex items-center gap-1">
                <Heart className="size-4" /> 312
              </span>
              <span className="flex items-center gap-1">
                <Share2 className="size-4" /> 9
              </span>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}

function ThreadsProfile({ state, width }: { state: ToolState; width: string }) {
  const surface = platformSurface("threads", state.theme);
  const domain = formatProfileDomain(state.website);
  const pile = ["AK", "JM", "RS"];
  return (
    <div
      className="overflow-hidden rounded-2xl border shadow-sm"
      style={{ width, background: surface.bg, color: surface.fg, borderColor: surface.border }}
    >
      <div className="px-4 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="truncate text-xl font-bold leading-tight">
                {state.displayName || "Display name"}
              </h2>
              {state.verified ? <BadgeCheck aria-label="Verified" className="size-5 shrink-0 text-sky-500" /> : null}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[15px]" style={{ color: surface.muted }}>
                @{formatThreadsHandle(state.threadsHandle)}
              </span>
              <span
                className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium"
                style={{ borderColor: surface.border, color: surface.muted }}
              >
                threads.net
              </span>
            </div>
          </div>
          <Avatar state={state} sizeClass="size-[72px]" />
        </div>
        {state.bio ? (
          <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-snug">{state.bio}</p>
        ) : null}
        {domain ? (
          <p className="mt-2 flex items-center gap-1 text-sm font-medium" style={{ color: surface.link }}>
            <Link2 aria-hidden="true" className="size-3.5" /> {domain}
          </p>
        ) : null}
        <div className="mt-3 flex items-center gap-2">
          <span className="flex -space-x-2" aria-hidden="true">
            {pile.map((initials) => (
              <span
                key={initials}
                className="flex size-6 items-center justify-center rounded-full border-2 text-[9px] font-bold text-white"
                style={{
                  background: "linear-gradient(135deg,#f59e0b,#ec4899)",
                  borderColor: surface.bg,
                }}
              >
                {initials}
              </span>
            ))}
          </span>
          <span className="text-[13px]" style={{ color: surface.muted }}>
            {state.followerCount} followers · Followed by people you know
          </span>
        </div>
        <div className="mt-4 flex gap-2">
          <span
            className="flex-1 rounded-full py-1.5 text-center text-sm font-semibold"
            style={{
              background: surface.dark ? "#f5f5f5" : "#0f1419",
              color: surface.dark ? "#101010" : "#ffffff",
            }}
          >
            Follow
          </span>
          <span
            className="flex-1 rounded-full border py-1.5 text-center text-sm font-semibold"
            style={{ borderColor: surface.border }}
          >
            Message
          </span>
        </div>
      </div>
      <div className="mt-4">
        {state.showPinned ? <PinnedPost state={state} platform="threads" /> : (
          <div className="border-t px-4 py-6 text-center text-sm" style={{ color: surface.muted, borderColor: surface.border }}>
            No pinned post
          </div>
        )}
      </div>
    </div>
  );
}

function BlueskyProfile({ state, width }: { state: ToolState; width: string }) {
  const surface = platformSurface("bluesky", state.theme);
  const domain = formatProfileDomain(state.website);
  const labels = state.labelsText.split(",").map((label) => label.trim()).filter(Boolean);
  return (
    <div
      className="overflow-hidden rounded-2xl border shadow-sm"
      style={{ width, background: surface.bg, color: surface.fg, borderColor: surface.border }}
    >
      <div className="relative aspect-[3/1] w-full overflow-hidden bg-gradient-to-br from-sky-400 via-sky-600 to-indigo-700">
        {state.bannerDataUrl ? (
          <img src={state.bannerDataUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : null}
        {state.showSafeZone ? (
          <div
            aria-hidden="true"
            className="absolute inset-x-[16%] inset-y-[18%] flex items-center justify-center rounded border-2 border-dashed border-white/90 bg-black/10"
          >
            <span className="rounded bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white">
              Safe zone · 1500 × 500
            </span>
          </div>
        ) : null}
        <span className="absolute bottom-1.5 right-2 rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-medium text-white">
          1500 × 500 · 3:1
        </span>
      </div>
      <div className="px-4">
        <div className="flex items-end justify-between">
          <div
            className="relative z-10 -mt-12 shrink-0 rounded-full"
            style={{ background: surface.bg }}
          >
            <Avatar state={state} sizeClass="size-24" />
          </div>
          <span className="mb-1 rounded-full bg-sky-600 px-4 py-1.5 text-sm font-semibold text-white">
            Follow
          </span>
        </div>
        <div className="mt-2 flex items-center gap-1.5">
          <h2 className="truncate text-xl font-bold leading-tight">
            {state.displayName || "Display name"}
          </h2>
          {state.verified ? <BadgeCheck aria-label="Verified" className="size-5 shrink-0 text-sky-500" /> : null}
        </div>
        <p className="truncate text-sm" style={{ color: surface.muted }}>
          {formatBlueskyHandle(state.blueskyHandle)}
        </p>
        {state.bio ? (
          <p className="mt-2 whitespace-pre-wrap break-words text-[15px] leading-snug">{state.bio}</p>
        ) : null}
        {domain ? (
          <p className="mt-2 flex items-center gap-1 text-sm font-medium" style={{ color: surface.link }}>
            <Link2 aria-hidden="true" className="size-3.5" /> {domain}
          </p>
        ) : null}
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm" style={{ color: surface.muted }}>
          <span>
            <strong style={{ color: surface.fg }}>{state.postCount}</strong> Posts
          </span>
          <span>
            <strong style={{ color: surface.fg }}>{state.followerCount}</strong> Followers
          </span>
          <span>
            <strong style={{ color: surface.fg }}>{state.followingCount}</strong> Following
          </span>
        </p>
        {state.showStarterPack || labels.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {state.showStarterPack ? (
              <span
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium"
                style={{ borderColor: surface.border }}
              >
                <Package aria-hidden="true" className="size-3.5" /> Starter Pack
              </span>
            ) : null}
            {labels.map((label) => (
              <span
                key={label}
                className="inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium"
                style={{ borderColor: surface.border, color: surface.muted }}
              >
                {label}
              </span>
            ))}
          </div>
        ) : null}
      </div>
      <div className="mt-4">
        {state.showPinned ? <PinnedPost state={state} platform="bluesky" /> : (
          <div className="border-t px-4 py-6 text-center text-sm" style={{ color: surface.muted, borderColor: surface.border }}>
            No pinned post
          </div>
        )}
      </div>
    </div>
  );
}

export default function ThreadsBlueskyProfilePreviewer() {
  const previewRef = useRef<HTMLDivElement | null>(null);
  const { state, updateField, reset, buildShareLink, hydratedFromShare } = useToolState(
    "threads-bluesky-profile-previewer",
    DEFAULT_STATE,
  );
  const { profile } = useBrandProfile();
  const bioMetrics = countBioMetrics(state.bio);
  const width = state.viewport === "desktop" ? "560px" : "375px";
  const singleWidth = state.platformMode === "both" ? "375px" : width;

  const handleApplyBrand = () => {
    updateField("displayName", profile.displayName || state.displayName);
    updateField("bio", profile.bio || state.bio);
    updateField("website", profile.website || state.website);
    updateField("verified", profile.verified);
    if (profile.avatarDataUrl) updateField("avatarDataUrl", profile.avatarDataUrl);
    if (profile.handle) {
      updateField("blueskyHandle", formatBlueskyHandle(profile.handle));
      if (!profile.handle.replace(/^@+/, "").includes(".")) {
        updateField("threadsHandle", formatThreadsHandle(profile.handle));
      }
    }
  };

  const controls = (
    <>
      {hydratedFromShare ? (
        <p className="rounded-md border bg-muted px-3 py-2 text-xs text-muted-foreground">
          Loaded from a shared link. Editing will save a local draft.
        </p>
      ) : null}
      <section className="space-y-3" aria-label="Profile">
        <h2 className="text-sm font-semibold">Profile</h2>
        <div className="space-y-1.5">
          <Label htmlFor="tb-display-name">Display name</Label>
          <Input
            id="tb-display-name"
            value={state.displayName}
            onChange={(event) => updateField("displayName", event.target.value)}
            placeholder="Jordan Rivera"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tb-threads-handle">Threads handle</Label>
          <Input
            id="tb-threads-handle"
            value={state.threadsHandle}
            onChange={(event) => updateField("threadsHandle", event.target.value)}
            placeholder="jordancreates"
          />
          <p className="text-xs text-muted-foreground">
            Shown as @{formatThreadsHandle(state.threadsHandle) || "handle"}
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tb-bluesky-handle">Bluesky handle</Label>
          <Input
            id="tb-bluesky-handle"
            value={state.blueskyHandle}
            onChange={(event) => updateField("blueskyHandle", event.target.value)}
            placeholder="jordancreates or jordan.dev"
          />
          <p className="text-xs text-muted-foreground">
            Shown as {formatBlueskyHandle(state.blueskyHandle) || "handle.bsky.social"}
          </p>
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="tb-verified">Verified badge</Label>
          <Switch
            id="tb-verified"
            checked={state.verified}
            onCheckedChange={(checked) => updateField("verified", checked)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tb-bio">Bio</Label>
          <Textarea
            id="tb-bio"
            value={state.bio}
            onChange={(event) => updateField("bio", event.target.value)}
            rows={4}
            placeholder="Tell people who you are in one or two lines…"
          />
          <CharCountBar
            label={`Threads bio · ${THREADS_BIO_LIMIT} chars`}
            current={bioMetrics.threadsChars}
            max={THREADS_BIO_LIMIT}
          />
          <CharCountBar
            label={`Bluesky bio · ${BLUESKY_BIO_LIMIT} graphemes`}
            current={bioMetrics.blueskyGraphemes}
            max={BLUESKY_BIO_LIMIT}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tb-website">Website URL</Label>
          <Input
            id="tb-website"
            value={state.website}
            onChange={(event) => updateField("website", event.target.value)}
            placeholder="https://your-site.com"
          />
          {formatProfileDomain(state.website) ? (
            <p className="text-xs text-muted-foreground">
              Shown as {formatProfileDomain(state.website)}
            </p>
          ) : null}
        </div>
      </section>
      <section className="space-y-3" aria-label="Images">
        <h2 className="text-sm font-semibold">Images</h2>
        <div className="space-y-1.5">
          <Label>Profile photo (avatar)</Label>
          <ImageDropzone
            compact
            label="Add profile photo"
            hint="Square images crop to a circle"
            value={state.avatarDataUrl || null}
            onChange={(dataUrl) => updateField("avatarDataUrl", dataUrl ?? "")}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Bluesky banner · 1500 × 500</Label>
          <ImageDropzone
            compact
            label="Add Bluesky banner"
            hint="1500 × 500 recommended (3:1)"
            value={state.bannerDataUrl || null}
            onChange={(dataUrl) => updateField("bannerDataUrl", dataUrl ?? "")}
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="tb-safe-zone">Banner safe-zone overlay</Label>
          <Switch
            id="tb-safe-zone"
            checked={state.showSafeZone}
            onCheckedChange={(checked) => updateField("showSafeZone", checked)}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Keep key content inside the dashed safe zone so mobile crops do not cut it off.
        </p>
      </section>
      <section className="space-y-3" aria-label="Audience">
        <h2 className="text-sm font-semibold">Audience</h2>
        <div className="grid grid-cols-3 gap-2">
          <div className="space-y-1.5">
            <Label htmlFor="tb-followers">Followers</Label>
            <Input
              id="tb-followers"
              value={state.followerCount}
              onChange={(event) => updateField("followerCount", event.target.value)}
              placeholder="12.4K"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tb-following">Following</Label>
            <Input
              id="tb-following"
              value={state.followingCount}
              onChange={(event) => updateField("followingCount", event.target.value)}
              placeholder="342"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tb-posts">Posts</Label>
            <Input
              id="tb-posts"
              value={state.postCount}
              onChange={(event) => updateField("postCount", event.target.value)}
              placeholder="1,204"
            />
          </div>
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="tb-starter-pack">Starter Pack pill (Bluesky)</Label>
          <Switch
            id="tb-starter-pack"
            checked={state.showStarterPack}
            onCheckedChange={(checked) => updateField("showStarterPack", checked)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tb-labels">Profile labels (comma-separated)</Label>
          <Input
            id="tb-labels"
            value={state.labelsText}
            onChange={(event) => updateField("labelsText", event.target.value)}
            placeholder="Photography, Travel"
          />
        </div>
      </section>
      <section className="space-y-3" aria-label="Pinned post">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">Pinned post</h2>
          <Switch
            id="tb-show-pinned"
            aria-label="Show pinned post"
            checked={state.showPinned}
            onCheckedChange={(checked) => updateField("showPinned", checked)}
          />
        </div>
        {state.showPinned ? (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="tb-pinned-text">Pinned post text</Label>
              <Textarea
                id="tb-pinned-text"
                value={state.pinnedText}
                onChange={(event) => updateField("pinnedText", event.target.value)}
                rows={3}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tb-pinned-time">Timestamp</Label>
              <Input
                id="tb-pinned-time"
                value={state.pinnedTimestamp}
                onChange={(event) => updateField("pinnedTimestamp", event.target.value)}
                placeholder="2h"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Attachment image (optional)</Label>
              <ImageDropzone
                compact
                label="Add pinned-post image"
                value={state.pinnedImageDataUrl || null}
                onChange={(dataUrl) => updateField("pinnedImageDataUrl", dataUrl ?? "")}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              The pinned post sits directly under the profile tabs, so you can check
              above-the-fold framing on mobile before publishing.
            </p>
          </>
        ) : null}
      </section>
    </>
  );

  const toolbarExtra = (
    <>
      <SegmentedGroup
        label="Platform"
        value={state.platformMode}
        onChange={(value) => updateField("platformMode", value)}
        options={[
          { value: "threads", label: "Threads" },
          { value: "bluesky", label: "Bluesky" },
          { value: "both", label: "Side-by-Side" },
        ]}
      />
      <SegmentedGroup
        label="Theme"
        value={state.theme}
        onChange={(value) => updateField("theme", value)}
        options={[
          { value: "light", label: "Light" },
          { value: "dark", label: "Dark" },
        ]}
      />
      <SegmentedGroup
        label="Viewport"
        value={state.viewport}
        onChange={(value) => updateField("viewport", value)}
        disabled={state.platformMode === "both"}
        options={[
          { value: "mobile", label: "Mobile · 375" },
          { value: "desktop", label: "Desktop · 560" },
        ]}
      />
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground" aria-hidden="true">
        {state.viewport === "desktop" && state.platformMode !== "both" ? (
          <Monitor className="size-3.5" />
        ) : (
          <Smartphone className="size-3.5" />
        )}
        {state.platformMode === "both"
          ? "375px on each platform"
          : `${width.replace("px", "")}px ${state.viewport}`}
      </span>
      <Button variant="outline" size="sm" onClick={handleApplyBrand}>
        Apply Brand
      </Button>
    </>
  );

  const preview =
    state.platformMode === "both" ? (
      <div ref={previewRef} className="flex flex-wrap items-start justify-center gap-6">
        <ThreadsProfile state={state} width={singleWidth} />
        <BlueskyProfile state={state} width={singleWidth} />
      </div>
    ) : (
      <div ref={previewRef}>
        {state.platformMode === "bluesky" ? (
          <BlueskyProfile state={state} width={width} />
        ) : (
          <ThreadsProfile state={state} width={width} />
        )}
      </div>
    );

  return (
    <PreviewWorkspace
      title="Threads & Bluesky Profile Header Previewer"
      description="Compare your avatar, bio wrap, and pinned post on Threads and Bluesky before you publish — mobile and desktop widths, light and dark themes."
      badge="Threads / Bluesky"
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="threads-bluesky-profile-preview.png"
      onShare={buildShareLink}
      onReset={reset}
      onApplyBrand={handleApplyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}
