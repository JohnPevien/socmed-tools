# Instagram Feed Post Previewer

## Sub-features

Change the username and caption. Check the text below the media.

## How to get to it (user POV)

Search for `instagram-feed-previewer` under **Search tools** and open **Instagram Feed Post Previewer**. The sidebar lists the same name. The direct link is `#/tool/instagram-feed-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `instagram-feed-previewer` on PR [#5](https://github.com/JohnPevien/socmed-tools/pull/5) or a build containing it.

```js
await main.locator("#ig-username").fill("qx739studio")
await main.locator("#ig-caption").fill("Harbor lanterns at dusk QX739 glow over the paper boats")
const previewText = await preview.innerText()
check(previewText.includes("qx739studio"), "preview header shows the new username")
check(previewText.includes("Harbor lanterns at dusk QX739"), "preview caption shows the new sentence")
```

## Gotchas

Keep the probe sentence short so it stays above the caption fold.
