export type TileBadge = "none" | "reel" | "carousel" | "pinned";

export type GridAspectMode = "3:4" | "4:5" | "1:1";

export const MAX_TILES = 18;

/** Instagram lets a profile pin at most three posts to the top of the grid. */
export const MAX_PINNED_TILES = 3;

export interface GridTile {
  id: string;
  /** Data URL for small/sample images; empty when the image lives in IndexedDB. */
  src: string;
  /** True when the photo is stored in IndexedDB under `ig-grid:<id>`. */
  hasBlob: boolean;
  badge: TileBadge;
  focalY: number;
  caption: string;
  /** Tailwind gradient classes shown behind placeholder/sample tiles. */
  gradient: string;
  /** Short label shown on placeholder/sample tiles. */
  label: string;
  emoji: string;
}

export interface StoryHighlight {
  id: string;
  title: string;
  emoji: string;
  /** Hex cover color used when no cover image is uploaded. */
  color: string;
  /** Uploaded cover image data URL, or empty to use color + emoji. */
  coverSrc: string;
}

/** IndexedDB blob key for a grid tile's uploaded photo. */
export function tileBlobKey(tileId: string): string {
  return `ig-grid:${tileId}`;
}

/**
 * Move the tile at `fromIndex` to `toIndex`, returning a new array.
 * The input array is never mutated. Out-of-bounds or non-integer
 * indexes (and no-op moves) return an unchanged copy.
 */
export function reorderGridTiles<T>(tiles: readonly T[], fromIndex: number, toIndex: number): T[] {
  const next = [...tiles];
  if (
    !Number.isInteger(fromIndex) ||
    !Number.isInteger(toIndex) ||
    fromIndex < 0 ||
    fromIndex >= next.length ||
    toIndex < 0 ||
    toIndex >= next.length ||
    fromIndex === toIndex
  ) {
    return next;
  }
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved as T);
  return next;
}

/** Map a grid crop mode to its Tailwind aspect-ratio class. */
export function getGridAspectRatioClass(mode: string): string {
  switch (mode) {
    case "3:4":
      return "aspect-[3/4]";
    case "4:5":
      return "aspect-[4/5]";
    case "1:1":
    default:
      return "aspect-square";
  }
}

/** Count tiles carrying the pinned badge. */
export function countPinnedTiles(tiles: readonly GridTile[]): number {
  return tiles.filter((tile) => tile.badge === "pinned").length;
}

/**
 * Return a new array with pinned tiles first (stable, in their original
 * relative order), mirroring how Instagram surfaces pinned posts at the
 * top of the profile grid. Only the first `MAX_PINNED_TILES` pinned
 * tiles keep their badge; any further pinned tiles are demoted to
 * `"none"` (as immutable copies) so the cap of three always holds.
 * Non-pinned tiles keep their original relative order after the pins.
 */
export function sortPinnedFirst(tiles: readonly GridTile[]): GridTile[] {
  const pinned: GridTile[] = [];
  const rest: GridTile[] = [];
  for (const tile of tiles) {
    if (tile.badge === "pinned" && pinned.length < MAX_PINNED_TILES) {
      pinned.push(tile);
    } else if (tile.badge === "pinned") {
      rest.push({ ...tile, badge: "none" });
    } else {
      rest.push(tile);
    }
  }
  return [...pinned, ...rest];
}
