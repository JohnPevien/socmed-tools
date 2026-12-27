# YouTube Thumbnail & Title Previewer

## Sub-features

Edit Title A and the channel name. Check the thumbnail preview.

## How to get to it (user POV)

Search for `youtube-thumbnail-previewer` under **Search tools** and open **YouTube Thumbnail & Title Previewer**. The sidebar lists the same name. The direct link is `#/tool/youtube-thumbnail-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `youtube-thumbnail-previewer` on PR [#22](https://github.com/JohnPevien/socmed-tools/pull/22) or a build containing it.

```js
await main.locator("#yt-title-a").fill("ZZProbe22 Title")
let previewText = await preview.innerText()
check(previewText.includes("ZZProbe22 Title"), "YouTube surfaces show the filled Title A text")
await main.locator("#yt-channel-name").fill("ZZProbe22Channel")
previewText = await preview.innerText()
check(previewText.includes("ZZProbe22Channel"), "YouTube surfaces show the filled channel name")
```

## Gotchas

The case uses variant A. Editing B instead leaves the wrong title under test.
