# Bluesky & Mastodon Post Previewer

## Sub-features

Edit the display name and body in the opening view. Check both in the rendered post.

## How to get to it (user POV)

Search for `bluesky-mastodon-previewer` under **Search tools** and open **Bluesky & Mastodon Post Previewer**. The sidebar lists the same name. The direct link is `#/tool/bluesky-mastodon-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `bluesky-mastodon-previewer` on PR [#7](https://github.com/JohnPevien/socmed-tools/pull/7) or a build containing it.

```js
await main.locator("#display-name").fill("Quinn QX517")
await main.locator("#post-text").fill("Signal flags QX517 mark the ridge trail for the dawn crew")
const previewText = await preview.innerText()
check(previewText.includes("Quinn QX517"), "preview shows the new display name")
check(previewText.includes("Signal flags QX517"), "preview shows the new post text")
```

## Gotchas

The two platforms share fields. A successful edit in the opening view does not cover the other layout.
