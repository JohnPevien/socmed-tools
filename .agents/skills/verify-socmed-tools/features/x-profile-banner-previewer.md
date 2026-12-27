# X Profile & Header Banner Previewer

## Sub-features

Change the display name, handle and verification color. Check the profile and sample post.

## How to get to it (user POV)

Search for `x-profile-banner-previewer` under **Search tools** and open **X Profile & Header Banner Previewer**. The sidebar lists the same name. The direct link is `#/tool/x-profile-banner-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `x-profile-banner-previewer` on PR [#11](https://github.com/JohnPevien/socmed-tools/pull/11) or a build containing it.

```js
await main.locator("#x-display-name").fill("Zebra Quinn Verify")
await main.locator("#x-handle").fill("zebraquinnverify")
await main.locator("#x-verified").selectOption("gold")
const xPreviewText = await preview.innerText()
check(xPreviewText.includes("Zebra Quinn Verify"), "Preview shows the new display name")
check(xPreviewText.includes("@zebraquinnverify"), "Preview shows the new handle")
const xBadgeCount = await preview.locator('[aria-label="gold verified"]').count()
check(xBadgeCount === 2, "Preview shows both gold verified badges")
```

## Gotchas

Desktop renders the badge twice. Side-by-side mode adds a second viewport.
