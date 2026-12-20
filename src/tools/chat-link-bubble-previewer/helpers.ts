export type WhatsAppCardMode = "large" | "compact" | "none";

export type ChatPlatformView = "all" | "whatsapp" | "telegram" | "imessage";
export type ChatTheme = "light" | "dark";
export type ChatDirection = "outgoing" | "incoming";
export type ChatCardLayout = "large" | "compact";
export type ChatReadStatus = "sent" | "delivered" | "read";

/**
 * Decide how WhatsApp renders a link preview for an image of the given
 * natural size: `large` when the image is at least 300px wide and at
 * least 1.2:1, `compact` for any other real image, and `none` when there
 * is no image (missing or non-positive dimensions).
 */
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

/**
 * Clean hostname for display: scheme, path, query, fragment, and port are
 * dropped and a leading `www.` is removed. Returns "" for empty input.
 */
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
    // Fallback for input the URL parser rejects: strip scheme, path, and port.
    hostname = trimmed
      .replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//, "")
      .replace(/^\/\//, "")
      .split(/[/?#]/)[0] ?? "";
    hostname = hostname.split(":")[0] ?? "";
  }

  const host = hostname.trim().toLowerCase();
  return host.startsWith("www.") ? host.slice(4) : host;
}

/**
 * Truncate text to at most `maxChars` characters, preferring a word
 * boundary and ending with a single ellipsis when anything was cut.
 * Text already within the limit is returned unchanged.
 */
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
