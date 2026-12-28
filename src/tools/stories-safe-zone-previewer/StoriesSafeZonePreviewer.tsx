import {
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  AtSign,
  BadgeCheck,
  Heart,
  Link2,
  ListChecks,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  MoreVertical,
  Play,
  Send,
  Share2,
  ThumbsDown,
  ThumbsUp,
  TriangleAlert,
  Type,
  X,
  type LucideIcon,
} from "lucide-react";
import { ImageDropzone } from "@/components/shared/ImageDropzone";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  STORY_PLATFORMS,
  checkStickerCollision,
  getStorySafeZoneSpec,
  type CollisionZone,
  type StoryPlatform,
} from "./helpers";

type StickerKind = "link" | "poll" | "mention" | "location" | "custom";

type StickerState = {
  id: string;
  kind: StickerKind;
  label: string;
  enabled: boolean;
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPct: number;
};

type StoriesState = {
  platform: StoryPlatform;
  username: string;
  avatarSrc: string;
  timestamp: string;
  backgroundSrc: string;
  gradientPreset: string;
  showTopChrome: boolean;
  segmentCount: number;
  activeSegment: number;
  showBottomBar: boolean;
  showSafeZoneMask: boolean;
  maskOpacity: number;
  stickers: StickerState[];
  selectedStickerId: string;
};

const DEFAULT_STATE: StoriesState = {
  platform: "Instagram Stories",
  username: "your.account",
  avatarSrc: "",
  timestamp: "2h",
  backgroundSrc: "",
  gradientPreset: "studio",
  showTopChrome: true,
  segmentCount: 4,
  activeSegment: 1,
  showBottomBar: true,
  showSafeZoneMask: true,
  maskOpacity: 65,
  stickers: [
    { id: "sticker-link", kind: "link", label: "link.example.com", enabled: true, xPct: 28, yPct: 40, widthPct: 44, heightPct: 7 },
    { id: "sticker-poll", kind: "poll", label: "Weekend plans?", enabled: true, xPct: 24, yPct: 56, widthPct: 52, heightPct: 13 },
    { id: "sticker-mention", kind: "mention", label: "@creator", enabled: true, xPct: 32, yPct: 71, widthPct: 36, heightPct: 7 },
    { id: "sticker-location", kind: "location", label: "Downtown Cafe", enabled: false, xPct: 29, yPct: 24, widthPct: 42, heightPct: 7 },
    { id: "sticker-custom", kind: "custom", label: "Tap to shop the look", enabled: false, xPct: 26, yPct: 86, widthPct: 48, heightPct: 9 },
  ],
  selectedStickerId: "sticker-link",
};

const GRADIENT_PRESETS: Array<{ id: string; label: string; css: string }> = [
  { id: "studio", label: "Studio Blue", css: "linear-gradient(160deg, #1e3a8a, #0ea5e9 55%, #22d3ee)" },
  { id: "sunset", label: "Sunset", css: "linear-gradient(165deg, #7c2d12, #db2777 55%, #f59e0b)" },
  { id: "forest", label: "Forest", css: "linear-gradient(160deg, #052e16, #16a34a 55%, #a3e635)" },
  { id: "mono", label: "Mono", css: "linear-gradient(160deg, #111827, #374151 60%, #9ca3af)" },
  { id: "peach", label: "Peach Studio", css: "linear-gradient(160deg, #9d174d, #f472b6 50%, #fdba74)" },
];

const STICKER_ICONS: Record<StickerKind, LucideIcon> = {
  link: Link2,
  poll: ListChecks,
  mention: AtSign,
  location: MapPin,
  custom: Type,
};

const STICKER_RADIUS: Record<StickerKind, string> = {
  link: "rounded-full",
  poll: "rounded-xl",
  mention: "rounded-full",
  location: "rounded-md",
  custom: "rounded-lg",
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function zoneMessage(zone: CollisionZone, platform: StoryPlatform): string {
  switch (zone) {
    case "top":
      return "Sticker overlaps Top Progress Bar!";
    case "bottom":
      return platform === "YouTube Shorts"
        ? "Sticker overlaps Bottom Caption Bar — taps will be blocked!"
        : "Sticker overlaps Bottom Reply Bar — taps will be blocked!";
    case "left":
      return "Sticker overlaps Left Edge Margin!";
    case "right":
      return "Sticker overlaps Right Edge Margin!";
  }
}

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: Array<{ value: T; label: ReactNode }>;
  onChange: (value: T) => void;
}

