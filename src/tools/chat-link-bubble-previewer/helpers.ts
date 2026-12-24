export type WhatsAppCardMode = "large" | "compact" | "none";

export type ChatPlatformView = "all" | "whatsapp" | "telegram" | "imessage";
export type ChatTheme = "light" | "dark";
export type ChatDirection = "outgoing" | "incoming";
export type ChatCardLayout = "large" | "compact";
export type ChatReadStatus = "sent" | "delivered" | "read";

export function determineWhatsAppCardMode(
  imageWidth: number | null | undefined,
  imageHeight: number | null | undefined,
): WhatsAppCardMode {
  if (!imageWidth || !imageHeight || imageWidth <= 0 || imageHeight <= 0) {
    return "none";
  }
  const aspect = imageWidth / imageHeight;
  return imageWidth >= 300 && aspect >= 1.2 ? "large" : "compact";
}

export function formatChatDomain(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";

  const withScheme = trimmed.includes("://")
    ? trimmed
    : trimmed.startsWith("//")
      ? `https:${trimmed}`
      : `https://${trimmed}`;

  let hostname = "";
  try {
    hostname = new URL(withScheme).hostname;
  } catch {
    hostname = "";
  }

  if (!hostname) {
    hostname = trimmed
      .replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//, "")
      .replace(/^\/\//, "")
      .split(/[/?#]/)[0] ?? "";
    hostname = hostname.split(":")[0] ?? "";
  }

  const host = hostname.trim().toLowerCase();
  return host.startsWith("www.") ? host.slice(4) : host;
}

export function truncateChatText(text: string, maxChars: number): string {
  if (maxChars <= 0) return "";
  if (text.length <= maxChars) return text;
  if (maxChars === 1) return "…";

  const budget = maxChars - 1;
  const cut = text.slice(0, budget);
  const lastSpace = cut.lastIndexOf(" ");
  const truncated = lastSpace > 0 ? cut.slice(0, lastSpace) : cut;
  return `${truncated.trimEnd()}…`;
}
