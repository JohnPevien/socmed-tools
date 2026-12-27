# YouTube Channel Banner Previewer

## Sub-features

Edit the channel name and handle. Switch to Desktop and check the formatted handle.

## How to get to it (user POV)

Search for `youtube-channel-banner-previewer` under **Search tools** and open **YouTube Channel Banner Previewer**. The sidebar lists the same name. The direct link is `#/tool/youtube-channel-banner-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `youtube-channel-banner-previewer` on PR [#13](https://github.com/JohnPevien/socmed-tools/pull/13) or a build containing it.

```js
await main.locator("#yt-channel-name").fill("Tidal Harbor Verify")
await main.locator("#yt-channel-handle").fill("tidalharborverify")
await main.locator('div[aria-label="Preview view"] button', { hasText: "Desktop" }).click()
const ytPreviewText = await preview.innerText()
check(ytPreviewText.includes("Tidal Harbor Verify"), "Desktop preview shows the new channel name")
check(ytPreviewText.includes("@tidalharborverify"), "Desktop preview shows the formatted handle")
```

## Gotchas

Enter the handle without @. The preview adds the prefix.
