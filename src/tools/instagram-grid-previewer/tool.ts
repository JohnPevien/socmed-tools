import type { ToolDefinition } from "@/tools/types";

const tool: ToolDefinition = {
  id: "instagram-grid-previewer",
  name: "Instagram Profile Grid Previewer",
  shortName: "IG Grid",
  description:
    "Plan an Instagram profile grid with 3:4, 4:5, and 1:1 crop preview, story highlights, drag-and-drop reordering, and pinned-post badges.",
  category: "profile-banner",
  platforms: ["Instagram"],
  tags: ["instagram", "grid", "planner", "3:4", "4:5", "highlights", "drag-and-drop"],
  icon: "LayoutGrid",
  component: () => import("./InstagramGridPreviewer"),
};

export default tool;
