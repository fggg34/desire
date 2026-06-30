import type { Prisma } from '@prisma/client'

export const ADMIN_PRODUCTS_PAGE_SIZE = 20 as const

export type AdminProductsSortField = 'name' | 'price' | 'updatedAt'
export type AdminProductsSortOrder = 'asc' | 'desc'

export type AdminProductsListParams = {
  page: number
  q: string
  category: string
  type: string
  status: string
  sortField: AdminProductsSortField
  sortOrder: AdminProductsSortOrder
}

function firstString(v: string | string[] | undefined): string | undefined {
  if (Array.isArray(v)) return v[0]
  return typeof v === 'string' ? v : undefined
}

export function parseAdminProductsListParams(raw: Record<string, string | string[] | undefined>): AdminProductsListParams {
  const pageRaw = Number(firstString(raw.page))
  const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1

  const q = (firstString(raw.q) ?? '').trim()
  const category = firstString(raw.category) ?? 'all'
  const typeRaw = firstString(raw.type)
  const type = typeRaw === 'simple' || typeRaw === 'variable' ? typeRaw : 'all'
  const statusRaw = firstString(raw.status)
  const status =
    statusRaw === 'published' || statusRaw === 'draft'
      ? statusRaw
      : 'all'

  const sf = firstString(raw.sort)
  const sortField: AdminProductsSortField =
    sf === 'name' || sf === 'price' || sf === 'updatedAt' ? sf : 'updatedAt'

  const so = firstString(raw.dir)
  let sortOrder: AdminProductsSortOrder
  if (so === 'asc' || so === 'desc') {
    sortOrder = so
  } else {
    sortOrder = sortField === 'updatedAt' ? 'desc' : 'asc'
  }

  return { page, q, category, type, status, sortField, sortOrder }
}

export function adminProductsWhere(params: Omit<AdminProductsListParams, 'page' | 'sortField' | 'sortOrder'>): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = {}

  if (params.q) {
    where.OR = [
      { name: { contains: params.q } },
      { sku: { contains: params.q } },
    ]
  }

  if (params.category !== 'all') {
    where.categories = { some: { id: params.category } }
  }

  if (params.type !== 'all') {
    where.type = params.type
  }

  if (params.status !== 'all') {
    where.status = params.status
  }

  return where
}

export function adminProductsOrderBy(
  params: Pick<AdminProductsListParams, 'sortField' | 'sortOrder'>,
): Prisma.ProductOrderByWithRelationInput {
  switch (params.sortField) {
    case 'name':
      return { name: params.sortOrder }
    case 'price':
      return { price: params.sortOrder }
    default:
      return { updatedAt: params.sortOrder }
  }
}

/** Query string fragment (starts with \"?\") for admin `/products` URLs. Omits defaulted sort (updated desc). */
export function serializeProductsListParams(full: AdminProductsListParams): string {
  const u = new URLSearchParams()
  if (full.page > 1) u.set('page', String(full.page))
  if (full.q.trim() !== '') u.set('q', full.q.trim())
  if (full.category !== 'all') u.set('category', full.category)
  if (full.type !== 'all') u.set('type', full.type)
  if (full.status !== 'all') u.set('status', full.status)
  const isDefaultSort = full.sortField === 'updatedAt' && full.sortOrder === 'desc'
  if (!isDefaultSort) {
    u.set('sort', full.sortField)
    u.set('dir', full.sortOrder)
  }
  const s = u.toString()
  return s ? `?${s}` : ''
}

export function productsListHref(
  pathname: string,
  base: AdminProductsListParams,
  patch: Partial<AdminProductsListParams>,
): string {
  return `${pathname}${serializeProductsListParams({ ...base, ...patch })}`
}
