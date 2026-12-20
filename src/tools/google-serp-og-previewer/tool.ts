import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "google-serp-og-previewer",
  name: "Google Search Snippet & OG Previewer",
  shortName: "Google SERP + OG",
  description:
    "Preview your Google search result with pixel-accurate title and description truncation, favicon and rich extras, alongside the paired Open Graph social card.",
  category: "ad-link-chat",
  platforms: ["Google", "Open Graph"],
  tags: ["google", "serp", "seo", "favicon", "meta-description", "og", "snippet"],
  icon: "Globe",
  component: () => import("./GoogleSerpOgPreviewer"),
};

export default tool;
