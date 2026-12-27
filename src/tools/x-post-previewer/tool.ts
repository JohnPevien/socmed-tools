import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "x-post-previewer",
  name: "X (Tweet) Post Previewer",
  shortName: "X / Tweet",
  description:
    "Preview X posts and threads with polls, quote tweets, link cards, and image grids — in light, dim, and lights-out themes.",
  category: "feed-post",
  platforms: ["X", "Twitter"],
  tags: ["tweet", "thread", "poll", "quote", "link-card", "crop"],
  icon: "MessageSquare",
  component: () => import("./XPostPreviewer"),
};

export default tool;
