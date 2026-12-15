import type { Plugin } from 'vite'
import { pageMetadata, promptPath, publicPages, siteOrigin } from '../src/lib/sitePages'
import { example, productPrompts } from '../src/pages/product-prompts/templates'

const paths = Object.keys(publicPages)

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function renderPage(html: string, path: string) {
  const { title, canonical, description } = pageMetadata(path)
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
    path === '/'
      ? ''
      : `<link rel="canonical" href="${canonical}"><meta property="og:url" content="${canonical}">`,
  ].join('\n    ')
  return html
    .replace(/<title>.*?<\/title>/, metadata)
    .replace(
      '<div id="app"></div>',
      `<div id="app"><main class="site-intro"><h1>${escapeHtml(
        publicPages[path].title
      )}</h1><p>${escapeHtml(description)}</p>${examples}<nav>${links}</nav></main></div>`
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
          const fileName = path === promptPath ? 'product-prompts/index.html' : `_pages${path}.html`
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
