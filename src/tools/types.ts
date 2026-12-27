import type { ComponentType } from "react";

export type ToolCategory =
  | "feed-post"
  | "profile-banner"
  | "video-cover"
  | "ad-link-chat"
  | "utilities";

export interface ToolCategoryMeta {
  id: ToolCategory;
  label: string;
  shortLabel: string;
  description: string;
}

export interface ToolDefinition {
  id: string;
  name: string;
  shortName: string;
  description: string;
  category: ToolCategory;
  platforms: string[];
  tags: string[];
  icon: string;
  component: () => Promise<{ default: ComponentType }>;
}
