import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "og-share-card-previewer",
  name: "OG / Link Share Card Previewer",
  shortName: "OG Share Card",
  description:
    "Preview how a link renders on Facebook, X, LinkedIn, Slack, Discord, WhatsApp, and iMessage, audit the meta tags, and copy production-ready Open Graph HTML.",
  category: "ad-link-chat",
  platforms: [
    "Facebook",
    "X",
    "LinkedIn",
    "Slack",
    "Discord",
    "WhatsApp",
    "iMessage",
  ],
  tags: [
    "og",
    "open-graph",
    "meta-tags",
    "link-preview",
    "share-card",
    "twitter-card",
  ],
  icon: "Share2",
  component: () => import("./OgShareCardPreviewer"),
};

export default tool;
