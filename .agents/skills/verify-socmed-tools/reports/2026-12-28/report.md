# Socmed Tools verification results, December 28, 2026

## Main branch

The [X post case](../../features/x-post-previewer.md) passed on `edca111`. The tool was absent on `124d973`. The [browser results](x-post-previewer.json) cover draft recovery, reset, the share-link fallback, saved brand details and avatar, image validation and mobile navigation at 390px. The export produced a 1196 × 898 PNG for a 598 × 449 card. The test inspected the image before disk download.

The build, app type check and 88 Vitest tests passed. ESLint reported three React Fast Refresh warnings. All eight Node script tests passed on rerun after Chrome failed to capture one screenshot on the first run.

## Pending PRs

All 26 PR heads passed the mapped browser checks, Vite build, Vitest and app TypeScript checks. Each tool was absent on its recorded base and target branch tip. The Vitest counts include shared tests repeated across PRs.

The [browser and test evidence](evidence.json) includes full commit IDs, assertions and before-and-after preview excerpts. The [feature map](../../features/README.md) links to the exact inputs. Each build ran on its own local origin with synthetic data.

PR #9 timed out once when clicking Link card during the parallel run. The keyboard check passed and an isolated pointer retest passed. The checks for #11, #27 and #28 account for both X badges, the visible chat cards and the uppercase bio badge.

This run did not cover pixel fidelity, all modes, uploads, downloads or merge compatibility.

| PR | Tool | Head | Browser | Vitest passed |
| --- | --- | --- | --- | --- |
| [#4](https://github.com/JohnPevien/socmed-tools/pull/4) | [Threads Post & Reply Previewer](../../features/threads-post-previewer.md) | e4660a80 | PASS | 71 |
| [#5](https://github.com/JohnPevien/socmed-tools/pull/5) | [Instagram Feed Post Previewer](../../features/instagram-feed-previewer.md) | 9a2365a1 | PASS | 61 |
| [#6](https://github.com/JohnPevien/socmed-tools/pull/6) | [LinkedIn Post & Document Previewer](../../features/linkedin-post-previewer.md) | 0b23ca4c | PASS | 93 |
| [#7](https://github.com/JohnPevien/socmed-tools/pull/7) | [Bluesky & Mastodon Post Previewer](../../features/bluesky-mastodon-previewer.md) | e83100e5 | PASS | 55 |
| [#8](https://github.com/JohnPevien/socmed-tools/pull/8) | [YouTube Community Post Previewer](../../features/youtube-community-previewer.md) | b3e1424b | PASS | 59 |
| [#9](https://github.com/JohnPevien/socmed-tools/pull/9) | [Facebook Post & Link Card Previewer](../../features/facebook-post-previewer.md) | c9390af2 | PASS | 68 |
| [#10](https://github.com/JohnPevien/socmed-tools/pull/10) | [Reddit Post Previewer](../../features/reddit-post-previewer.md) | 0ef0c111 | PASS | 64 |
| [#11](https://github.com/JohnPevien/socmed-tools/pull/11) | [X Profile & Header Banner Previewer](../../features/x-profile-banner-previewer.md) | e55da0ac | PASS | 59 |
| [#12](https://github.com/JohnPevien/socmed-tools/pull/12) | [Facebook Page Cover Previewer](../../features/facebook-page-cover-previewer.md) | 47255cfd | PASS | 51 |
| [#13](https://github.com/JohnPevien/socmed-tools/pull/13) | [YouTube Channel Banner Previewer](../../features/youtube-channel-banner-previewer.md) | e8844b70 | PASS | 57 |
| [#14](https://github.com/JohnPevien/socmed-tools/pull/14) | [LinkedIn Profile Banner & Headshot Previewer](../../features/linkedin-profile-banner-previewer.md) | 84e2a73c | PASS | 62 |
| [#15](https://github.com/JohnPevien/socmed-tools/pull/15) | [Threads & Bluesky Profile Header Previewer](../../features/threads-bluesky-profile-previewer.md) | ca8a1edc | PASS | 52 |
| [#16](https://github.com/JohnPevien/socmed-tools/pull/16) | [TikTok Profile & Bio Previewer](../../features/tiktok-profile-bio-previewer.md) | 0920f5b5 | PASS | 68 |
| [#17](https://github.com/JohnPevien/socmed-tools/pull/17) | [Instagram Profile Grid Previewer](../../features/instagram-grid-previewer.md) | 3b3c4d14 | PASS | 56 |
| [#18](https://github.com/JohnPevien/socmed-tools/pull/18) | [Twitch / Discord / GitHub Banner & Card Previewer](../../features/creator-profile-banners-previewer.md) | 37eb3f03 | PASS | 55 |
| [#19](https://github.com/JohnPevien/socmed-tools/pull/19) | [TikTok / Reels / Shorts Safe-Zone Previewer](../../features/short-video-safe-zone-previewer.md) | e749a8ac | PASS | 50 |
| [#20](https://github.com/JohnPevien/socmed-tools/pull/20) | [Instagram Reel Cover Crop Previewer](../../features/ig-reel-cover-crop-previewer.md) | 3e8c0540 | PASS | 56 |
| [#21](https://github.com/JohnPevien/socmed-tools/pull/21) | [Stories & Shorts Sticker Safe-Zone Previewer](../../features/stories-safe-zone-previewer.md) | 6c177f83 | PASS | 51 |
| [#22](https://github.com/JohnPevien/socmed-tools/pull/22) | [YouTube Thumbnail & Title Previewer](../../features/youtube-thumbnail-previewer.md) | 9993ae47 | PASS | 71 |
| [#23](https://github.com/JohnPevien/socmed-tools/pull/23) | [Podcast / Spotify / Apple Cover Previewer](../../features/podcast-cover-previewer.md) | 71714861 | PASS | 90 |
| [#24](https://github.com/JohnPevien/socmed-tools/pull/24) | [OG / Link Share Card Previewer](../../features/og-share-card-previewer.md) | 7419d5a1 | PASS | 71 |
| [#25](https://github.com/JohnPevien/socmed-tools/pull/25) | [Meta (IG/FB) & TikTok Ad Previewer](../../features/meta-tiktok-ad-previewer.md) | 3315969d | PASS | 66 |
| [#26](https://github.com/JohnPevien/socmed-tools/pull/26) | [Google Search Snippet & OG Previewer](../../features/google-serp-og-previewer.md) | 4bd532cb | PASS | 67 |
| [#27](https://github.com/JohnPevien/socmed-tools/pull/27) | [WhatsApp / Telegram / iMessage Link Bubble Previewer](../../features/chat-link-bubble-previewer.md) | c70ed4e3 | PASS | 51 |
| [#28](https://github.com/JohnPevien/socmed-tools/pull/28) | [Exportable HTML Bio Page Generator](../../features/exportable-bio-page-generator.md) | 585312ef | PASS | 76 |
| [#29](https://github.com/JohnPevien/socmed-tools/pull/29) | [UTM Builder & QR Code Generator](../../features/utm-qr-builder.md) | 3b89c088 | PASS | 64 |

## Baselines

| Target | Recorded base | Branch tip |
| --- | --- | --- |
| main | 124d973ff8bf1a2cdef4f5e4d5e1e6ad3fa288a3 | 98f5e347315d7f71189e9e63fd9461f6fee06c95 |
| feat/previewer-foundation | d2cf64e6b4582d7bd86b289edd7dfc5d199bbac9 | f1300653790dc3928872c21687b51b2795790eb2 |
