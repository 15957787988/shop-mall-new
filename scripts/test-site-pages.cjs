const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const { buildSync } = require('esbuild')

function load(file) {
  const result = buildSync({
    entryPoints: [file],
    bundle: true,
    format: 'cjs',
    platform: 'node',
    write: false,
  })
  const mod = { exports: {} }
  vm.runInNewContext(result.outputFiles[0].text, { module: mod, exports: mod.exports })
  return mod.exports
}

const { publicPages, pageMetadata, siteOrigin, promptPath } = load('src/lib/sitePages.ts')
const { example, productPrompts } = load('src/pages/product-prompts/templates.ts')
const read = (file) => fs.readFileSync(path.resolve(process.argv[2] || 'dist', file), 'utf8')
const router = fs.readFileSync('src/router/index.ts', 'utf8')
const paths = Object.keys(publicPages)
const urls = Array.from(read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g), (match) => match[1])
assert.deepEqual(
  urls,
  paths.map((key) => siteOrigin + key)
)
assert.ok(read('robots.txt').includes('Sitemap: ' + siteOrigin + '/sitemap.xml'))
const titles = new Set()
for (const key of paths) {
  assert.ok(router.includes(key === promptPath ? 'path: promptPath' : "path: '" + key + "'"), key)
  const html = read(key.endsWith('/') ? key.slice(1) + 'index.html' : '_pages' + key + '.html')
  const meta = pageMetadata(key)
  assert.ok(!titles.has(meta.title))
  titles.add(meta.title)
  assert.ok(html.includes('<html lang="zh-CN">'))
  assert.ok(html.includes('<title>' + meta.title + '</title>'))
  assert.ok(html.includes('<meta name="description" content="' + meta.description + '"'))
  assert.ok(html.includes('<h1>') && html.includes('src="/assets/'))
  if (key !== '/') assert.ok(html.includes('rel="canonical" href="' + meta.canonical + '"'))
  if (key !== promptPath) assert.ok(html.includes('href="' + promptPath + '"'))
}
for (const key of [
  '/canvas',
  '/recent',
  '/search',
  '/workspace',
  '/missing',
  '/image?prompt=test',
]) {
  assert.equal(pageMetadata(key).canonical, '')
  assert.ok(!urls.includes(siteOrigin + key))
}
const demo = read('product-prompts/index.html')
for (const { text } of productPrompts(example)) assert.ok(demo.includes(text))
assert.equal(productPrompts({ ...example, name: '  ' }).length, 0)
for (const detail of ['', '弧形手柄', '长'.repeat(100)]) {
  const results = productPrompts({ name: '陶瓷杯', detail, scene: '午后书桌' })
  assert.equal(results.length, 3)
  assert.ok(results.every((item) => item.text.includes('陶瓷杯') && item.text.length <= 2000))
  assert.ok(results[1].text.includes('午后书桌'))
  assert.ok(!results[0].text.includes('午后书桌'))
}
console.log(
  'PASS',
  paths.length,
  'public pages, metadata, discovery, private routes and product templates'
)
