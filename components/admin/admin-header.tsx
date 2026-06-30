'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bell, Loader2, Search, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { AdminNotificationListItem } from '@/components/admin/admin-notification-item'
import type { AdminNotificationItem } from '@/lib/admin-notifications'

const pageTitles: Record<string, string> = {
  '/admin/login': 'Sign in',
  '/admin': 'Dashboard',
  '/admin/orders': 'Orders',
  '/admin/products': 'Products',
  '/admin/products/new': 'Add Product',
  '/admin/categories': 'Categories',
  '/admin/categories/new': 'Add Category',
  '/admin/brands': 'Brands',
  '/admin/coupons': 'Coupons',
  '/admin/promotions': 'Promotions',
  '/admin/promotions/new': 'New promotion',
  '/admin/attributes': 'Attributes',
  '/admin/reviews': 'Reviews',
  '/admin/influencer-applications': 'PR Box applications',
  '/admin/customers': 'Customers',
  '/admin/admin-users': 'Admin users',
  '/admin/analytics': 'Analytics',
  '/admin/settings': 'Settings',
  '/admin/homepage': 'Homepage',
  '/admin/notifications': 'Notifications',
  '/admin/profile': 'Profile',
}

function getPageTitle(pathname: string): string {
  if (pageTitles[pathname]) return pageTitles[pathname]

  if (pathname.startsWith('/admin/products/') && pathname !== '/admin/products/new') {
    return 'Edit Product'
  }
  if (pathname.startsWith('/admin/promotions/') && pathname !== '/admin/promotions/new') {
    return 'Edit promotion'
  }
  if (pathname.startsWith('/admin/categories/') && pathname !== '/admin/categories/new') {
    return 'Edit Category'
  }
  if (pathname.startsWith('/admin/orders/')) {
    return 'Order Details'
  }

  const basePath = '/' + pathname.split('/').slice(1, 3).join('/')
  return pageTitles[basePath] || 'Admin'
}

export function AdminHeader() {
  const pathname = usePathname()
  const title = getPageTitle(pathname)

  const [notifications, setNotifications] = useState<AdminNotificationItem[] | null>(null)
  const [notifHydrated, setNotifHydrated] = useState(false)
  const [notifLoading, setNotifLoading] = useState(false)
  const [adminEmail, setAdminEmail] = useState<string | null>(null)

  const loadNotifications = useCallback(async () => {
    setNotifLoading(true)
    try {
      const res = await fetch('/api/admin/notifications', { credentials: 'same-origin', cache: 'no-store' })
      if (!res.ok) {
        setNotifications([])
        return
      }
      const j = (await res.json()) as { items?: AdminNotificationItem[] }
      setNotifications(Array.isArray(j.items) ? j.items : [])
    } catch {
      setNotifications([])
    } finally {
      setNotifLoading(false)
      setNotifHydrated(true)
    }
  }, [])

  useEffect(() => {
    void loadNotifications()
  }, [loadNotifications])

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/admin/me', { credentials: 'same-origin', cache: 'no-store' })
        if (!res.ok) return
        const j = (await res.json()) as { email?: string }
        if (typeof j.email === 'string' && j.email) setAdminEmail(j.email)
      } catch {
        // ignore
      }
    })()
  }, [])

  function handleLogout() {
    void fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
    })
      .catch(() => {})
      .finally(() => {
        window.location.assign('/admin/login')
      })
  }

  const notifCount = notifHydrated ? (notifications?.length ?? 0) : 0
  const preview = (notifications ?? []).slice(0, 8)

  return (
    <header className="flex h-16 items-center justify-between border-b bg-card px-4 lg:px-6">
      <div className="ml-12 lg:ml-0">
        <h1 className="font-serif text-xl font-semibold">{title}</h1>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search orders, products..."
            className="w-64 pl-9"
            aria-label="Search admin"
          />
        </div>

        <DropdownMenu
          onOpenChange={(open) => {
            if (open) void loadNotifications()
          }}
        >
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
              <Bell className="h-4 w-4" />
              {notifCount > 0 ? (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-0.5 text-[10px] font-semibold text-destructive-foreground">
                  {notifCount > 99 ? '99+' : notifCount}
                </span>
              ) : null}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="flex w-[min(100vw-1.5rem,24rem)] max-h-[min(80vh,28rem)] flex-col overflow-hidden p-0"
            collisionPadding={12}
          >
            <div className="shrink-0 border-b bg-popover px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">Notifications</p>
                  <p className="text-xs text-muted-foreground">Newest first</p>
                </div>
                {notifCount > 0 ? (
                  <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
                    {notifCount} active
                  </span>
                ) : null}
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {!notifHydrated || (notifLoading && preview.length === 0) ? (
                <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading…
                </div>
              ) : preview.length === 0 ? (
                <div className="px-4 py-12 text-center">
                  <p className="text-sm font-medium text-foreground">All caught up</p>
                  <p className="mt-1 text-xs text-muted-foreground">No alerts right now.</p>
                </div>
              ) : (
                <ul className="divide-y">
                  {preview.map((n) => (
                    <li key={n.id}>
                      <AdminNotificationListItem item={n} className="px-4 py-3" />
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="relative z-10 shrink-0 border-t bg-popover">
              <DropdownMenuItem asChild className="cursor-pointer justify-center rounded-none py-3 focus:bg-muted/60">
                <Link href="/admin/notifications" className="w-full text-center text-sm font-medium">
                  View all
                </Link>
              </DropdownMenuItem>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Account menu">
              <User className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <span className="text-xs font-medium text-muted-foreground">Admin</span>
                <span className="truncate text-sm font-medium">{adminEmail ?? 'Signed in'}</span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/admin/profile" className="cursor-pointer">
                Profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/admin/settings" className="cursor-pointer">
                Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              className="cursor-pointer"
              onSelect={(e) => {
                e.preventDefault()
                handleLogout()
              }}
            >
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