function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex flex-wrap items-center rounded-md border bg-muted p-0.5"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "inline-flex items-center gap-1 whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors",
            value === option.value && "bg-background text-foreground shadow-sm",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function SwitchRow({
  label,
  checked,
  onCheckedChange,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Label>{label}</Label>
      <Switch checked={checked} onCheckedChange={onCheckedChange} aria-label={label} />
    </div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="text-sm font-semibold">{children}</h2>;
}

export default function StoriesSafeZonePreviewer() {
  const { state, setState, updateField, reset, buildShareLink } = useToolState(
    "stories-safe-zone-previewer",
    DEFAULT_STATE,
  );
  const { profile } = useBrandProfile();
  const previewRef = useRef<HTMLElement | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const spec = getStorySafeZoneSpec(state.platform);
  const isShorts = state.platform === "YouTube Shorts";
  const displayUsername = state.username.trim().replace(/^@/, "") || "username";
  const avatarInitial = displayUsername.slice(0, 1).toUpperCase();
  const gradientCss =
    GRADIENT_PRESETS.find((preset) => preset.id === state.gradientPreset)?.css ??
    GRADIENT_PRESETS[0]?.css ??
    "linear-gradient(160deg, #1e3a8a, #0ea5e9)";
  const activeSegment = clamp(state.activeSegment, 0, Math.max(state.segmentCount - 1, 0));
  const selectedSticker =
    state.stickers.find((sticker) => sticker.id === state.selectedStickerId) ??
    state.stickers[0];

  const collisions = new Map<string, ReturnType<typeof checkStickerCollision>>();
  for (const sticker of state.stickers) {
    collisions.set(sticker.id, checkStickerCollision(sticker, spec));
  }
  const warnings = state.stickers.flatMap((sticker) => {
    if (!sticker.enabled) return [];
    const result = collisions.get(sticker.id);
    if (!result || result.isSafe) return [];
    return [
      {
        stickerId: sticker.id,
        label: sticker.label,
        messages: result.collidingZones.map((zone) => zoneMessage(zone, state.platform)),
      },
    ];
  });
  const anyEnabled = state.stickers.some((sticker) => sticker.enabled);

  const updateSticker = (id: string, patch: Partial<StickerState>) => {
    setState((prev) => ({
      ...prev,
      stickers: prev.stickers.map((sticker) =>
        sticker.id === id ? { ...sticker, ...patch } : sticker,
      ),
    }));
  };

  const handleApplyBrand = () => {
    const brandHandle = profile.handle.trim().replace(/^@/, "");
    const brandName = brandHandle || profile.displayName.trim();
    setState((prev) => ({
      ...prev,
      username: brandName || prev.username,
      avatarSrc: profile.avatarDataUrl || prev.avatarSrc,
    }));
  };

  const handleStickerPointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
    sticker: StickerState,
  ) => {
    event.preventDefault();
    updateField("selectedStickerId", sticker.id);
    setDraggingId(sticker.id);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleStickerPointerMove = (
    event: ReactPointerEvent<HTMLDivElement>,
    sticker: StickerState,
  ) => {
    if (draggingId !== sticker.id) return;
    const frame = previewRef.current;
    if (!frame) return;
    const rect = frame.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const nextX = clamp(
      ((event.clientX - rect.left) / rect.width) * 100 - sticker.widthPct / 2,
      0,
      100 - sticker.widthPct,
    );
    const nextY = clamp(
      ((event.clientY - rect.top) / rect.height) * 100 - sticker.heightPct / 2,
      0,
      100 - sticker.heightPct,
    );
    updateSticker(sticker.id, { xPct: Math.round(nextX * 10) / 10, yPct: Math.round(nextY * 10) / 10 });
  };

  const handleStickerPointerEnd = (
    event: ReactPointerEvent<HTMLDivElement>,
    sticker: StickerState,
  ) => {
    if (draggingId !== sticker.id) return;
    setDraggingId(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleStickerKeyDown = (event: KeyboardEvent<HTMLDivElement>, sticker: StickerState) => {
    const step = event.shiftKey ? 0.5 : 2;
    let patch: Partial<StickerState> | null = null;
    if (event.key === "ArrowLeft") {
      patch = { xPct: clamp(sticker.xPct - step, 0, 100 - sticker.widthPct) };
    } else if (event.key === "ArrowRight") {
      patch = { xPct: clamp(sticker.xPct + step, 0, 100 - sticker.widthPct) };
    } else if (event.key === "ArrowUp") {
      patch = { yPct: clamp(sticker.yPct - step, 0, 100 - sticker.heightPct) };
    } else if (event.key === "ArrowDown") {
      patch = { yPct: clamp(sticker.yPct + step, 0, 100 - sticker.heightPct) };
    }
    if (!patch) return;
    event.preventDefault();
    updateField("selectedStickerId", sticker.id);
    updateSticker(sticker.id, patch);
  };

  const sliderValue = (event: ChangeEvent<HTMLInputElement>) => Number(event.target.value);

  const renderStickerContent = (sticker: StickerState) => {
    if (sticker.kind === "poll") {
      return (
        <div className="flex h-full w-full flex-col justify-center gap-1 rounded-xl bg-white px-2 py-1 shadow-md">
          <p className="truncate text-center text-[10px] font-semibold text-neutral-800">
            {sticker.label}
          </p>
          <div className="flex gap-1">
            <span className="flex-1 rounded-full bg-neutral-900 py-0.5 text-center text-[9px] font-medium text-white">
              Yes
            </span>
            <span className="flex-1 rounded-full border border-neutral-300 py-0.5 text-center text-[9px] font-medium text-neutral-700">
              No
            </span>
          </div>
        </div>
      );
    }
    if (sticker.kind === "mention") {
      return (
        <div className="flex h-full w-full items-center justify-center gap-0.5 rounded-full bg-white/95 px-2 shadow-md">
          <AtSign className="size-3 shrink-0 text-neutral-800" aria-hidden="true" />
          <span className="truncate text-[11px] font-semibold text-neutral-800">
            {sticker.label.replace(/^@/, "")}
          </span>
        </div>
      );
    }
    if (sticker.kind === "location") {
      return (
        <div className="flex h-full w-full items-center justify-center gap-1 rounded-md bg-white/95 px-2 shadow-md">
          <MapPin className="size-3 shrink-0 text-red-500" aria-hidden="true" />
          <span className="truncate text-[11px] font-medium text-neutral-800">{sticker.label}</span>
        </div>
      );
    }
    if (sticker.kind === "custom") {
      return (
        <div className="flex h-full w-full items-center justify-center rounded-lg bg-black/70 px-2 shadow-md backdrop-blur-sm">
          <span className="truncate text-center text-[11px] font-medium text-white">
            {sticker.label}
          </span>
        </div>
      );
    }
    return (
      <div className="flex h-full w-full items-center justify-center gap-1 rounded-full bg-white px-2 shadow-md">
        <Link2 className="size-3 shrink-0 text-neutral-700" aria-hidden="true" />
        <span className="truncate text-[11px] font-medium text-neutral-800">{sticker.label}</span>
      </div>
    );
  };

  const avatarElement = state.avatarSrc ? (
    <img src={state.avatarSrc} alt="" className="size-8 shrink-0 rounded-full object-cover ring-2 ring-white/70" />
  ) : (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500 to-amber-400 text-[11px] font-bold text-white ring-2 ring-white/70">
      {avatarInitial}
    </span>
  );

  const controls = (
    <div className="space-y-6">
      <section className="space-y-3">
        <SectionTitle>Background</SectionTitle>
        <ImageDropzone
          value={state.backgroundSrc || null}
          onChange={(dataUrl) => updateField("backgroundSrc", dataUrl ?? "")}
          label="9:16 background photo"
          hint="Drag & drop or click — 1080 × 1920 works best"
        />
        <div className="space-y-1.5">
          <Label htmlFor="gradient-preset">Gradient preset</Label>
          <Select
            id="gradient-preset"
            value={state.gradientPreset}
            onChange={(event) => updateField("gradientPreset", event.target.value)}
          >
            {GRADIENT_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </Select>
        </div>
        {state.backgroundSrc ? (
          <p className="text-xs text-muted-foreground">
            A photo is set, so it covers the gradient. Remove it to use the preset.
          </p>
        ) : null}
      </section>

      <section className="space-y-3">
        <SectionTitle>Profile header</SectionTitle>
        <div className="space-y-1.5">
          <Label htmlFor="story-username">Handle</Label>
          <Input
            id="story-username"
            value={state.username}
            onChange={(event) => updateField("username", event.target.value)}
            placeholder="your.account"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="story-timestamp">Timestamp</Label>
          <Input
            id="story-timestamp"
            value={state.timestamp}
            onChange={(event) => updateField("timestamp", event.target.value)}
            placeholder="2h"
          />
        </div>
        <ImageDropzone
          compact
          value={state.avatarSrc || null}
          onChange={(dataUrl) => updateField("avatarSrc", dataUrl ?? "")}
          label="Avatar photo"
        />
        <p className="text-xs text-muted-foreground">
          Use Apply Brand in the toolbar to pull the handle and avatar from your brand profile.
        </p>
      </section>

      <section className="space-y-3">
        <SectionTitle>Story chrome &amp; safe-zone mask</SectionTitle>
        <SwitchRow
          label={isShorts ? "Show top bar" : "Show top progress & profile header"}
          checked={state.showTopChrome}
          onCheckedChange={(checked) => updateField("showTopChrome", checked)}
        />
        <Slider
          label="Progress segments"
          valueLabel={`${state.segmentCount}`}
          min={1}
          max={6}
          step={1}
          value={state.segmentCount}
          disabled={!state.showTopChrome || isShorts}
          onChange={(event) => {
            const nextCount = sliderValue(event);
            setState((prev) => ({
              ...prev,
              segmentCount: nextCount,
              activeSegment: Math.min(prev.activeSegment, nextCount - 1),
            }));
          }}
        />
        <Slider
          label="Active segment"
          valueLabel={`${activeSegment + 1} of ${state.segmentCount}`}
          min={0}
          max={Math.max(state.segmentCount - 1, 0)}
          step={1}
          value={activeSegment}
          disabled={!state.showTopChrome || isShorts || state.segmentCount < 2}
          onChange={(event) => updateField("activeSegment", sliderValue(event))}
        />
        <SwitchRow
          label={isShorts ? "Show bottom comment bar" : "Show bottom reply bar"}
          checked={state.showBottomBar}
          onCheckedChange={(checked) => updateField("showBottomBar", checked)}
        />
        <SwitchRow
          label="Show safe-zone mask"
          checked={state.showSafeZoneMask}
          onCheckedChange={(checked) => updateField("showSafeZoneMask", checked)}
        />
        <Slider
          label="Mask opacity"
          valueLabel={`${state.maskOpacity}%`}
          min={10}
          max={100}
          step={5}
          value={state.maskOpacity}
          disabled={!state.showSafeZoneMask}
          onChange={(event) => updateField("maskOpacity", sliderValue(event))}
        />
        <p className="text-xs text-muted-foreground">
          Top danger {spec.topPx}px · Bottom danger {spec.bottomPx}px · Side margins{" "}
          {spec.sideMarginPct}% on a 1080 × 1920 canvas.
        </p>
      </section>

      <section className="space-y-3">
        <SectionTitle>Placement stickers</SectionTitle>
        <div className="space-y-1.5">
          {state.stickers.map((sticker) => {
            const Icon = STICKER_ICONS[sticker.kind];
            const colliding = collisions.get(sticker.id);
            const isSelected = selectedSticker?.id === sticker.id;
            return (
              <div
                key={sticker.id}
                className={cn(
                  "flex items-center gap-2 rounded-md border px-2 py-1.5",
                  isSelected && "border-primary bg-accent/40",
                )}
              >
                <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{sticker.label}</span>
                {sticker.enabled && colliding && !colliding.isSafe ? (
                  <TriangleAlert className="size-4 shrink-0 text-destructive" aria-label="Colliding with platform UI" />
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  variant={isSelected ? "secondary" : "ghost"}
                  onClick={() => updateField("selectedStickerId", sticker.id)}
                >
                  Position
                </Button>
                <Switch
                  checked={sticker.enabled}
                  onCheckedChange={(checked) => updateSticker(sticker.id, { enabled: checked })}
                  aria-label={`Show ${sticker.label} sticker`}
                />
              </div>
            );
          })}
        </div>

        {selectedSticker ? (
          <div className="space-y-2 rounded-md border bg-muted/30 p-3">
            <p className="text-xs font-semibold">
              Editing: <span className="font-normal">{selectedSticker.label}</span>
            </p>
            {selectedSticker.kind === "custom" ? (
              <div className="space-y-1.5">
                <Label htmlFor="custom-sticker-text">Custom sticker text</Label>
                <Input
                  id="custom-sticker-text"
                  value={selectedSticker.label}
                  onChange={(event) =>
                    updateSticker(selectedSticker.id, { label: event.target.value })
                  }
                  placeholder="Tap to shop the look"
                />
              </div>
            ) : null}
            <Slider
              label="Horizontal position (X)"
              valueLabel={`${Math.round(selectedSticker.xPct)}%`}
              min={0}
              max={100 - selectedSticker.widthPct}
              step={1}
              value={selectedSticker.xPct}
              onChange={(event) => updateSticker(selectedSticker.id, { xPct: sliderValue(event) })}
            />
            <Slider
              label="Vertical position (Y)"
              valueLabel={`${Math.round(selectedSticker.yPct)}%`}
              min={0}
              max={100 - selectedSticker.heightPct}
              step={1}
              value={selectedSticker.yPct}
              onChange={(event) => updateSticker(selectedSticker.id, { yPct: sliderValue(event) })}
            />
            <Slider
              label="Width"
              valueLabel={`${selectedSticker.widthPct}%`}
              min={24}
              max={80}
              step={1}
              value={selectedSticker.widthPct}
              onChange={(event) => {
                const widthPct = sliderValue(event);
                updateSticker(selectedSticker.id, {
                  widthPct,
                  xPct: clamp(selectedSticker.xPct, 0, 100 - widthPct),
                });
              }}
            />
            <p className="text-xs text-muted-foreground">
              Tip: drag stickers directly in the preview, or focus one and nudge it with the arrow
              keys.
            </p>
          </div>
        ) : null}

        {warnings.length > 0 ? (
          <div
            role="alert"
            className="space-y-1 rounded-md border border-destructive/40 bg-destructive/10 p-2.5"
          >
            {warnings.map((warning) => (
              <p
                key={warning.stickerId}
                className="flex items-start gap-1.5 text-xs font-medium text-destructive"
              >
                <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {warning.label}: {warning.messages.join(" ")}
                </span>
              </p>
            ))}
          </div>
        ) : anyEnabled ? (
          <p className="flex items-center gap-1.5 text-xs text-emerald-600">
            <BadgeCheck className="size-4 shrink-0" aria-hidden="true" />
            All enabled stickers sit inside the safe zone.
          </p>
        ) : null}
      </section>
    </div>
  );

  const maskOpacity = state.maskOpacity / 100;

  const preview = (
    <div className="flex flex-col items-center gap-2">
      <div
        ref={(node) => {
          previewRef.current = node;
        }}
        className="relative aspect-[9/16] w-[min(92vw,380px)] touch-none select-none overflow-hidden rounded-[28px] bg-neutral-900 shadow-xl ring-1 ring-black/20"
        aria-label="9:16 story preview"
      >
        <div className="absolute inset-0" style={{ background: gradientCss }} aria-hidden="true" />
        {state.backgroundSrc ? (
          <img
            src={state.backgroundSrc}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}

        {state.showSafeZoneMask ? (
          <>
            <div
              className="absolute inset-x-0 top-0 bg-red-500"
              style={{ height: `${spec.topDangerPct}%`, opacity: maskOpacity }}
              aria-hidden="true"
            />
            <div
              className="absolute inset-x-0 bottom-0 bg-red-500"
              style={{ height: `${spec.bottomDangerPct}%`, opacity: maskOpacity }}
              aria-hidden="true"
            />
            <div
              className="absolute bottom-0 left-0 top-0 bg-red-500"
              style={{ width: `${spec.sideMarginPct}%`, opacity: maskOpacity }}
              aria-hidden="true"
            />
            <div
              className="absolute bottom-0 right-0 top-0 bg-red-500"
              style={{ width: `${spec.sideMarginPct}%`, opacity: maskOpacity }}
              aria-hidden="true"
            />
            <div
              className="absolute border-2 border-emerald-400 bg-emerald-400/10"
              style={{
                left: `${spec.sideMarginPct}%`,
                right: `${spec.sideMarginPct}%`,
                top: `${spec.topDangerPct}%`,
                bottom: `${spec.bottomDangerPct}%`,
                opacity: maskOpacity,
              }}
              aria-hidden="true"
            />
            <span
              className="absolute left-1/2 -translate-x-1/2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white"
              style={{ top: `calc(${spec.topDangerPct}% - 20px)` }}
            >
              Top danger · {spec.topPx}px
            </span>
            <span
              className="absolute left-1/2 -translate-x-1/2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white"
              style={{ bottom: `calc(${spec.bottomDangerPct}% + 6px)` }}
            >
              Bottom danger · {spec.bottomPx}px
            </span>
            <span
              className="absolute rounded bg-emerald-600/90 px-1.5 py-0.5 text-[10px] font-medium text-white"
              style={{ left: `calc(${spec.sideMarginPct}% + 6px)`, top: `calc(${spec.topDangerPct}% + 6px)` }}
            >
              Sticker-safe zone
            </span>
          </>
        ) : null}

        {state.showTopChrome && isShorts ? (
          <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/55 to-black/0 px-3 pb-8 pt-3 text-white">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-sm font-bold">
                <span className="flex size-5 items-center justify-center rounded bg-red-600">
                  <Play className="size-3 fill-white text-white" aria-hidden="true" />
                </span>
                Shorts
              </span>
              <span className="flex items-center gap-2.5">
                <MoreVertical className="size-4" aria-hidden="true" />
                {avatarElement}
              </span>
            </div>
          </div>
        ) : state.showTopChrome ? (
          <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/55 to-black/0 px-3 pb-7 pt-2.5 text-white">
            <div className="flex gap-1" aria-hidden="true">
              {Array.from({ length: state.segmentCount }, (_, index) => (
                <span
                  key={index}
                  className={cn(
                    "h-[3px] flex-1 rounded-full",
                    index <= activeSegment ? "bg-white" : "bg-white/35",
                  )}
                />
              ))}
            </div>
            <div className="mt-2 flex items-center gap-2">
              {avatarElement}
              <span className="text-xs font-semibold">{displayUsername}</span>
              <span className="text-xs text-white/70">{state.timestamp}</span>
              <span className="ml-auto flex items-center gap-3">
                <MoreHorizontal className="size-4" aria-hidden="true" />
                <X className="size-4" aria-hidden="true" />
              </span>
            </div>
          </div>
        ) : null}

        {state.showBottomBar && isShorts ? (
          <>
            <div className="absolute bottom-28 right-2 flex flex-col items-center gap-3.5 text-white">
              <span className="flex flex-col items-center gap-0.5">
                <ThumbsUp className="size-5" aria-hidden="true" />
                <span className="text-[9px] font-medium">128K</span>
              </span>
              <span className="flex flex-col items-center gap-0.5">
                <ThumbsDown className="size-5" aria-hidden="true" />
                <span className="text-[9px] font-medium">Dislike</span>
              </span>
              <span className="flex flex-col items-center gap-0.5">
                <MessageCircle className="size-5" aria-hidden="true" />
                <span className="text-[9px] font-medium">1,204</span>
              </span>
              <span className="flex flex-col items-center gap-0.5">
                <Share2 className="size-5" aria-hidden="true" />
                <span className="text-[9px] font-medium">Share</span>
              </span>
            </div>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-black/0 px-3 pb-3 pr-14 pt-10 text-white">
              <div className="flex items-center gap-2">
                {avatarElement}
                <span className="text-xs font-semibold">@{displayUsername}</span>
                <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-black">
                  Subscribe
                </span>
              </div>
              <p className="mt-1.5 text-xs text-white/90">
                Weekend vlog is live — full film on the channel
              </p>
              <div className="mt-2 rounded-full bg-black/35 px-3 py-1.5 text-xs text-white/75 backdrop-blur-sm">
                Add a comment…
              </div>
            </div>
          </>
        ) : state.showBottomBar ? (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-black/0 px-3 pb-3 pt-8">
            <div className="flex items-center gap-3">
              <span className="flex-1 rounded-full border border-white/60 bg-black/25 px-3.5 py-2 text-xs text-white/85 backdrop-blur-sm">
                {state.platform === "Snapchat" ? "Send a chat" : "Send message"}
              </span>
              <Heart className="size-5 text-white" aria-hidden="true" />
              <Send className="size-5 text-white" aria-hidden="true" />
            </div>
          </div>
        ) : null}

        {state.stickers
          .filter((sticker) => sticker.enabled)
          .map((sticker) => {
            const collision = collisions.get(sticker.id);
            const colliding = Boolean(collision && !collision.isSafe);
            const isSelected = selectedSticker?.id === sticker.id;
            return (
              <div
                key={sticker.id}
                role="button"
                tabIndex={0}
                aria-label={`${sticker.label} sticker. Drag to move, or use arrow keys.`}
                className={cn(
                  "absolute cursor-grab touch-none focus-visible:outline-none",
                  draggingId === sticker.id && "cursor-grabbing",
                  STICKER_RADIUS[sticker.kind],
                  colliding && "ring-2 ring-red-500",
                  isSelected && "outline outline-2 outline-dashed outline-sky-400 outline-offset-2",
                )}
                style={{
                  left: `${sticker.xPct}%`,
                  top: `${sticker.yPct}%`,
                  width: `${sticker.widthPct}%`,
                  height: `${sticker.heightPct}%`,
                }}
                onPointerDown={(event) => handleStickerPointerDown(event, sticker)}
                onPointerMove={(event) => handleStickerPointerMove(event, sticker)}
                onPointerUp={(event) => handleStickerPointerEnd(event, sticker)}
                onPointerCancel={(event) => handleStickerPointerEnd(event, sticker)}
                onKeyDown={(event) => handleStickerKeyDown(event, sticker)}
              >
                {renderStickerContent(sticker)}
                {colliding ? (
                  <span
                    className="absolute -right-1.5 -top-1.5 flex size-4 items-center justify-center rounded-full bg-red-500 text-white shadow"
                    aria-hidden="true"
                  >
                    <TriangleAlert className="size-2.5" />
                  </span>
                ) : null}
              </div>
            );
          })}
      </div>
      <p className="text-center text-xs text-muted-foreground">
        {spec.label} · Top {spec.topPx}px · Bottom {spec.bottomPx}px · Side margins{" "}
        {spec.sideMarginPct}%
      </p>
    </div>
  );

  return (
    <PreviewWorkspace
      title="Stories & Shorts Sticker Safe-Zone Previewer"
      description="Check 9:16 story layouts against each platform's sticker safe zone. Drag stickers until the collision warnings clear."
      badge={spec.label}
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="stories-safe-zone.png"
      onShare={buildShareLink}
      onReset={reset}
      onApplyBrand={handleApplyBrand}
      toolbarExtra={
        <Segmented
          label="Platform"
          value={state.platform}
          options={STORY_PLATFORMS.map((platform) => ({ value: platform, label: platform }))}
          onChange={(platform) => updateField("platform", platform)}
        />
      }
    />
  );
}








