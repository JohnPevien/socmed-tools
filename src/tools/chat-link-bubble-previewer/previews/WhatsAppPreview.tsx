import { ArrowLeft, Camera, Mic, MoreVertical, Paperclip, Phone, Smile, Video } from "lucide-react";
import { truncateChatText } from "../helpers";
import type { ChatPreviewData } from "./types";
import { Avatar, ReadTicks } from "./shared";

const DOT_PATTERN_LIGHT = "radial-gradient(circle, rgb(0 0 0 / 0.055) 1px, transparent 1.6px)";
const DOT_PATTERN_DARK = "radial-gradient(circle, rgb(255 255 255 / 0.035) 1px, transparent 1.6px)";

export function WhatsAppPreview({ data }: { data: ChatPreviewData }) {
  const dark = data.theme === "dark";
  const outgoing = data.direction === "outgoing";
  const hasImage = Boolean(data.previewImage);
  const large = data.cardLayout === "large" && hasImage;
  const bubbleBg = outgoing
    ? dark
      ? "#005c4b"
      : "#d9fdd3"
    : dark
      ? "#202c33"
      : "#ffffff";
  const bubbleText = dark ? "#e9edef" : "#111b21";
  const muted = dark ? "rgb(233 237 239 / 0.65)" : "rgb(17 27 33 / 0.62)";
  const title = truncateChatText(data.linkTitle.trim() || data.domain || data.url, 90);
  const description = truncateChatText(data.linkDescription.trim(), 160);

  const cardText = (
    <div className="min-w-0">
      <p className="line-clamp-2 text-[13px] font-semibold leading-snug">{title}</p>
      {description ? (
        <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug" style={{ color: muted }}>
          {description}
        </p>
      ) : null}
      <p className="mt-1 flex items-center gap-1 text-[11px] leading-tight" style={{ color: muted }}>
        {data.favicon ? (
          <img src={data.favicon} alt="" className="size-3.5 shrink-0 rounded-[3px] object-contain" />
        ) : null}
        <span className="truncate">{data.siteName.trim() || data.domain}</span>
      </p>
    </div>
  );

  return (
    <div
      className="w-[340px] overflow-hidden rounded-[28px] border border-black/10 shadow-xl"
      style={{
        backgroundColor: dark ? "#0b141a" : "#efeae2",
        backgroundImage: dark ? DOT_PATTERN_DARK : DOT_PATTERN_LIGHT,
        backgroundSize: "18px 18px",
      }}
    >
      <div
        className="flex items-center gap-2 px-3 py-2.5 text-white"
        style={{ backgroundColor: dark ? "#202c33" : "#008069" }}
      >
        <ArrowLeft aria-hidden="true" className="size-5 shrink-0" />
        <Avatar
          name={data.contactName}
          className="size-9 text-[13px]"
          style={{ backgroundColor: dark ? "#00a884" : "#ffffff33" }}
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-medium leading-tight">
            {data.contactName.trim() || "Contact"}
          </p>
          <p className="text-[11px] leading-tight opacity-80">online</p>
        </div>
        <Video aria-hidden="true" className="size-5 shrink-0 opacity-90" />
        <Phone aria-hidden="true" className="size-[18px] shrink-0 opacity-90" />
        <MoreVertical aria-hidden="true" className="size-5 shrink-0 opacity-90" />
      </div>

      <div className="px-3 py-4">
        <div className="mb-3 flex justify-center">
          <span
            className="rounded-md px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide shadow-sm"
            style={{
              backgroundColor: dark ? "#182229" : "#ffffff",
              color: dark ? "#8696a0" : "#54656f",
            }}
          >
            Today
          </span>
        </div>

        <div className={outgoing ? "flex justify-end" : "flex justify-start"}>
          <div
            className="isolate relative max-w-[86%] rounded-lg px-2.5 pb-1.5 pt-2 shadow-[0_1px_1px_rgb(0_0_0/0.13)]"
            style={{ backgroundColor: bubbleBg, color: bubbleText }}
          >
            <span
              aria-hidden="true"
              className={
                outgoing
                  ? "absolute -right-1 top-1.5 size-3 rotate-45 rounded-[2px]"
                  : "absolute -left-1 top-1.5 size-3 rotate-45 rounded-[2px]"
              }
              style={{ backgroundColor: bubbleBg, zIndex: -1 }}
            />
            {data.messageText.trim() ? (
              <p className="mb-1.5 whitespace-pre-wrap break-words text-[13.5px] leading-snug">
                {data.messageText}
              </p>
            ) : null}

            <div
              className="overflow-hidden rounded-md"
              style={{ backgroundColor: dark ? "rgb(255 255 255 / 0.09)" : "rgb(0 0 0 / 0.07)" }}
            >
              {large ? (
                <>
                  <img
                    src={data.previewImage}
                    alt=""
                    className="aspect-[1.91/1] w-full object-cover"
                  />
                  <div className="px-2.5 py-2">{cardText}</div>
                </>
              ) : hasImage ? (
                <div className="flex items-start gap-2 p-2">
                  <img
                    src={data.previewImage}
                    alt=""
                    className="size-16 shrink-0 rounded-md object-cover"
                  />
                  {cardText}
                </div>
              ) : (
                <div className="p-2.5">{cardText}</div>
              )}
            </div>

            {data.url.trim() ? (
              <p
                className="mt-1.5 break-all text-[13px] leading-snug underline decoration-1 underline-offset-2"
                style={{ color: dark ? "#53bdeb" : "#027eb5" }}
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
                  readColor="#53bdeb"
                  mutedColor={dark ? "#8696a0" : "#667781"}
                />
              ) : null}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 px-3 pb-3 pt-1">
        <div
          className="flex flex-1 items-center gap-2 rounded-full py-2 pl-3 pr-2 shadow-sm"
          style={{ backgroundColor: dark ? "#202c33" : "#ffffff" }}
        >
          <Smile
            aria-hidden="true"
            className="size-5 shrink-0"
            style={{ color: dark ? "#8696a0" : "#54656f" }}
          />
          <span
            className="flex-1 text-sm"
            style={{ color: dark ? "#8696a0" : "#667781" }}
          >
            Message
          </span>
          <Paperclip
            aria-hidden="true"
            className="size-5 shrink-0"
            style={{ color: dark ? "#8696a0" : "#54656f" }}
          />
          <Camera
            aria-hidden="true"
            className="size-5 shrink-0"
            style={{ color: dark ? "#8696a0" : "#54656f" }}
          />
        </div>
        <span
          className="inline-flex rounded-full p-2.5 text-white shadow-sm"
          style={{ backgroundColor: "#00a884" }}
        >
          <Mic aria-hidden="true" className="size-5" />
        </span>
      </div>
    </div>
  );
}
