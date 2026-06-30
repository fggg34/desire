/** Parse category id list from admin product create/update JSON. */

export function parseCategoryIdsFromBody(body: Record<string, unknown>): string[] | undefined {
  if ('categoryIds' in body && Array.isArray(body.categoryIds)) {
    const ids = body.categoryIds.filter(
      (x): x is string => typeof x === 'string' && x.trim() !== ''
    )
    return [...new Set(ids)]
  }
  if ('categoryId' in body) {
    const cid = body.categoryId
    if (cid === null || cid === '') return []
    if (typeof cid === 'string' && cid.trim()) return [cid.trim()]
  }
  return undefined
}
