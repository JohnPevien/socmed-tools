# Stories & Shorts Sticker Safe-Zone Previewer

## Sub-features

Edit the username and enable the location sticker. Check both on the story.

## How to get to it (user POV)

Search for `stories-safe-zone-previewer` under **Search tools** and open **Stories & Shorts Sticker Safe-Zone Previewer**. The sidebar lists the same name. The direct link is `#/tool/stories-safe-zone-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `stories-safe-zone-previewer` on PR [#21](https://github.com/JohnPevien/socmed-tools/pull/21) or a build containing it.

```js
await main.locator("#story-username").fill("zzprobe21")
let previewText = await preview.innerText()
check(previewText.includes("zzprobe21"), "Story preview shows the filled handle")
await main.locator('button[aria-label="Show Downtown Cafe sticker"]').click()
previewText = await preview.innerText()
check(previewText.includes("Downtown Cafe"), "Story preview shows the enabled location sticker")
```

## Gotchas

The sticker control toggles visibility. Start with the default hidden sticker.
