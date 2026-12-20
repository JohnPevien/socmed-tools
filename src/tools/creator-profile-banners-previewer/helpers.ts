import { platformSpecs } from "@/data/platform-specs";

export type CreatorPlatform = "twitch" | "discord" | "github";
export type TwitchSubMode = "profile-banner" | "offline";
export type DiscordSubMode = "profile-card";
export type GitHubSubMode = "social-preview" | "profile-sidebar";
export type CreatorSubMode = TwitchSubMode | DiscordSubMode | GitHubSubMode;

export interface CreatorTargetSpec {
  width: number;
  height: number;
  aspectLabel: string;
  safeMarginPct: number;
  label: string;
}

export type CreatorAssetStatus =
  | "ideal"
  | "acceptable"
  | "low-res"
  | "aspect-mismatch";

export interface CreatorAssetEvaluation {
  status: CreatorAssetStatus;
  aspectDelta: number;
  message: string;
}

export type DiscordStatus = "online" | "idle" | "dnd" | "offline";

export interface DiscordStatusMeta {
  status: DiscordStatus;
  label: string;
  color: string;
}

export const DISCORD_STATUS_OPTIONS: DiscordStatus[] = [
  "online",
  "idle",
  "dnd",
  "offline",
];

const DISCORD_STATUS_META: Record<DiscordStatus, DiscordStatusMeta> = {
  online: { status: "online", label: "Online", color: "#23a55a" },
  idle: { status: "idle", label: "Idle", color: "#f0b232" },
  dnd: { status: "dnd", label: "Do Not Disturb", color: "#f23f43" },
  offline: { status: "offline", label: "Offline", color: "#80848e" },
};

/**
 * Target image spec for a creator platform/sub-mode, taken from
 * `platformSpecs`. The GitHub profile sidebar renders from the avatar
 * and has no upload target of its own, so it maps to the social-preview
 * spec; callers skip the banner audit for that sub-mode.
 * `safeMarginPct` is the outer safe-area inset as a percentage of the
 * target width (GitHub's 80px margin on 1280px is exactly 6.25%).
 */
export function getCreatorTargetSpec(
  platform: CreatorPlatform,
  subMode?: CreatorSubMode,
): CreatorTargetSpec {
  if (platform === "twitch" && subMode === "offline") {
    const spec = platformSpecs.twitch.offline;
    return {
      width: spec.width,
      height: spec.height,
      aspectLabel: spec.aspectRatio ?? `${spec.width}:${spec.height}`,
      safeMarginPct: 10,
      label: "Twitch Offline Video Player Banner",
    };
  }
  if (platform === "discord") {
    const spec = platformSpecs.discord.banner;
    return {
      width: spec.width,
      height: spec.height,
      aspectLabel: spec.aspectRatio ?? `${spec.width}:${spec.height}`,
      safeMarginPct: 6,
      label: "Discord Profile Banner",
    };
  }
  if (platform === "github") {
    const spec = platformSpecs.github.socialPreview;
    return {
      width: spec.width,
      height: spec.height,
      aspectLabel: spec.aspectRatio ?? `${spec.width}:${spec.height}`,
      safeMarginPct: 6.25,
      label: "GitHub Repository Social Preview",
    };
  }
  const spec = platformSpecs.twitch.banner;
  return {
    width: spec.width,
    height: spec.height,
    aspectLabel: spec.aspectRatio ?? `${spec.width}:${spec.height}`,
    safeMarginPct: 10,
    label: "Twitch Profile Banner",
  };
}

/**
 * Audit an uploaded image against a target spec. `aspectDelta` is the
 * relative aspect drift: 0 means the aspect ratios match exactly.
 * Precedence: aspect-mismatch (>5% drift) > low-res (<75% of target in
 * either dimension) > acceptable (slight upscale or <=5% drift at full
 * size) > ideal (full size, <=2% drift).
 */
export function evaluateCreatorAsset(
  width: number,
  height: number,
  target: CreatorTargetSpec,
): CreatorAssetEvaluation {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return {
      status: "low-res",
      aspectDelta: 0,
      message: "No usable image dimensions yet — upload a banner to run the audit.",
    };
  }
  const targetAspect = target.width / target.height;
  const actualAspect = width / height;
  const aspectDelta = Math.abs(actualAspect - targetAspect) / targetAspect;
  const pct = `${(aspectDelta * 100).toFixed(1)}%`;
  const size = `${width}×${height}`;
  const goal = `${target.width}×${target.height}`;

  if (aspectDelta > 0.05) {
    return {
      status: "aspect-mismatch",
      aspectDelta,
      message: `Aspect mismatch: ${size} is ${pct} off the ${goal} (${target.aspectLabel}) target.`,
    };
  }
  if (width < target.width * 0.75 || height < target.height * 0.75) {
    return {
      status: "low-res",
      aspectDelta,
      message: `Low-res: ${size} is well below the ${goal} target and will look soft when stretched.`,
    };
  }
  if (width < target.width || height < target.height) {
    return {
      status: "acceptable",
      aspectDelta,
      message: `Acceptable: ${size} is close to the ${goal} target with a slight upscale.`,
    };
  }
  if (aspectDelta > 0.02) {
    return {
      status: "acceptable",
      aspectDelta,
      message: `Acceptable: ${size} meets the size target with a ${pct} aspect drift (minor crop).`,
    };
  }
  return {
    status: "ideal",
    aspectDelta,
    message: `Ideal: ${size} matches the ${goal} (${target.aspectLabel}) target.`,
  };
}

/** Label + status-dot color for a Discord presence status. */
export function getDiscordStatusMeta(status: DiscordStatus): DiscordStatusMeta {
  return DISCORD_STATUS_META[status] ?? DISCORD_STATUS_META.offline;
}
