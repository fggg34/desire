import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatPrice } from '@/lib/admin/types'

interface TopProduct {
  id: string
  name: string
  sales: number
  revenue: number
}

interface TopProductsWidgetProps {
  products: TopProduct[]
}

export function TopProductsWidget({ products }: TopProductsWidgetProps) {
  const maxSales = Math.max(...products.map((p) => p.sales))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-serif text-lg">Top Products</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {products.map((product, index) => (
            <div key={product.id} className="space-y-2">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-muted-foreground">
                      {index + 1}.
                    </span>
                    <span className="truncate font-medium">{product.name}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium">{formatPrice(product.revenue)}</div>
                  <div className="text-xs text-muted-foreground">{product.sales} sales</div>
                </div>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${(product.sales / maxSales) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
