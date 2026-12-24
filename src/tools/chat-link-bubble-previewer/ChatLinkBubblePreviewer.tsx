import { useRef, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CharCountBar } from "@/components/shared/CharCountBar";
import { ImageDropzone } from "@/components/shared/ImageDropzone";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import {
  determineWhatsAppCardMode,
  formatChatDomain,
  type ChatCardLayout,
  type ChatDirection,
  type ChatPlatformView,
  type ChatReadStatus,
  type ChatTheme,
} from "./helpers";
import type { ChatPreviewData } from "./previews/types";
import { IMessagePreview } from "./previews/IMessagePreview";
import { TelegramPreview } from "./previews/TelegramPreview";
import { WhatsAppPreview } from "./previews/WhatsAppPreview";

export type ChatLinkBubbleState = {
  platformView: ChatPlatformView;
  theme: ChatTheme;
  direction: ChatDirection;
  cardLayout: ChatCardLayout;
  contactName: string;
  messageText: string;
  url: string;
  linkTitle: string;
  linkDescription: string;
  siteName: string;
  previewImage: string;
  previewImageWidth: number;
  previewImageHeight: number;
  favicon: string;
  timestamp: string;
  readStatus: ChatReadStatus;
};

const DEFAULT_STATE: ChatLinkBubbleState = {
  platformView: "all",
  theme: "light",
  direction: "outgoing",
  cardLayout: "large",
  contactName: "Alex Morgan",
  messageText: "Thought you'd like this — check it out:",
  url: "https://www.example.com/blog/chat-link-previews",
  linkTitle: "How Link Previews Look in Every Chat App",
  linkDescription:
    "WhatsApp, Telegram, and iMessage each render the same link differently. Compare large hero cards, compact thumbnails, and favicon strips side by side before you hit send.",
  siteName: "Example Blog",
  previewImage: "",
  previewImageWidth: 0,
  previewImageHeight: 0,
  favicon: "",
  timestamp: "10:42 AM",
  readStatus: "read",
};

function ToolbarSelect({
  id,
  label,
  value,
  onChange,
  children,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id} className="text-[11px] font-medium text-muted-foreground">
        {label}
      </Label>
      <Select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-8 w-48 bg-background text-xs"
      >
        {children}
      </Select>
    </div>
  );
}

