# X (Tweet) Post Previewer

## Sub-features

Check post edits, draft recovery, reset and share-link hydration. Save and apply a brand with an avatar. Reject a non-image, attach a PNG with alt text and verify the exported image. Open the tool through the mobile menu.

## How to get to it (user POV)

Search for `x-post-previewer`, open **X (Tweet) Post Previewer** in the sidebar, or visit `#/tool/x-post-previewer`.

## Driving it with browse CLI

Run the [shared check](../SKILL.md) with `x-post-previewer` on a build containing [PR #3](https://github.com/JohnPevien/socmed-tools/pull/3). The test uses a synthetic PNG and observes the download before the browser saves it.

```js
await page.setViewportSize({width: 1440, height: 1000})
const editor = main.locator('#x-tweet-text')
const initial = await editor.inputValue()
const edited = 'Edited post survives reload #verify'
await editor.fill(edited)
check((await preview.innerText()).includes(edited), 'edited post appears in preview')
await page.waitForFunction(([k, t]) => localStorage.getItem(k)?.includes(t), [key, edited])
await page.reload()
await preview.waitFor()
check((await preview.innerText()).includes(edited), 'draft survives reload')

await main.getByRole('button', {name:'Share Link'}).click()
const notice = main.locator('p[aria-live="polite"]')
await notice.waitFor()
const noticeText = await notice.textContent()
const share = noticeText.split('Copy this link: ')[1]
check(share?.startsWith(origin + '/' + route + '?s='), 'share URL targets this tool')
await main.getByRole('button', {name:'Reset', exact:true}).click()
check(await editor.inputValue() === initial && (await preview.innerText()).includes(initial), 'reset restores editor and preview')
await page.goto(origin + '/#/')
await search.waitFor()
await page.goto(share)
await preview.waitFor()
check((await preview.innerText()).includes(edited), 'shared URL restores the edited post')
await page.goto(origin + '/#/')
await search.waitFor()
await page.goto(origin + '/' + route)
await preview.waitFor()
check(await editor.inputValue() === initial, 'viewing a share preserves the reset draft')

const drop = (label, valid) => page.evaluate(async ([label, valid]) => {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 48
  canvas.getContext('2d').fillRect(0, 0, 64, 48)
  const blob = valid ? await new Promise(resolve => canvas.toBlob(resolve)) : new Blob(['bad'], {type:'text/plain'})
  const dataTransfer = new DataTransfer()
  dataTransfer.items.add(new File([blob], valid ? 'probe.png' : 'bad.txt', {type:blob.type}))
  document.querySelector('[aria-label="' + label + '"]').dispatchEvent(new DragEvent('drop', {bubbles:true, dataTransfer}))
}, [label, valid])
await page.getByRole('button', {name:'Brand Profile'}).click()
await page.fill('#brand-display-name', 'Harbor Studio')
await page.fill('#brand-handle', 'harborverify')
await drop('Add avatar image', true)
await page.locator('[role="dialog"] img').waitFor()
await page.getByRole('button', {name:'Save Brand'}).click()
await page.reload()
await main.getByRole('button', {name:'Apply Brand'}).click()
const branded = await preview.innerText()
check(branded.includes('Harbor Studio') && branded.includes('@harborverify'), 'saved brand applies after reload')
check(await preview.locator('img').evaluate(img => img.naturalWidth === 64), 'saved avatar renders')

await main.locator('#x-attachment-type').selectOption('images')
await drop('Upload image 1', false)
check((await main.getByRole('alert').innerText()).includes('not an image'), 'invalid file is rejected')
await drop('Upload image 1', true)
await main.locator('[aria-label="Alt text for image 1"]').fill('Harbor fixture')
const image = preview.locator('img[alt="Harbor fixture"]')
await image.waitFor()
check(await image.evaluate(img => img.naturalWidth === 64 && img.naturalHeight === 48), 'attachment displays with alt text')
check(await main.getByRole('alert').count() === 0, 'valid file clears the error')

await main.getByRole('button', {name:'2x', exact:true}).click()
const size = await page.evaluate(() => {
  const card = document.querySelector('section[aria-label="Preview"] div[class~="w-[598px]"]')
  const capture = async event => {
    const link = event.target.closest('a[download]')
    if (!link) return
    event.preventDefault()
    document.removeEventListener('click', capture, true)
    const blob = await (await fetch(link.href)).blob()
    const bitmap = await createImageBitmap(blob)
    document.body.dataset.png = JSON.stringify([link.download, blob.type, bitmap.width, bitmap.height])
    bitmap.close()
  }
  document.addEventListener('click', capture, true)
  return [card.offsetWidth, card.offsetHeight]
})
await main.getByRole('button', {name:'Export PNG'}).click()
await page.waitForFunction(() => !!document.body.dataset.png)
const [filename, type, w, h] = await page.evaluate(() => JSON.parse(document.body.dataset.png))
check(filename === 'x-post-preview.png' && type === 'image/png', 'download offers the expected PNG')
check(size[0] === 598 && w === 1196 && Math.abs(h - size[1] * 2) <= 1, '2x PNG ' + w + 'x' + h + ' for ' + size.join('x') + ' card')

await page.setViewportSize({width:390, height:844})
await page.goto(origin + '/#/')
await search.waitFor()
const menu = page.locator('[aria-label="Open menu"]')
await menu.click()
await page.locator('nav[aria-label="Tools"]:visible ' + link).click()
await preview.waitFor()
check(await menu.getAttribute('aria-expanded') === 'false' && (await page.url()).endsWith(route), 'mobile navigation opens X and closes the drawer')
check(await page.evaluate(() => innerWidth === 390 && document.documentElement.scrollWidth <= innerWidth), 'no horizontal page overflow at 390px')
```

## Gotchas

The shared link loads after leaving the tool. Reloading the direct URL must still show the local draft. The test disables clipboard access in this tab to exercise the copy fallback. It checks the generated PNG bytes and dimensions without writing a download to disk.
