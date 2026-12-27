# Exportable HTML Bio Page Generator

## Sub-features

Edit the name and website link. Check that the renamed link retains its featured badge.

## How to get to it (user POV)

Search for `exportable-bio-page-generator` under **Search tools** and open **Exportable HTML Bio Page Generator**. The sidebar lists the same name. The direct link is `#/tool/exportable-bio-page-generator`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `exportable-bio-page-generator` on PR [#28](https://github.com/JohnPevien/socmed-tools/pull/28) or a build containing it.

```js
await page.locator("#bio-display-name").fill("QZ Orbit Name 7391")
await page.locator("#link-title-link-website").fill("QZ Orbit Link 7391")
const previewText = await preview.innerText()
check(previewText.includes("QZ Orbit Name 7391"), "preview shows the filled display name")
check(previewText.includes("QZ Orbit Link 7391"), "preview shows the filled link title")
const firstLinkText = await preview.locator('nav[aria-label="Links"] a').first().innerText()
check(firstLinkText.includes("QZ Orbit Link 7391"), "edited first link shows the filled link title")
check(firstLinkText.includes("FEATURED"), "edited first link shows the uppercase featured tag")
```

## Gotchas

The preview capitalizes the badge. Disabled links and links with invalid URLs drop out.
