// 同一套断言检查构建产物和部署后的原始响应，不依赖浏览器运行 JavaScript。
const assert = require('node:assert/strict')
const { readFile } = require('node:fs/promises')
const { join } = require('node:path')

const target = process.argv[2] || 'dist'
const remote = /^https?:/.test(target)
const origin = 'https://try-clothes.cn'
const translation = '/video-translation/'
const screenText = '/video-local-lab/'
const guide = '/video-translation/guide/'

async function read(path) {
  if (!remote) return readFile(join(target, path, path.endsWith('/') ? 'index.html' : ''), 'utf8')
  const response = await fetch(new URL(path, target), {
    redirect: 'manual',
    signal: AbortSignal.timeout(12000),
  })
  assert.equal(response.status, 200, path + ' HTTP ' + response.status)
  assert.doesNotMatch(response.headers.get('x-robots-tag') || '', /noindex/i)
  return response.text()
}

async function checkPage(path, heading, topics) {
  const html = await read(path)
  const url = origin + path
  const title = path === guide ? '跨境电商 AI 视频翻译指南' : heading
  const actualTitle = html.match(/<title>(.*?)<\/title>/)?.[1] || '无标题'
  assert.ok(
    actualTitle.startsWith(title),
    path + ' 返回「' + actualTitle + '」，检查是否回退到首页'
  )
  assert.equal(html.match(/<h1>.*?<\/h1>/g)?.join(''), '<h1>' + heading + '</h1>')
  assert.deepEqual(html.match(/<link rel="canonical"[^>]*>/g), [
    '<link rel="canonical" href="' + url + '">',
  ])
  assert.ok(html.includes('<meta property="og:url" content="' + url + '">'))
  assert.doesNotMatch(html, /noindex/i)
  const schema = JSON.parse(
    html.match(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/)?.[1] || 'null'
  )
  assert.equal(schema?.['@type'], path === guide ? 'Article' : 'WebApplication')
  assert.equal(schema.publisher.name, '电商工作室')
  assert.equal(schema.publisher.url, origin + '/')
  assert.equal(schema.url, url)
  assert.equal(schema.name || schema.headline, heading)
  assert.equal(schema.description, html.match(/<meta name="description" content="([^"]+)"/)?.[1])
  const body = html.split('<body>')[1]
  // 只统计正文，防止误把导航、元数据或脚本中的关键词当成答案。
  const article = body.split('<nav>')[0]
  const content = article.replace(/<[^>]+>/g, ' ')
  assert.ok(content.includes('电商工作室'))
  const answerContent =
    path === guide
      ? content
      : (await read(guide))
          .split('<body>')[1]
          .split('<nav>')[0]
          .replace(/<[^>]+>/g, ' ')
  for (const term of topics) {
    assert.ok(answerContent.includes(term), path + ' 正文缺少 ' + term)
  }
  for (const related of [translation, screenText, guide]) {
    if (path !== related) assert.ok(body.includes('href="' + related + '"'))
  }
  if (path === guide) {
    for (const term of ['没有口播', 'OCR 识别', '原字擦除', '译文回填', '无需准备配音稿']) {
      assert.ok(content.includes(term), '画面文字流程缺少 ' + term)
    }
    assert.ok(article.includes('id="screen-workflow"'))
    const table = article.match(/<table[^>]*>([\s\S]*?)<\/table>/)?.[1] || ''
    for (const anchor of ['comparison', 'billing']) {
      assert.ok(article.includes('<h2 id="' + anchor + '">'), '缺少指南锚点 ' + anchor)
    }
    for (const tool of [translation, screenText]) {
      assert.ok(table.includes('href="' + tool + '"'), '对照表缺少工具入口 ' + tool)
    }
    const rows = [
      ...table.matchAll(/<th scope="row">([^<]+)<\/th><td>([^<]+)<\/td><td>([^<]+)<\/td>/g),
    ]
    const uploads = rows.find((row) => row[1] === '上传')
    assert.match(uploads?.[2] || '', /小于 50 MB.*10 分钟/)
    assert.match(uploads?.[3] || '', /每批最多 5 个.*200 MB.*5 分钟/)
    assert.match(rows.find((row) => row[1] === '声音')?.[3] || '', /保留原声.*不生成配音/)
    assert.match(rows.find((row) => row[1] === '交付')?.[2] || '', /MP4.*不单独导出 SRT/)
    const clips = [...body.matchAll(/href="(https:[^"]+\.mp4)#t=([\d.]+)"/g)]
    assert.equal(new Set(clips.map((match) => match[1])).size, 4)
    assert.deepEqual(
      clips.map((match) => +match[2]),
      [12, 12, 44.7, 44.7]
    )
    assert.deepEqual(
      schema.about.map((tool) => tool['@id']),
      [translation, screenText].map((tool) => origin + tool + '#app')
    )
  } else {
    assert.doesNotMatch(article, /<h[23][ >]/, '工具页不应包含长问答')
    const anchor = path === translation ? 'voice-faq' : 'screen-faq'
    assert.ok(article.includes('href="' + guide + '#' + anchor + '">使用指南</a>'))
    const guideHtml = await read(guide)
    const section =
      guideHtml.match(new RegExp('<section><h2 id="' + anchor + '">[\\s\\S]*?</section>'))?.[0] ||
      ''
    assert.equal((section.match(/<h3>/g) || []).length, path === translation ? 7 : 5)
    assert.equal(schema['@id'], url + '#app')
    assert.equal(schema.subjectOf.url, origin + guide)
  }
  if (remote) {
    const old = new URL(path.slice(0, -1), target)
    const response = await fetch(old, { redirect: 'manual', signal: AbortSignal.timeout(12000) })
    assert.ok([301, 308].includes(response.status), old + ' 需要永久跳转')
    assert.equal(new URL(response.headers.get('location'), old).href, new URL(path, target).href)
  }
  console.log('通过', path, heading)
}

