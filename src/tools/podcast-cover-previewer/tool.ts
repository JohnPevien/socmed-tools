import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "podcast-cover-previewer",
  name: "Podcast / Spotify / Apple Cover Previewer",
  shortName: "Podcast Cover",
  description:
    "Preview podcast cover art at 300, 160, 64, and 40px in realistic Spotify and Apple Podcasts mockups, with a 1400×1400 / 3000×3000 compliance audit.",
  category: "video-cover",
  platforms: ["Spotify", "Apple Podcasts", "Podcast"],
  tags: ["podcast", "spotify", "apple-podcasts", "cover-art", "3000x3000", "legibility"],
  icon: "Podcast",
  component: () => import("./PodcastCoverPreviewer"),
};

export default tool;
