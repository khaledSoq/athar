// Opens mushaf/pages-*.br into public/pages/<version>/NNN.qz: one file for each page of the Madinah mushaf, with its letter layer.
// Runs by itself before `dev`, `build` and `android`. The pages come from quran.ws (see scripts/fetch-pages.mjs).
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { brotliDecompressSync, constants, gzipSync } from 'node:zlib'

export const VERSION = 'v0.8.0', SHA = '63d06571b36e0e97cc31972b048ca2de6de3e799e8e543153f597925ada8d7df'
const from = `mushaf/pages-${VERSION}.br`, to = `public/pages/${VERSION}`
if (!existsSync(`${to}/604.qz`)) {
  const packed = readFileSync(from)
  if (createHash('sha256').update(packed).digest('hex') !== SHA) throw new Error(`${from} is not the file that was checked`)
  const all = brotliDecompressSync(packed, { params: { [constants.BROTLI_DECODER_PARAM_LARGE_WINDOW]: 1 }, maxOutputLength: 2 ** 28 })
  const n = all.readUInt32LE(0), sizes = JSON.parse(all.subarray(4, 4 + n))
  rmSync('public/pages', { recursive: true, force: true }); mkdirSync(to, { recursive: true })
  let a = 4 + n, b = a + sizes.reduce((x, [q]) => x + q, 0)
  sizes.forEach(([q, l], i) => {
    const len = Buffer.alloc(4); len.writeUInt32LE(q)
    writeFileSync(`${to}/${String(i + 1).padStart(3, '0')}.qz`, gzipSync(Buffer.concat([len, all.subarray(a, a + q), all.subarray(b, b + l)]), { level: 9 }))
    a += q; b += l
  })
  console.log(`${sizes.length} mushaf pages ready in ${to}`)
}
