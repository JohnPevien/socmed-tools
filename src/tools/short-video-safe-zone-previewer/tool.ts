import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "short-video-safe-zone-previewer",
  name: "TikTok / Reels / Shorts Safe-Zone Previewer",
  shortName: "9:16 Safe Zones",
  description:
    "Preview 9:16 video or image uploads under TikTok, Instagram Reels, and YouTube Shorts UI overlays, with danger-zone masks and per-platform safe-area insets.",
  category: "video-cover",
  platforms: ["TikTok", "Instagram Reels", "YouTube Shorts"],
  tags: ["tiktok", "reels", "shorts", "9:16", "safe-zone", "video", "overlay"],
  icon: "Video",
  component: () => import("./ShortVideoSafeZonePreviewer"),
};

export default tool;
