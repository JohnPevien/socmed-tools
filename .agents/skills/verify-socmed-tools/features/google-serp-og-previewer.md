# Google Search Snippet & OG Previewer

## Sub-features

Edit the site, title and URL. Check the search snippet and breadcrumb.

## How to get to it (user POV)

Search for `google-serp-og-previewer` under **Search tools** and open **Google Search Snippet & OG Previewer**. The sidebar lists the same name. The direct link is `#/tool/google-serp-og-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `google-serp-og-previewer` on PR [#26](https://github.com/JohnPevien/socmed-tools/pull/26) or a build containing it.

```js
await page.locator("#serp-site-name").fill("QZ Orbit Site 7391")
await page.locator("#serp-title").fill("QZ Orbit Title 7391")
await page.locator("#serp-url").fill("example.com/qz-orbit-7391/guide")
const previewText = await preview.innerText()
check(previewText.includes("QZ Orbit Site 7391"), "preview shows the filled site name")
check(previewText.includes("QZ Orbit Title 7391"), "preview shows the filled title")
check(previewText.includes("qz-orbit-7391"), "preview shows the filled breadcrumb segment")
```

## Gotchas

Use a path segment unique to the probe so a default domain cannot satisfy the check.
