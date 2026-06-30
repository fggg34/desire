import { prisma } from '@/lib/prisma'
import { getDiscoveryTesterStockAlerts } from '@/lib/dashboard-queries'

export type AdminNotificationKind = 'order' | 'inventory' | 'tester'

export type AdminNotificationItem = {
  id: string
  kind: AdminNotificationKind
  title: string
  subtitle: string | null
  href: string
  /** ISO 8601 — used for “newest first” sorting */
  createdAt: string
}

function formatLek(n: number): string {
  return `${Math.round(n).toLocaleString('sq-AL', { maximumFractionDigits: 0 })} Lek`
}

/**
 * Lightweight admin header feed: open orders, simple-product zero stock signal,
 * and Discovery tester stock issues. Sorted newest first.
 */
export async function getAdminNotificationFeed(): Promise<AdminNotificationItem[]> {
  const items: AdminNotificationItem[] = []

  try {
    const [orders, simpleOosCount, latestSimpleOos, testerAlerts] = await Promise.all([
      prisma.order.findMany({
        where: { status: { in: ['pending', 'paid', 'processing', 'on-hold'] } },
        orderBy: { createdAt: 'desc' },
        take: 14,
        select: {
          id: true,
          orderNumber: true,
          status: true,
          total: true,
          createdAt: true,
        },
      }),
      prisma.product.count({ where: { type: 'simple', stock: { lte: 0 } } }),
      prisma.product.findFirst({
        where: { type: 'simple', stock: { lte: 0 } },
        orderBy: { updatedAt: 'desc' },
        select: { updatedAt: true },
      }),
      getDiscoveryTesterStockAlerts(),
    ])

    for (const o of orders) {
      items.push({
        id: `order-${o.id}`,
        kind: 'order',
        title: `Order ${o.orderNumber}`,
        subtitle: `${o.status} · ${formatLek(o.total)}`,
        href: `/admin/orders/${o.id}`,
        createdAt: o.createdAt.toISOString(),
      })
    }

    const oosCount = simpleOosCount
    if (oosCount > 0) {
      const at = latestSimpleOos?.updatedAt ?? new Date()
      items.push({
        id: 'digest-simple-oos',
        kind: 'inventory',
        title:
          oosCount === 1
            ? '1 simple product has zero stock'
            : `${oosCount} simple products have zero stock`,
        subtitle: 'Variable products and partial sell-outs are listed under Products.',
        href: '/admin/products',
        createdAt: at.toISOString(),
      })
    }

    let testerSlot = 0
    for (const t of testerAlerts.outOfStock.slice(0, 8)) {
      testerSlot += 1
      items.push({
        id: `tester-oos-${t.id}`,
        kind: 'tester',
        title: `Tester: ${t.name}`,
        subtitle: 'Out of stock',
        href: '/admin/testers',
        createdAt: new Date(Date.now() - testerSlot).toISOString(),
      })
    }
    for (const t of testerAlerts.lowStock.slice(0, 6)) {
      testerSlot += 1
      items.push({
        id: `tester-low-${t.id}`,
        kind: 'tester',
        title: `Tester: ${t.name}`,
        subtitle: `Low stock (${t.stock} left)`,
        href: '/admin/testers',
        createdAt: new Date(Date.now() - testerSlot).toISOString(),
      })
    }
  } catch (e) {
    console.error('[admin-notifications]', e)
  }

  items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  return items.slice(0, 24)
}
