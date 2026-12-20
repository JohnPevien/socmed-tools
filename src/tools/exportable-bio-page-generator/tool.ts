import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "exportable-bio-page-generator",
  name: "Exportable HTML Bio Page Generator",
  shortName: "HTML Bio Page",
  description:
    "Generate a complete, self-contained link-in-bio page as a single downloadable index.html file with inline CSS — no database, host it free anywhere.",
  category: "utilities",
  platforms: ["Link-in-Bio", "Web", "GitHub Pages"],
  tags: ["link-in-bio", "html", "static", "export", "bio-page", "zero-db"],
  icon: "Link2",
  component: () => import("./ExportableBioPageGenerator"),
};

export default tool;
