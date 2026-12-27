# YouTube Community Post Previewer

## Sub-features

Switch to a text poll. Check the new channel name and first poll choice.

## How to get to it (user POV)

Search for `youtube-community-previewer` under **Search tools** and open **YouTube Community Post Previewer**. The sidebar lists the same name. The direct link is `#/tool/youtube-community-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `youtube-community-previewer` on PR [#8](https://github.com/JohnPevien/socmed-tools/pull/8) or a build containing it.

```js
await main.locator("#yt-channel-name").fill("QX808 Studio")
await main.locator('[aria-label="Post type"]').locator("button", { hasText: "Text Poll" }).click()
await main.locator("#yt-text-poll-0").fill("QX808 Wednesday premiere")
const previewText = await preview.innerText()
check(previewText.includes("QX808 Studio"), "preview header shows the new channel name")
check(previewText.includes("QX808 Wednesday premiere"), "preview poll shows the new option label")
```

## Gotchas

Select Text Poll before editing an option. Other post types replace the poll controls.
