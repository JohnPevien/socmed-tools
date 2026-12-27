# UTM Builder & QR Code Generator

## Sub-features

Edit the campaign and QR caption. Check the normalized URL, regenerated QR image and caption.

## How to get to it (user POV)

Search for `utm-qr-builder` under **Search tools** and open **UTM Builder & QR Code Generator**. The sidebar lists the same name. The direct link is `#/tool/utm-qr-builder`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `utm-qr-builder` on PR [#29](https://github.com/JohnPevien/socmed-tools/pull/29) or a build containing it.

```js
const qr = preview.locator('img[alt="QR code for the generated UTM URL"]')
await qr.waitFor({timeout: 5000})
const original = await qr.getAttribute("src")
await page.locator("#utm-campaign").fill("QZ Orbit 7391")
await page.locator("#qr-caption").fill("QZ Orbit Caption 7391")
await page.waitForFunction(old => {
  const img = document.querySelector('img[alt="QR code for the generated UTM URL"]')
  return img && img.complete && img.naturalWidth > 0 && img.src !== old
}, original)
check(await qr.isVisible(), "updated QR image renders")
const previewText = await preview.innerText()
check(previewText.includes("utm_campaign=qz-orbit-7391"), "preview shows the normalized campaign parameter")
check(previewText.includes("QZ Orbit Caption 7391"), "preview shows the filled caption")
```

## Gotchas

Keep normalization on. The campaign lowercases and replaces spaces with hyphens.
