import type { ToolDefinition } from "@/tools/types";

const tool: ToolDefinition = {
  id: "utm-qr-builder",
  name: "UTM Builder & QR Code Generator",
  shortName: "UTM + QR",
  description:
    "Build campaign URLs with UTM parameters, normalize slugs, parse existing UTM links, and generate a downloadable QR code for the result — all in your browser.",
  category: "utilities",
  platforms: ["Marketing", "Analytics", "QR"],
  tags: ["utm", "qr-code", "campaign", "analytics", "url-builder", "svg", "png"],
  icon: "Zap",
  component: () => import("./UtmQrBuilder"),
};

export default tool;
