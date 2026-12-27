# Facebook Page Cover Previewer

## Sub-features

Set a page name and call to action. Check the shared safe area on the master map.

## How to get to it (user POV)

Search for `facebook-page-cover-previewer` under **Search tools** and open **Facebook Page Cover Previewer**. The sidebar lists the same name. The direct link is `#/tool/facebook-page-cover-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `facebook-page-cover-previewer` on PR [#12](https://github.com/JohnPevien/socmed-tools/pull/12) or a build containing it.

```js
await main.locator("#fb-page-name").fill("Harbor Lights Bakery Verify")
await main.locator("#fb-cta").selectOption("Shop Now")
const fbPreviewText = await preview.innerText()
check(fbPreviewText.includes("Harbor Lights Bakery Verify"), "Preview shows the new page name")
check(fbPreviewText.includes("Shop Now"), "Preview shows the new primary button")
await main.locator('div[aria-label="View mode"] button', { hasText: "Safe-Zone Master Map" }).click()
const fbMapText = await preview.innerText()
check(fbMapText.includes("Universal safe 640×312"), "Master map shows the universal safe zone label")
```

## Gotchas

Check the page button before switching to the map. The map replaces the page view.
