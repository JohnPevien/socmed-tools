import {
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  BadgeCheck,
  Bookmark,
  Camera,
  Clapperboard,
  Compass,
  Heart,
  Home,
  MessageCircle,
  MessageSquare,
  MoreVertical,
  Music2,
  Pause,
  Play,
  Plus,
  Search,
  Share2,
  User,
  Volume2,
  VolumeX,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { ImageDropzone, type ImageDropzoneMeta } from "@/components/shared/ImageDropzone";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  evaluateVerticalMedia,
  getSafeZoneInsets,
  type SafeZonePlatform,
} from "./helpers";

type ToolState = {
  platform: SafeZonePlatform;
  mediaSrc: string;
  mediaKind: "image" | "video" | "";
  mediaName: string;
  mediaWidth: number;
  mediaHeight: number;
  handle: string;
  caption: string;
  audioTrack: string;
  likeCount: string;
  commentCount: string;
  shareCount: string;
  saveCount: string;
  avatarDataUrl: string;
  showTopBar: boolean;
  showRightRail: boolean;
  showBottomBlock: boolean;
  showSafeMask: boolean;
  showAnnotations: boolean;
  maskOpacity: number;
  showTestCaption: boolean;
  testCaption: string;
  testCaptionX: number;
  testCaptionY: number;
};

const DEFAULT_STATE: ToolState = {
  platform: "tiktok",
  mediaSrc: "",
  mediaKind: "",
  mediaName: "",
  mediaWidth: 0,
  mediaHeight: 0,
  handle: "@yourhandle",
  caption: "POV: your caption stays readable in every safe zone #fyp",
  audioTrack: "Original audio - your sound",
  likeCount: "12.4K",
  commentCount: "318",
  shareCount: "1,024",
  saveCount: "2,431",
  avatarDataUrl: "",
  showTopBar: true,
  showRightRail: true,
  showBottomBlock: true,
  showSafeMask: true,
  showAnnotations: true,
  maskOpacity: 45,
  showTestCaption: true,
  testCaption: "Your subtitle text here - drag me into the safe zone!",
  testCaptionX: 10,
  testCaptionY: 58,
};

const PLATFORM_OPTIONS: { value: SafeZonePlatform; label: string }[] = [
  { value: "tiktok", label: "TikTok" },
  { value: "reels", label: "Instagram Reels" },
  { value: "shorts", label: "YouTube Shorts" },
  { value: "universal", label: "All-Platform Universal Safe Zone" },
];

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const rounded = Math.floor(seconds);
  const minutes = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

interface ToggleRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

