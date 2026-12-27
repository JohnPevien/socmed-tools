# Threads & Bluesky Profile Header Previewer

## Sub-features

Edit the bio and Bluesky handle. Switch platforms and check the formatted address.

## How to get to it (user POV)

Search for `threads-bluesky-profile-previewer` under **Search tools** and open **Threads & Bluesky Profile Header Previewer**. The sidebar lists the same name. The direct link is `#/tool/threads-bluesky-profile-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `threads-bluesky-profile-previewer` on PR [#15](https://github.com/JohnPevien/socmed-tools/pull/15) or a build containing it.

```js
await main.locator("#tb-bio").fill("Tidal harbor walks and film scans on weekends")
await main.locator("#tb-bluesky-handle").fill("tidalharbor")
await main.locator('div[aria-label="Platform"] button', { hasText: "Bluesky" }).click()
const tbPreviewText = await preview.innerText()
check(tbPreviewText.includes("Tidal harbor walks and film scans on weekends"), "Bluesky preview shows the new bio")
check(tbPreviewText.includes("tidalharbor.bsky.social"), "Bluesky preview shows the formatted handle")
```

## Gotchas

Enter only the handle stem. The preview adds the bsky.social suffix.
