import type {
  ChatCardLayout,
  ChatDirection,
  ChatReadStatus,
  ChatTheme,
} from "../helpers";

export interface ChatPreviewData {
  contactName: string;
  messageText: string;
  url: string;
  domain: string;
  linkTitle: string;
  linkDescription: string;
  siteName: string;
  previewImage: string;
  favicon: string;
  timestamp: string;
  readStatus: ChatReadStatus;
  direction: ChatDirection;
  cardLayout: ChatCardLayout;
  theme: ChatTheme;
}
