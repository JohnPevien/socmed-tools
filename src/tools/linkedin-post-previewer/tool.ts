import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "linkedin-post-previewer",
  name: "LinkedIn Post & Document Previewer",
  shortName: "LinkedIn Post",
  description:
    "Preview LinkedIn posts with see-more fold simulation, headline truncation, link cards, and a PDF document carousel viewer.",
  category: "feed-post",
  platforms: ["LinkedIn"],
  tags: ["linkedin", "see-more", "pdf", "carousel", "document", "link-card"],
  icon: "Briefcase",
  component: () => import("./LinkedInPostPreviewer"),
};

export default tool;
