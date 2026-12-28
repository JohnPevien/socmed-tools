import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "threads-post-previewer",
  name: "Threads Post & Reply Previewer",
  shortName: "Threads Post",
  description:
    "Preview Threads posts with carousel, quote, and link-card attachments plus threaded replies in light and dark themes.",
  category: "feed-post",
  platforms: ["Threads"],
  tags: ["threads", "reply", "carousel", "quote", "link-card"],
  icon: "AtSign",
  component: () => import("./ThreadsPostPreviewer"),
};

export default tool;
