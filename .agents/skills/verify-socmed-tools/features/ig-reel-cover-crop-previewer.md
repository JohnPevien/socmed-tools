# Instagram Reel Cover Crop Previewer

## Sub-features

Edit the headline and username. Check the cover and account previews.

## How to get to it (user POV)

Search for `ig-reel-cover-crop-previewer` under **Search tools** and open **Instagram Reel Cover Crop Previewer**. The sidebar lists the same name. The direct link is `#/tool/ig-reel-cover-crop-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `ig-reel-cover-crop-previewer` on PR [#20](https://github.com/JohnPevien/socmed-tools/pull/20) or a build containing it.

```js
await main.locator("#ig-reel-title-text").fill("ZZProbe20Title")
let previewText = await preview.innerText()
check(previewText.includes("ZZProbe20Title"), "Cover crops show the filled headline text")
await main.locator("#ig-reel-username").fill("zzprobe20")
previewText = await preview.innerText()
check(previewText.includes("zzprobe20"), "Account surfaces show the filled username")
```

## Gotchas

Clearing the headline hides its overlay.
