# Twitch / Discord / GitHub Banner & Card Previewer

## Sub-features

Edit the Twitch follower count. Switch to Discord and check its username.

## How to get to it (user POV)

Search for `creator-profile-banners-previewer` under **Search tools** and open **Twitch / Discord / GitHub Banner & Card Previewer**. The sidebar lists the same name. The direct link is `#/tool/creator-profile-banners-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `creator-profile-banners-previewer` on PR [#18](https://github.com/JohnPevien/socmed-tools/pull/18) or a build containing it.

```js
await main.locator('input[placeholder="128K followers"]').fill("777K followersZZ18")
let previewText = await preview.innerText()
check(previewText.includes("777K followersZZ18"), "Twitch preview shows the filled follower count")
await main.locator('div[aria-label="Platform"] button:text-is("Discord")').click()
previewText = await preview.innerText()
check(previewText.includes("@nova_plays"), "Discord preview shows the default username")
```

## Gotchas

Twitch and Discord keep distinct account details. The follower count belongs to Twitch.
