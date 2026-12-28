import type { ToolDefinition } from "../types";

const tool: ToolDefinition = {
  id: "facebook-page-cover-previewer",
  name: "Facebook Page Cover Previewer",
  shortName: "FB Cover",
  description:
    "Preview a Facebook page cover across desktop (820×312) and mobile (640×360) with a 640×312 universal safe-zone map from an 820×360 master.",
  category: "profile-banner",
  platforms: ["Facebook"],
  tags: ["facebook", "cover", "page-cover", "820x312", "640x360", "safe-zone"],
  icon: "Image",
  component: () => import("./FacebookPageCoverPreviewer"),
};

export default tool;
