# Facebook Post & Link Card Previewer

## Sub-features

Switch to a link card. Check the page name and link headline.

## How to get to it (user POV)

Search for `facebook-post-previewer` under **Search tools** and open **Facebook Post & Link Card Previewer**. The sidebar lists the same name. The direct link is `#/tool/facebook-post-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `facebook-post-previewer` on PR [#9](https://github.com/JohnPevien/socmed-tools/pull/9) or a build containing it.

```js
await main.locator("#fb-page-name").fill("QX344 Studio")
const linkCard = main.locator('[aria-label="Attachment type"]').getByRole("button", {name:"Link card", exact:true})
await linkCard.press("Enter")
check(await linkCard.getAttribute("aria-pressed") === "true", "Link card is selected")
await main.locator("#fb-link-title").fill("QX344 Spring Collection")
const previewText = await preview.innerText()
check(previewText.includes("QX344 Studio"), "preview header shows the new page name")
check(previewText.includes("QX344 Spring Collection"), "preview link card shows the new link title")
```

## Gotchas

The title field appears only after you select Link card.