async function checkDiscovery() {
  const [home, robots, sitemap, prompts] = await Promise.all(
    ['/', '/robots.txt', '/sitemap.xml', '/product-prompts/'].map(read)
  )
  assert.ok(robots.includes('Sitemap: ' + origin + '/sitemap.xml'))
  assert.match(robots, /User-agent: \*\s+Allow: \//)
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])
  assert.equal(new Set(urls).size, urls.length)
  for (const url of urls) {
    assert.equal(new URL(url).origin, origin)
    assert.doesNotMatch(url, /\/(canvas|_pages|recent|workspace|search)(\/|$)|[?#]/)
  }
  for (const path of [translation, screenText, guide, '/product-prompts/']) {
    assert.ok(urls.includes(origin + path), '站点地图缺少 ' + path)
    assert.ok(!urls.includes(origin + path.slice(0, -1)))
    assert.ok(home.includes('href="' + path + '"'), '首页缺少入口 ' + path)
  }
  assert.match(home, /<h1>AI 视频翻译/)
  assert.match(prompts, /<h2>使用场景图<\/h2>/)
  console.log('通过 首页、robots、站点地图（' + urls.length + ' 个网址）、商品图提示词')
}

async function main() {
  // 即使站点地图未更新，也分别报告三个页面的实际响应。
  const results = await Promise.allSettled([
    checkDiscovery(),
    checkPage(translation, 'AI 视频翻译', [
      '跨境电商',
      '小于 50 MB',
      '10 分钟',
      'ASR',
      'OCR',
      '英文原声',
      '通用积分',
      '字幕＋语音翻译',
      '每秒积分单价',
      '不支持口型同步',
      '不单独导出 SRT',
    ]),
    checkPage(screenText, '视频画面文字翻译', [
      '保留原声',
      '硬字幕',
      '每批最多 5 个',
      '200 MB',
      '5 分钟',
      '1920',
      '1080',
      '共计费 60 秒',
      'OCR',
      '擦除',
      '残留',
    ]),
    checkPage(guide, '商品视频翻译，选字幕、配音还是画面文字？', [
      '24.63 秒',
      '58.67 秒',
      '58.70 秒',
      '316L',
      '保温6h',
      '180°',
      '排水口',
      '60 秒',
      '成片秒数 × 每秒积分单价',
      '0.001 积分',
      '不支持口型同步',
    ]),
  ])
  for (const result of results) {
    if (result.status === 'rejected') {
      console.error('未通过', result.reason.message)
      process.exitCode = 1
    }
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
