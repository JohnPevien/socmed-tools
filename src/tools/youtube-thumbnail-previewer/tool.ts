import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "youtube-thumbnail-previewer",
  name: "YouTube Thumbnail & Title Previewer",
  shortName: "YT Thumbnail",
  description:
    "Preview a YouTube thumbnail and title across Home, Suggested sidebar, Mobile, and Search — with a timestamp danger-zone overlay, per-surface title truncation, thumbnail spec audits, and A/B variant comparison.",
  category: "video-cover",
  platforms: ["YouTube"],
  tags: ["youtube", "thumbnail", "title", "ctr", "ab-test", "search", "mobile"],
  icon: "Play",
  component: () => import("./YouTubeThumbnailPreviewer"),
};

export default tool;
