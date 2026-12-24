import { ArrowLeft, Mic, MoreVertical, Paperclip, Phone, Smile } from "lucide-react";
import { truncateChatText } from "../helpers";
import type { ChatPreviewData } from "./types";
import { Avatar, ReadTicks } from "./shared";

const DOT_PATTERN_LIGHT = "radial-gradient(circle, rgb(0 0 0 / 0.05) 1px, transparent 1.6px)";
const DOT_PATTERN_DARK = "radial-gradient(circle, rgb(255 255 255 / 0.03) 1px, transparent 1.6px)";
const ACCENT_LIGHT = "#2aabee";
const ACCENT_DARK = "#64b5ef";

export function TelegramPreview({ data }: { data: ChatPreviewData }) {
  const dark = data.theme === "dark";
  const outgoing = data.direction === "outgoing";
  const hasImage = Boolean(data.previewImage);
  const large = data.cardLayout === "large" && hasImage;
  const accent = dark ? ACCENT_DARK : ACCENT_LIGHT;
  const bubbleBg = outgoing
    ? dark
      ? "#2b5278"
      : "#effdde"
    : dark
      ? "#182533"
      : "#ffffff";
  const bubbleText = dark ? "#ffffff" : "#000000";
  const muted = dark ? "rgb(255 255 255 / 0.6)" : "rgb(0 0 0 / 0.55)";
  const title = truncateChatText(data.linkTitle.trim() || data.domain || data.url, 100);
  const description = truncateChatText(data.linkDescription.trim(), 180);

  const linkText = (
    <div className="min-w-0 flex-1">
      {data.siteName.trim() ? (
        <p className="truncate text-[12px] font-medium leading-tight" style={{ color: accent }}>
          {data.siteName.trim()}
        </p>
      ) : null}
      <p className="line-clamp-2 text-[13.5px] font-bold leading-snug">{title}</p>
      {description ? (
        <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-snug" style={{ color: muted }}>
          {description}
        </p>
      ) : null}
    </div>
  );

  return (
    <div
      className="w-[340px] overflow-hidden rounded-[28px] border border-black/10 shadow-xl"
      style={{
        backgroundColor: dark ? "#0e1621" : "#e4edf3",
        backgroundImage: dark ? DOT_PATTERN_DARK : DOT_PATTERN_LIGHT,
        backgroundSize: "18px 18px",
      }}
    >
      <div
        className="flex items-center gap-2 px-3 py-2.5"
        style={{
          backgroundColor: dark ? "#17212b" : "#ffffff",
          color: dark ? "#ffffff" : "#000000",
        }}
      >
        <ArrowLeft aria-hidden="true" className="size-5 shrink-0" />
        <Avatar name={data.contactName} className="size-9 text-[13px]" style={{ backgroundColor: "#2aabee" }} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-medium leading-tight">
            {data.contactName.trim() || "Contact"}
          </p>
          <p
            className="text-[11px] leading-tight"
            style={{ color: dark ? "rgb(255 255 255 / 0.6)" : "rgb(0 0 0 / 0.5)" }}
          >
            last seen recently
          </p>
        </div>
        <Phone aria-hidden="true" className="size-[18px] shrink-0 opacity-80" />
        <MoreVertical aria-hidden="true" className="size-5 shrink-0 opacity-80" />
      </div>

      <div className="px-3 py-4">
        <div className={outgoing ? "flex justify-end" : "flex justify-start"}>
          <div
            className="max-w-[86%] rounded-[16px] px-2.5 py-2 shadow-[0_1px_2px_rgb(0_0_0/0.15)]"
            style={{ backgroundColor: bubbleBg, color: bubbleText }}
          >
            {data.messageText.trim() ? (
              <p className="whitespace-pre-wrap break-words text-[13.5px] leading-snug">
                {data.messageText}
              </p>
            ) : null}

            <div
              className={data.messageText.trim() ? "mt-1.5 border-l-[3px] pl-2" : "border-l-[3px] pl-2"}
              style={{ borderColor: accent }}
            >
              {large ? (
                <>
                  <img
                    src={data.previewImage}
                    alt=""
                    className="mb-1.5 aspect-[1.91/1] w-full rounded-md object-cover"
                  />
                  {linkText}
                </>
              ) : hasImage ? (
                <div className="flex items-start gap-2">
                  {linkText}
                  <img
                    src={data.previewImage}
                    alt=""
                    className="size-14 shrink-0 rounded-md object-cover"
                  />
                </div>
              ) : (
                linkText
              )}
            </div>

            {data.url.trim() ? (
              <p
                className="mt-1.5 break-all text-[13px] leading-snug underline decoration-1 underline-offset-2"
                style={{ color: accent }}
              >
                {data.url}
              </p>
            ) : null}

            <p className="mt-1 flex items-center justify-end gap-1">
              <span className="text-[11px] leading-none" style={{ color: muted }}>
                {data.timestamp}
              </span>
              {outgoing ? (
                <ReadTicks
                  status={data.readStatus}
                  readColor={ACCENT_DARK}
                  mutedColor={dark ? "#7f91a4" : "#9aa7b1"}
                />
              ) : null}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 px-3 pb-3 pt-1">
        <div
          className="flex flex-1 items-center gap-2 rounded-full px-3 py-2 shadow-sm"
          style={{ backgroundColor: dark ? "#17212b" : "#ffffff" }}
        >
          <Smile
            aria-hidden="true"
            className="size-5 shrink-0"
            style={{ color: dark ? "#7f91a4" : "#707579" }}
          />
          <span className="flex-1 text-sm" style={{ color: dark ? "#7f91a4" : "#707579" }}>
            Message
          </span>
          <Paperclip
            aria-hidden="true"
            className="size-5 shrink-0"
            style={{ color: dark ? "#7f91a4" : "#707579" }}
          />
        </div>
        <span
          className="inline-flex rounded-full p-2.5 text-white shadow-sm"
          style={{ backgroundColor: accent }}
        >
          <Mic aria-hidden="true" className="size-5" />
        </span>
      </div>
    </div>
  );
}
