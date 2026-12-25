// Fetches the pages of the Madinah mushaf (King Fahd Complex, 1441) and their letter layers from quran.ws, checks each file
// against the publisher's list, and packs them into mushaf/pages-<version>.br, which `npm run pages` opens. Run it only for a
// new release of the data: put the version below and in unpack-pages.mjs, then the new SHA-256 there too, and run the tests.
import { createHash } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { brotliCompressSync, constants as c } from 'node:zlib'

const VERSION = 'v0.8.0', base = `https://cdn.quran.ws/qvp/${VERSION}`
const { files } = await (await fetch(`${base}/manifest.json`)).json(), list = Array.isArray(files) ? Object.fromEntries(files.map((x) => [x.path ?? x.name, x])) : files
const get = async (name) => {
  const b = Buffer.from(await (await fetch(`${base}/${name}`)).arrayBuffer())
  if (createHash('sha256').update(b).digest('hex') !== list[name].sha256) throw new Error(`${name} does not match the publisher's list`)
  return b
}
const pages = [], letters = []
for (let i = 1; i <= 604; i++) { const n = String(i).padStart(3, '0'); pages.push(await get(`${n}.qvp`)); letters.push(await get(`${n}.qvl`)) }
const head = Buffer.from(JSON.stringify(pages.map((p, i) => [p.length, letters[i].length]))), len = Buffer.alloc(4); len.writeUInt32LE(head.length)
const all = Buffer.concat([len, head, ...pages, ...letters])
const out = brotliCompressSync(all, { params: { [c.BROTLI_PARAM_QUALITY]: 10, [c.BROTLI_PARAM_LGWIN]: 27, [c.BROTLI_PARAM_LARGE_WINDOW]: 1, [c.BROTLI_PARAM_SIZE_HINT]: all.length } })
writeFileSync(`mushaf/pages-${VERSION}.br`, out)
console.log(`${out.length} bytes, SHA-256 ${createHash('sha256').update(out).digest('hex')}`)
