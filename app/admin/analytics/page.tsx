import { AnalyticsDashboard } from '@/components/admin/analytics/analytics-dashboard'
import { getSalesChartData, getOrderStatusCounts, getNewCustomersLast30 } from '@/lib/dashboard-queries'

export const dynamic = 'force-dynamic'

export default async function AnalyticsPage() {
  const [salesData, orderStatusData, newCustomersLast30] = await Promise.all([
    getSalesChartData(14),
    getOrderStatusCounts(),
    getNewCustomersLast30(),
  ])

  return (
    <AnalyticsDashboard
      salesData={salesData}
      orderStatusData={orderStatusData}
      newCustomersLast30={newCustomersLast30}
    />
  )
}
