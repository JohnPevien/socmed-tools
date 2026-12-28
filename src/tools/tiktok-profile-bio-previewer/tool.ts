import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "tiktok-profile-bio-previewer",
  name: "TikTok Profile & Bio Previewer",
  shortName: "TikTok Profile",
  description:
    "Preview a TikTok mobile profile with the 80-character, 5-line bio audit, link-in-bio eligibility, and a 3-column grid of 3:4 pinned video covers in light or dark.",
  category: "profile-banner",
  platforms: ["TikTok"],
  tags: ["tiktok", "profile", "bio", "pinned", "link-in-bio", "video-covers"],
  icon: "Music",
  component: () => import("./TikTokProfileBioPreviewer"),
};

export default tool;
