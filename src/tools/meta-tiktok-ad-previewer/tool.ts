import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "meta-tiktok-ad-previewer",
  name: "Meta (IG/FB) & TikTok Ad Previewer",
  shortName: "Meta / TikTok Ads",
  description:
    "Preview one ad across Facebook Feed, Instagram Feed, Story and Reel, and TikTok in-feed placements with sponsored headers, CTA buttons and bars, safe-zone guides, and copy-length hints.",
  category: "ad-link-chat",
  platforms: ["Facebook Ads", "Instagram Ads", "TikTok Ads"],
  tags: ["ads", "meta", "facebook", "instagram", "tiktok", "cta", "sponsored", "placements"],
  icon: "Megaphone",
  component: () => import("./MetaTikTokAdPreviewer"),
};

export default tool;
