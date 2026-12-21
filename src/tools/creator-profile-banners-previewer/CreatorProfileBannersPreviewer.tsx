import {
  useId,
  useRef,
  type ChangeEvent,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  BadgeCheck,
  Building2,
  Code,
  Ellipsis,
  Gem,
  GitFork,
  Globe,
  ImagePlus,
  MapPin,
  Maximize,
  MessageSquare,
  Moon,
  Pencil,
  Play,
  Star,
  Sun,
  Users,
  Volume2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { PreviewWorkspace } from "@/components/shared/PreviewWorkspace";
import { useBrandProfile } from "@/lib/brand-context";
import { useToolState } from "@/lib/use-tool-state";
import { cn } from "@/lib/utils";
import {
  DISCORD_STATUS_OPTIONS,
  evaluateCreatorAsset,
  getCreatorTargetSpec,
  getDiscordStatusMeta,
  type CreatorPlatform,
  type DiscordStatus,
} from "./helpers";

type PreviewTheme = "dark" | "light";

interface CreatorState extends Record<string, unknown> {
  platform: CreatorPlatform;
  twitchSubMode: "profile-banner" | "offline";
  githubSubMode: "social-preview" | "profile-sidebar";
  showSafeZones: boolean;
  theme: PreviewTheme;
  bannerImage: string;
  bannerWidth: number;
  bannerHeight: number;
  bannerName: string;
  avatarImage: string;
  channelName: string;
  followerCount: string;
  isLive: boolean;
  displayName: string;
  username: string;
  pronouns: string;
  aboutMe: string;
  discordStatus: DiscordStatus;
  customStatus: string;
  showCustomStatus: boolean;
  accentColor: string;
  isNitro: boolean;
  isDeveloper: boolean;
  roles: string;
  repoOwner: string;
  repoName: string;
  repoDescription: string;
  stars: string;
  forks: string;
  language: string;
  languageColor: string;
  ghName: string;
  ghHandle: string;
  ghBio: string;
  company: string;
  location: string;
  website: string;
  followers: string;
  following: string;
  ghStatusText: string;
}

const DEFAULT_STATE: CreatorState = {
  platform: "twitch",
  twitchSubMode: "profile-banner",
  githubSubMode: "social-preview",
  showSafeZones: true,
  theme: "dark",
  bannerImage: "",
  bannerWidth: 0,
  bannerHeight: 0,
  bannerName: "",
  avatarImage: "",
  channelName: "NovaPlays",
  followerCount: "128K followers",
  isLive: true,
  displayName: "Nova",
  username: "nova_plays",
  pronouns: "she/her",
  aboutMe:
    "Streamer, speedrunner, and open-source tinkerer. Schedule posted every Monday — come hang out.",
  discordStatus: "online",
  customStatus: "Ranked grind — Diamond push tonight",
  showCustomStatus: true,
  accentColor: "#5865f2",
  isNitro: true,
  isDeveloper: false,
  roles: "Streamer, Moderator, Early Supporter",
  repoOwner: "novaplays",
  repoName: "banner-safespace",
  repoDescription:
    "Preview Twitch, Discord, and GitHub banners with exact safe-zone guides before you upload.",
  stars: "1,284",
  forks: "96",
  language: "TypeScript",
  languageColor: "#3178c6",
  ghName: "Nova Reyes",
  ghHandle: "novaplays",
  ghBio: "Streaming code and shipping tools for creators.",
  company: "@creator-tools",
  location: "Portland, OR",
  website: "nova.dev",
  followers: "3,412",
  following: "187",
  ghStatusText: "Focusing on creator tooling",
};

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function Avatar({
  src,
  name,
  size,
  className,
  style,
}: {
  src: string;
  name: string;
  size: number;
  className?: string;
  style?: CSSProperties;
}) {
  if (src) {
    return (
      <img
        src={src}
        alt=""
        style={{ width: size, height: size, ...style }}
        className={cn("shrink-0 rounded-full object-cover", className)}
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size * 0.36, ...style }}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-[#9146ff] font-bold text-white",
        className,
      )}
    >
      {initials(name)}
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function SwitchField({
  label,
  checked,
  onCheckedChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  hint?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="space-y-0.5">
        <Label>{label}</Label>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        aria-label={label}
      />
    </div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-sm font-semibold tracking-tight text-foreground">
      {children}
    </h2>
  );
}

function SafeZoneLabel({ children }: { children: ReactNode }) {
  return (
    <span className="pointer-events-none absolute left-1 top-1 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-cyan-200">
      {children}
    </span>
  );
}

function TwitchBannerPreview({ state }: { state: CreatorState }) {
  return (
    <div
      className="relative w-[680px] max-w-full shrink-0 overflow-hidden rounded-lg bg-[#0e0e10] text-white shadow-lg"
      style={{ aspectRatio: "1200 / 480" }}
    >
      {state.bannerImage ? (
        <img
          src={state.bannerImage}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#2a1052] via-[#4c1d95] to-[#0e0e10]">
          <span className="absolute right-6 top-8 select-none text-7xl font-black uppercase text-white/10">
            {state.channelName || "Channel"}
          </span>
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/75 to-transparent" />

      <div className="absolute inset-x-0 top-0 flex items-center justify-between px-4 py-2 text-[11px] font-medium text-white/85">
        <span>Browse · Following</span>
        <span className="flex items-center gap-3">
          <span className="rounded bg-white/15 px-1.5 py-0.5">Log In</span>
          <span className="rounded bg-[#9146ff] px-1.5 py-0.5 text-white">
            Sign Up
          </span>
        </span>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 px-4 pb-3">
        <div className="flex min-w-0 items-end gap-3">
          <Avatar
            src={state.avatarImage}
            name={state.channelName}
            size={64}
            className="ring-4 ring-[#0e0e10]"
          />
          <div className="min-w-0 pb-0.5">
            <p className="flex items-center gap-1.5 truncate text-lg font-bold leading-tight">
              {state.channelName || "Channel name"}
              <BadgeCheck aria-hidden="true" className="size-4 shrink-0 text-[#9146ff]" />
            </p>
            <p className="flex items-center gap-2 text-xs text-white/80">
              {state.isLive ? (
                <span className="rounded bg-[#eb0400] px-1.5 py-px text-[10px] font-bold tracking-wide text-white">
                  LIVE
                </span>
              ) : null}
              <span>{state.followerCount}</span>
            </p>
          </div>
        </div>
        <div className="hidden shrink-0 gap-2 sm:flex">
          <span className="rounded bg-[#9146ff] px-3 py-1.5 text-xs font-semibold">
            Follow
          </span>
          <span className="rounded bg-white/15 px-3 py-1.5 text-xs font-semibold">
            Subscribe
          </span>
        </div>
      </div>

      {state.showSafeZones ? (
        <>
          <div className="absolute inset-x-0 top-0 h-[13%] border-b-2 border-dashed border-cyan-300/90 bg-cyan-300/10">
            <SafeZoneLabel>Top nav covers this strip</SafeZoneLabel>
          </div>
          <div className="absolute bottom-[30%] left-0 top-[13%] w-[19%] border-r-2 border-dashed border-cyan-300/90 bg-cyan-300/10">
            <SafeZoneLabel>Left UI rail</SafeZoneLabel>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-[30%] border-t-2 border-dashed border-cyan-300/90 bg-cyan-300/10">
            <SafeZoneLabel>Channel info + avatar overlap</SafeZoneLabel>
          </div>
        </>
      ) : null}
    </div>
  );
}

function TwitchOfflinePreview({ state }: { state: CreatorState }) {
  return (
    <div
      className="relative w-[680px] max-w-full shrink-0 overflow-hidden rounded-lg bg-black text-white shadow-lg"
      style={{ aspectRatio: "1920 / 1080" }}
    >
      {state.bannerImage ? (
        <img
          src={state.bannerImage}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#18181b] via-[#2a1052] to-black">
          <span className="absolute inset-0 flex items-center justify-center text-center">
            <span>
              <span className="block text-2xl font-black uppercase tracking-widest text-white/25">
                {state.channelName || "Channel"}
              </span>
              <span className="mt-1 block text-xs text-white/40">
                Offline screen artwork fills the whole player
              </span>
            </span>
          </span>
        </div>
      )}

      <div className="absolute left-[4%] top-[5%] flex w-[36%] min-w-[210px] items-center gap-3 rounded-md bg-[#18181b]/95 p-3 shadow-xl">
        <Avatar src={state.avatarImage} name={state.channelName} size={48} />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold leading-tight">
            {state.channelName || "Channel name"}
          </p>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#a970ff]">
            Offline
          </p>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex h-10 items-center gap-3 bg-black/75 px-3 text-white/85">
        <Play aria-hidden="true" className="size-4 shrink-0" />
        <div className="h-1 flex-1 rounded bg-white/25">
          <div className="h-full w-1/3 rounded bg-[#9146ff]" />
        </div>
        <Volume2 aria-hidden="true" className="size-4 shrink-0" />
        <Maximize aria-hidden="true" className="size-4 shrink-0" />
      </div>

      {state.showSafeZones ? (
        <>
          <div className="absolute left-[3%] top-[3.5%] h-[21%] w-[38%] rounded-md border-2 border-dashed border-cyan-300/90 bg-cyan-300/10">
            <SafeZoneLabel>Offline card covers this area</SafeZoneLabel>
          </div>
          <div className="absolute inset-[10%] border-2 border-dashed border-cyan-300/60">
            <SafeZoneLabel>Keep key art inside 10% margin</SafeZoneLabel>
          </div>
        </>
      ) : null}
    </div>
  );
}

const ROLE_DOT_COLORS = ["#eb459e", "#57f287", "#fee75c", "#5865f2", "#ed4245"];

function DiscordCardPreview({ state }: { state: CreatorState }) {
  const dark = state.theme === "dark";
  const cardBg = dark ? "#313338" : "#ffffff";
  const panelBg = dark ? "#2b2d31" : "#f2f3f5";
  const primaryText = dark ? "#f2f3f5" : "#313338";
  const mutedText = dark ? "#b5bac1" : "#5c5e66";
  const status = getDiscordStatusMeta(state.discordStatus);
  const roles = state.roles
    .split(",")
    .map((role) => role.trim())
    .filter(Boolean)
    .slice(0, 6);

  return (
    <div
      className="relative w-[340px] max-w-full shrink-0 overflow-hidden rounded-2xl shadow-lg"
      style={{ backgroundColor: cardBg, color: primaryText }}
    >
      <div className="relative h-[136px]" style={{ backgroundColor: state.accentColor }}>
        {state.bannerImage ? (
          <img
            src={state.bannerImage}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
        <div className="absolute right-2 top-2 flex gap-1.5">
          <span className="flex size-8 items-center justify-center rounded-full bg-black/45 text-white">
            <Pencil aria-hidden="true" className="size-4" />
          </span>
          <span className="flex size-8 items-center justify-center rounded-full bg-black/45 text-white">
            <Ellipsis aria-hidden="true" className="size-4" />
          </span>
        </div>
      </div>

      <div className="px-4 pb-4">
        <div className="relative z-10 -mt-10 flex items-end justify-between">
          <div className="relative">
            <Avatar
              src={state.avatarImage}
              name={state.displayName}
              size={80}
              style={{ boxShadow: `0 0 0 6px ${cardBg}` }}
            />
            <span
              aria-label={status.label}
              className="absolute bottom-0.5 right-0.5 size-6 rounded-full border-4"
              style={{ backgroundColor: status.color, borderColor: cardBg }}
            />
          </div>
          <span
            className="mb-1 rounded-md px-2.5 py-1 text-xs font-semibold text-white"
            style={{ backgroundColor: state.accentColor }}
          >
            Add Friend
          </span>
        </div>

        {state.showCustomStatus && state.customStatus.trim() ? (
          <div
            className="mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-sm"
            style={{ backgroundColor: panelBg, color: primaryText }}
          >
            <MessageSquare aria-hidden="true" className="size-4 shrink-0 opacity-70" />
            <span className="truncate">{state.customStatus}</span>
          </div>
        ) : null}

        <div className="mt-3">
          <p className="flex flex-wrap items-center gap-1.5 text-xl font-bold leading-tight">
            {state.displayName || "Display name"}
            {state.isNitro ? (
              <span
                aria-label="Nitro subscriber"
                className="flex size-5 items-center justify-center rounded-full bg-[#eb459e] text-white"
              >
                <Gem aria-hidden="true" className="size-3.5" />
              </span>
            ) : null}
            {state.isDeveloper ? (
              <span
                aria-label="Developer"
                className="flex size-5 items-center justify-center rounded-full bg-[#5865f2] text-white"
              >
                <Code aria-hidden="true" className="size-3.5" />
              </span>
            ) : null}
          </p>
          <p className="text-sm" style={{ color: mutedText }}>
            @{state.username || "username"}
            {state.pronouns.trim() ? (
              <span> · {state.pronouns}</span>
            ) : null}
          </p>
        </div>

        <div className="mt-3 rounded-xl p-3" style={{ backgroundColor: panelBg }}>
          <p
            className="text-[11px] font-bold uppercase tracking-wide"
            style={{ color: mutedText }}
          >
            About me
          </p>
          <p className="mt-1 text-sm leading-snug">{state.aboutMe}</p>
          {roles.length > 0 ? (
            <>
              <p
                className="mt-3 text-[11px] font-bold uppercase tracking-wide"
                style={{ color: mutedText }}
              >
                Roles
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {roles.map((role, index) => (
                  <span
                    key={`${role}-${index}`}
                    className="flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium"
                    style={{
                      backgroundColor: dark ? "#1e1f22" : "#ffffff",
                      color: primaryText,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="size-2.5 rounded-full"
                      style={{
                        backgroundColor:
                          ROLE_DOT_COLORS[index % ROLE_DOT_COLORS.length],
                      }}
                    />
                    {role}
                  </span>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </div>

      {state.showSafeZones ? (
        <>
          <div className="absolute left-2 top-[88px] size-24 rounded-lg border-2 border-dashed border-cyan-300/90 bg-cyan-300/10">
            <SafeZoneLabel>Avatar cutout</SafeZoneLabel>
          </div>
          <div className="absolute right-1 top-1 h-11 w-[84px] rounded-lg border-2 border-dashed border-cyan-300/90 bg-cyan-300/10">
            <SafeZoneLabel>Edit / more</SafeZoneLabel>
          </div>
        </>
      ) : null}
    </div>
  );
}

function GitHubSocialPreview({ state }: { state: CreatorState }) {
  const dark = state.theme === "dark";
  const surface = dark ? "#0d1117" : "#ffffff";
  const border = dark ? "#30363d" : "#d1d9e0";
  const primaryText = dark ? "#e6edf3" : "#1f2328";
  const mutedText = dark ? "#9198a1" : "#59636e";
  const accent = dark ? "#4493f8" : "#0969da";
  const panelBg = dark ? "#161b22" : "#f6f8fa";

  return (
    <div className="w-[640px] max-w-full shrink-0 space-y-4">
      <div
        className="relative overflow-hidden rounded-lg border shadow-lg"
        style={{ aspectRatio: "1280 / 640", backgroundColor: panelBg, borderColor: border }}
      >
        {state.bannerImage ? (
          <img
            src={state.bannerImage}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center px-16 text-center">
            <p className="text-2xl font-bold" style={{ color: primaryText }}>
              {state.repoOwner}
              <span style={{ color: mutedText }}>/</span>
              <span style={{ color: accent }}>{state.repoName}</span>
            </p>
            <p className="mt-2 line-clamp-2 max-w-md text-sm" style={{ color: mutedText }}>
              {state.repoDescription}
            </p>
            <p className="mt-3 text-[11px] uppercase tracking-widest" style={{ color: mutedText }}>
              Upload a 1280×640 image to replace this template
            </p>
          </div>
        )}
        {state.showSafeZones ? (
          <div
            className="absolute rounded border-2 border-dashed border-emerald-400/90"
            style={{ inset: "12.5% 6.25%" }}
          >
            <span className="absolute left-1 top-1 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-emerald-200">
              80px safe margin
            </span>
          </div>
        ) : null}
      </div>

      <div
        className="rounded-lg border p-3"
        style={{ backgroundColor: surface, borderColor: border, color: primaryText }}
      >
        <div className="flex items-start gap-2.5">
          <Avatar src={state.avatarImage} name={state.repoOwner} size={28} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">
              <span style={{ color: mutedText }}>{state.repoOwner} / </span>
              <span style={{ color: accent }}>{state.repoName}</span>
            </p>
            <p className="mt-0.5 line-clamp-1 text-xs" style={{ color: mutedText }}>
              {state.repoDescription}
            </p>
          </div>
        </div>
        <div
          className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-2.5 text-xs"
          style={{ borderColor: border, color: mutedText }}
        >
          <span className="flex items-center gap-1">
            <Star aria-hidden="true" className="size-3.5" /> {state.stars} stars
          </span>
          <span className="flex items-center gap-1">
            <GitFork aria-hidden="true" className="size-3.5" /> {state.forks} forks
          </span>
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-full"
              style={{ backgroundColor: state.languageColor }}
            />
            {state.language}
          </span>
        </div>
        <div className="mt-2 flex h-2 overflow-hidden rounded-full" style={{ backgroundColor: border }}>
          <span style={{ backgroundColor: state.languageColor }} className="w-[72%]" />
          <span className="w-[18%] bg-[#a371f7]" />
          <span className="w-[10%] bg-[#3fb950]" />
        </div>
      </div>

      <div
        className="flex overflow-hidden rounded-lg border"
        style={{ backgroundColor: surface, borderColor: border }}
      >
        <div
          className="relative w-[130px] shrink-0"
          style={{ backgroundColor: panelBg, minHeight: 92 }}
        >
          {state.bannerImage ? (
            <img src={state.bannerImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold uppercase tracking-wide" style={{ color: mutedText }}>
              1280×640
            </span>
          )}
        </div>
        <div className="min-w-0 p-3">
          <p className="text-[11px] uppercase tracking-wide" style={{ color: mutedText }}>
            github.com
          </p>
          <p className="truncate text-sm font-semibold" style={{ color: primaryText }}>
            {state.repoOwner}/{state.repoName}
          </p>
          <p className="mt-0.5 line-clamp-2 text-xs" style={{ color: mutedText }}>
            {state.repoDescription}
          </p>
        </div>
      </div>
    </div>
  );
}

function GitHubSidebarPreview({ state }: { state: CreatorState }) {
  const dark = state.theme === "dark";
  const surface = dark ? "#0d1117" : "#ffffff";
  const border = dark ? "#30363d" : "#d1d9e0";
  const primaryText = dark ? "#e6edf3" : "#1f2328";
  const mutedText = dark ? "#9198a1" : "#59636e";
  const accent = dark ? "#4493f8" : "#0969da";

  return (
    <div
      className="w-[300px] max-w-full shrink-0 rounded-lg border p-4 shadow-lg"
      style={{ backgroundColor: surface, borderColor: border, color: primaryText }}
    >
      <div className="relative w-fit">
        <Avatar src={state.avatarImage} name={state.ghName} size={268} />
        <span
          aria-hidden="true"
          className="absolute bottom-1 right-1 flex size-9 items-center justify-center rounded-full border"
          style={{ backgroundColor: surface, borderColor: border, color: mutedText }}
        >
          <MessageSquare className="size-4" />
        </span>
      </div>
      <p className="mt-3 text-xl font-bold leading-tight">{state.ghName || "Name"}</p>
      <p className="text-lg font-light leading-tight" style={{ color: mutedText }}>
        {state.ghHandle}
      </p>
      {state.ghStatusText.trim() ? (
        <p
          className="mt-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs"
          style={{ borderColor: border, color: primaryText }}
        >
          <MessageSquare aria-hidden="true" className="size-3.5" style={{ color: mutedText }} />
          {state.ghStatusText}
        </p>
      ) : null}
      <p className="mt-2 text-sm">{state.ghBio}</p>
      <ul className="mt-3 space-y-1.5 text-sm" style={{ color: mutedText }}>
        {state.company.trim() ? (
          <li className="flex items-center gap-2">
            <Building2 aria-hidden="true" className="size-4 shrink-0" />
            <span style={{ color: primaryText }}>{state.company}</span>
          </li>
        ) : null}
        {state.location.trim() ? (
          <li className="flex items-center gap-2">
            <MapPin aria-hidden="true" className="size-4 shrink-0" />
            {state.location}
          </li>
        ) : null}
        {state.website.trim() ? (
          <li className="flex items-center gap-2">
            <Globe aria-hidden="true" className="size-4 shrink-0" />
            <span style={{ color: accent }}>{state.website}</span>
          </li>
        ) : null}
      </ul>
      <p className="mt-3 flex items-center gap-1.5 text-sm" style={{ color: mutedText }}>
        <Users aria-hidden="true" className="size-4 shrink-0" />
        <span>
          <strong style={{ color: primaryText }}>{state.followers}</strong> followers ·{" "}
          <strong style={{ color: primaryText }}>{state.following}</strong> following
        </span>
      </p>
    </div>
  );
}

const PLATFORM_LABELS: Record<CreatorPlatform, string> = {
  twitch: "Twitch",
  discord: "Discord",
  github: "GitHub",
};

const AUDIT_META: Record<
  "ideal" | "acceptable" | "low-res" | "aspect-mismatch",
  { label: string; className: string }
> = {
  ideal: { label: "Ideal", className: "border-transparent bg-emerald-600 text-white" },
  acceptable: {
    label: "Acceptable",
    className: "border-transparent bg-amber-500 text-white",
  },
  "low-res": { label: "Low-Res", className: "border-transparent bg-red-600 text-white" },
  "aspect-mismatch": {
    label: "Aspect mismatch",
    className: "border-transparent bg-red-600 text-white",
  },
};

export default function CreatorProfileBannersPreviewer() {
  const { state, setState, updateField, reset, buildShareLink } =
    useToolState("creator-profile-banners-previewer", DEFAULT_STATE);
  const { profile } = useBrandProfile();
  const previewRef = useRef<HTMLDivElement>(null);

  const handleBannerFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === "string" ? reader.result : "";
      if (!url) return;
      const img = new Image();
      img.onload = () => {
        setState((prev) => ({
          ...prev,
          bannerImage: url,
          bannerWidth: img.naturalWidth,
          bannerHeight: img.naturalHeight,
          bannerName: file.name,
        }));
      };
      img.onerror = () => {
        setState((prev) => ({ ...prev, bannerImage: url, bannerName: file.name }));
      };
      img.src = url;
    };
    reader.readAsDataURL(file);
  };

  const handleAvatarFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === "string" ? reader.result : "";
      if (url) updateField("avatarImage", url);
    };
    reader.readAsDataURL(file);
  };

  const handleApplyBrand = () => {
    const cleanHandle = profile.handle.replace(/^@/, "");
    setState((prev) => ({
      ...prev,
      channelName: profile.displayName || prev.channelName,
      displayName: profile.displayName || prev.displayName,
      username: cleanHandle || prev.username,
      aboutMe: profile.bio || prev.aboutMe,
      ghName: profile.displayName || prev.ghName,
      ghHandle: cleanHandle || prev.ghHandle,
      ghBio: profile.bio || prev.ghBio,
      website: profile.website || prev.website,
      location: profile.location || prev.location,
      avatarImage: profile.avatarDataUrl || prev.avatarImage,
    }));
  };

  const activeSubMode =
    state.platform === "twitch"
      ? state.twitchSubMode
      : state.platform === "discord"
        ? "profile-card"
        : state.githubSubMode;
  const target = getCreatorTargetSpec(state.platform, activeSubMode);
  const auditApplies = activeSubMode !== "profile-sidebar";
  const audit =
    auditApplies &&
    state.bannerImage &&
    state.bannerWidth > 0 &&
    state.bannerHeight > 0
      ? evaluateCreatorAsset(state.bannerWidth, state.bannerHeight, target)
      : null;
  const auditMeta = audit ? AUDIT_META[audit.status] : null;
  const exportFilename = `creator-${state.platform}-${activeSubMode}.png`;

  const controls = (
    <>
      <section className="space-y-2 rounded-lg border bg-card p-3">
        <div className="flex items-center justify-between gap-2">
          <SectionTitle>Resolution audit</SectionTitle>
          {audit && auditMeta ? (
            <Badge className={auditMeta.className}>{auditMeta.label}</Badge>
          ) : (
            <Badge variant="outline">{auditApplies ? "No banner" : "Avatar only"}</Badge>
          )}
        </div>
        <p className="text-sm">
          {target.label}:{" "}
          <strong>
            {target.width}×{target.height}
          </strong>{" "}
          <span className="text-muted-foreground">({target.aspectLabel})</span>
        </p>
        {audit ? (
          <p className="text-xs text-muted-foreground">{audit.message}</p>
        ) : auditApplies ? (
          <p className="text-xs text-muted-foreground">
            Upload a banner below to check it against this target.
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            The sidebar card uses your avatar — it has no banner upload target.
          </p>
        )}
      </section>

      <section className="space-y-3">
        <SectionTitle>Images</SectionTitle>
        <div className="space-y-1.5">
          <Label htmlFor="creator-banner-upload">Banner image</Label>
          <Input
            id="creator-banner-upload"
            type="file"
            accept="image/*"
            onChange={handleBannerFile}
          />
          {state.bannerImage ? (
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs text-muted-foreground">
                {state.bannerName || "Uploaded banner"}
                {state.bannerWidth > 0
                  ? ` · ${state.bannerWidth}×${state.bannerHeight}`
                  : ""}
              </p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    bannerImage: "",
                    bannerWidth: 0,
                    bannerHeight: 0,
                    bannerName: "",
                  }))
                }
              >
                Clear
              </Button>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Target {target.width}×{target.height} ({target.aspectLabel}). Leave empty to
              preview the template artwork.
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="creator-avatar-upload">Avatar image (optional)</Label>
          <Input
            id="creator-avatar-upload"
            type="file"
            accept="image/*"
            onChange={handleAvatarFile}
          />
          {state.avatarImage ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => updateField("avatarImage", "")}
            >
              Clear avatar
            </Button>
          ) : (
            <p className="text-xs text-muted-foreground">
              Or use Apply Brand to pull in your saved brand avatar.
            </p>
          )}
        </div>
      </section>

      {state.platform === "twitch" ? (
        <section className="space-y-3">
          <SectionTitle>Twitch channel</SectionTitle>
          <div
            role="group"
            aria-label="Twitch page type"
            className="inline-flex w-full rounded-md border bg-muted p-0.5"
          >
            <button
              type="button"
              aria-pressed={state.twitchSubMode === "profile-banner"}
              onClick={() => updateField("twitchSubMode", "profile-banner")}
              className={cn(
                "flex-1 rounded px-2 py-1.5 text-xs font-medium text-muted-foreground",
                state.twitchSubMode === "profile-banner" &&
                  "bg-background text-foreground shadow-sm",
              )}
            >
              Profile Banner · 1200×480
            </button>
            <button
              type="button"
              aria-pressed={state.twitchSubMode === "offline"}
              onClick={() => updateField("twitchSubMode", "offline")}
              className={cn(
                "flex-1 rounded px-2 py-1.5 text-xs font-medium text-muted-foreground",
                state.twitchSubMode === "offline" &&
                  "bg-background text-foreground shadow-sm",
              )}
            >
              Offline Screen · 1920×1080
            </button>
          </div>
          <TextField
            label="Channel name"
            value={state.channelName}
            onChange={(value) => updateField("channelName", value)}
          />
          <TextField
            label="Follower count"
            value={state.followerCount}
            onChange={(value) => updateField("followerCount", value)}
            placeholder="128K followers"
          />
          <SwitchField
            label="Show LIVE badge"
            checked={state.isLive}
            onCheckedChange={(checked) => updateField("isLive", checked)}
            hint="Profile banner header only."
          />
        </section>
      ) : null}

      {state.platform === "discord" ? (
        <section className="space-y-3">
          <SectionTitle>Discord profile card</SectionTitle>
          <TextField
            label="Display name"
            value={state.displayName}
            onChange={(value) => updateField("displayName", value)}
          />
          <TextField
            label="Username"
            value={state.username}
            onChange={(value) => updateField("username", value)}
            placeholder="username"
          />
          <TextField
            label="Pronouns"
            value={state.pronouns}
            onChange={(value) => updateField("pronouns", value)}
            placeholder="she/her"
          />
          <TextField
            label="About me"
            value={state.aboutMe}
            onChange={(value) => updateField("aboutMe", value)}
          />
          <div className="space-y-1.5">
            <Label htmlFor="creator-discord-status">Status</Label>
            <Select
              id="creator-discord-status"
              value={state.discordStatus}
              onChange={(event) =>
                updateField("discordStatus", event.target.value as DiscordStatus)
              }
            >
              {DISCORD_STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {getDiscordStatusMeta(option).label}
                </option>
              ))}
            </Select>
          </div>
          <SwitchField
            label="Custom status bubble"
            checked={state.showCustomStatus}
            onCheckedChange={(checked) => updateField("showCustomStatus", checked)}
          />
          {state.showCustomStatus ? (
            <TextField
              label="Custom status text"
              value={state.customStatus}
              onChange={(value) => updateField("customStatus", value)}
            />
          ) : null}
          <div className="space-y-1.5">
            <Label htmlFor="creator-accent-color">Accent color (no banner)</Label>
            <div className="flex items-center gap-2">
              <Input
                id="creator-accent-color"
                type="color"
                value={state.accentColor}
                onChange={(event) => updateField("accentColor", event.target.value)}
                className="h-9 w-14 shrink-0 p-1"
              />
              <Input
                aria-label="Accent color hex"
                value={state.accentColor}
                onChange={(event) => updateField("accentColor", event.target.value)}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Used behind the avatar when no banner image is uploaded (600×240 target).
            </p>
          </div>
          <SwitchField
            label="Nitro badge"
            checked={state.isNitro}
            onCheckedChange={(checked) => updateField("isNitro", checked)}
          />
          <SwitchField
            label="Developer badge"
            checked={state.isDeveloper}
            onCheckedChange={(checked) => updateField("isDeveloper", checked)}
          />
          <TextField
            label="Roles (comma-separated)"
            value={state.roles}
            onChange={(value) => updateField("roles", value)}
            placeholder="Streamer, Moderator"
          />
        </section>
      ) : null}

      {state.platform === "github" ? (
        <section className="space-y-3">
          <SectionTitle>GitHub</SectionTitle>
          <div
            role="group"
            aria-label="GitHub card type"
            className="inline-flex w-full rounded-md border bg-muted p-0.5"
          >
            <button
              type="button"
              aria-pressed={state.githubSubMode === "social-preview"}
              onClick={() => updateField("githubSubMode", "social-preview")}
              className={cn(
                "flex-1 rounded px-2 py-1.5 text-xs font-medium text-muted-foreground",
                state.githubSubMode === "social-preview" &&
                  "bg-background text-foreground shadow-sm",
              )}
            >
              Social Preview · 1280×640
            </button>
            <button
              type="button"
              aria-pressed={state.githubSubMode === "profile-sidebar"}
              onClick={() => updateField("githubSubMode", "profile-sidebar")}
              className={cn(
                "flex-1 rounded px-2 py-1.5 text-xs font-medium text-muted-foreground",
                state.githubSubMode === "profile-sidebar" &&
                  "bg-background text-foreground shadow-sm",
              )}
            >
              Profile Sidebar
            </button>
          </div>

          {state.githubSubMode === "social-preview" ? (
            <>
              <TextField
                label="Repository owner"
                value={state.repoOwner}
                onChange={(value) => updateField("repoOwner", value)}
              />
              <TextField
                label="Repository name"
                value={state.repoName}
                onChange={(value) => updateField("repoName", value)}
              />
              <TextField
                label="Description"
                value={state.repoDescription}
                onChange={(value) => updateField("repoDescription", value)}
              />
              <div className="grid grid-cols-2 gap-2">
                <TextField
                  label="Stars"
                  value={state.stars}
                  onChange={(value) => updateField("stars", value)}
                />
                <TextField
                  label="Forks"
                  value={state.forks}
                  onChange={(value) => updateField("forks", value)}
                />
              </div>
              <TextField
                label="Primary language"
                value={state.language}
                onChange={(value) => updateField("language", value)}
              />
              <div className="space-y-1.5">
                <Label htmlFor="creator-language-color">Language color</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="creator-language-color"
                    type="color"
                    value={state.languageColor}
                    onChange={(event) =>
                      updateField("languageColor", event.target.value)
                    }
                    className="h-9 w-14 shrink-0 p-1"
                  />
                  <Input
                    aria-label="Language color hex"
                    value={state.languageColor}
                    onChange={(event) =>
                      updateField("languageColor", event.target.value)
                    }
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <TextField
                label="Name"
                value={state.ghName}
                onChange={(value) => updateField("ghName", value)}
              />
              <TextField
                label="Handle"
                value={state.ghHandle}
                onChange={(value) => updateField("ghHandle", value)}
              />
              <TextField
                label="Bio"
                value={state.ghBio}
                onChange={(value) => updateField("ghBio", value)}
              />
              <TextField
                label="Status"
                value={state.ghStatusText}
                onChange={(value) => updateField("ghStatusText", value)}
                hint="Shown in the status pill under the bio."
              />
              <TextField
                label="Company"
                value={state.company}
                onChange={(value) => updateField("company", value)}
              />
              <TextField
                label="Location"
                value={state.location}
                onChange={(value) => updateField("location", value)}
              />
              <TextField
                label="Website"
                value={state.website}
                onChange={(value) => updateField("website", value)}
              />
              <div className="grid grid-cols-2 gap-2">
                <TextField
                  label="Followers"
                  value={state.followers}
                  onChange={(value) => updateField("followers", value)}
                />
                <TextField
                  label="Following"
                  value={state.following}
                  onChange={(value) => updateField("following", value)}
                />
              </div>
            </>
          )}
        </section>
      ) : null}
    </>
  );

  const themeSupported = state.platform !== "twitch";
  const toolbarExtra = (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div
        role="group"
        aria-label="Platform"
        className="inline-flex items-center rounded-md border bg-muted p-0.5"
      >
        {(Object.keys(PLATFORM_LABELS) as CreatorPlatform[]).map((platform) => (
          <button
            key={platform}
            type="button"
            aria-pressed={state.platform === platform}
            onClick={() => updateField("platform", platform)}
            className={cn(
              "rounded px-3 py-1 text-xs font-medium text-muted-foreground transition-colors",
              state.platform === platform &&
                "bg-background text-foreground shadow-sm",
            )}
          >
            {PLATFORM_LABELS[platform]}
          </button>
        ))}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Switch
          checked={state.showSafeZones}
          onCheckedChange={(checked) => updateField("showSafeZones", checked)}
          aria-label="Safe-zone overlay"
        />
        Safe zones
      </label>
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Theme</span>
        <div
          role="group"
          aria-label="Preview theme"
          className="inline-flex items-center rounded-md border bg-muted p-0.5"
        >
          <button
            type="button"
            aria-pressed={state.theme === "dark"}
            disabled={!themeSupported}
            title={
              themeSupported ? "Dark theme" : "Twitch UI is always dark"
            }
            onClick={() => updateField("theme", "dark")}
            className={cn(
              "flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
              state.theme === "dark" && "bg-background text-foreground shadow-sm",
            )}
          >
            <Moon aria-hidden="true" className="size-3.5" /> Dark
          </button>
          <button
            type="button"
            aria-pressed={state.theme === "light"}
            disabled={!themeSupported}
            title={
              themeSupported ? "Light theme" : "Twitch UI is always dark"
            }
            onClick={() => updateField("theme", "light")}
            className={cn(
              "flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
              state.theme === "light" && "bg-background text-foreground shadow-sm",
            )}
          >
            <Sun aria-hidden="true" className="size-3.5" /> Light
          </button>
        </div>
        {!themeSupported ? (
          <span className="text-xs text-muted-foreground">Twitch is always dark</span>
        ) : null}
      </div>
      <span className="hidden items-center gap-1.5 text-xs text-muted-foreground xl:flex">
        <ImagePlus aria-hidden="true" className="size-4" />
        {target.label} · {target.width}×{target.height}
      </span>
    </div>
  );

  const preview =
    state.platform === "twitch" ? (
      state.twitchSubMode === "offline" ? (
        <TwitchOfflinePreview state={state} />
      ) : (
        <TwitchBannerPreview state={state} />
      )
    ) : state.platform === "discord" ? (
      <DiscordCardPreview state={state} />
    ) : state.githubSubMode === "profile-sidebar" ? (
      <GitHubSidebarPreview state={state} />
    ) : (
      <GitHubSocialPreview state={state} />
    );

  return (
    <PreviewWorkspace
      title="Twitch / Discord / GitHub Banner & Card Previewer"
      description="Check banner and card artwork against Twitch, Discord, and GitHub safe zones and target sizes before you upload."
      badge={PLATFORM_LABELS[state.platform]}
      controls={controls}
      preview={
        <div ref={previewRef} className="w-fit">
          {preview}
        </div>
      }
      previewRef={previewRef}
      exportFilename={exportFilename}
      onShare={buildShareLink}
      onReset={reset}
      onApplyBrand={handleApplyBrand}
      toolbarExtra={toolbarExtra}
    />
  );
}
