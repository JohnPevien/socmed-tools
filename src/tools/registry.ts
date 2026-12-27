import type { ToolCategory, ToolCategoryMeta, ToolDefinition } from "./types";

export const TOOL_CATEGORIES: ToolCategoryMeta[] = [
  {
    id: "feed-post",
    label: "Feed Posts",
    shortLabel: "Feed Post",
    description: "Post and caption previewers for social feeds.",
  },
  {
    id: "profile-banner",
    label: "Profile & Banners",
    shortLabel: "Profile",
    description: "Profile, banner, and cover image previewers.",
  },
  {
    id: "video-cover",
    label: "Video & Covers",
    shortLabel: "Video",
    description: "Thumbnails and covers for video platforms.",
  },
  {
    id: "ad-link-chat",
    label: "Ads, Links & Chat",
    shortLabel: "Ads & Links",
    description: "Ad, link preview, and chat mockup previewers.",
  },
  {
    id: "utilities",
    label: "Utilities",
    shortLabel: "Utilities",
    description: "General-purpose social media utilities.",
  },
];

const CATEGORY_ORDER = new Map<ToolCategory, number>(
  TOOL_CATEGORIES.map((category, index) => [category.id, index]),
);

const modules = import.meta.glob<{ default: ToolDefinition }>("./*/tool.ts", {
  eager: true,
});

const discoveredTools: ToolDefinition[] = Object.values(modules)
  .map((mod) => mod?.default)
  .filter(
    (tool): tool is ToolDefinition =>
      Boolean(tool) && typeof tool.id === "string" && tool.id.length > 0,
  );

export const TOOLS: ToolDefinition[] = [...discoveredTools].sort((a, b) => {
  const categoryDelta =
    (CATEGORY_ORDER.get(a.category) ?? Number.MAX_SAFE_INTEGER) -
    (CATEGORY_ORDER.get(b.category) ?? Number.MAX_SAFE_INTEGER);
  if (categoryDelta !== 0) return categoryDelta;
  return a.name.localeCompare(b.name);
});

export function getToolById(id: string): ToolDefinition | undefined {
  return TOOLS.find((tool) => tool.id === id);
}

export function getToolsByCategory(category: ToolCategory): ToolDefinition[] {
  return TOOLS.filter((tool) => tool.category === category);
}

export function searchTools(query: string, category: ToolCategory | "all" = "all"): ToolDefinition[] {
  const pool = category === "all" ? TOOLS : getToolsByCategory(category);
  const normalized = query.trim().toLowerCase();
  if (!normalized) return pool;
  return pool.filter((tool) => {
    const haystacks = [
      tool.id,
      tool.name,
      tool.shortName,
      tool.description,
      ...tool.platforms,
      ...tool.tags,
    ];
    return haystacks.some((text) => text.toLowerCase().includes(normalized));
  });
}
