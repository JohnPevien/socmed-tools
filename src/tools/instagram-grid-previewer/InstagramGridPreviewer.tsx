import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type ReactNode,
} from "react";
import {
  BadgeCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Layers,
  Link2,
  Moon,
  Pin,
  Play,
  Plus,
  Sun,
  Trash2,
} from "lucide-react";
import { CharCountBar } from "@/components/shared/CharCountBar";
import { ImageDropzone } from "@/components/shared/ImageDropzone";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useBrandProfile } from "@/lib/brand-context";
import { deleteBlob, loadBlob, saveBlob } from "@/lib/storage";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  MAX_PINNED_TILES,
  MAX_TILES,
  countPinnedTiles,
  getGridAspectRatioClass,
  reorderGridTiles,
  sortPinnedFirst,
  tileBlobKey,
  type GridAspectMode,
  type GridTile,
  type StoryHighlight,
  type TileBadge,
} from "./helpers";

type ThemeMode = "light" | "dark";

type InstagramGridState = {
  theme: ThemeMode;
  gridAspect: GridAspectMode;
  showBadges: boolean;
  username: string;
  verified: boolean;
  showStoryRing: boolean;
  avatarSrc: string;
  postsCount: string;
  followersCount: string;
  followingCount: string;
  displayName: string;
  categoryLabel: string;
  bio: string;
  linkText: string;
  isFollowing: boolean;
  highlights: StoryHighlight[];
  tiles: GridTile[];
  selectedTileId: string;
};

const BIO_MAX = 150;

const TILE_GRADIENTS = [
  "from-amber-300 via-orange-400 to-pink-500",
  "from-violet-500 via-purple-500 to-blue-500",
  "from-emerald-400 via-teal-500 to-cyan-600",
  "from-rose-400 via-pink-500 to-fuchsia-600",
  "from-sky-400 via-cyan-500 to-teal-500",
  "from-yellow-300 via-amber-400 to-orange-500",
  "from-indigo-500 via-violet-500 to-purple-600",
  "from-fuchsia-400 via-pink-500 to-rose-500",
  "from-lime-400 via-emerald-500 to-teal-600",
];

const HIGHLIGHT_COLORS = [
  "#0095f6",
  "#833ab4",
  "#fd1d1d",
  "#fcb045",
  "#58c472",
  "#ec4899",
  "#f59e0b",
  "#111827",
];

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function sampleTiles(): GridTile[] {
  const samples: Array<Pick<GridTile, "id" | "badge" | "label" | "emoji" | "caption">> = [
    { id: "sample-1", badge: "pinned", label: "Start here", emoji: "👋", caption: "Pinned intro post" },
    { id: "sample-2", badge: "reel", label: "Behind the scenes", emoji: "🎬", caption: "Studio reel" },
    { id: "sample-3", badge: "carousel", label: "5 tips carousel", emoji: "💡", caption: "Tips carousel" },
    { id: "sample-4", badge: "none", label: "Studio flat lay", emoji: "✨", caption: "New collection drop" },
    { id: "sample-5", badge: "none", label: "On location", emoji: "✈️", caption: "Travel series" },
    { id: "sample-6", badge: "none", label: "Details", emoji: "☕", caption: "Morning ritual" },
    { id: "sample-7", badge: "reel", label: "Process reel", emoji: "🎥", caption: "Making-of reel" },
    { id: "sample-8", badge: "none", label: "Portrait", emoji: "🌸", caption: "Spring portraits" },
    { id: "sample-9", badge: "carousel", label: "City guide", emoji: "🗺️", caption: "Weekend guide" },
  ];
  return samples.map((sample, index) => ({
    id: sample.id,
    src: "",
    hasBlob: false,
    badge: sample.badge,
    focalY: 50,
    caption: sample.caption,
    gradient: TILE_GRADIENTS[index % TILE_GRADIENTS.length] ?? TILE_GRADIENTS[0],
    label: sample.label,
    emoji: sample.emoji,
  }));
}

const DEFAULT_STATE: InstagramGridState = {
  theme: "light",
  gridAspect: "3:4",
  showBadges: true,
  username: "your.account",
  verified: true,
  showStoryRing: true,
  avatarSrc: "",
  postsCount: "128",
  followersCount: "12.4K",
  followingCount: "342",
  displayName: "Your Name Studio",
  categoryLabel: "Creator · Design Studio",
  bio: "Making things worth stopping for.\nNew posts Tue · Thu · Sat\nDMs open for collabs",
  linkText: "yourstudio.example/work",
  isFollowing: false,
  highlights: [
    { id: "highlight-new", title: "New", emoji: "✨", color: "#0095f6", coverSrc: "" },
    { id: "highlight-travel", title: "Travel", emoji: "✈️", color: "#58c472", coverSrc: "" },
    { id: "highlight-food", title: "Food", emoji: "🍜", color: "#fd1d1d", coverSrc: "" },
    { id: "highlight-work", title: "Work", emoji: "🎨", color: "#833ab4", coverSrc: "" },
    { id: "highlight-nyc", title: "NYC", emoji: "🌆", color: "#fcb045", coverSrc: "" },
  ],
  tiles: sampleTiles(),
  selectedTileId: "sample-1",
};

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
      className="inline-flex items-center rounded-md border bg-muted p-0.5"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors",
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

