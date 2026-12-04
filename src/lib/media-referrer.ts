/** video 不支持 referrerpolicy 属性，进入媒体页前设置，离开时恢复原页面策略。 */
export function suppressMediaReferrer(doc: Document): () => void {
  const existing = doc.head.querySelector<HTMLMetaElement>('meta[name="referrer"]')
  const meta = existing || doc.createElement('meta')
  const original = meta.getAttribute('content')
  meta.name = 'referrer'
  meta.content = 'no-referrer'
  if (!existing) doc.head.appendChild(meta)
  return () => {
    if (meta.content !== 'no-referrer') return
    if (!existing) meta.remove()
    else if (original === null) meta.removeAttribute('content')
    else meta.content = original
  }
}
