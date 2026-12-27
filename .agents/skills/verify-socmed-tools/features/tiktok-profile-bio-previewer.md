# TikTok Profile & Bio Previewer

## Sub-features

Edit the bio and a video title. Check the phone profile and grid tile.

## How to get to it (user POV)

Search for `tiktok-profile-bio-previewer` under **Search tools** and open **TikTok Profile & Bio Previewer**. The sidebar lists the same name. The direct link is `#/tool/tiktok-profile-bio-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `tiktok-profile-bio-previewer` on PR [#16](https://github.com/JohnPevien/socmed-tools/pull/16) or a build containing it.

```js
await main.locator("#tt-bio").fill("Tidal harbor notes\nNew clips Tuesday and Thursday")
await main.locator("#tt-video-title-v3").fill("Tidal harbor studio tour verify")
const ttPreviewText = await preview.innerText()
check(ttPreviewText.includes("Tidal harbor notes"), "Phone preview shows the first bio line")
check(ttPreviewText.includes("Tidal harbor studio tour verify"), "Grid tile shows the new cover title")
```

## Gotchas

The bio and cover title appear in different parts of the phone. Check both.