export default function ChatLinkBubblePreviewer() {
  const previewRef = useRef<HTMLElement | null>(null);
  const { profile } = useBrandProfile();
  const { state, updateField, reset, buildShareLink } = useToolState(
    "chat-link-bubble-previewer",
    DEFAULT_STATE,
  );

  const domain = formatChatDomain(state.url);
  const hasImage = Boolean(state.previewImage);
  const autoMode = determineWhatsAppCardMode(
    hasImage ? state.previewImageWidth : 0,
    hasImage ? state.previewImageHeight : 0,
  );
  const modeLabel = !hasImage
    ? "Text only"
    : state.cardLayout === "large"
      ? "Large card"
      : "Compact card";

  const previewData: ChatPreviewData = {
    contactName: state.contactName,
    messageText: state.messageText,
    url: state.url,
    domain,
    linkTitle: state.linkTitle,
    linkDescription: state.linkDescription,
    siteName: state.siteName,
    previewImage: state.previewImage,
    favicon: state.favicon,
    timestamp: state.timestamp,
    readStatus: state.readStatus,
    direction: state.direction,
    cardLayout: state.cardLayout,
    theme: state.theme,
  };

  const canApplyBrand = Boolean(profile.displayName.trim() || profile.website.trim());
  const applyBrand = () => {
    if (profile.displayName.trim()) {
      updateField("contactName", profile.displayName);
      updateField("siteName", profile.displayName);
    }
    if (profile.website.trim()) {
      updateField("url", profile.website);
    }
  };

  const toolbarExtra = (
    <>
      <ToolbarSelect
        id="chat-platform"
        label="Platform"
        value={state.platformView}
        onChange={(value) => updateField("platformView", value as ChatPlatformView)}
      >
        <option value="all">All 3 Side-by-Side</option>
        <option value="whatsapp">WhatsApp</option>
        <option value="telegram">Telegram</option>
        <option value="imessage">iMessage</option>
      </ToolbarSelect>
      <ToolbarSelect
        id="chat-theme"
        label="Theme"
        value={state.theme}
        onChange={(value) => updateField("theme", value as ChatTheme)}
      >
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </ToolbarSelect>
      <ToolbarSelect
        id="chat-direction"
        label="Message Direction"
        value={state.direction}
        onChange={(value) => updateField("direction", value as ChatDirection)}
      >
        <option value="outgoing">Outgoing (Sent)</option>
        <option value="incoming">Incoming (Received)</option>
      </ToolbarSelect>
      <ToolbarSelect
        id="chat-card-layout"
        label="Card Layout Style"
        value={state.cardLayout}
        onChange={(value) => updateField("cardLayout", value as ChatCardLayout)}
      >
        <option value="large">Large Hero Preview</option>
        <option value="compact">Compact Thumbnail</option>
      </ToolbarSelect>
    </>
  );

  const controls = (
    <>
      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Chat</h2>
        <div className="space-y-1.5">
          <Label htmlFor="chat-contact-name">Contact / chat name</Label>
          <Input
            id="chat-contact-name"
            value={state.contactName}
            onChange={(event) => updateField("contactName", event.target.value)}
            placeholder="Alex Morgan"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="chat-message">Message text</Label>
          <Textarea
            id="chat-message"
            value={state.messageText}
            onChange={(event) => updateField("messageText", event.target.value)}
            placeholder="Thought you'd like this — check it out:"
            rows={3}
          />
          <CharCountBar current={state.messageText.length} max={500} label="Message" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="chat-timestamp">Timestamp</Label>
          <Input
            id="chat-timestamp"
            value={state.timestamp}
            onChange={(event) => updateField("timestamp", event.target.value)}
            placeholder="10:42 AM"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="chat-read-status">Read status (outgoing only)</Label>
          <Select
            id="chat-read-status"
            value={state.readStatus}
            onChange={(event) =>
              updateField("readStatus", event.target.value as ChatReadStatus)
            }
          >
            <option value="sent">Sent</option>
            <option value="delivered">Delivered</option>
            <option value="read">Read</option>
          </Select>
          <p className="text-xs text-muted-foreground">
            Incoming messages show no ticks or delivery label, as in the real apps.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Link preview</h2>
        <div className="space-y-1.5">
          <Label htmlFor="chat-url">URL</Label>
          <Input
            id="chat-url"
            value={state.url}
            onChange={(event) => updateField("url", event.target.value)}
            placeholder="https://example.com/article"
          />
          {domain ? (
            <p className="text-xs text-muted-foreground">
              Shown domain: <span className="font-medium text-foreground">{domain}</span>
            </p>
          ) : null}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="chat-site-name">Site name</Label>
          <Input
            id="chat-site-name"
            value={state.siteName}
            onChange={(event) => updateField("siteName", event.target.value)}
            placeholder="Example Blog"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="chat-link-title">Link title</Label>
          <Input
            id="chat-link-title"
            value={state.linkTitle}
            onChange={(event) => updateField("linkTitle", event.target.value)}
            placeholder="How Link Previews Look in Every Chat App"
          />
          <CharCountBar current={state.linkTitle.length} max={100} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="chat-link-description">Link description</Label>
          <Textarea
            id="chat-link-description"
            value={state.linkDescription}
            onChange={(event) => updateField("linkDescription", event.target.value)}
            placeholder="A short summary of the linked page…"
            rows={3}
          />
          <CharCountBar current={state.linkDescription.length} max={220} />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Images</h2>
        <div className="space-y-1.5">
          <Label>Preview image</Label>
          <ImageDropzone
            value={state.previewImage || null}
            onChange={(dataUrl, meta) => {
              updateField("previewImage", dataUrl ?? "");
              updateField("previewImageWidth", meta?.width ?? 0);
              updateField("previewImageHeight", meta?.height ?? 0);
            }}
            label="Add preview image"
            hint="WhatsApp/iMessage large card: ≥300px wide, prefer 1200×630 (1.91:1). Smaller or square images render compact."
          />
          <p className="text-xs text-muted-foreground">
            WhatsApp auto-detect:{" "}
            <span className="font-medium text-foreground">{autoMode}</span>
            {hasImage && state.previewImageWidth > 0 && state.previewImageHeight > 0
              ? ` · ${state.previewImageWidth} × ${state.previewImageHeight}px`
              : hasImage
                ? " · dimensions unknown"
                : " · no image uploaded"}
            . The toolbar Card Layout Style chooses the rendering above.
          </p>
        </div>
        <div className="space-y-1.5">
          <Label>Favicon</Label>
          <ImageDropzone
            value={state.favicon || null}
            onChange={(dataUrl) => updateField("favicon", dataUrl ?? "")}
            label="Add favicon"
            hint="Shown in the compact iMessage strip and WhatsApp card."
            compact
          />
        </div>
      </section>
    </>
  );

  const showWhatsApp = state.platformView === "all" || state.platformView === "whatsapp";
  const showTelegram = state.platformView === "all" || state.platformView === "telegram";
  const showIMessage = state.platformView === "all" || state.platformView === "imessage";

  const preview = (
    <div
      ref={(el) => {
        previewRef.current = el;
      }}
      className="flex flex-wrap items-start justify-center gap-6"
    >
      {showWhatsApp ? (
        <figure>
          <figcaption className="mb-2 flex items-center justify-center gap-2">
            <span className="text-sm font-semibold">WhatsApp</span>
            <Badge variant="secondary">{modeLabel}</Badge>
          </figcaption>
          <WhatsAppPreview data={previewData} />
        </figure>
      ) : null}
      {showTelegram ? (
        <figure>
          <figcaption className="mb-2 flex items-center justify-center gap-2">
            <span className="text-sm font-semibold">Telegram</span>
            <Badge variant="secondary">{modeLabel}</Badge>
          </figcaption>
          <TelegramPreview data={previewData} />
        </figure>
      ) : null}
      {showIMessage ? (
        <figure>
          <figcaption className="mb-2 flex items-center justify-center gap-2">
            <span className="text-sm font-semibold">iMessage</span>
            <Badge variant="secondary">{modeLabel}</Badge>
          </figcaption>
          <IMessagePreview data={previewData} />
        </figure>
      ) : null}
    </div>
  );

  return (
    <PreviewWorkspace
      title="WhatsApp / Telegram / iMessage Link Bubble Previewer"
      description="See how the same shared link renders as a chat bubble in WhatsApp, Telegram, and iMessage — large or compact card, sent or received, in light or dark."
      badge="Chat Link Bubbles"
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename="chat-link-bubble-preview.png"
      onShare={buildShareLink}
      onReset={reset}
      onApplyBrand={canApplyBrand ? applyBrand : undefined}
      toolbarExtra={toolbarExtra}
    />
  );
}

