import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { AlertTriangle, FlaskConical, Package, ShoppingBag } from 'lucide-react'
import type { AdminNotificationItem } from '@/lib/admin-notifications'
import { cn } from '@/lib/utils'

function kindMeta(kind: AdminNotificationItem['kind']) {
  switch (kind) {
    case 'order':
      return {
        label: 'Order',
        icon: ShoppingBag,
        badge: 'bg-primary/10 text-primary',
        iconWrap: 'bg-primary/10 text-primary',
        accent: 'border-l-primary/70',
      }
    case 'inventory':
      return {
        label: 'Stock',
        icon: Package,
        badge: 'bg-amber-500/15 text-amber-900 dark:text-amber-200',
        iconWrap: 'bg-amber-500/15 text-amber-800 dark:text-amber-200',
        accent: 'border-l-amber-500',
      }
    case 'tester':
      return {
        label: 'Tester',
        icon: FlaskConical,
        badge: 'bg-violet-500/15 text-violet-900 dark:text-violet-200',
        iconWrap: 'bg-violet-500/15 text-violet-800 dark:text-violet-200',
        accent: 'border-l-violet-500',
      }
  }
}

function isStockAlert(subtitle: string | null) {
  if (!subtitle) return false
  const s = subtitle.toLowerCase()
  return s.includes('low stock') || s.includes('out of stock') || s.includes('zero stock')
}

export function AdminNotificationListItem({
  item,
  className,
}: {
  item: AdminNotificationItem
  className?: string
}) {
  const meta = kindMeta(item.kind)
  const Icon = meta.icon
  const stockAlert = isStockAlert(item.subtitle)

  return (
    <Link
      href={item.href}
      className={cn(
        'group block border-l-2 transition-colors hover:bg-muted/50',
        meta.accent,
        className,
      )}
    >
      <div className="flex gap-3">
        <div
          className={cn(
            'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md',
            meta.iconWrap,
          )}
        >
          <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        </div>

        <div className="min-w-0 flex-1 pr-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span
              className={cn(
                'rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                meta.badge,
              )}
            >
              {meta.label}
            </span>
            <time
              className="text-[10px] whitespace-nowrap tabular-nums text-muted-foreground"
              dateTime={item.createdAt}
              title={new Date(item.createdAt).toLocaleString()}
            >
              {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
            </time>
          </div>

          <p
            className="mt-1.5 truncate text-sm font-medium leading-snug text-foreground"
            title={item.title}
          >
            {item.title}
          </p>

          {item.subtitle ? (
            <p
              className={cn(
                'mt-1 flex items-center gap-1 text-xs leading-snug',
                stockAlert
                  ? 'font-medium text-amber-700 dark:text-amber-300'
                  : 'text-muted-foreground',
              )}
            >
              {stockAlert ? <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden /> : null}
              <span className="truncate">{item.subtitle}</span>
            </p>
          ) : null}
        </div>
      </div>
    </Link>
  )
}
