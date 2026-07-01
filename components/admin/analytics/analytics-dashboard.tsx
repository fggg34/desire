'use client'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid } from 'recharts'
import { TrendingUp, TrendingDown, DollarSign, ShoppingCart, Users, Package } from 'lucide-react'
import { formatPrice } from '@/lib/admin/types'
import { cn } from '@/lib/utils'
import { ADMIN_PRIMARY_COLOR } from '@/lib/site'
import { useId, useState } from 'react'

export type SalesChartRow = { date: string; sales: number; orders: number }
export type StatusChartRow = { name: string; value: number; color: string }

/** Sales area chart + orders-by-status pie (+ placeholder card). Use on home dashboard and Analytics. */
export function AnalyticsChartsPanel({
  salesData,
  orderStatusData,
}: {
  salesData: SalesChartRow[]
  orderStatusData: StatusChartRow[]
}) {
  const gradId = useId().replace(/:/g, '')
  const fallbackSlice = { name: 'None', value: 1, color: '#e5e7eb' } as const
  const pieData = orderStatusData.length ? orderStatusData : [fallbackSlice]

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sales Overview</CardTitle>
          <CardDescription>Daily revenue (last 14 days)</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={{
              sales: {
                label: 'Sales',
                color: ADMIN_PRIMARY_COLOR,
              },
            }}
            className="h-[300px]"
          >
            <AreaChart data={salesData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={ADMIN_PRIMARY_COLOR} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={ADMIN_PRIMARY_COLOR} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="date" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} tickFormatter={(v) => formatPrice(v as number)} />
              <ChartTooltip
                content={<ChartTooltipContent formatter={(value) => formatPrice(value as number)} />}
              />
              <Area
                type="monotone"
                dataKey="sales"
                stroke={ADMIN_PRIMARY_COLOR}
                strokeWidth={2}
                fill={`url(#${gradId})`}
              />
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Orders by Status</CardTitle>
            <CardDescription>Distribution of order statuses</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                completed: { label: 'Completed', color: '#22c55e' },
                processing: { label: 'Processing', color: ADMIN_PRIMARY_COLOR },
                pending: { label: 'Pending', color: '#eab308' },
                refunded: { label: 'Refunded', color: '#ef4444' },
              }}
              className="mx-auto h-[250px]"
            >
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={2}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                  labelLine={false}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${entry.name}-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <ChartTooltip content={<ChartTooltipContent />} />
              </PieChart>
            </ChartContainer>
            <div className="mt-4 flex flex-wrap justify-center gap-4">
              {(orderStatusData.length ? orderStatusData : []).map((status) => (
                <div key={status.name} className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full" style={{ backgroundColor: status.color }} />
                  <span className="text-sm text-muted-foreground">{status.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sales by day</CardTitle>
            <CardDescription>Daily revenue in the chart period (see Sales Overview)</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Category breakdown can be added later from order line metadata.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

interface MetricCardProps {
  title: string
  value: string
  change: number
  icon: React.ReactNode
}

function MetricCard({ title, value, change, icon }: MetricCardProps) {
  const isPositive = change >= 0
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="mt-1 text-2xl font-semibold">{value}</p>
            <div className={cn(
              'mt-2 flex items-center gap-1 text-xs',
              isPositive ? 'text-green-600' : 'text-red-600'
            )}>
              {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              <span>{isPositive ? '+' : ''}{change}% vs last period</span>
            </div>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

interface AnalyticsDashboardProps {
  salesData: SalesChartRow[]
  orderStatusData: StatusChartRow[]
  newCustomersLast30?: number
}

export function AnalyticsDashboard({
  salesData,
  orderStatusData,
  newCustomersLast30 = 0,
}: AnalyticsDashboardProps) {
  const [dateRange, setDateRange] = useState('7d')

  const totalSales = salesData.reduce((sum, d) => sum + d.sales, 0)
  const totalOrders = salesData.reduce((sum, d) => sum + d.orders, 0)
  const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0

  return (
    <div className="space-y-6">
      {/* Date range selector */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-medium">Analytics Overview</h2>
          <p className="text-sm text-muted-foreground">Track your store performance</p>
        </div>
        <Select value={dateRange} onValueChange={setDateRange}>
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
            <SelectItem value="12m">Last 12 months</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Revenue"
          value={formatPrice(totalSales)}
          change={0}
          icon={<DollarSign className="h-5 w-5 text-muted-foreground" />}
        />
        <MetricCard
          title="Total Orders"
          value={totalOrders.toString()}
          change={0}
          icon={<ShoppingCart className="h-5 w-5 text-muted-foreground" />}
        />
        <MetricCard
          title="Avg. Order Value"
          value={totalOrders > 0 ? formatPrice(avgOrderValue) : formatPrice(0)}
          change={0}
          icon={<Package className="h-5 w-5 text-muted-foreground" />}
        />
        <MetricCard
          title="New Customers (30d)"
          value={String(newCustomersLast30)}
          change={0}
          icon={<Users className="h-5 w-5 text-muted-foreground" />}
        />
      </div>

      {/* Charts (shared with dashboard home) */}
      <AnalyticsChartsPanel salesData={salesData} orderStatusData={orderStatusData} />
    </div>
  )
}
