import { OrdersTable } from '@/components/admin/orders/orders-table'
import { MetricCards } from '@/components/admin/dashboard/metric-cards'
import { prisma } from '@/lib/prisma'
import { prismaOrderToAdmin } from '@/lib/order-mapper'
import { getDashboardMetrics } from '@/lib/dashboard-queries'

export const dynamic = 'force-dynamic'

export default async function OrdersPage() {
  const [metrics, rows] = await Promise.all([
    getDashboardMetrics(),
    prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: { user: true, items: true },
    }),
  ])
  const orders = rows.map(prismaOrderToAdmin)
  return (
    <div className="space-y-6">
      <MetricCards
        totalSales={metrics.totalSales}
        salesChange={metrics.salesChange}
        activeOrders={metrics.activeOrders}
        ordersChange={metrics.ordersChange}
        totalCustomers={metrics.totalCustomers}
        customersChange={metrics.customersChange}
        totalProducts={metrics.totalProducts}
      />
      <OrdersTable orders={orders} />
    </div>
  )
}
