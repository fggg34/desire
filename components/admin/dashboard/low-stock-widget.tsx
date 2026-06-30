import Link from 'next/link'
import Image from 'next/image'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ArrowRight } from 'lucide-react'
import type { Product } from '@/lib/admin/types'
import { getStockStatus } from '@/lib/admin/types'
import { cn } from '@/lib/utils'

interface LowStockWidgetProps {
  products: Product[]
}

export function LowStockWidget({ products }: LowStockWidgetProps) {
  const lowStockProducts = products
    .filter((p) => p.stock <= 5 && p.manageStock)
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 5)

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="font-serif text-lg">Low Stock Alerts</CardTitle>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin/products?stock=low" className="flex items-center gap-1">
            View all
            <ArrowRight className="h-3 w-3" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {lowStockProducts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No low stock products</p>
        ) : (
          <div className="space-y-3">
            {lowStockProducts.map((product) => {
              const status = getStockStatus(product.stock)
              return (
                <div
                  key={product.id}
                  className="flex items-center gap-3"
                >
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-muted">
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/admin/products/${product.id}`}
                      className="block truncate font-medium hover:underline"
                    >
                      {product.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">{product.sku}</p>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn(
                      status === 'out-of-stock' && 'border-red-200 bg-red-50 text-red-700',
                      status === 'low-stock' && 'border-yellow-200 bg-yellow-50 text-yellow-700'
                    )}
                  >
                    {product.stock} left
                  </Badge>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
