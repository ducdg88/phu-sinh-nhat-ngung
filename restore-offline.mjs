import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { strict as assert } from 'node:assert'

const archive = new URL('./dist/Guizang-Isle.zip', import.meta.url)
export function originalArchive() {
  const parts = ['001', '002'].map(n => readFileSync(new URL(archive.href + '.' + n)))
  const data = Buffer.concat(parts)
  assert.equal(createHash('sha256').update(data).digest('hex'), 'f5da70730d25286ed72ff3fc22c3859481088850e26537d937a2c582d65293f5', 'Dữ liệu ZIP không khớp bản gốc.')
  return data
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const data = originalArchive()
  if (existsSync(archive)) {
    if (!data.equals(readFileSync(archive))) throw Error('Đã có tệp ZIP khác. Hãy đổi tên tệp cũ trước khi ghép.')
  } else {
    writeFileSync(archive, data, { flag: 'wx' })
  }
  console.log('Đã xác minh bản ngoại tuyến tại dist/Guizang-Isle.zip')
}
