# LinkedIn Profile Banner & Headshot Previewer

## Sub-features

Edit the headline and enable the hiring frame. Check the headline and badge.

## How to get to it (user POV)

Search for `linkedin-profile-banner-previewer` under **Search tools** and open **LinkedIn Profile Banner & Headshot Previewer**. The sidebar lists the same name. The direct link is `#/tool/linkedin-profile-banner-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `linkedin-profile-banner-previewer` on PR [#14](https://github.com/JohnPevien/socmed-tools/pull/14) or a build containing it.

```js
await main.locator('textarea[id$="-headline"]').fill("Tidal Harbor designer verifying banner safe zones")
await main.locator('select[id$="-frame"]').selectOption("hiring")
const liPreviewText = await preview.innerText()
check(liPreviewText.includes("Tidal Harbor designer verifying banner safe zones"), "Preview shows the new headline")
check(liPreviewText.includes("#HIRING"), "Preview shows the hiring frame badge")
```

## Gotchas

Use the frame selector rather than the image upload control.
