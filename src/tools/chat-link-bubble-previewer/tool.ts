import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "chat-link-bubble-previewer",
  name: "WhatsApp / Telegram / iMessage Link Bubble Previewer",
  shortName: "Chat Link Bubbles",
  description:
    "Preview how a shared link renders as a bubble in WhatsApp, Telegram, and iMessage — large or compact card, sent or received, light or dark.",
  category: "ad-link-chat",
  platforms: ["WhatsApp", "Telegram", "iMessage"],
  tags: ["whatsapp", "telegram", "imessage", "chat", "link-preview", "bubble", "dark-social"],
  icon: "Send",
  component: () => import("./ChatLinkBubblePreviewer"),
};

export default tool;
