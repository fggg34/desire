import Link from 'next/link'
import Image from 'next/image'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ArrowRight, FlaskConical } from 'lucide-react'
import type { DiscoveryTester } from '@/lib/discovery-testers'
import { DISCOVERY_TESTER_LOW_STOCK_THRESHOLD } from '@/lib/discovery-tester-stock'
import { cn } from '@/lib/utils'

interface DiscoveryTesterStockWidgetProps {
  outOfStock: DiscoveryTester[]
  lowStock: DiscoveryTester[]
}

export function DiscoveryTesterStockWidget({ outOfStock, lowStock }: DiscoveryTesterStockWidgetProps) {
  const empty = outOfStock.length === 0 && lowStock.length === 0

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="flex items-center gap-2 font-serif text-lg">
          <FlaskConical className="h-5 w-5 text-amber-700" aria-hidden />
          Discovery testers
        </CardTitle>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin/testers" className="flex shrink-0 items-center gap-1">
            Manage
            <ArrowRight className="h-3 w-3" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="space-y-5">
        {empty ? (
          <p className="text-sm text-muted-foreground">
            No testers are out of stock or low. (Low = {DISCOVERY_TESTER_LOW_STOCK_THRESHOLD} units or fewer, same
            as post-order alerts.)
          </p>
        ) : (
          <>
            {outOfStock.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-red-800">Out of stock</p>
                <ul className="space-y-2">
                  {outOfStock.map((t) => (
                    <li key={t.id} className="flex items-center gap-3">
                      <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded bg-muted">
                        {t.image ? (
                          <Image src={t.image} alt={t.name} fill className="object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] text-muted-foreground">
                            —
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{t.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{t.brandName}</p>
                      </div>
                      <Badge variant="outline" className="border-red-200 bg-red-50 text-red-800">
                        0 left
                      </Badge>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {lowStock.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-amber-800">Low stock</p>
                <ul className="space-y-2">
                  {lowStock.map((t) => (
                    <li key={t.id} className="flex items-center gap-3">
                      <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded bg-muted">
                        {t.image ? (
                          <Image src={t.image} alt={t.name} fill className="object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] text-muted-foreground">
                            —
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{t.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{t.brandName}</p>
                      </div>
                      <Badge
                        variant="outline"
                        className={cn('border-amber-200 bg-amber-50 text-amber-900')}
                      >
                        {t.stock} left
                      </Badge>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
