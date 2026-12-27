# OG / Link Share Card Previewer

## Sub-features

Edit the Open Graph title and description. Check both in the rendered cards.

## How to get to it (user POV)

Search for `og-share-card-previewer` under **Search tools** and open **OG / Link Share Card Previewer**. The sidebar lists the same name. The direct link is `#/tool/og-share-card-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `og-share-card-previewer` on PR [#24](https://github.com/JohnPevien/socmed-tools/pull/24) or a build containing it.

```js
await main.locator("#og-title").fill("ZZProbe24 Title")
let previewText = await preview.innerText()
check(previewText.includes("ZZProbe24 Title"), "Share cards show the filled og title text")
await main.locator("#og-description").fill("ZZProbe24 description words")
previewText = await preview.innerText()
check(previewText.includes("ZZProbe24 description words"), "Share cards show the filled description text")
```

## Gotchas

Short text avoids platform-specific truncation. This case does not fetch a live page.
