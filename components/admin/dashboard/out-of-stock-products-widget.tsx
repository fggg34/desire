import Link from 'next/link'
import Image from 'next/image'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ArrowRight, PackageX } from 'lucide-react'
import type { DashboardOutOfStockRow } from '@/lib/admin/types'
import { cn } from '@/lib/utils'

interface OutOfStockProductsWidgetProps {
  rows: DashboardOutOfStockRow[]
}

export function OutOfStockProductsWidget({ rows }: OutOfStockProductsWidgetProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <CardTitle className="flex items-center gap-2 font-serif text-lg">
            <PackageX className="h-5 w-5 shrink-0 text-red-600" aria-hidden />
            Out of stock products
            {rows.length > 0 && (
              <span className="font-sans text-sm font-normal text-muted-foreground">({rows.length})</span>
            )}
          </CardTitle>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin/products" className="flex shrink-0 items-center gap-1">
            Products
            <ArrowRight className="h-3 w-3" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No products or variations are currently out of stock.
          </p>
        ) : (
          <div
            className="max-h-[min(70vh,560px)] overflow-y-auto overflow-x-hidden pr-1 [-webkit-overflow-scrolling:touch]"
            role="region"
            aria-label="Out of stock product list"
            tabIndex={0}
          >
            <div className="space-y-3 pr-2">
            {rows.map(({ product, variation }) => (
              <div
                key={variation ? `${product.id}-${variation.id}` : product.id}
                className="flex items-center gap-3"
              >
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-muted">
                  <Image src={product.image} alt={product.name} fill className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/admin/products/${product.id}`}
                    className="block truncate font-medium hover:underline"
                  >
                    {product.name}
                  </Link>
                  <p className="truncate text-xs text-muted-foreground">
                    {[
                      product.status === 'draft' ? 'Draft' : null,
                      variation
                        ? variation.sku
                          ? `${variation.label} · ${variation.sku}`
                          : variation.label
                        : product.sku,
                      !variation && product.type === 'variable'
                        ? `All variations${product.variations?.length ? ` (${product.variations.length})` : ''}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || product.brand}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center">
                  {product.status === 'draft' && (
                    <Badge variant="secondary" className="text-xs">
                      Draft
                    </Badge>
                  )}
                  <Badge
                    variant="outline"
                    className={cn('border-red-200 bg-red-50 text-red-800')}
                  >
                    Out of stock
                  </Badge>
                </div>
              </div>
            ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
