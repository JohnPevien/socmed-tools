import platformSpecsJson from "./platform-specs.json";

export interface Dimensions {
  width: number;
  height: number;
  aspectRatio?: string;
  label?: string;
}

export interface FeedSize extends Dimensions {
  label: string;
  aspectRatio: string;
}

export interface PlatformSpecs {
  x: {
    banner: Dimensions;
    profilePhoto: Dimensions;
    characterLimits: { standard: number; premium: number };
  };
  threads: {
    characterLimits: { max: number };
  };
  instagram: {
    feed: { aspectRatios: string[]; sizes: FeedSize[] };
    reels: Dimensions;
    story: Dimensions;
    caption: { maxCharacters: number; foldAt: number };
  };
  linkedin: {
    banner: Dimensions;
    post: { maxCharacters: number; mobileFoldAt: number; desktopFoldAt: number };
    headline: { desktop: number; mobile: number };
  };
  facebook: {
    cover: { desktop: Dimensions; mobile: Dimensions };
    post: { maxCharacters: number; foldAt: number };
  };
  bluesky: {
    characterLimits: { max: number };
  };
  mastodon: {
    characterLimits: { max: number };
  };
  reddit: {
    title: { maxCharacters: number };
  };
  tiktok: {
    video: Dimensions;
    bio: { maxCharacters: number };
  };
  youtube: {
    channelBanner: {
      tv: Dimensions;
      desktop: Dimensions;
      tablet: Dimensions;
      mobileSafe: Dimensions;
    };
    shorts: Dimensions;
    thumbnail: Dimensions;
  };
  podcast: {
    cover: Dimensions & { previewSizes: number[] };
  };
  twitch: {
    banner: Dimensions;
    offline: Dimensions;
  };
  discord: {
    banner: Dimensions;
  };
  github: {
    socialPreview: Dimensions;
  };
  og: {
    image: Dimensions;
  };
  googleSerp: {
    title: { maxCharacters: number; maxWidthPx: number };
    description: { maxCharacters: number; maxWidthPx: number };
  };
}

export const platformSpecs: PlatformSpecs = platformSpecsJson;

export type PlatformId = keyof PlatformSpecs;

export function getPlatform<K extends PlatformId>(id: K): PlatformSpecs[K] {
  return platformSpecs[id];
}

export default platformSpecs;
