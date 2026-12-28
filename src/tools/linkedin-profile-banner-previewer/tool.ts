import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "linkedin-profile-banner-previewer",
  name: "LinkedIn Profile Banner & Headshot Previewer",
  shortName: "LinkedIn Banner",
  description:
    "Preview a LinkedIn profile banner (1584×396) and headshot with desktop/mobile safe-zone overlays, #OPENTOWORK and #HIRING frame rings, and full profile-card metadata.",
  category: "profile-banner",
  platforms: ["LinkedIn"],
  tags: ["linkedin", "banner", "1584x396", "headshot", "safe-zone", "profile"],
  icon: "Briefcase",
  component: () => import("./LinkedInProfileBannerPreviewer"),
};

export default tool;
