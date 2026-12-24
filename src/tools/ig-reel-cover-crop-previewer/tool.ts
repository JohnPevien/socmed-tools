import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "ig-reel-cover-crop-previewer",
  name: "Instagram Reel Cover Crop Previewer",
  shortName: "IG Reel Cover",
  description:
    "Preview one 9:16 Reel cover at the same time in Reels, Home Feed 4:5, profile grid 3:4, and classic 1:1 crops.",
  category: "video-cover",
  platforms: ["Instagram"],
  tags: ["instagram", "reels", "cover", "crop", "9:16", "4:5", "3:4", "1:1"],
  icon: "Camera",
  component: () => import("./IgReelCoverCropPreviewer"),
};

export default tool;
