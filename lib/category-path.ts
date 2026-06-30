/** Build "Parent › Child" labels for flat category rows with parentId. */

export type CategoryPathRow = {
  id: string
  name: string
  parentId: string | null
}

export function categoryPathById(rows: CategoryPathRow[]): Map<string, string> {
  const byId = new Map(rows.map((r) => [r.id, r]))
  const out = new Map<string, string>()

  for (const r of rows) {
    const parts: string[] = []
    let cur: string | null | undefined = r.id
    const seen = new Set<string>()
    while (cur && !seen.has(cur)) {
      seen.add(cur)
      const c = byId.get(cur)
      if (!c) break
      parts.unshift(c.name)
      cur = c.parentId
    }
    out.set(r.id, parts.join(' › '))
  }
  return out
}

export type CategoryRowForPath = {
  id: string
  name: string
  slug: string
  description?: string | null
  image?: string | null
  parentId: string | null
}

export function categoriesWithPathLabels(
  rows: CategoryRowForPath[],
  productCounts: Map<string, number>
) {
  const pathRows: CategoryPathRow[] = rows.map((r) => ({
    id: r.id,
    name: r.name,
    parentId: r.parentId,
  }))
  const paths = categoryPathById(pathRows)
  return rows.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description ?? undefined,
    parent: c.parentId ?? undefined,
    image: c.image ?? undefined,
    productCount: productCounts.get(c.id) ?? 0,
    pathLabel: paths.get(c.id) ?? c.name,
  }))
}
