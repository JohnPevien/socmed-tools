import type { ToolDefinition } from "@/tools/types";

const tool: ToolDefinition = {
  id: "stories-safe-zone-previewer",
  name: "Stories & Shorts Sticker Safe-Zone Previewer",
  shortName: "Stories Safe Zone",
  description:
    "Preview 9:16 stories and Shorts with platform chrome, safe-zone masks, draggable stickers, and live collision warnings.",
  category: "video-cover",
  platforms: [
    "Instagram Stories",
    "Facebook Stories",
    "YouTube Shorts",
    "Snapchat",
  ],
  tags: ["stories", "stickers", "safe-zone", "9:16", "progress-bar", "reply-bar"],
  icon: "Zap",
  component: () => import("./StoriesSafeZonePreviewer"),
};

export default tool;
