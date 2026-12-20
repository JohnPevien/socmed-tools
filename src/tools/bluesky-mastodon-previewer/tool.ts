import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "bluesky-mastodon-previewer",
  name: "Bluesky & Mastodon Post Previewer",
  shortName: "Bluesky / Mastodon",
  description:
    "Preview one post on Bluesky and Mastodon with grapheme and character limits, themes, content warnings, embeds, and an alt-text audit.",
  category: "feed-post",
  platforms: ["Bluesky", "Mastodon"],
  tags: ["bluesky", "mastodon", "fediverse", "alt-text", "quote", "embed"],
  icon: "Globe",
  component: () => import("./BlueskyMastodonPreviewer"),
};

export default tool;
