import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ArrowRight } from 'lucide-react'
import type { Order } from '@/lib/admin/types'
import { formatPrice, formatDate } from '@/lib/admin/types'
import { cn } from '@/lib/utils'
import { adminOrderStatusBadge } from '@/lib/admin/order-status-ui'

interface RecentOrdersWidgetProps {
  orders: Order[]
}

export function RecentOrdersWidget({ orders }: RecentOrdersWidgetProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="font-serif text-lg">Recent Orders</CardTitle>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin/orders" className="flex items-center gap-1">
            View all
            <ArrowRight className="h-3 w-3" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {orders.slice(0, 5).map((order) => {
            const badge = adminOrderStatusBadge(order.status)
            return (
              <div
                key={order.id}
                className="flex items-center justify-between gap-4 border-b pb-4 last:border-0 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Link href="/admin/orders" className="font-medium hover:underline">
                      {order.orderNumber}
                    </Link>
                    <Badge variant="outline" className={cn(badge.className)}>
                      {badge.label}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {order.customer.name} &middot; {formatDate(order.date)}
                  </p>
                </div>
                <div className="text-right font-medium">{formatPrice(order.total)}</div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
