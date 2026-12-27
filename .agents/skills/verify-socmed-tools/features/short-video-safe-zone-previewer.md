# TikTok / Reels / Shorts Safe-Zone Previewer

## Sub-features

Edit the handle and switch to YouTube Shorts. Check the top safe-zone annotation.

## How to get to it (user POV)

Search for `short-video-safe-zone-previewer` under **Search tools** and open **TikTok / Reels / Shorts Safe-Zone Previewer**. The sidebar lists the same name. The direct link is `#/tool/short-video-safe-zone-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `short-video-safe-zone-previewer` on PR [#19](https://github.com/JohnPevien/socmed-tools/pull/19) or a build containing it.

```js
await main.locator("#sv-handle").fill("@zzprobe19")
let previewText = await preview.innerText()
check(previewText.includes("@zzprobe19"), "Phone preview shows the filled handle")
await main.locator('div[aria-label="Preview platform"] button:text-is("YouTube Shorts")').click()
previewText = await preview.innerText()
check(previewText.includes("Top 140px"), "Shorts preview shows the Shorts top inset annotation")
```

## Gotchas

Leave guides on. The inset label belongs to the Shorts view.
