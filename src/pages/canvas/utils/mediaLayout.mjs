// VueFlow IDs are opaque strings. Match them exactly, including shared prefixes.
export function syncMediaSizes(nodes, live, ids, editable) {
  const wanted = new Set(ids)
  const sizes = new Map()
  for (const node of live) {
    if (wanted.has(node.id) && node.dimensions) sizes.set(node.id, node.dimensions)
  }
  let result = nodes
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]
    const size = sizes.get(node.id)
    if (!size || !editable(node.id)) continue
    if (node.dimensions?.width === size.width && node.dimensions?.height === size.height &&
        !Object.prototype.hasOwnProperty.call(node.style ?? {}, 'height')) continue
    const style = { ...node.style }
    delete style.height
    if (result === nodes) result = nodes.slice()
    result[i] = { ...node, dimensions: { ...node.dimensions, ...size },
      style: Object.keys(style).length ? style : undefined }
  }
  return result
}

export function mediaAspect(dimensions) {
  const match = /^(\d+)\s*[x×:]\s*(\d+)(?:\s+\d+p)?$/i.exec(String(dimensions ?? '').trim())
  return match && Number(match[1]) > 0 && Number(match[2]) > 0
    ? match[1] + ' / ' + match[2] : undefined
}
