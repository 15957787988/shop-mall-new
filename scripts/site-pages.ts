import type { Plugin } from 'vite'
import {
  pageMetadata,
  promptPath,
  publicPages,
  siteOrigin,
  translationGuideLinks,
  translationGuidePath,
} from '../src/lib/sitePages'
import {
  choices,
  comparisons,
  costExample,
  sampleNote,
  toolComparison,
} from '../src/pages/video-translation-guide/content'
import { example, productPrompts } from '../src/pages/product-prompts/templates'

const paths = Object.keys(publicPages)

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function renderTranslationGuide() {
  const headers = toolComparison.paths.map(
    (path) =>
      `<th scope="col"><a href="${path}">${escapeHtml(
        publicPages[path].heading || publicPages[path].title
      )}</a></th>`
  )
  const rows = toolComparison.rows.map(
    ({ label, voice, screen }) =>
      `<tr><th scope="row">${escapeHtml(label)}</th><td>${escapeHtml(voice)}</td><td>${escapeHtml(
        screen
      )}</td></tr>`
  )
  const table = `<h2 id="comparison">${escapeHtml(
    toolComparison.heading
  )}</h2><table aria-labelledby="comparison"><thead><tr><th scope="col">项目</th>${headers.join(
    ''
  )}</tr></thead><tbody>${rows.join('')}</tbody></table>`
  const modes = choices.map(
    ({ goal, setting, path }) =>
      `<h2>${escapeHtml(goal)}</h2><p>${escapeHtml(setting)} <a href="${path}">${escapeHtml(
        publicPages[path].heading || publicPages[path].title
      )}</a></p>`
  )
  const cases = comparisons.map(({ heading, detail, videos, checks }) => {
    const clips = videos.map(
      (video) =>
        `<a href="${escapeHtml(video.url)}#t=${checks[0].seconds}">${escapeHtml(video.name)}</a>`
    )
    const notes = checks.map(({ seconds, text }) => `<p>${seconds} 秒 · ${escapeHtml(text)}</p>`)
    return `<h2>${escapeHtml(heading)}</h2><p>${escapeHtml(detail)}</p>${clips.join(
      ' · '
    )}${notes.join('')}`
  })
  return (
    modes.join('') +
    table +
    cases.join('') +
    `<p>${escapeHtml(sampleNote)}</p><h2 id="billing">${escapeHtml(
      costExample.heading
    )}</h2><p>${escapeHtml(costExample.text)}</p>`
  )
}

function renderPage(html: string, path: string) {
  const { title, canonical, description, structuredData } = pageMetadata(path)
  const page = publicPages[path]
  const guide =
    path === translationGuidePath
      ? renderTranslationGuide()
      : (page.guide || [])
          .map(
            ({ question, answer }) => `<h2>${escapeHtml(question)}</h2><p>${escapeHtml(answer)}</p>`
          )
          .join('')
  const guideLinks = page.guide
    ? `<p>${translationGuideLinks
        .map(({ href, label }) => `<a href="${href}">${escapeHtml(label)}</a>`)
        .join(' · ')}</p>`
    : ''
  const examples =
    path === promptPath
      ? productPrompts(example)
          .map((item) => `<h2>${item.title}</h2><p>${escapeHtml(item.text)}</p>`)
          .join('')
      : ''
  const links = paths
    .filter((key) => key !== path)
    .map((key) => `<a href="${key}">${escapeHtml(publicPages[key].title)}</a>`)
    .join(' · ')
  // index.html 也用于其他路由的 SPA 回退，避免为所有页面声明同一个 canonical。
  const metadata = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    structuredData
      ? `<script type="application/ld+json" data-site-page>${structuredData}</script>`
      : '',
    path === '/'
      ? ''
      : `<link rel="canonical" href="${canonical}"><meta property="og:url" content="${canonical}">`,
  ].join('\n    ')
  return html
    .replace(/<title>.*?<\/title>/, metadata)
    .replace(
      '<div id="app"></div>',
      `<div id="app"><main class="site-intro"><h1>${escapeHtml(
        page.heading || page.title
      )}</h1><p>${escapeHtml(
        description
      )}</p>${guideLinks}${guide}${examples}<nav>${links}</nav></main></div>`
    )
}

export function sitePages(): Plugin {
  return {
    name: 'studio-site-pages',
    enforce: 'post',
    generateBundle(_, bundle) {
      const index = bundle['index.html']
      if (!index || index.type !== 'asset') {
        this.error('缺少 index.html')
      }
      const template = String(index.source)
      if (!template.includes('<div id="app"></div>')) {
        this.error('未找到应用挂载点')
      }
      for (const path of paths) {
        const source = renderPage(template, path)
        if (path === '/') {
          index.source = source
        } else {
          const fileName = path.endsWith('/') ? path.slice(1) + 'index.html' : `_pages${path}.html`
          this.emitFile({ type: 'asset', fileName, source })
        }
      }
      const urls = paths.map((path) => `  <url><loc>${siteOrigin}${path}</loc></url>`).join('\n')
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      })
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\nSitemap: ${siteOrigin}/sitemap.xml\n`,
      })
    },
  }
}
