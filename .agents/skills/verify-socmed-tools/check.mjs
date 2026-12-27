import { exec } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const ids = process.argv.slice(2)
const absent = ids[0] === '--absent'
if (absent) ids.shift()
if (!ids.length || ids.some(id => !/^[a-z0-9-]+$/.test(id))) throw Error('Pass a tool id')
const pkg = JSON.parse(await readFile('package.json', 'utf8'))
if (pkg.name !== 'socmed-tools') throw Error('Run from the Socmed Tools build root')
const { preview } = await import(pathToFileURL(resolve('node_modules/vite/dist/node/index.js')))
const server = await preview({
  preview: {
    host: '127.0.0.1', port: 0, strictPort: true, open: false,
    headers: { 'Permissions-Policy': 'clipboard-write=()' },
  },
})
try {
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port
  for (const id of ids) {
    const doc = await readFile(new URL('./features/' + id + '.md', import.meta.url), 'utf8')
    const code = doc.match(/^```js\r?\n([\s\S]*?)^```/m)?.[1]
    if (!code) throw Error('Missing check for ' + id)
    const script = `
const id = "${id}", origin = "${origin}", route = "#/tool/" + id
const checks = []
function check(ok, msg) {
  if (!ok) throw Error(msg)
  checks.push(msg)
}
await page.goto(origin + "/vite.svg")
const main = page.locator("main")
const preview = main.locator('section[aria-label="Preview"]')
const link = 'a[href="' + route + '"]'
const search = main.locator('[aria-label="Search tools"]')
const key = 'socmed:draft:' + id
let fresh = false
try {
  fresh = await page.evaluate(async () => localStorage.length === 0 && !(await indexedDB.databases()).some(db => db.name === 'socmed-tools-db'))
  check(fresh, "unused test origin")
  await page.goto(origin + "/#/")
  await search.waitFor({timeout: 7000})
  await search.fill(id)
  if (${absent}) {
    check(await main.locator(link).count() === 0, "missing from directory")
    await page.goto(origin + "/" + route)
    await main.getByText("Tool not found", {exact:true}).waitFor({timeout:5000})
    return "ABSENT " + id
  }
  await main.locator(link).click({timeout:5000})
  await preview.waitFor({timeout:5000})
  check((await page.url()).endsWith(route), "search opens tool")
  await page.goto(origin + "/#/")
  await search.waitFor({timeout:5000})
  if (await page.locator('[aria-label="Open menu"]').isVisible()) await page.locator('[aria-label="Open menu"]').click()
  await page.locator('nav[aria-label="Tools"]:visible ' + link).click({timeout:5000})
  await preview.waitFor({timeout:5000})
  check((await page.url()).endsWith(route), "sidebar opens tool")
  await page.reload()
  await preview.waitFor({timeout:5000})
  check((await page.url()).endsWith(route), "direct URL opens tool")
  const before = await preview.innerText()
  {
    ${code}
  }
  const after = await preview.innerText()
  check(checks.length > 4, "feature assertions ran")
  return "PASS " + id + " " + JSON.stringify({checks, before:before.slice(0,240), after:after.slice(0,360)})
} catch (error) {
  console.log("Check failed for " + id + ": " + String(error))
  throw error
} finally {
  try {
    if (fresh) {
      await page.goto(origin + "/vite.svg")
      await page.evaluate(async k => {
        for (const item of [k, "socmed:theme", "socmed:brand-profile"]) localStorage.removeItem(item)
        await new Promise((resolve, reject) => {
          const request = indexedDB.deleteDatabase("socmed-tools-db")
          request.onsuccess = () => resolve()
          request.onerror = request.onblocked = () => reject(Error("Could not remove test database"))
        })
      }, key)
    }
  } finally { await page.close() }
}
`
    const output = await new Promise((done, fail) => {
      const child = exec('browse execute --file -', {timeout: 90000}, (err, stdout, stderr) =>
        err ? fail(Error(stderr + stdout)) : done(stdout))
      child.stdin.end(script)
    })
    console.log(output.trim())
    const verdict = output.trim().split(/\r?\n/)[0]
    if (absent ? verdict !== 'ABSENT ' + id : !verdict.startsWith('PASS ' + id + ' {')) {
      throw Error('Missing verdict for ' + id)
    }
  }
} finally {
  await server.close()
}
