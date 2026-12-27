import { describe, expect, it } from "vitest";
import { sanitizePngFilename } from "../export-png";

describe("sanitizePngFilename", () => {
  it("falls back to a default name for empty and whitespace-only input", () => {
    expect(sanitizePngFilename("")).toBe("socmed-export.png");
    expect(sanitizePngFilename("   ")).toBe("socmed-export.png");
    expect(sanitizePngFilename("---")).toBe("socmed-export.png");
  });

  it("replaces invalid filename characters with hyphens", () => {
    expect(sanitizePngFilename('a/b\\c:d*e?f"g<h>i|j')).toBe("a-b-c-d-e-f-g-h-i-j.png");
  });

  it("does not double the .png extension", () => {
    expect(sanitizePngFilename("poster.png")).toBe("poster.png");
    expect(sanitizePngFilename("poster.PNG")).toBe("poster.png");
    expect(sanitizePngFilename("poster.PnG")).toBe("poster.png");
  });

  it("collapses whitespace runs to single hyphens and trims the ends", () => {
    expect(sanitizePngFilename("my  vacation   photo")).toBe("my-vacation-photo.png");
    expect(sanitizePngFilename("  trimmed  name  ")).toBe("trimmed-name.png");
  });

  it("keeps a plain name and appends .png", () => {
    expect(sanitizePngFilename("x-post")).toBe("x-post.png");
  });
});
