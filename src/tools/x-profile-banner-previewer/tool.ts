import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "x-profile-banner-previewer",
  name: "X Profile & Header Banner Previewer",
  shortName: "X Banner",
  description:
    "Preview X profile headers at 1500x500 with desktop and mobile avatar overlap, safe zones, and light, dim, and lights-out themes.",
  category: "profile-banner",
  platforms: ["X", "Twitter"],
  tags: ["x", "twitter", "banner", "header", "1500x500", "avatar", "safe-zone"],
  icon: "User",
  component: () => import("./XProfileBannerPreviewer"),
};

export default tool;
