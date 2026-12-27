# Threads Post & Reply Previewer

## Sub-features

Edit the author and post text. Check both in the Threads preview.

## How to get to it (user POV)

Search for `threads-post-previewer` under **Search tools** and open **Threads Post & Reply Previewer**. The sidebar lists the same name. The direct link is `#/tool/threads-post-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `threads-post-previewer` on PR [#4](https://github.com/JohnPevien/socmed-tools/pull/4) or a build containing it.

```js
await main.locator("#threads-handle").fill("qx482studio")
await main.locator("#threads-post-text").fill("Kite rehearsal notes QX482 are pinned for the crew briefing")
const previewText = await preview.innerText()
check(previewText.includes("qx482studio"), "preview header shows the new handle")
check(previewText.includes("Kite rehearsal notes QX482"), "preview body shows the new post text")
```

## Gotchas

The username field strips a leading @. The topic tag has a separate toggle.
