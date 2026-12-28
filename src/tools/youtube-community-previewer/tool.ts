import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "youtube-community-previewer",
  name: "YouTube Community Post Previewer",
  shortName: "YT Community",
  description:
    "Preview YouTube Community posts — text, image carousels, text and image polls, and quizzes — in light or dark theme on desktop or mobile widths.",
  category: "feed-post",
  platforms: ["YouTube"],
  tags: ["youtube", "community", "poll", "quiz", "post"],
  icon: "Play",
  component: () => import("./YouTubeCommunityPreviewer"),
};

export default tool;
