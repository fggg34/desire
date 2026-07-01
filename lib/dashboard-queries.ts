import { ADMIN_PRIMARY_COLOR } from '@/lib/site'
import { prisma } from '@/lib/prisma'
import { prismaOrderToAdmin } from '@/lib/order-mapper'
import { subDays, startOfDay } from 'date-fns'
import { toAdminProduct, variationLabelFromRow } from '@/lib/catalog'
import type { DashboardOutOfStockRow } from '@/lib/admin/types'
import { DISCOVERY_TESTERS_SECTION_KEY, parseDiscoveryTesters } from '@/lib/discovery-testers-config'
import { DISCOVERY_TESTER_LOW_STOCK_THRESHOLD } from '@/lib/discovery-tester-stock'
import type { DiscoveryTester } from '@/lib/discovery-testers'

export async function getDashboardMetrics() {
  const now = new Date()
  const startCurrent = startOfDay(subDays(now, 30))
  const startPrevious = startOfDay(subDays(now, 60))

  const [
    salesSum,
    salesLast30,
    salesPrev30,
    activeOrders,
    totalCustomers,
    totalProducts,
    recentOrderRows,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: { status: { not: 'cancelled' } },
      _sum: { total: true },
    }),
    prisma.order.aggregate({
      where: { createdAt: { gte: startCurrent }, status: { not: 'cancelled' } },
      _sum: { total: true },
    }),
    prisma.order.aggregate({
      where: {
        createdAt: { gte: startPrevious, lt: startCurrent },
        status: { not: 'cancelled' },
      },
      _sum: { total: true },
    }),
    prisma.order.count({
      where: { status: { in: ['pending', 'processing', 'on-hold'] } },
    }),
    prisma.user.count(),
    prisma.product.count({ where: { status: 'published' } }),
    prisma.order.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { user: true, items: true },
    }),
  ])

  const totalSales = salesSum._sum.total ?? 0
  const cur = salesLast30._sum.total ?? 0
  const prev = salesPrev30._sum.total ?? 0
  const salesChange = prev > 0 ? Math.round(((cur - prev) / prev) * 100) : cur > 0 ? 100 : 0

  return {
    totalSales,
    salesChange,
    activeOrders,
    ordersChange: 0,
    totalCustomers,
    customersChange: 0,
    totalProducts,
    recentOrders: recentOrderRows.map(prismaOrderToAdmin),
  }
}

export async function getTopProductsByRevenue(limit = 5) {
  const items = await prisma.orderItem.findMany({
    where: { order: { status: { not: 'cancelled' } } },
    select: {
      productId: true,
      productName: true,
      lineTotal: true,
      quantity: true,
    },
  })
  const map = new Map<string, { id: string; name: string; sales: number; revenue: number }>()
  for (const row of items) {
    const cur = map.get(row.productId) ?? {
      id: row.productId,
      name: row.productName,
      sales: 0,
      revenue: 0,
    }
    cur.sales += row.quantity
    cur.revenue += row.lineTotal
    map.set(row.productId, cur)
  }
  return Array.from(map.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit)
}

export async function getSalesChartData(days = 14) {
  const start = startOfDay(subDays(new Date(), days))
  const orders = await prisma.order.findMany({
    where: {
      createdAt: { gte: start },
      status: { not: 'cancelled' },
    },
    select: { createdAt: true, total: true },
  })
  const byDay = new Map<string, { sales: number; orders: number }>()
  for (const o of orders) {
    const key = o.createdAt.toISOString().slice(0, 10)
    const cur = byDay.get(key) ?? { sales: 0, orders: 0 }
    cur.sales += o.total
    cur.orders += 1
    byDay.set(key, cur)
  }
  const out: { date: string; sales: number; orders: number }[] = []
  for (let i = days; i >= 0; i--) {
    const d = startOfDay(subDays(new Date(), i))
    const key = d.toISOString().slice(0, 10)
    const v = byDay.get(key) ?? { sales: 0, orders: 0 }
    out.push({
      date: d.toLocaleDateString('en-GB', { month: 'short', day: 'numeric' }),
      sales: v.sales,
      orders: v.orders,
    })
  }
  return out
}

/**
 * Lines with no sellable inventory from admin “Out of stock” (stock 0 / variation stock 0).
 * Includes **draft** and **published** products (no status filter). Drafts are sorted first so they
 * are not dropped from the capped list when many published items are OOS. Not filtered on
 * `manageStock` (legacy rows may have it false while still using the stock dropdown).
 *
 * @param limit — When omitted or ≤ 0, returns all out-of-stock rows (dashboard scrolls).
 */
export async function getOutOfStockProductsForDashboard(limit?: number): Promise<DashboardOutOfStockRow[]> {
  const rows = await prisma.product.findMany({
    include: { brand: true, categories: true, variations: true },
    // `status` asc → "draft" before "published"; then newest updated first within each group.
    orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
  })

  const out: DashboardOutOfStockRow[] = []
  for (const p of rows) {
    const product = toAdminProduct(p)
    if (p.type === 'simple') {
      if (p.stock <= 0) out.push({ product })
    } else if (p.type === 'variable' && p.variations.length > 0) {
      const oos = p.variations.filter((v) => v.stock <= 0)
      const allOos = oos.length === p.variations.length
      if (allOos) {
        out.push({ product })
      } else {
        for (const v of oos) {
          out.push({
            product,
            variation: {
              id: v.id,
              label: variationLabelFromRow(v),
              sku: v.sku ?? null,
            },
          })
        }
      }
    }
  }

  out.sort((a, b) => {
    const draftRank = (s: string) => (s === 'draft' ? 0 : 1)
    const dr = draftRank(a.product.status) - draftRank(b.product.status)
    if (dr !== 0) return dr
    return b.product.updatedAt.getTime() - a.product.updatedAt.getTime()
  })

  return limit != null && limit > 0 ? out.slice(0, limit) : out
}

export type DiscoveryTesterStockAlerts = {
  outOfStock: DiscoveryTester[]
  lowStock: DiscoveryTester[]
}

/** Discovery Set testers: out of stock vs low (same threshold as post-order admin email). */
export async function getDiscoveryTesterStockAlerts(): Promise<DiscoveryTesterStockAlerts> {
  const row = await prisma.homepageSectionConfig.findUnique({
    where: { key: DISCOVERY_TESTERS_SECTION_KEY },
  })
  const testers = parseDiscoveryTesters(row?.data)
  const outOfStock = testers
    .filter((t) => t.stock <= 0)
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
  const lowStock = testers
    .filter((t) => t.stock > 0 && t.stock <= DISCOVERY_TESTER_LOW_STOCK_THRESHOLD)
    .sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
  return { outOfStock, lowStock }
}

export async function getNewCustomersLast30() {
  const since = startOfDay(subDays(new Date(), 30))
  return prisma.user.count({ where: { createdAt: { gte: since } } })
}

export async function getOrderStatusCounts() {
  const rows = await prisma.order.groupBy({
    by: ['status'],
    _count: { id: true },
  })
  const map = new Map(rows.map((r) => [r.status, r._count.id]))
  return [
    { name: 'Completed', value: map.get('completed') ?? 0, color: '#22c55e' },
    { name: 'Delivered', value: map.get('delivered') ?? 0, color: '#059669' },
    { name: 'Processing', value: map.get('processing') ?? 0, color: ADMIN_PRIMARY_COLOR },
    { name: 'Pending', value: map.get('pending') ?? 0, color: '#eab308' },
    { name: 'Cancelled', value: map.get('cancelled') ?? 0, color: '#ef4444' },
  ].filter((x) => x.value > 0)
}
