# Podcast / Spotify / Apple Cover Previewer

## Sub-features

Edit the show title and enable the explicit badge. Check both on the cover preview.

## How to get to it (user POV)

Search for `podcast-cover-previewer` under **Search tools** and open **Podcast / Spotify / Apple Cover Previewer**. The sidebar lists the same name. The direct link is `#/tool/podcast-cover-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `podcast-cover-previewer` on PR [#23](https://github.com/JohnPevien/socmed-tools/pull/23) or a build containing it.

```js
await main.locator("#podcast-show-title").fill("ZZProbe23 Show")
let previewText = await preview.innerText()
check(previewText.includes("ZZProbe23 Show"), "Preview mockups show the filled show title")
await main.locator("#podcast-explicit").click()
check((await preview.locator('[aria-label="Explicit"]').count()) > 0, "Preview shows an explicit badge")
```

## Gotchas

The badge starts off. A second click hides it.