function TileBadgeIcon({ badge }: { badge: TileBadge }) {
  if (badge === "pinned") {
    return <Pin aria-hidden="true" className="size-4 fill-white text-white drop-shadow" />;
  }
  if (badge === "reel") {
    return <Play aria-hidden="true" className="size-4 fill-white text-white drop-shadow" />;
  }
  if (badge === "carousel") {
    return <Layers aria-hidden="true" className="size-4 text-white drop-shadow" />;
  }
  return null;
}

export default function InstagramGridPreviewer() {
  const { state, setState, updateField, reset, buildShareLink } = useToolState(
    "instagram-grid-previewer",
    DEFAULT_STATE,
  );
  const { profile } = useBrandProfile();
  const previewRef = useRef<HTMLElement | null>(null);
  const multiInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const blobUrlsRef = useRef<Record<string, string>>({});
  const [blobUrls, setBlobUrls] = useState<Record<string, string>>({});
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<number | null>(null);
  const [fileDragOver, setFileDragOver] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedHighlightId, setSelectedHighlightId] = useState<string | null>(null);

  const tiles = state.tiles;
  const selectedIndex = Math.max(
    0,
    tiles.findIndex((tile) => tile.id === state.selectedTileId),
  );
  const selectedTile: GridTile | undefined = tiles[selectedIndex];
  const pinnedCount = countPinnedTiles(tiles);
  const atPinCap = pinnedCount >= MAX_PINNED_TILES;
  const selectedHighlightIndex = Math.max(
    0,
    state.highlights.findIndex((highlight) => highlight.id === selectedHighlightId),
  );
  const selectedHighlight: StoryHighlight | undefined =
    state.highlights[selectedHighlightIndex];

  const registerBlobUrl = (tileId: string, url: string) => {
    blobUrlsRef.current = { ...blobUrlsRef.current, [tileId]: url };
    setBlobUrls((prev) => ({ ...prev, [tileId]: url }));
  };

  const revokeBlobUrl = (tileId: string) => {
    const url = blobUrlsRef.current[tileId];
    if (url) URL.revokeObjectURL(url);
    const next = { ...blobUrlsRef.current };
    delete next[tileId];
    blobUrlsRef.current = next;
    setBlobUrls((prev) => {
      const copy = { ...prev };
      delete copy[tileId];
      return copy;
    });
  };

  // Resolve IndexedDB photos (saved on a previous visit) into object URLs.
  useEffect(() => {
    let cancelled = false;
    const targets = tiles.filter(
      (tile) => tile.hasBlob && !tile.src && !blobUrlsRef.current[tile.id],
    );
    if (targets.length === 0) return;
    void (async () => {
      for (const tile of targets) {
        const blob = await loadBlob(tileBlobKey(tile.id));
        if (!blob) continue;
        const url = URL.createObjectURL(blob);
        if (cancelled) {
          URL.revokeObjectURL(url);
          continue;
        }
        blobUrlsRef.current = { ...blobUrlsRef.current, [tile.id]: url };
        setBlobUrls((prev) => (prev[tile.id] ? prev : { ...prev, [tile.id]: url }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tiles]);

  // Revoke every object URL this session created on unmount.
  useEffect(() => {
    return () => {
      for (const url of Object.values(blobUrlsRef.current)) {
        URL.revokeObjectURL(url);
      }
      blobUrlsRef.current = {};
    };
  }, []);

  const updateTile = (tileId: string, patch: Partial<GridTile>) => {
    setState((prev) => ({
      ...prev,
      tiles: prev.tiles.map((tile) => (tile.id === tileId ? { ...tile, ...patch } : tile)),
    }));
  };

  const addFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((file) => file.type.startsWith("image/"));
    if (files.length === 0) return;
    const room = MAX_TILES - tiles.length;
    if (room <= 0) {
      setNotice(`Grid is full at ${MAX_TILES} posts. Delete a tile to add another photo.`);
      return;
    }
    const picked = files.slice(0, room);
    const additions: GridTile[] = [];
    for (const [offset, file] of picked.entries()) {
      const id = createId("tile");
      await saveBlob(tileBlobKey(id), file);
      registerBlobUrl(id, URL.createObjectURL(file));
      additions.push({
        id,
        src: "",
        hasBlob: true,
        badge: "none",
        focalY: 50,
        caption: "",
        gradient:
          TILE_GRADIENTS[(tiles.length + offset) % TILE_GRADIENTS.length] ??
          (TILE_GRADIENTS[0] as string),
        label: "",
        emoji: "",
      });
    }
    if (additions.length === 0) return;
    setNotice(null);
    setState((prev) => ({
      ...prev,
      tiles: [...prev.tiles, ...additions].slice(0, MAX_TILES),
      selectedTileId: additions[0]?.id ?? prev.selectedTileId,
    }));
  };

  const handleMultipleFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    event.target.value = "";
    if (files) void addFiles(files);
  };

  const handleReplaceFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !selectedTile) return;
    void (async () => {
      await saveBlob(tileBlobKey(selectedTile.id), file);
      revokeBlobUrl(selectedTile.id);
      registerBlobUrl(selectedTile.id, URL.createObjectURL(file));
      updateTile(selectedTile.id, { hasBlob: true, src: "" });
    })();
  };

  const clearSelectedImage = () => {
    if (!selectedTile) return;
    revokeBlobUrl(selectedTile.id);
    void deleteBlob(tileBlobKey(selectedTile.id));
    updateTile(selectedTile.id, {
      hasBlob: false,
      src: "",
      gradient: "from-neutral-400 to-neutral-500",
      label: "",
      emoji: "",
    });
  };

  const addBlankTile = () => {
    if (tiles.length >= MAX_TILES) {
      setNotice(`Grid is full at ${MAX_TILES} posts. Delete a tile to add another.`);
      return;
    }
    const tile: GridTile = {
      id: createId("tile"),
      src: "",
      hasBlob: false,
      badge: "none",
      focalY: 50,
      caption: "",
      gradient: "from-neutral-400 to-neutral-500",
      label: "",
      emoji: "",
    };
    setNotice(null);
    setState((prev) => ({
      ...prev,
      tiles: [...prev.tiles, tile].slice(0, MAX_TILES),
      selectedTileId: tile.id,
    }));
  };

  const deleteSelectedTile = () => {
    if (!selectedTile) return;
    const removedId = selectedTile.id;
    revokeBlobUrl(removedId);
    void deleteBlob(tileBlobKey(removedId));
    setState((prev) => {
      const next = prev.tiles.filter((tile) => tile.id !== removedId);
      return {
        ...prev,
        tiles: next,
        selectedTileId: next[selectedIndex]?.id ?? next[next.length - 1]?.id ?? "",
      };
    });
  };

  const moveSelected = (direction: -1 | 1) => {
    if (!selectedTile) return;
    const target = selectedIndex + direction;
    if (target < 0 || target >= tiles.length) return;
    setState((prev) => ({
      ...prev,
      tiles: reorderGridTiles(prev.tiles, selectedIndex, target),
    }));
  };

  const setTileBadge = (tileId: string, badge: TileBadge) => {
    const tile = tiles.find((entry) => entry.id === tileId);
    if (!tile) return;
    if (badge === "pinned" && tile.badge !== "pinned" && atPinCap) {
      setNotice(
        `Instagram allows at most ${MAX_PINNED_TILES} pinned posts. Unpin one before pinning another.`,
      );
      return;
    }
    setNotice(null);
    setState((prev) => {
      const updated = prev.tiles.map((entry) =>
        entry.id === tileId ? { ...entry, badge } : entry,
      );
      return { ...prev, tiles: badge === "pinned" ? sortPinnedFirst(updated) : updated };
    });
  };

  const togglePinSelected = () => {
    if (!selectedTile) return;
    setTileBadge(selectedTile.id, selectedTile.badge === "pinned" ? "none" : "pinned");
  };

  const restoreSampleTiles = () => {
    for (const tile of tiles) {
      if (tile.hasBlob) {
        revokeBlobUrl(tile.id);
        void deleteBlob(tileBlobKey(tile.id));
      }
    }
    setNotice(null);
    setState((prev) => ({ ...prev, tiles: sampleTiles(), selectedTileId: "sample-1" }));
  };

  const handleReset = () => {
    for (const tile of tiles) {
      if (tile.hasBlob) {
        revokeBlobUrl(tile.id);
        void deleteBlob(tileBlobKey(tile.id));
      }
    }
    setNotice(null);
    reset();
  };

  const applyBrand = () => {
    setState((prev) => ({
      ...prev,
      username: profile.handle.replace(/^@/, "") || prev.username,
      displayName: profile.displayName || prev.displayName,
      categoryLabel: profile.headline || prev.categoryLabel,
      bio: profile.bio ? profile.bio.slice(0, BIO_MAX) : prev.bio,
      linkText: profile.website || prev.linkText,
      verified: profile.handle || profile.displayName ? profile.verified : prev.verified,
      avatarSrc: profile.avatarDataUrl || prev.avatarSrc,
    }));
  };

  const addHighlight = () => {
    const highlight: StoryHighlight = {
      id: createId("highlight"),
      title: "New",
      emoji: "✨",
      color: "#0095f6",
      coverSrc: "",
    };
    setSelectedHighlightId(highlight.id);
    setState((prev) => ({ ...prev, highlights: [...prev.highlights, highlight] }));
  };

  const updateHighlight = (highlightId: string, patch: Partial<StoryHighlight>) => {
    setState((prev) => ({
      ...prev,
      highlights: prev.highlights.map((highlight) =>
        highlight.id === highlightId ? { ...highlight, ...patch } : highlight,
      ),
    }));
  };

  const removeHighlight = (highlightId: string) => {
    setState((prev) => ({
      ...prev,
      highlights: prev.highlights.filter((highlight) => highlight.id !== highlightId),
    }));
  };

  const isDark = state.theme === "dark";
  const displayUsername = state.username.trim() || "username";
  const mutedClass = isDark ? "text-neutral-400" : "text-neutral-500";
  const selectedHasImage = Boolean(
    selectedTile && (selectedTile.src || selectedTile.hasBlob),
  );

  const handleTileDragStart = (event: DragEvent<HTMLDivElement>, index: number) => {
    setDragFrom(index);
    setDropTarget(index);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", tiles[index]?.id ?? "");
  };

  const handleTileDragOver = (event: DragEvent<HTMLDivElement>, index: number) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (dragFrom !== null) setDropTarget(index);
  };

  const handleTileDrop = (event: DragEvent<HTMLDivElement>, index: number) => {
    event.preventDefault();
    event.stopPropagation();
    setFileDragOver(false);
    if (event.dataTransfer.files.length > 0) {
      void addFiles(event.dataTransfer.files);
      setDragFrom(null);
      setDropTarget(null);
      return;
    }
    const from = dragFrom;
    setDragFrom(null);
    setDropTarget(null);
    if (from === null || from === index) return;
    setState((prev) => ({
      ...prev,
      tiles: reorderGridTiles(prev.tiles, from, index),
      selectedTileId: prev.tiles[from]?.id ?? prev.selectedTileId,
    }));
  };

  const handleGridDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (Array.from(event.dataTransfer.types).includes("Files")) {
      event.preventDefault();
      setFileDragOver(true);
    }
  };

  const handleGridDrop = (event: DragEvent<HTMLDivElement>) => {
    if (event.dataTransfer.files.length > 0) {
      event.preventDefault();
      setFileDragOver(false);
      void addFiles(event.dataTransfer.files);
    }
  };

  const avatarNode = state.avatarSrc ? (
    <img src={state.avatarSrc} alt="" className="size-full rounded-full object-cover" />
  ) : (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-full items-center justify-center rounded-full text-2xl font-semibold",
        isDark ? "bg-neutral-700 text-white" : "bg-neutral-200 text-neutral-700",
      )}
    >
      {displayUsername.charAt(0).toUpperCase() || "?"}
    </span>
  );

  const toolbarExtra = (
    <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
      <div className="flex flex-col gap-1">
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Grid crop
        </span>
        <Segmented<GridAspectMode>
          label="Grid thumbnail crop"
          value={state.gridAspect}
          onChange={(mode) => updateField("gridAspect", mode)}
          options={[
            { value: "3:4", label: "3:4 Tall" },
            { value: "4:5", label: "4:5 Portrait" },
            { value: "1:1", label: "1:1 Square" },
          ]}
        />
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Theme
        </span>
        <Segmented<ThemeMode>
          label="Preview theme"
          value={state.theme}
          onChange={(theme) => updateField("theme", theme)}
          options={[
            {
              value: "light",
              label: (
                <>
                  <Sun aria-hidden="true" className="size-3.5" /> Light
                </>
              ),
            },
            {
              value: "dark",
              label: (
                <>
                  <Moon aria-hidden="true" className="size-3.5" /> Dark
                </>
              ),
            },
          ]}
        />
      </div>
      <div className="flex items-center gap-2 pb-1">
        <Switch
          checked={state.showBadges}
          onCheckedChange={(checked) => updateField("showBadges", checked)}
          aria-label="Show overlay badges"
        />
        <span className="text-sm text-muted-foreground">Overlay badges</span>
      </div>
      <span className="pb-1 text-xs text-muted-foreground">
        {tiles.length} / {MAX_TILES} posts · {pinnedCount} / {MAX_PINNED_TILES} pinned
      </span>
    </div>
  );

  const preview = (
    <div
      ref={(node) => {
        previewRef.current = node;
      }}
      className={cn(
        "w-full max-w-[470px] overflow-hidden border shadow-sm",
        isDark
          ? "border-neutral-800 bg-black text-white"
          : "border-neutral-200 bg-white text-black",
      )}
    >
      <div className="px-4 pt-4">
        <div className="flex items-center gap-5 sm:gap-7">
          <span
            className={cn(
              "inline-block shrink-0 rounded-full",
              state.showStoryRing
                ? "bg-[linear-gradient(45deg,#feda75,#fa7e1e,#d62976,#962fbf,#4f5bd5)] p-[3px]"
                : "p-0",
            )}
          >
            <span className={cn("block rounded-full p-[2px]", isDark ? "bg-black" : "bg-white")}>
              <span className="block size-20 sm:size-[88px]">{avatarNode}</span>
            </span>
          </span>
          <div className="grid flex-1 grid-cols-3 text-center">
            {[
              { value: state.postsCount, label: "Posts" },
              { value: state.followersCount, label: "Followers" },
              { value: state.followingCount, label: "Following" },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-[17px] font-semibold leading-tight">
                  {stat.value.trim() || "0"}
                </p>
                <p className="text-sm">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-3.5">
          <div className="flex items-center gap-1">
            <span className="text-[15px] font-semibold">{displayUsername}</span>
            {state.verified ? (
              <BadgeCheck
                aria-label="Verified account"
                className={cn(
                  "size-[18px] shrink-0 fill-[#0095f6]",
                  isDark ? "text-black" : "text-white",
                )}
              />
            ) : null}
          </div>
          {state.displayName.trim() !== "" ? (
            <p className="text-sm font-medium">{state.displayName.trim()}</p>
          ) : null}
          {state.categoryLabel.trim() !== "" ? (
            <p className={cn("text-sm", mutedClass)}>{state.categoryLabel.trim()}</p>
          ) : null}
          {state.bio.trim() !== "" ? (
            <p className="whitespace-pre-wrap break-words text-sm">{state.bio}</p>
          ) : null}
          {state.linkText.trim() !== "" ? (
            <p
              className={cn(
                "flex items-center gap-1 break-all text-sm font-medium",
                isDark ? "text-[#e0f1ff]" : "text-[#00376b]",
              )}
            >
              <Link2 aria-hidden="true" className="size-3.5 shrink-0" />
              {state.linkText.trim()}
            </p>
          ) : null}
        </div>

        <div className="mt-3 flex gap-2">
          <button
            type="button"
            aria-pressed={state.isFollowing}
            onClick={() => updateField("isFollowing", !state.isFollowing)}
            className={cn(
              "h-8 flex-1 rounded-lg text-sm font-semibold transition-colors",
              state.isFollowing
                ? isDark
                  ? "bg-neutral-700 text-white"
                  : "bg-neutral-200 text-black"
                : "bg-[#0095f6] text-white hover:bg-[#1877f2]",
            )}
          >
            {state.isFollowing ? "Following" : "Follow"}
          </button>
          <button
            type="button"
            className={cn(
              "h-8 flex-1 rounded-lg text-sm font-semibold transition-colors",
              isDark
                ? "bg-neutral-700 text-white hover:bg-neutral-600"
                : "bg-neutral-200 text-black hover:bg-neutral-300",
            )}
          >
            Message
          </button>
          <button
            type="button"
            aria-label="More options"
            className={cn(
              "inline-flex h-8 items-center justify-center rounded-lg px-2 transition-colors",
              isDark
                ? "bg-neutral-700 text-white hover:bg-neutral-600"
                : "bg-neutral-200 text-black hover:bg-neutral-300",
            )}
          >
            <ChevronDown aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>

      <div className="px-4 pt-4">
        <div
          className="flex gap-4 overflow-x-auto pb-1"
          role="group"
          aria-label="Story highlights"
        >
          {state.highlights.map((highlight) => (
            <div
              key={highlight.id}
              className="flex w-[72px] shrink-0 flex-col items-center gap-1"
            >
              <span
                className={cn(
                  "inline-block rounded-full p-[3px]",
                  isDark ? "ring-1 ring-neutral-700" : "ring-1 ring-neutral-300",
                )}
              >
                <span
                  className="flex size-[58px] items-center justify-center overflow-hidden rounded-full text-2xl"
                  style={highlight.coverSrc ? undefined : { backgroundColor: highlight.color }}
                >
                  {highlight.coverSrc ? (
                    <img src={highlight.coverSrc} alt="" className="size-full object-cover" />
                  ) : (
                    <span aria-hidden="true">{highlight.emoji || "✨"}</span>
                  )}
                </span>
              </span>
              <span className="w-full truncate text-center text-xs">
                {highlight.title.trim() || "Highlight"}
              </span>
            </div>
          ))}
          <button
            type="button"
            onClick={addHighlight}
            aria-label="Add highlight"
            className="flex w-[72px] shrink-0 flex-col items-center gap-1"
          >
            <span
              className={cn(
                "flex size-16 items-center justify-center rounded-full",
                isDark ? "bg-neutral-800 text-white" : "bg-neutral-200 text-black",
              )}
            >
              <Plus aria-hidden="true" className="size-6" />
            </span>
            <span className="text-xs">New</span>
          </button>
        </div>
      </div>

      <div className="relative mt-3">
        <div
          className="grid grid-cols-3 gap-[3px]"
          role="group"
          aria-label="Profile grid"
          onDragOver={handleGridDragOver}
          onDragLeave={() => setFileDragOver(false)}
          onDrop={handleGridDrop}
        >
          {tiles.map((tile, index) => {
            const src = blobUrls[tile.id] ?? (tile.src || undefined);
            const isSelected = tile.id === selectedTile?.id;
            const isDropTarget =
              dropTarget === index && dragFrom !== null && dragFrom !== index;
            return (
              <div
                key={tile.id}
                draggable
                role="button"
                tabIndex={0}
                aria-label={`Post ${index + 1}${tile.caption ? `: ${tile.caption}` : ""}. Activate to select, drag to reorder.`}
                title={tile.caption || undefined}
                onClick={() => updateField("selectedTileId", tile.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    updateField("selectedTileId", tile.id);
                  }
                }}
                onDragStart={(event) => handleTileDragStart(event, index)}
                onDragEnd={() => {
                  setDragFrom(null);
                  setDropTarget(null);
                  setFileDragOver(false);
                }}
                onDragOver={(event) => handleTileDragOver(event, index)}
                onDrop={(event) => handleTileDrop(event, index)}
                className={cn(
                  "group relative cursor-grab overflow-hidden active:cursor-grabbing",
                  getGridAspectRatioClass(state.gridAspect),
                  dragFrom === index && "opacity-40",
                )}
              >
                {src ? (
                  <img
                    src={src}
                    alt=""
                    draggable={false}
                    className="absolute inset-0 h-full w-full object-cover"
                    style={{ objectPosition: `50% ${tile.focalY}%` }}
                  />
                ) : (
                  <div
                    className={cn(
                      "absolute inset-0 flex flex-col items-center justify-center gap-1 bg-gradient-to-br text-white",
                      tile.gradient,
                    )}
                  >
                    {tile.emoji ? (
                      <span aria-hidden="true" className="text-2xl">
                        {tile.emoji}
                      </span>
                    ) : (
                      <ImagePlus aria-hidden="true" className="size-6 text-white/80" />
                    )}
                    {tile.label ? (
                      <span className="px-2 text-center text-[11px] font-medium leading-tight">
                        {tile.label}
                      </span>
                    ) : null}
                  </div>
                )}
                {state.showBadges && tile.badge !== "none" ? (
                  <span className="absolute right-1.5 top-1.5">
                    <TileBadgeIcon badge={tile.badge} />
                    <span className="sr-only">{tile.badge}</span>
                  </span>
                ) : null}
                {isSelected ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 ring-2 ring-inset ring-[#0095f6]"
                  />
                ) : null}
                {isDropTarget ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 ring-2 ring-inset ring-white"
                  />
                ) : null}
              </div>
            );
          })}
          {tiles.length < MAX_TILES ? (
            <button
              type="button"
              onClick={() => multiInputRef.current?.click()}
              aria-label="Add photos to grid"
              className={cn(
                "flex flex-col items-center justify-center gap-1 border border-dashed text-xs font-medium transition-colors",
                getGridAspectRatioClass(state.gridAspect),
                isDark
                  ? "border-neutral-700 text-neutral-400 hover:bg-neutral-900"
                  : "border-neutral-300 text-neutral-500 hover:bg-neutral-50",
              )}
            >
              <Plus aria-hidden="true" className="size-6" />
              Add photos
            </button>
          ) : null}
        </div>
        {fileDragOver ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/60 text-sm font-semibold text-white"
          >
            Drop photos to add to grid
          </div>
        ) : null}
      </div>
    </div>
  );

  const controls = (
    <>
      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Profile header</h2>
        <div className="space-y-1.5">
          <Label htmlFor="ig-grid-username">Username</Label>
          <Input
            id="ig-grid-username"
            value={state.username}
            onChange={(event) => updateField("username", event.target.value)}
            placeholder="your.account"
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="space-y-1.5">
            <Label htmlFor="ig-grid-posts">Posts</Label>
            <Input
              id="ig-grid-posts"
              value={state.postsCount}
              onChange={(event) => updateField("postsCount", event.target.value)}
              placeholder="128"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ig-grid-followers">Followers</Label>
            <Input
              id="ig-grid-followers"
              value={state.followersCount}
              onChange={(event) => updateField("followersCount", event.target.value)}
              placeholder="12.4K"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ig-grid-following">Following</Label>
            <Input
              id="ig-grid-following"
              value={state.followingCount}
              onChange={(event) => updateField("followingCount", event.target.value)}
              placeholder="342"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ig-grid-display-name">Display name</Label>
          <Input
            id="ig-grid-display-name"
            value={state.displayName}
            onChange={(event) => updateField("displayName", event.target.value)}
            placeholder="Your Name Studio"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ig-grid-category">Category label</Label>
          <Input
            id="ig-grid-category"
            value={state.categoryLabel}
            onChange={(event) => updateField("categoryLabel", event.target.value)}
            placeholder="Creator · Design Studio"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ig-grid-bio">Bio</Label>
          <Textarea
            id="ig-grid-bio"
            rows={3}
            value={state.bio}
            onChange={(event) => updateField("bio", event.target.value)}
            placeholder={"Line one\nLine two"}
          />
          <CharCountBar label="Bio length" current={state.bio.length} max={BIO_MAX} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ig-grid-link">Link in bio</Label>
          <Input
            id="ig-grid-link"
            value={state.linkText}
            onChange={(event) => updateField("linkText", event.target.value)}
            placeholder="yourstudio.example/work"
          />
        </div>
        <SwitchRow
          label="Verified badge"
          checked={state.verified}
          onCheckedChange={(checked) => updateField("verified", checked)}
        />
        <SwitchRow
          label="Story ring on avatar"
          checked={state.showStoryRing}
          onCheckedChange={(checked) => updateField("showStoryRing", checked)}
        />
        <div className="space-y-1.5">
          <Label>Profile photo</Label>
          <ImageDropzone
            compact
            label="Add profile photo"
            value={state.avatarSrc || null}
            onChange={(dataUrl) => updateField("avatarSrc", dataUrl ?? "")}
          />
          <p className="text-xs text-muted-foreground">
            Leave empty for an initial avatar, or use Apply Brand in the toolbar.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Story highlights</h2>
          <Button variant="outline" size="sm" onClick={addHighlight}>
            <Plus aria-hidden="true" />
            Add highlight
          </Button>
        </div>
        {state.highlights.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No highlights yet. Add one to show cover bubbles above the grid.
          </p>
        ) : (
          <>
            <ul className="space-y-2">
              {state.highlights.map((highlight) => (
                <li key={highlight.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedHighlightId(highlight.id)}
                    aria-current={
                      highlight.id === selectedHighlight?.id ? "true" : undefined
                    }
                    className={cn(
                      "flex w-full items-center gap-2 rounded-md border p-2 text-left",
                      highlight.id === selectedHighlight?.id
                        ? "border-primary bg-accent/40"
                        : "border-input hover:bg-accent/30",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full text-base"
                      style={
                        highlight.coverSrc
                          ? undefined
                          : { backgroundColor: highlight.color }
                      }
                    >
                      {highlight.coverSrc ? (
                        <img src={highlight.coverSrc} alt="" className="size-full object-cover" />
                      ) : (
                        <span>{highlight.emoji || "✨"}</span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {highlight.title.trim() || "Highlight"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {selectedHighlight ? (
              <div className="space-y-3 rounded-md border border-input p-3">
                <div className="space-y-1.5">
                  <Label htmlFor="ig-grid-highlight-title">Highlight title</Label>
                  <Input
                    id="ig-grid-highlight-title"
                    value={selectedHighlight.title}
                    onChange={(event) =>
                      updateHighlight(selectedHighlight.id, { title: event.target.value })
                    }
                    placeholder="Travel"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ig-grid-highlight-emoji">Cover emoji</Label>
                  <Input
                    id="ig-grid-highlight-emoji"
                    value={selectedHighlight.emoji}
                    onChange={(event) =>
                      updateHighlight(selectedHighlight.id, { emoji: event.target.value })
                    }
                    placeholder="✈️"
                  />
                  <p className="text-xs text-muted-foreground">
                    Shown on the cover when no cover photo is uploaded.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label>Cover color</Label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {HIGHLIGHT_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        aria-label={`Highlight color ${color}`}
                        aria-pressed={selectedHighlight.color === color}
                        onClick={() =>
                          updateHighlight(selectedHighlight.id, { color })
                        }
                        className={cn(
                          "size-8 rounded-full border transition-transform hover:scale-105",
                          selectedHighlight.color === color &&
                            "ring-2 ring-ring ring-offset-2 ring-offset-background",
                        )}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                    <input
                      type="color"
                      aria-label="Custom highlight color"
                      value={selectedHighlight.color}
                      onChange={(event) =>
                        updateHighlight(selectedHighlight.id, { color: event.target.value })
                      }
                      className="size-8 cursor-pointer rounded-full border border-input bg-background p-0.5"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Highlight cover photo</Label>
                  <ImageDropzone
                    compact
                    label="Add cover photo"
                    value={selectedHighlight.coverSrc || null}
                    onChange={(dataUrl) =>
                      updateHighlight(selectedHighlight.id, { coverSrc: dataUrl ?? "" })
                    }
                  />
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => removeHighlight(selectedHighlight.id)}
                >
                  <Trash2 aria-hidden="true" />
                  Remove highlight
                </Button>
              </div>
            ) : null}
          </>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Grid posts</h2>
          <span className="text-xs text-muted-foreground">
            {tiles.length} / {MAX_TILES} posts
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={multiInputRef}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            aria-hidden="true"
            tabIndex={-1}
            onChange={handleMultipleFiles}
          />
          <input
            ref={replaceInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            aria-hidden="true"
            tabIndex={-1}
            onChange={handleReplaceFile}
          />
          <Button
            variant="outline"
            size="sm"
            disabled={tiles.length >= MAX_TILES}
            onClick={() => multiInputRef.current?.click()}
          >
            <ImagePlus aria-hidden="true" />
            Upload photos
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={tiles.length >= MAX_TILES}
            onClick={addBlankTile}
          >
            <Plus aria-hidden="true" />
            Add blank tile
          </Button>
          <Button variant="ghost" size="sm" onClick={restoreSampleTiles}>
            Restore samples
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Drag tiles in the preview to reorder, drop photo files straight onto the grid, or
          select a post below and use Move Left / Move Right.
        </p>
        {notice ? (
          <p role="alert" className="text-xs font-medium text-amber-600">
            {notice}
          </p>
        ) : null}
        {tiles.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            The grid is empty. Upload photos or add a blank tile to start planning.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-6 gap-1.5" role="group" aria-label="Select a post">
              {tiles.map((tile, index) => {
                const src = blobUrls[tile.id] ?? (tile.src || undefined);
                const isSelected = tile.id === selectedTile?.id;
                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => updateField("selectedTileId", tile.id)}
                    aria-label={`Select post ${index + 1}`}
                    aria-current={isSelected ? "true" : undefined}
                    className={cn(
                      "relative aspect-square overflow-hidden rounded",
                      isSelected
                        ? "ring-2 ring-ring ring-offset-1 ring-offset-background"
                        : "hover:opacity-80",
                    )}
                  >
                    {src ? (
                      <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" />
                    ) : (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute inset-0 flex items-center justify-center bg-gradient-to-br text-white",
                          tile.gradient,
                        )}
                      >
                        {tile.emoji ? (
                          <span className="text-sm">{tile.emoji}</span>
                        ) : (
                          <ImagePlus className="size-4 text-white/80" />
                        )}
                      </span>
                    )}
                    {tile.badge !== "none" ? (
                      <span className="absolute right-0.5 top-0.5">
                        <TileBadgeIcon badge={tile.badge} />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {selectedTile ? (
              <div className="space-y-3 rounded-md border border-input p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">Post {selectedIndex + 1}</p>
                  <span className="text-xs capitalize text-muted-foreground">
                    {selectedTile.badge === "none" ? "No badge" : selectedTile.badge}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => replaceInputRef.current?.click()}
                  >
                    <ImagePlus aria-hidden="true" />
                    Replace photo
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!selectedHasImage}
                    onClick={clearSelectedImage}
                  >
                    Clear image
                  </Button>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ig-grid-tile-badge">Badge</Label>
                  <Select
                    id="ig-grid-tile-badge"
                    value={selectedTile.badge}
                    onChange={(event) =>
                      setTileBadge(selectedTile.id, event.target.value as TileBadge)
                    }
                  >
                    <option value="none">None</option>
                    <option value="pinned">Pinned (max {MAX_PINNED_TILES})</option>
                    <option value="reel">Reel</option>
                    <option value="carousel">Carousel</option>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    {pinnedCount} / {MAX_PINNED_TILES} pinned. Pinning moves the post to the
                    top of the grid, like Instagram.
                  </p>
                </div>
                <div className="space-y-1">
                  <Slider
                    label={`Post ${selectedIndex + 1} focal point (vertical crop)`}
                    valueLabel={`${selectedTile.focalY}%`}
                    min={0}
                    max={100}
                    step={1}
                    value={selectedTile.focalY}
                    disabled={!selectedHasImage}
                    onChange={(event) =>
                      updateTile(selectedTile.id, {
                        focalY: Number(event.target.value),
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ig-grid-tile-caption">Caption note</Label>
                  <Input
                    id="ig-grid-tile-caption"
                    value={selectedTile.caption}
                    onChange={(event) =>
                      updateTile(selectedTile.id, { caption: event.target.value })
                    }
                    placeholder="Friday launch teaser…"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={selectedIndex === 0}
                    onClick={() => moveSelected(-1)}
                    aria-label={`Move post ${selectedIndex + 1} left`}
                  >
                    <ChevronLeft aria-hidden="true" />
                    Move left
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={selectedIndex >= tiles.length - 1}
                    onClick={() => moveSelected(1)}
                    aria-label={`Move post ${selectedIndex + 1} right`}
                  >
                    Move right
                    <ChevronRight aria-hidden="true" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-pressed={selectedTile.badge === "pinned"}
                    disabled={
                      selectedTile.badge !== "pinned" && atPinCap
                    }
                    onClick={togglePinSelected}
                  >
                    <Pin aria-hidden="true" />
                    {selectedTile.badge === "pinned" ? "Unpin" : "Pin"}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={deleteSelectedTile}
                    aria-label={`Delete post ${selectedIndex + 1}`}
                  >
                    <Trash2 aria-hidden="true" />
                    Delete
                  </Button>
                </div>
              </div>
            ) : null}
          </>
        )}
        <p className="text-xs text-muted-foreground">
          Uploaded photos are stored in this browser (IndexedDB) and survive reloads. Large
          photos are left out of share links.
        </p>
      </section>
    </>
  );

  return (
    <PreviewWorkspace
      title="Instagram Profile Grid Previewer"
      description="Plan your profile grid — preview the new tall 3:4 crop against 4:5 and classic square, arrange highlights and pinned posts, then export the layout."
      badge="Instagram"
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="instagram-grid-preview.png"
      onShare={buildShareLink}
      onReset={handleReset}
      onApplyBrand={applyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}


