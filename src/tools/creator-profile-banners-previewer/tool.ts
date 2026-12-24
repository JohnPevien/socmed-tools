import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "creator-profile-banners-previewer",
  name: "Twitch / Discord / GitHub Banner & Card Previewer",
  shortName: "Twitch / Discord / GH",
  description:
    "Safe-zone previewer for Twitch banners and offline screens, Discord profile cards, and GitHub social preview and profile cards, with a resolution audit against each platform's target size.",
  category: "profile-banner",
  platforms: ["Twitch", "Discord", "GitHub"],
  tags: [
    "twitch",
    "discord",
    "github",
    "banner",
    "social-preview",
    "safe-zone",
    "card",
  ],
  icon: "Radio",
  component: () => import("./CreatorProfileBannersPreviewer"),
};

export default tool;
