# Reddit Post Previewer

## Sub-features

Change the community and post title. Check the formatted subreddit and headline.

## How to get to it (user POV)

Search for `reddit-post-previewer` under **Search tools** and open **Reddit Post Previewer**. The sidebar lists the same name. The direct link is `#/tool/reddit-post-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `reddit-post-previewer` on PR [#10](https://github.com/JohnPevien/socmed-tools/pull/10) or a build containing it.

```js
await main.locator("#reddit-subreddit").fill("qx210builds")
await main.locator("#reddit-title").fill("QX210 bench notes for tiny preview tools")
const previewText = await preview.innerText()
check(previewText.includes("r/qx210builds"), "preview header shows the new subreddit")
check(previewText.includes("QX210 bench notes for tiny preview tools"), "preview heading shows the new title")
```

## Gotchas

Enter the community without the r/ prefix. The preview adds it.
