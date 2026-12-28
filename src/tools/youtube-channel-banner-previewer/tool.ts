import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "youtube-channel-banner-previewer",
  name: "YouTube Channel Banner Previewer",
  shortName: "YT Banner",
  description:
    "Preview channel art at 2560×1440 with exact TV, desktop, tablet, and mobile safe-area crops inside realistic YouTube device frames.",
  category: "profile-banner",
  platforms: ["YouTube"],
  tags: ["youtube", "channel-art", "banner", "2560x1440", "safe-zone", "tv", "desktop", "mobile"],
  icon: "Tv",
  component: () => import("./YouTubeChannelBannerPreviewer"),
};

export default tool;
