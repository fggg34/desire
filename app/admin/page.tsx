import { MetricCards } from '@/components/admin/dashboard/metric-cards'
import { AnalyticsChartsPanel } from '@/components/admin/analytics/analytics-dashboard'
import { RecentOrdersWidget } from '@/components/admin/dashboard/recent-orders-widget'
import { TopProductsWidget } from '@/components/admin/dashboard/top-products-widget'
import { OutOfStockProductsWidget } from '@/components/admin/dashboard/out-of-stock-products-widget'
import { DiscoveryTesterStockWidget } from '@/components/admin/dashboard/discovery-tester-stock-widget'
import {
  getDashboardMetrics,
  getSalesChartData,
  getOrderStatusCounts,
  getTopProductsByRevenue,
  getOutOfStockProductsForDashboard,
  getDiscoveryTesterStockAlerts,
} from '@/lib/dashboard-queries'

export const dynamic = 'force-dynamic'

export default async function AdminDashboardPage() {
  const [metrics, salesChart, orderStatuses, topProducts, outOfStockProducts, testerAlerts] =
    await Promise.all([
      getDashboardMetrics(),
      getSalesChartData(14),
      getOrderStatusCounts(),
      getTopProductsByRevenue(5),
      getOutOfStockProductsForDashboard(),
      getDiscoveryTesterStockAlerts(),
    ])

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

      <AnalyticsChartsPanel salesData={salesChart} orderStatusData={orderStatuses} />

      <div className="grid gap-6 lg:grid-cols-2">
        <RecentOrdersWidget orders={metrics.recentOrders} />
        <TopProductsWidget products={topProducts} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <OutOfStockProductsWidget rows={outOfStockProducts} />
        <DiscoveryTesterStockWidget
          outOfStock={testerAlerts.outOfStock}
          lowStock={testerAlerts.lowStock}
        />
      </div>
    </div>
  )
}
