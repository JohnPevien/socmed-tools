'use client';

import { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";

function extractVideoId(url: string): string | null {
  try {
    const parsed = new URL(url);

    // youtu.be/<id>
    if (parsed.hostname === "youtu.be") {
      return parsed.pathname.split("/")[1] || null;
    }

    // youtube.com/watch?v=<id>
    if (parsed.searchParams.has("v")) {
      return parsed.searchParams.get("v");
    }

    // /embed/<id> or /shorts/<id>
    const pathSegments = parsed.pathname.split("/").filter(Boolean);
    if (pathSegments.length >= 2 && ["embed", "shorts"].includes(pathSegments[0])) {
      return pathSegments[1];
    }

    // /v/<id>
    if (pathSegments.length >= 2 && pathSegments[0] === "v") {
      return pathSegments[1];
    }
  } catch {
    // invalid URL
  }
  return null;
}

const THUMB_SUFFIXES = [
  { key: "maxresdefault", label: "Max Res", file: "maxresdefault.jpg" }, // max resolution
  { key: "sddefault", label: "SD", file: "sddefault.jpg" }, // 640×480
  { key: "hqdefault", label: "High", file: "hqdefault.jpg" }, // 480×360
  { key: "mqdefault", label: "Medium", file: "mqdefault.jpg" }, // 320×180
  { key: "default", label: "Default", file: "default.jpg" }, // 120×90
];

export default function ThumbnailGrabber() {
  const [url, setUrl] = useState("");
  const videoId = useMemo(() => extractVideoId(url.trim()), [url]);
  const thumbnails = useMemo(() => {
    if (!videoId) return [] as { label: string; url: string }[];
    return THUMB_SUFFIXES.map((s) => ({
      label: s.label,
      url: `https://img.youtube.com/vi/${videoId}/${s.file}`,
    }));
  }, [videoId]);

  return (
    <section className="mx-auto max-w-3xl p-4">
      <h1 className="mb-6 text-3xl font-bold">YouTube Thumbnail Grabber</h1>

      <div className="mb-8 flex flex-col gap-2">
        <label htmlFor="yt-url" className="font-medium">
          YouTube URL
        </label>
        <Input
          id="yt-url"
          placeholder="e.g. https://www.youtube.com/watch?v=XqZsoesa55w"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          autoComplete="off"
        />
      </div>

      {videoId && thumbnails.length > 0 ? (
        <div className="flex flex-col gap-8">
          {thumbnails.map((t) => (
            <figure key={t.label} className="flex flex-col items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t.url} alt={`${t.label} thumbnail`} className="w-full rounded shadow" />
              <a
                href={t.url}
                download={`youtube-thumb-${videoId}-${t.label}.jpg`}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "secondary", size: "sm" })}
              >
                Download {t.label}
              </a>
            </figure>
          ))}
        </div>
      ) : url.trim() !== "" ? (
        <p className="text-destructive">Enter a valid YouTube URL to see the thumbnails</p>
      ) : null}
    </section>
  );
}
