# WhatsApp / Telegram / iMessage Link Bubble Previewer

## Sub-features

Edit the chat message and link title. Switch from three chat cards to WhatsApp alone.

## How to get to it (user POV)

Search for `chat-link-bubble-previewer` under **Search tools** and open **WhatsApp / Telegram / iMessage Link Bubble Previewer**. The sidebar lists the same name. The direct link is `#/tool/chat-link-bubble-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `chat-link-bubble-previewer` on PR [#27](https://github.com/JohnPevien/socmed-tools/pull/27) or a build containing it.

```js
await page.locator("#chat-link-title").fill("QZ Orbit Title 7391")
await page.locator("#chat-message").fill("QZ orbit hello 7391")
const beforeText = await preview.innerText()
check(beforeText.includes("QZ Orbit Title 7391"), "preview shows the filled link title")
check(beforeText.includes("QZ orbit hello 7391"), "preview shows the filled message")
const figuresBefore = await preview.locator("figure").count()
check(figuresBefore === 3, "preview shows three platform figures before narrowing")
await page.locator("#chat-platform").selectOption("whatsapp")
const figuresAfter = await preview.locator("figure").count()
check(figuresAfter === 1, "preview shows exactly one figure after narrowing")
const captionText = await preview.locator("figcaption").innerText()
check(captionText.includes("WhatsApp"), "remaining figcaption names WhatsApp")
```

## Gotchas

The sample description mentions Telegram and iMessage. Count the actual cards and inspect their captions.
