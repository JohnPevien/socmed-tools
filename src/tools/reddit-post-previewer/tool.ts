import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "reddit-post-previewer",
  name: "Reddit Post Previewer",
  shortName: "Reddit Post",
  description:
    "Preview Reddit posts with safe Markdown, flair, themes, and card, classic, and compact layouts.",
  category: "feed-post",
  platforms: ["Reddit"],
  tags: ["reddit", "markdown", "flair", "card", "compact", "classic"],
  icon: "MessagesSquare",
  component: () => import("./RedditPostPreviewer"),
};

export default tool;
