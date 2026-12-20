import { describe, expect, it } from "vitest";
import {
  MAX_PINNED_TILES,
  countPinnedTiles,
  getGridAspectRatioClass,
  reorderGridTiles,
  sortPinnedFirst,
  tileBlobKey,
  type GridTile,
  type TileBadge,
} from "../helpers";

function tile(id: string, badge: TileBadge = "none"): GridTile {
  return {
    id,
    src: "",
    hasBlob: false,
    badge,
    focalY: 50,
    caption: "",
    gradient: "from-amber-300 to-pink-500",
    label: id,
    emoji: "",
  };
}

describe("reorderGridTiles", () => {
  it("moves a tile forward without mutating the input", () => {
    const tiles = [tile("a"), tile("b"), tile("c"), tile("d")];
    const result = reorderGridTiles(tiles, 0, 2);
    expect(result.map((entry) => entry.id)).toEqual(["b", "c", "a", "d"]);
    expect(tiles.map((entry) => entry.id)).toEqual(["a", "b", "c", "d"]);
    expect(result).not.toBe(tiles);
  });

  it("moves a tile backward", () => {
    const tiles = [tile("a"), tile("b"), tile("c")];
    expect(reorderGridTiles(tiles, 2, 0).map((entry) => entry.id)).toEqual(["c", "a", "b"]);
  });

  it("moves a tile to the last position", () => {
    const tiles = [tile("a"), tile("b"), tile("c")];
    expect(reorderGridTiles(tiles, 0, 2).map((entry) => entry.id)).toEqual(["b", "c", "a"]);
  });

  it("works with plain values, not just tile objects", () => {
    expect(reorderGridTiles(["a", "b", "c"], 1, 0)).toEqual(["b", "a", "c"]);
  });

  it("returns an unchanged copy for a no-op move", () => {
    const tiles = [tile("a"), tile("b")];
    const result = reorderGridTiles(tiles, 1, 1);
    expect(result.map((entry) => entry.id)).toEqual(["a", "b"]);
    expect(result).not.toBe(tiles);
  });

  it("guards out-of-bounds indexes", () => {
    const tiles = [tile("a"), tile("b"), tile("c")];
    const ids = ["a", "b", "c"];
    expect(reorderGridTiles(tiles, -1, 1).map((entry) => entry.id)).toEqual(ids);
    expect(reorderGridTiles(tiles, 0, -1).map((entry) => entry.id)).toEqual(ids);
    expect(reorderGridTiles(tiles, 3, 0).map((entry) => entry.id)).toEqual(ids);
    expect(reorderGridTiles(tiles, 0, 3).map((entry) => entry.id)).toEqual(ids);
    expect(reorderGridTiles(tiles, 99, 99).map((entry) => entry.id)).toEqual(ids);
  });

  it("guards non-integer indexes and empty arrays", () => {
    const tiles = [tile("a"), tile("b")];
    expect(reorderGridTiles(tiles, 0.5, 1).map((entry) => entry.id)).toEqual(["a", "b"]);
    expect(reorderGridTiles(tiles, 0, Number.NaN).map((entry) => entry.id)).toEqual(["a", "b"]);
    expect(reorderGridTiles([], 0, 0)).toEqual([]);
  });
});

describe("getGridAspectRatioClass", () => {
  it("maps each grid crop mode to its Tailwind aspect class", () => {
    expect(getGridAspectRatioClass("3:4")).toBe("aspect-[3/4]");
    expect(getGridAspectRatioClass("4:5")).toBe("aspect-[4/5]");
    expect(getGridAspectRatioClass("1:1")).toBe("aspect-square");
  });

  it("falls back to square for unknown modes", () => {
    expect(getGridAspectRatioClass("16:9")).toBe("aspect-square");
    expect(getGridAspectRatioClass("")).toBe("aspect-square");
  });
});

describe("countPinnedTiles", () => {
  it("counts only pinned tiles", () => {
    const tiles = [tile("a", "pinned"), tile("b", "reel"), tile("c", "pinned"), tile("d")];
    expect(countPinnedTiles(tiles)).toBe(2);
  });

  it("returns zero when nothing is pinned", () => {
    expect(countPinnedTiles([tile("a"), tile("b", "carousel")])).toBe(0);
    expect(countPinnedTiles([])).toBe(0);
  });
});

describe("sortPinnedFirst", () => {
  it("floats pinned tiles to the front, keeping relative order", () => {
    const tiles = [tile("a"), tile("b", "pinned"), tile("c"), tile("d", "pinned"), tile("e", "reel")];
    const sorted = sortPinnedFirst(tiles);
    expect(sorted.map((entry) => entry.id)).toEqual(["b", "d", "a", "c", "e"]);
    expect(countPinnedTiles(sorted)).toBe(2);
  });

  it("leaves the input array untouched", () => {
    const tiles = [tile("a"), tile("b", "pinned")];
    sortPinnedFirst(tiles);
    expect(tiles.map((entry) => entry.id)).toEqual(["a", "b"]);
    expect(tiles[1]?.badge).toBe("pinned");
  });

  it("caps pinned tiles at three and demotes the rest", () => {
    expect(MAX_PINNED_TILES).toBe(3);
    const tiles = [
      tile("a", "pinned"),
      tile("b"),
      tile("c", "pinned"),
      tile("d", "pinned"),
      tile("e", "pinned"),
      tile("f", "pinned"),
    ];
    const sorted = sortPinnedFirst(tiles);
    expect(sorted.map((entry) => entry.id)).toEqual(["a", "c", "d", "b", "e", "f"]);
    expect(countPinnedTiles(sorted)).toBe(3);
    expect(sorted.find((entry) => entry.id === "e")?.badge).toBe("none");
    expect(sorted.find((entry) => entry.id === "f")?.badge).toBe("none");
    // The demoted tiles are copies; the originals keep their badge.
    expect(tiles.find((entry) => entry.id === "e")?.badge).toBe("pinned");
  });

  it("keeps reel and carousel badges intact", () => {
    const tiles = [tile("a", "reel"), tile("b", "pinned"), tile("c", "carousel")];
    const sorted = sortPinnedFirst(tiles);
    expect(sorted.map((entry) => entry.id)).toEqual(["b", "a", "c"]);
    expect(sorted[1]?.badge).toBe("reel");
    expect(sorted[2]?.badge).toBe("carousel");
  });

  it("handles empty and unpinned grids", () => {
    expect(sortPinnedFirst([])).toEqual([]);
    const tiles = [tile("a"), tile("b", "reel")];
    expect(sortPinnedFirst(tiles).map((entry) => entry.id)).toEqual(["a", "b"]);
  });
});

describe("tileBlobKey", () => {
  it("keys tile photos in the ig-grid namespace", () => {
    expect(tileBlobKey("tile-1")).toBe("ig-grid:tile-1");
  });
});
