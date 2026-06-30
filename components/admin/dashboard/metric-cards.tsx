import { cn } from '@/lib/utils'
import { formatPrice } from '@/lib/admin/types'

interface StatBlockProps {
  title: string
  value: string
  change?: number
  className?: string
}

function StatBlock({ title, value, change, className }: StatBlockProps) {
  const hasChange = change !== undefined && !Number.isNaN(change)
  const isPositive = hasChange && change > 0
  const isNegative = hasChange && change < 0

  return (
    <div
      className={cn(
        'flex min-h-[104px] flex-col justify-between gap-4 bg-card p-5 sm:min-h-[112px] sm:p-6',
        className,
      )}
    >
      <p className="text-[11px] font-medium uppercase leading-none tracking-[0.16em] text-muted-foreground">
        {title}
      </p>
      <div className="flex items-end justify-between gap-3">
        <p className="text-2xl font-semibold leading-none tracking-tight text-foreground tabular-nums sm:text-[26px] sm:leading-none">
          {value}
        </p>
        {hasChange ? (
          <span
            className={cn(
              'shrink-0 text-right text-[11px] font-medium tabular-nums leading-none tracking-tight sm:text-xs',
              isPositive && 'text-emerald-600 dark:text-emerald-500',
              isNegative && 'text-red-600 dark:text-red-500',
              !isPositive && !isNegative && 'text-muted-foreground',
            )}
          >
            {isPositive ? '+' : ''}
            {change}%
          </span>
        ) : null}
      </div>
    </div>
  )
}

interface MetricCardsProps {
  totalSales: number
  salesChange: number
  activeOrders: number
  ordersChange: number
  totalCustomers: number
  customersChange: number
  totalProducts: number
}

export function MetricCards({
  totalSales,
  salesChange,
  activeOrders,
  ordersChange,
  totalCustomers,
  customersChange,
  totalProducts,
}: MetricCardsProps) {
  const cells = [
    {
      title: 'Total Sales',
      value: formatPrice(totalSales),
      change: salesChange,
      borders: 'border-b border-r border-border/80 lg:border-b-0',
    },
    {
      title: 'Active Orders',
      value: activeOrders.toLocaleString(),
      change: ordersChange,
      borders: 'border-b border-border/80 lg:border-b-0 lg:border-r lg:border-border/80',
    },
    {
      title: 'Total Customers',
      value: totalCustomers.toLocaleString(),
      change: customersChange,
      borders: 'border-r border-border/80',
    },
    {
      title: 'Catalog Products',
      value: totalProducts.toLocaleString(),
      change: undefined,
      borders: '',
    },
  ] as const

  return (
    <div
      className="overflow-hidden rounded-md border border-border/80 bg-card text-card-foreground shadow-sm"
      role="region"
      aria-label="Store overview statistics"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4">
        {cells.map((cell) => (
          <StatBlock key={cell.title} title={cell.title} value={cell.value} change={cell.change} className={cell.borders} />
        ))}
      </div>
    </div>
  )
}
