# LinkedIn Post & Document Previewer

## Sub-features

Change the author and document title. Check both in the LinkedIn post.

## How to get to it (user POV)

Search for `linkedin-post-previewer` under **Search tools** and open **LinkedIn Post & Document Previewer**. The sidebar lists the same name. The direct link is `#/tool/linkedin-post-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `linkedin-post-previewer` on PR [#6](https://github.com/JohnPevien/socmed-tools/pull/6) or a build containing it.

```js
await main.locator("#li-author-name").fill("Quinn QX614")
await main.locator("#li-doc-title").fill("QX614 Field Guide")
const previewText = await preview.innerText()
check(previewText.includes("Quinn QX614"), "preview header shows the new author name")
check(previewText.includes("QX614 Field Guide"), "preview document header shows the new title")
```

## Gotchas

The document title appears on the document card. This check uses the built-in sample and does not upload a PDF.
