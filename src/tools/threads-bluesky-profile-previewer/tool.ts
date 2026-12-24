import type { ToolDefinition } from "@/tools/types";

const tool: ToolDefinition = {
  id: "threads-bluesky-profile-previewer",
  name: "Threads & Bluesky Profile Header Previewer",
  shortName: "Threads / Bsky Profile",
  description:
    "Preview Threads and Bluesky profile headers side by side, with dual bio limits, banner safe-zone checks, and pinned-post framing.",
  category: "profile-banner",
  platforms: ["Threads", "Bluesky"],
  tags: ["threads", "bluesky", "profile", "bio", "avatar", "pinned-post", "banner"],
  icon: "Users",
  component: () => import("./ThreadsBlueskyProfilePreviewer"),
};

export default tool;
