export type TileBadge = "none" | "reel" | "carousel" | "pinned";

export type GridAspectMode = "3:4" | "4:5" | "1:1";

export const MAX_TILES = 18;

export const MAX_PINNED_TILES = 3;

export interface GridTile {
  id: string;
  src: string;
  hasBlob: boolean;
  badge: TileBadge;
  focalY: number;
  caption: string;
  gradient: string;
  label: string;
  emoji: string;
}

export interface StoryHighlight {
  id: string;
  title: string;
  emoji: string;
  color: string;
  coverSrc: string;
}

export function tileBlobKey(tileId: string): string {
  return `ig-grid:${tileId}`;
}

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

export function countPinnedTiles(tiles: readonly GridTile[]): number {
  return tiles.filter((tile) => tile.badge === "pinned").length;
}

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
