import type { ToolDefinition } from "@/tools/types";

const tool: ToolDefinition = {
  id: "instagram-feed-previewer",
  name: "Instagram Feed Post Previewer",
  shortName: "Instagram Feed",
  description:
    "Preview Instagram feed posts with carousel media, aspect-ratio cropping, and caption folding.",
  category: "feed-post",
  platforms: ["Instagram"],
  tags: ["instagram", "feed", "carousel", "caption", "aspect-ratio", "4:5", "3:4"],
  icon: "Camera",
  component: () => import("./InstagramFeedPreviewer"),
};

export default tool;
