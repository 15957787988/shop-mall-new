import { pageMetadata } from './sitePages'

export function updatePageHead(path: string) {
  const { title, description, canonical, structuredData } = pageMetadata(path)
  document.title = title
  for (const [attribute, key, value] of [
    ['name', 'description', description],
    ['name', 'robots', canonical ? 'index,follow' : 'noindex,follow'],
    ['property', 'og:title', title],
    ['property', 'og:description', description],
    ['property', 'og:url', canonical],
  ]) {
    const tag = document.head.querySelector(`meta[${attribute}="${key}"]`)
    if (!value) {
      tag?.remove()
      continue
    }
    const meta = tag || document.createElement('meta')
    meta.setAttribute(attribute, key)
    meta.setAttribute('content', value)
    if (!tag) {
      document.head.append(meta)
    }
  }
  const schema = document.head.querySelector('script[data-site-page]')
  if (structuredData) {
    const script = schema || document.createElement('script')
    script.setAttribute('data-site-page', '')
    script.setAttribute('type', 'application/ld+json')
    script.textContent = structuredData
    if (!schema) {
      document.head.append(script)
    }
  } else {
    schema?.remove()
  }
  const link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!canonical) {
    link?.remove()
    return
  }
  const canonicalLink = link || document.createElement('link')
  canonicalLink.rel = 'canonical'
  canonicalLink.href = canonical
  if (!link) {
    document.head.append(canonicalLink)
  }
}
