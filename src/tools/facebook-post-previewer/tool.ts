import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "facebook-post-previewer",
  name: "Facebook Post & Link Card Previewer",
  shortName: "Facebook Post",
  description:
    "Preview Facebook posts with photo collages, link cards, colored backgrounds, the See more fold, reactions, and light or dark themes at desktop and mobile widths.",
  category: "feed-post",
  platforms: ["Facebook"],
  tags: ["facebook", "status", "collage", "link-card", "multi-photo"],
  icon: "ThumbsUp",
  component: () => import("./FacebookPostPreviewer"),
};

export default tool;
