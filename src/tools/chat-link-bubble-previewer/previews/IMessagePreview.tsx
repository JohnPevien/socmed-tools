import { ChevronRight, Globe, Mic, Plus } from "lucide-react";
import { truncateChatText } from "../helpers";
import type { ChatPreviewData } from "./types";
import { Avatar } from "./shared";

export function IMessagePreview({ data }: { data: ChatPreviewData }) {
  const dark = data.theme === "dark";
  const outgoing = data.direction === "outgoing";
  const hasImage = Boolean(data.previewImage);
  const large = data.cardLayout === "large" && hasImage;
  const cardBg = dark ? "#262629" : "#e9e9eb";
  const cardText = dark ? "#ffffff" : "#000000";
  const muted = dark ? "#98989f" : "#6e6e73";
  const title = truncateChatText(data.linkTitle.trim() || data.domain || data.url, 100);
  const statusText =
    data.readStatus === "read"
      ? `Read ${data.timestamp}`
      : data.readStatus === "delivered"
        ? "Delivered"
        : "Sent";

  const faviconOrGlobe = data.favicon ? (
    <img src={data.favicon} alt="" className="size-4 shrink-0 rounded-[4px] object-contain" />
  ) : (
    <Globe aria-hidden="true" className="size-4 shrink-0" style={{ color: muted }} />
  );

  const domainRow = (
    <p className="flex min-w-0 items-center gap-1.5 text-[11px] leading-tight" style={{ color: muted }}>
      {faviconOrGlobe}
      <span className="truncate">{data.domain || data.siteName.trim()}</span>
    </p>
  );

  return (
    <div
      className="w-[340px] overflow-hidden rounded-[28px] border border-black/10 shadow-xl"
      style={{ backgroundColor: dark ? "#000000" : "#ffffff" }}
    >
      <div
        className="border-b px-3 pb-2.5 pt-3"
        style={{ borderColor: dark ? "#262629" : "#e5e5e5" }}
      >
        <div className="flex flex-col items-center">
          <Avatar
            name={data.contactName}
            className="size-11 text-[15px]"
            style={{ backgroundColor: dark ? "#8e8e93" : "#c7c7cc" }}
          />
          <p
            className="mt-1 flex items-center gap-0.5 text-[13px] font-medium leading-tight"
            style={{ color: dark ? "#ffffff" : "#000000" }}
          >
            <span className="max-w-[220px] truncate">
              {data.contactName.trim() || "Contact"}
            </span>
            <ChevronRight aria-hidden="true" className="size-3.5 shrink-0" style={{ color: muted }} />
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 px-4 py-4">
        <div className={outgoing ? "flex justify-end" : "flex justify-start"}>
          {data.messageText.trim() ? (
            <div
              className="max-w-[78%] rounded-[18px] px-3 py-1.5 text-[14px] leading-snug"
              style={
                outgoing
                  ? { backgroundColor: "#007aff", color: "#ffffff" }
                  : { backgroundColor: cardBg, color: cardText }
              }
            >
              <p className="whitespace-pre-wrap break-words">{data.messageText}</p>
            </div>
          ) : null}
        </div>

        <div className={outgoing ? "flex justify-end" : "flex justify-start"}>
          <div
            className="w-[262px] overflow-hidden rounded-[18px]"
            style={{ backgroundColor: cardBg, color: cardText }}
          >
            {large ? (
              <>
                <img src={data.previewImage} alt="" className="aspect-[1.91/1] w-full object-cover" />
                <div className="px-3 py-2.5">
                  <p className="line-clamp-2 text-[14px] font-bold leading-tight">{title}</p>
                  <div className="mt-1">{domainRow}</div>
                </div>
              </>
            ) : (
              <div className="px-3 py-2.5">
                {domainRow}
                <p className="mt-1 line-clamp-2 text-[14px] font-bold leading-tight">{title}</p>
              </div>
            )}
          </div>
        </div>

        {outgoing ? (
          <p className="self-end text-[11px] leading-tight" style={{ color: muted }}>
            {statusText}
          </p>
        ) : null}
      </div>

      <div
        className="flex items-center gap-2 border-t px-3 py-2"
        style={{ borderColor: dark ? "#262629" : "#e5e5e5" }}
      >
        <span
          className="inline-flex shrink-0 rounded-full p-1.5"
          style={{
            backgroundColor: dark ? "#262629" : "#e9e9eb",
            color: dark ? "#ffffff" : "#000000",
          }}
        >
          <Plus aria-hidden="true" className="size-4" />
        </span>
        <div
          className="flex flex-1 items-center rounded-full border px-3 py-1.5"
          style={{ borderColor: dark ? "#3a3a3c" : "#d1d1d6" }}
        >
          <span className="flex-1 text-[13px]" style={{ color: muted }}>
            iMessage
          </span>
        </div>
        <Mic aria-hidden="true" className="size-5 shrink-0" style={{ color: muted }} />
      </div>
    </div>
  );
}
