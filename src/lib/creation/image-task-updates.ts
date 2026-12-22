interface ImageTask {
  id: number
  status: number
}

export const isPendingImage = (work: ImageTask) => work.status === 10

// 只刷新上轮仍在生成的子图，保留当前页的批次和图片顺序。
export async function refreshPendingImages<T extends ImageTask>(
  works: T[],
  query: (ids: number[]) => Promise<{ list: T[] }>
): Promise<T[]> {
  const ids = [...new Set(works.filter(isPendingImage).map(work => work.id))]
  if (!ids.length) return works
  const updates = new Map<number, T>()
  // 旧批次可能包含大量子图，限制单个 GET 请求的地址长度。
  for (let start = 0; start < ids.length; start += 100) {
    const result = await query(ids.slice(start, start + 100))
    for (const work of result.list) updates.set(work.id, work)
  }
  return works.flatMap(work => isPendingImage(work) ? updates.get(work.id) ?? [] : work)
}