function ToggleRow({ id, label, description, checked, onCheckedChange }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <Label htmlFor={id}>{label}</Label>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

export default function ShortVideoSafeZonePreviewer() {
  const { state, setState, updateField, reset, buildShareLink } = useToolState(
    "short-video-safe-zone-previewer",
    DEFAULT_STATE,
  );
  const { profile } = useBrandProfile();
  const previewRef = useRef<HTMLDivElement | null>(null);
  const phoneRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const draggingCaptionRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [captureNotice, setCaptureNotice] = useState<string | null>(null);

  const insets = getSafeZoneInsets(state.platform);
  const isVideo = state.mediaKind === "video" && Boolean(state.mediaSrc);
  const hasMedia = Boolean(state.mediaSrc);
  const mediaEvaluation =
    state.mediaWidth > 0 && state.mediaHeight > 0
      ? evaluateVerticalMedia(state.mediaWidth, state.mediaHeight)
      : null;

  const handleMediaChange = (dataUrl: string | null, meta?: ImageDropzoneMeta) => {
    setCaptureNotice(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    if (!dataUrl) {
      setState((prev) => ({
        ...prev,
        mediaSrc: "",
        mediaKind: "",
        mediaName: "",
        mediaWidth: 0,
        mediaHeight: 0,
      }));
      return;
    }
    const fileType = meta?.file.type ?? "";
    const kind: ToolState["mediaKind"] = fileType.startsWith("video/")
      ? "video"
      : fileType.startsWith("image/")
        ? "image"
        : dataUrl.startsWith("data:video") || /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(dataUrl)
          ? "video"
          : "image";
    setState((prev) => ({
      ...prev,
      mediaSrc: dataUrl,
      mediaKind: kind,
      mediaName: meta?.name ?? prev.mediaName,
      mediaWidth: meta?.width ?? prev.mediaWidth,
      mediaHeight: meta?.height ?? prev.mediaHeight,
    }));
  };

  const handleApplyBrand = () => {
    const brandHandle = profile.handle.trim();
    setState((prev) => ({
      ...prev,
      handle: brandHandle
        ? brandHandle.startsWith("@")
          ? brandHandle
          : `@${brandHandle}`
        : prev.handle,
      avatarDataUrl: profile.avatarDataUrl || prev.avatarDataUrl,
    }));
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setCaptureNotice(null);
    reset();
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => setIsPlaying(false));
    } else {
      video.pause();
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (video) video.muted = nextMuted;
  };

  const handleScrub = (value: number) => {
    setCurrentTime(value);
    if (videoRef.current) videoRef.current.currentTime = value;
  };

  const captureCurrentFrame = () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || video.videoWidth === 0) {
      setCaptureNotice("Play the video for a moment, then capture a frame.");
      return;
    }
    try {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas unavailable");
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const frameDataUrl = canvas.toDataURL("image/png");
      video.pause();
      setIsPlaying(false);
      setState((prev) => ({
        ...prev,
        mediaSrc: frameDataUrl,
        mediaKind: "image",
        mediaName: prev.mediaName
          ? `${prev.mediaName.replace(/\.[^.]+$/, "")}-frame.png`
          : "video-frame.png",
        mediaWidth: canvas.width,
        mediaHeight: canvas.height,
      }));
      setCaptureNotice(
        "Frame captured as a still image - Export PNG now captures this exact frame.",
      );
    } catch {
      setCaptureNotice("Could not capture this frame (the video may be protected).");
    }
  };

  const handleCaptionPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    draggingCaptionRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleCaptionPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingCaptionRef.current || !phoneRef.current) return;
    const rect = phoneRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setState((prev) => ({
      ...prev,
      testCaptionX: Math.min(85, Math.max(2, x - 12)),
      testCaptionY: Math.min(88, Math.max(4, y - 3)),
    }));
  };

  const endCaptionDrag = () => {
    draggingCaptionRef.current = false;
  };

  const maskOpacityValue = state.maskOpacity / 100;
  const annotationClass =
    "pointer-events-none absolute z-20 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white shadow";

  const safeMaskNode = state.showSafeMask ? (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
      <div
        className="absolute inset-x-0 top-0 bg-red-500"
        style={{ height: `${insets.topPct}%`, opacity: maskOpacityValue }}
      />
      <div
        className="absolute inset-x-0 bottom-0 bg-red-500"
        style={{ height: `${insets.bottomPct}%`, opacity: maskOpacityValue }}
      />
      <div
        className="absolute right-0 bg-red-500"
        style={{
          width: `${insets.rightPct}%`,
          top: `${insets.topPct}%`,
          bottom: `${insets.bottomPct}%`,
          opacity: maskOpacityValue,
        }}
      />
      <div
        className="absolute left-0 bg-red-500"
        style={{
          width: `${insets.leftPct}%`,
          top: `${insets.topPct}%`,
          bottom: `${insets.bottomPct}%`,
          opacity: maskOpacityValue,
        }}
      />
      <div
        className="absolute rounded-sm border-2 border-dashed border-green-400"
        style={{
          top: `${insets.topPct}%`,
          bottom: `${insets.bottomPct}%`,
          left: `${insets.leftPct}%`,
          right: `${insets.rightPct}%`,
        }}
      />
      {state.showAnnotations ? (
        <>
          <span
            className={annotationClass}
            style={{
              top: `${insets.topPct / 2}%`,
              left: "50%",
              transform: "translate(-50%, -50%)",
            }}
          >
            Top {insets.topPx}px
          </span>
          <span
            className={annotationClass}
            style={{
              top: `${100 - insets.bottomPct / 2}%`,
              left: "50%",
              transform: "translate(-50%, -50%)",
            }}
          >
            Bottom {insets.bottomPx}px
          </span>
          <span
            className={annotationClass}
            style={{
              right: `${insets.rightPct / 2}%`,
              top: "50%",
              transform: "translate(50%, -50%)",
            }}
          >
            Right {insets.rightPx}px
          </span>
          <span
            className={annotationClass}
            style={{
              left: `${insets.leftPct / 2}%`,
              top: "50%",
              transform: "translate(-50%, -50%)",
            }}
          >
            Left {insets.leftPx}px
          </span>
        </>
      ) : null}
    </div>
  ) : null;

  const topBarNode = state.showTopBar ? (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/55 to-transparent px-3 pb-5 pt-3 text-white">
      {state.platform === "reels" ? (
        <div className="flex items-center justify-between">
          <span className="text-base font-bold tracking-tight drop-shadow">Reels</span>
          <Camera aria-hidden="true" className="size-5 drop-shadow" />
        </div>
      ) : state.platform === "shorts" ? (
        <div className="flex items-center justify-between">
          <Search aria-hidden="true" className="size-5 drop-shadow" />
          <span className="flex items-center gap-1 text-sm font-semibold drop-shadow">
            <Zap aria-hidden="true" className="size-4 fill-white" />
            Shorts
          </span>
          <MoreVertical aria-hidden="true" className="size-5 drop-shadow" />
        </div>
      ) : (
        <div className="flex items-center justify-between text-[13px]">
          <span className="w-6" aria-hidden="true" />
          <span className="flex items-center gap-3 drop-shadow">
            <span className="font-medium text-white/80">Following</span>
            <span className="border-b-2 border-white pb-0.5 font-bold">For You</span>
          </span>
          <Search aria-hidden="true" className="size-5 drop-shadow" />
        </div>
      )}
    </div>
  ) : null;

  const renderRailAction = (Icon: LucideIcon, count: string, label: string) => (
    <div className="flex flex-col items-center gap-0.5 text-white" aria-label={label}>
      <Icon aria-hidden="true" className="size-7 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" />
      <span className="text-[11px] font-semibold leading-none drop-shadow">
        {count || "0"}
      </span>
    </div>
  );

  const avatarInitial = (state.handle.replace(/^@/, "").charAt(0) || "Y").toUpperCase();

  const rightRailNode = state.showRightRail ? (
    <div
      className="pointer-events-none absolute right-1.5 z-20 flex flex-col items-center gap-3.5"
      style={{ bottom: `calc(${insets.bottomPct.toFixed(2)}% + 10px)` }}
    >
      <div className="relative mb-1 flex flex-col items-center">
        <div className="flex size-10 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-fuchsia-500 to-amber-400 text-sm font-bold text-white ring-2 ring-white">
          {state.avatarDataUrl ? (
            <img src={state.avatarDataUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            avatarInitial
          )}
        </div>
        <span className="absolute -bottom-1.5 flex size-4 items-center justify-center rounded-full bg-rose-500 text-white ring-2 ring-neutral-900">
          <Plus aria-hidden="true" className="size-3" />
        </span>
      </div>
      {renderRailAction(Heart, state.likeCount, "Likes")}
      {renderRailAction(MessageCircle, state.commentCount, "Comments")}
      {renderRailAction(Bookmark, state.saveCount, "Saves")}
      {renderRailAction(Share2, state.shareCount, "Shares")}
      <div
        aria-hidden="true"
        className="flex size-9 animate-spin items-center justify-center rounded-full bg-neutral-800 text-white ring-2 ring-white/80 [animation-duration:3s]"
      >
        <Music2 className="size-4" />
      </div>
    </div>
  ) : null;

  const navItems: { icon: LucideIcon; label: string; active?: boolean }[] =
    state.platform === "reels"
      ? [
          { icon: Home, label: "Home" },
          { icon: Search, label: "Search" },
          { icon: Plus, label: "Create" },
          { icon: Clapperboard, label: "Reels", active: true },
          { icon: User, label: "Profile" },
        ]
      : state.platform === "shorts"
        ? [
            { icon: Home, label: "Home" },
            { icon: Zap, label: "Shorts", active: true },
            { icon: Plus, label: "Create" },
            { icon: Play, label: "Subs" },
            { icon: User, label: "You" },
          ]
        : [
            { icon: Home, label: "Home", active: true },
            { icon: Compass, label: "Discover" },
            { icon: Plus, label: "Create" },
            { icon: MessageSquare, label: "Inbox" },
            { icon: User, label: "Me" },
          ];

  const bottomBlockNode = state.showBottomBlock ? (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 text-white">
      <div className="bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3 pb-1 pt-10">
        <div style={{ paddingRight: `${Math.max(insets.rightPct, 16).toFixed(2)}%` }}>
          <p className="flex items-center gap-1 text-[13px] font-semibold drop-shadow">
            {state.handle || "@yourhandle"}
            <BadgeCheck
              aria-hidden="true"
              className="size-3.5 fill-sky-500 text-white"
            />
          </p>
          <p className="mt-1 line-clamp-2 text-[12px] leading-snug drop-shadow">
            {state.caption}
            {state.caption.length > 45 ? (
              <span className="font-medium text-white/70"> ...more</span>
            ) : null}
          </p>
          <p className="mt-1.5 flex max-w-full items-center gap-1.5 text-[11px] drop-shadow">
            <Music2 aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="truncate">{state.audioTrack || "Original audio"}</span>
          </p>
        </div>
      </div>
      <nav
        aria-label="App navigation"
        className="flex h-12 items-center justify-around bg-black/85 px-2 text-[10px]"
      >
        {navItems.map((item) => (
          <span
            key={item.label}
            className={cn(
              "flex flex-col items-center gap-0.5",
              item.active ? "font-bold text-white" : "text-white/70",
              item.label === "Create" &&
                "rounded-md bg-white px-2 py-1 text-black [&>*:first-child]:size-4",
            )}
          >
            <item.icon aria-hidden="true" className="size-5" />
            {item.label === "Create" ? null : item.label}
          </span>
        ))}
      </nav>
    </div>
  ) : null;

  const controls = (
    <>
      <section aria-label="Media upload" className="space-y-2">
        <h2 className="text-sm font-semibold">9:16 media</h2>
        <ImageDropzone
          value={state.mediaSrc || null}
          onChange={handleMediaChange}
          accept="image/*,video/*"
          allowVideo={true}
          label="Upload 9:16 video or image"
          hint="Drag & drop or click to browse (image or video)"
        />
        {mediaEvaluation ? (
          <p className="text-xs text-muted-foreground">
            {state.mediaWidth} x {state.mediaHeight}px - {mediaEvaluation.label}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            No media yet - the demo frame uses the green safe zone and the
            draggable test caption below.
          </p>
        )}
      </section>

      <section aria-label="Caption and counts" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Handle, caption &amp; counts</h2>
          <Button variant="outline" size="sm" onClick={handleApplyBrand}>
            Apply Brand
          </Button>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sv-handle">Handle</Label>
          <Input
            id="sv-handle"
            value={state.handle}
            onChange={(event) => updateField("handle", event.target.value)}
            placeholder="@yourhandle"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sv-caption">Caption</Label>
          <Textarea
            id="sv-caption"
            rows={3}
            value={state.caption}
            onChange={(event) => updateField("caption", event.target.value)}
            placeholder="Write a caption that survives the bottom UI…"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sv-audio">Audio track</Label>
          <Input
            id="sv-audio"
            value={state.audioTrack}
            onChange={(event) => updateField("audioTrack", event.target.value)}
            placeholder="Original audio - your sound"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="sv-likes">Likes</Label>
            <Input
              id="sv-likes"
              value={state.likeCount}
              onChange={(event) => updateField("likeCount", event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sv-comments">Comments</Label>
            <Input
              id="sv-comments"
              value={state.commentCount}
              onChange={(event) => updateField("commentCount", event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sv-saves">Saves</Label>
            <Input
              id="sv-saves"
              value={state.saveCount}
              onChange={(event) => updateField("saveCount", event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sv-shares">Shares</Label>
            <Input
              id="sv-shares"
              value={state.shareCount}
              onChange={(event) => updateField("shareCount", event.target.value)}
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {profile.handle
            ? `Brand preset: ${profile.handle.startsWith("@") ? profile.handle : `@${profile.handle}`} - use Apply Brand to copy it and the brand avatar.`
            : "No brand handle saved yet - set one in the brand drawer, then Apply Brand copies it here."}
        </p>
      </section>

      <section aria-label="UI overlays" className="space-y-3">
        <h2 className="text-sm font-semibold">UI overlays</h2>
        <ToggleRow
          id="sv-toggle-topbar"
          label="Top bar"
          description="Following / For You, Reels header, or Shorts header."
          checked={state.showTopBar}
          onCheckedChange={(checked) => updateField("showTopBar", checked)}
        />
        <ToggleRow
          id="sv-toggle-rail"
          label="Right action rail"
          description="Profile, like, comment, save, share, and spinning disc."
          checked={state.showRightRail}
          onCheckedChange={(checked) => updateField("showRightRail", checked)}
        />
        <ToggleRow
          id="sv-toggle-bottom"
          label="Bottom caption & username block"
          description="Handle, caption, audio bar, and app nav bar."
          checked={state.showBottomBlock}
          onCheckedChange={(checked) => updateField("showBottomBlock", checked)}
        />
        <ToggleRow
          id="sv-toggle-mask"
          label="Danger / safe-zone mask"
          description="Red danger margins with a green dashed safe outline."
          checked={state.showSafeMask}
          onCheckedChange={(checked) => updateField("showSafeMask", checked)}
        />
        <ToggleRow
          id="sv-toggle-annotations"
          label="Pixel annotations"
          description="1080x1920 reference pixel labels on each danger edge."
          checked={state.showAnnotations}
          onCheckedChange={(checked) => updateField("showAnnotations", checked)}
        />
        <Slider
          id="sv-mask-opacity"
          label="Danger mask opacity"
          valueLabel={`${state.maskOpacity}%`}
          min={0}
          max={80}
          step={1}
          value={state.maskOpacity}
          disabled={!state.showSafeMask}
          onChange={(event) =>
            updateField("maskOpacity", Number(event.target.value))
          }
        />
      </section>

      <section aria-label="Test caption overlay" className="space-y-3">
        <h2 className="text-sm font-semibold">Test caption overlay</h2>
        <ToggleRow
          id="sv-toggle-test-caption"
          label="Show test caption"
          description="Subtitle-style text you can drag inside the phone frame."
          checked={state.showTestCaption}
          onCheckedChange={(checked) => updateField("showTestCaption", checked)}
        />
        <div className="space-y-1.5">
          <Label htmlFor="sv-test-caption">Caption text</Label>
          <Input
            id="sv-test-caption"
            value={state.testCaption}
            onChange={(event) => updateField("testCaption", event.target.value)}
            placeholder="Type a subtitle to test placement…"
          />
        </div>
        <Slider
          id="sv-test-caption-x"
          label="Caption horizontal position"
          valueLabel={`${Math.round(state.testCaptionX)}%`}
          min={2}
          max={85}
          step={1}
          value={state.testCaptionX}
          disabled={!state.showTestCaption}
          onChange={(event) =>
            updateField("testCaptionX", Number(event.target.value))
          }
        />
        <Slider
          id="sv-test-caption-y"
          label="Caption vertical position"
          valueLabel={`${Math.round(state.testCaptionY)}%`}
          min={4}
          max={88}
          step={1}
          value={state.testCaptionY}
          disabled={!state.showTestCaption}
          onChange={(event) =>
            updateField("testCaptionY", Number(event.target.value))
          }
        />
        <p className="text-xs text-muted-foreground">
          Tip: drag the caption directly in the preview, or nudge it with the
          sliders. Keep it inside the green dashed safe zone.
        </p>
      </section>

      <section aria-label="Safe zone measurements" className="space-y-2">
        <h2 className="text-sm font-semibold">Safe zone (1080 x 1920 ref)</h2>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
          <div>
            <dt className="text-muted-foreground">Top danger</dt>
            <dd className="font-mono font-medium">{insets.topPx}px</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Bottom danger</dt>
            <dd className="font-mono font-medium">{insets.bottomPx}px</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Right rail</dt>
            <dd className="font-mono font-medium">{insets.rightPx}px</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Left margin</dt>
            <dd className="font-mono font-medium">{insets.leftPx}px</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Safe area</dt>
            <dd className="font-mono font-medium">
              {insets.safeWidthPx} x {insets.safeHeightPx}px
            </dd>
          </div>
        </dl>
        {state.platform === "universal" ? (
          <p className="text-xs text-muted-foreground">
            Universal overlaps the largest danger margin on every edge across
            TikTok, Reels, and Shorts, so one edit stays safe everywhere.
          </p>
        ) : null}
      </section>
    </>
  );

  const platformSwitcher = (
    <div
      role="group"
      aria-label="Preview platform"
      className="flex flex-wrap items-center gap-1.5"
    >
      {PLATFORM_OPTIONS.map((option) => (
        <Button
          key={option.value}
          type="button"
          size="sm"
          variant={state.platform === option.value ? "default" : "outline"}
          aria-pressed={state.platform === option.value}
          onClick={() => updateField("platform", option.value)}
        >
          {option.label}
        </Button>
      ))}
    </div>
  );

  const testCaptionNode =
    state.showTestCaption && state.testCaption.trim() ? (
      <div
        role="button"
        tabIndex={0}
        aria-label="Test caption overlay - drag to move"
        title="Drag to move"
        className="absolute z-30 max-w-[72%] cursor-grab touch-none select-none active:cursor-grabbing"
        style={{
          left: `${state.testCaptionX}%`,
          top: `${state.testCaptionY}%`,
        }}
        onPointerDown={handleCaptionPointerDown}
        onPointerMove={handleCaptionPointerMove}
        onPointerUp={endCaptionDrag}
        onPointerCancel={endCaptionDrag}
        onKeyDown={(event) => {
          const step = 2;
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            updateField("testCaptionX", Math.max(2, state.testCaptionX - step));
          } else if (event.key === "ArrowRight") {
            event.preventDefault();
            updateField("testCaptionX", Math.min(85, state.testCaptionX + step));
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            updateField("testCaptionY", Math.max(4, state.testCaptionY - step));
          } else if (event.key === "ArrowDown") {
            event.preventDefault();
            updateField("testCaptionY", Math.min(88, state.testCaptionY + step));
          }
        }}
      >
        <span className="block rounded bg-black/60 px-2 py-1 text-[13px] font-semibold leading-snug text-white shadow-lg">
          {state.testCaption}
        </span>
      </div>
    ) : null;

  const preview = (
    <div className="flex flex-col items-center">
      <div ref={previewRef} className="w-fit bg-transparent p-1">
        <div
          ref={phoneRef}
          className="relative h-[640px] w-[360px] overflow-hidden rounded-[28px] bg-neutral-950 text-white shadow-2xl ring-1 ring-black/60"
          style={{ aspectRatio: "9 / 16" }}
        >
          {isVideo ? (
            <video
              ref={videoRef}
              key={state.mediaSrc}
              src={state.mediaSrc}
              className="absolute inset-0 h-full w-full cursor-pointer object-cover"
              playsInline
              loop
              muted={isMuted}
              onClick={togglePlay}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onLoadedMetadata={(event) => {
                setDuration(event.currentTarget.duration || 0);
                setCurrentTime(event.currentTarget.currentTime || 0);
              }}
              onTimeUpdate={(event) =>
                setCurrentTime(event.currentTarget.currentTime || 0)
              }
            />
          ) : hasMedia ? (
            <img
              src={state.mediaSrc}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-neutral-900 via-indigo-950 to-neutral-900 px-8 text-center"
            >
              <Clapperboard className="size-12 text-white/50" />
              <p className="text-sm font-semibold text-white/90">Demo 9:16 frame</p>
              <p className="text-xs leading-relaxed text-white/60">
                Upload a vertical video or image to preview it under the real
                platform UI. Use the test caption to check subtitle placement.
              </p>
            </div>
          )}

          {safeMaskNode}
          {topBarNode}
          {rightRailNode}
          {bottomBlockNode}
          {testCaptionNode}
        </div>
      </div>

      {isVideo ? (
        <div className="mt-3 w-[360px] space-y-2 rounded-xl border bg-card p-3 text-foreground shadow-sm">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="default"
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause video" : "Play video"}
            >
              {isPlaying ? (
                <Pause aria-hidden="true" />
              ) : (
                <Play aria-hidden="true" />
              )}
              {isPlaying ? "Pause" : "Play"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={toggleMute}
              aria-label={isMuted ? "Unmute video" : "Mute video"}
            >
              {isMuted ? (
                <VolumeX aria-hidden="true" />
              ) : (
                <Volume2 aria-hidden="true" />
              )}
              {isMuted ? "Unmute" : "Mute"}
            </Button>
            <span className="ml-auto text-xs tabular-nums text-muted-foreground">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>
          <Slider
            id="sv-video-timeline"
            aria-label="Seek video timeline"
            min={0}
            max={duration || 0}
            step={0.1}
            value={currentTime}
            disabled={!duration}
            onChange={(event) => handleScrub(Number(event.target.value))}
          />
          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={captureCurrentFrame}
            >
              <Camera aria-hidden="true" />
              Capture Current Frame
            </Button>
            <span className="text-xs text-muted-foreground">for PNG export</span>
          </div>
          {captureNotice ? (
            <p aria-live="polite" className="text-xs text-muted-foreground">
              {captureNotice}
            </p>
          ) : null}
        </div>
      ) : captureNotice && state.mediaKind === "image" ? (
        <p
          aria-live="polite"
          className="mt-3 w-[360px] rounded-xl border bg-card p-3 text-xs text-muted-foreground"
        >
          {captureNotice}
        </p>
      ) : null}
    </div>
  );

  return (
    <PreviewWorkspace
      title="TikTok / Reels / Shorts Safe-Zone Previewer"
      description="Preview 9:16 video or images under TikTok, Instagram Reels, and YouTube Shorts UI - keep captions, logos, and faces inside the safe zone."
      badge="9:16"
      controls={controls}
      preview={preview}
      previewRef={previewRef}
      exportFilename={`safe-zone-${state.platform}-9x16.png`}
      onShare={buildShareLink}
      onReset={handleReset}
      onApplyBrand={handleApplyBrand}
      toolbarExtra={platformSwitcher}
    />
  );
}
