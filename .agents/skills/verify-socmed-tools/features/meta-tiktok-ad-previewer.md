# Meta (IG/FB) & TikTok Ad Previewer

## Sub-features

Set the advertiser, headline and call to action. Check the ad preview.

## How to get to it (user POV)

Search for `meta-tiktok-ad-previewer` under **Search tools** and open **Meta (IG/FB) & TikTok Ad Previewer**. The sidebar lists the same name. The direct link is `#/tool/meta-tiktok-ad-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `meta-tiktok-ad-previewer` on PR [#25](https://github.com/JohnPevien/socmed-tools/pull/25) or a build containing it.

```js
await page.locator("#ad-advertiser-name").fill("QZ Orbit Studio 7391")
await page.locator("#ad-headline").fill("QZ Orbit Headline 7391")
await page.locator("#ad-cta").selectOption("Shop Now")
const previewText = await preview.innerText()
check(previewText.includes("QZ Orbit Studio 7391"), "preview shows the filled advertiser name")
check(previewText.includes("QZ Orbit Headline 7391"), "preview shows the filled headline")
check(previewText.includes("Shop Now"), "preview shows the picked call to action")
```

## Gotchas

The call to action uses a fixed list. Use the displayed option text.
