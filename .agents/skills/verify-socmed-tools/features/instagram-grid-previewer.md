# Instagram Profile Grid Previewer

## Sub-features

Change the profile name and highlight title. Check both above the grid.

## How to get to it (user POV)

Search for `instagram-grid-previewer` under **Search tools** and open **Instagram Profile Grid Previewer**. The sidebar lists the same name. The direct link is `#/tool/instagram-grid-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `instagram-grid-previewer` on PR [#17](https://github.com/JohnPevien/socmed-tools/pull/17) or a build containing it.

```js
await main.locator("#ig-grid-display-name").fill("Tidal Harbor Studio Verify")
await main.locator("#ig-grid-highlight-title").fill("Tidal trips verify")
const igPreviewText = await preview.innerText()
check(igPreviewText.includes("Tidal Harbor Studio Verify"), "Preview shows the new display name")
check(igPreviewText.includes("Tidal trips verify"), "Preview shows the renamed highlight")
```

## Gotchas

Editing the profile name alone does not update the highlight label.
