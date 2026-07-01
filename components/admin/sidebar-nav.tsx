'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  Home,
  Package,
  ShoppingCart,
  Users,
  Tags,
  Layers,
  Building2,
  Ticket,
  Percent,
  BarChart3,
  Settings,
  ChevronLeft,
  Menu,
  LogOut,
  X,
  MessageSquareQuote,
  Gift,
  FlaskConical,
  Languages,
  LayoutPanelLeft,
  Mail,
  Send,
  FileText,
  Newspaper,
  Shield,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SITE_NAME } from '@/lib/site'
import { useState } from 'react'

const navItems = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/homepage', label: 'Homepage', icon: Home },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { href: '/admin/products', label: 'Products', icon: Package },
  { href: '/admin/categories', label: 'Categories', icon: Layers },
  { href: '/admin/brands', label: 'Brands', icon: Building2 },
  { href: '/admin/testers', label: 'Testers', icon: FlaskConical },
  { href: '/admin/gift-cards', label: 'Gift cards', icon: Gift },
  { href: '/admin/coupons', label: 'Coupons', icon: Ticket },
  { href: '/admin/promotions', label: 'Promotions', icon: Percent },
  { href: '/admin/attributes', label: 'Attributes', icon: Tags },
  { href: '/admin/reviews', label: 'Reviews', icon: MessageSquareQuote },
  { href: '/admin/influencer-applications', label: 'PR Box', icon: Sparkles },
  { href: '/admin/customers', label: 'Customers', icon: Users },
  { href: '/admin/admin-users', label: 'Admin users', icon: Shield },
  { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
  { href: '/admin/pages', label: 'Pages', icon: FileText },
  { href: '/admin/blogs', label: 'Blogs', icon: Newspaper },
  { href: '/admin/footer', label: 'Footer', icon: LayoutPanelLeft },
  { href: '/admin/subscribers', label: 'Subscribers', icon: Mail },
  { href: '/admin/translations', label: 'Translations', icon: Languages },
  { href: '/admin/email-translations', label: 'Email translations', icon: Send },
]

export function SidebarNav() {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)

  return (
    <>
      {/* Mobile overlay */}
      <div
        className={cn(
          'fixed inset-0 z-40 bg-foreground/20 backdrop-blur-sm transition-opacity lg:hidden',
          collapsed ? 'pointer-events-none opacity-0' : 'opacity-100'
        )}
        onClick={() => setCollapsed(true)}
      />

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed left-0 top-0 z-50 flex h-full flex-col border-r bg-card transition-all duration-300 lg:relative lg:z-auto',
          collapsed ? '-translate-x-full lg:w-16 lg:translate-x-0' : 'w-64'
        )}
      >
        {/* Logo */}
        <div className="flex h-16 items-center justify-between border-b px-4">
          {!collapsed && (
            <Link href="/admin" className="font-serif text-xl font-semibold tracking-tight">
              {SITE_NAME}
            </Link>
          )}
          <div className="ml-auto flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setCollapsed(true)}
              aria-label="Close sidebar"
            >
              <X className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="hidden lg:flex"
              onClick={() => setCollapsed(!collapsed)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <ChevronLeft
                className={cn('h-4 w-4 transition-transform', collapsed && 'rotate-180')}
              />
            </Button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const isActive =
              item.href === '/admin'
                ? pathname === '/admin'
                : pathname.startsWith(item.href)

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                )}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            )
          })}
        </nav>

        {/* Footer */}
        <div className="border-t p-3 space-y-1">
          <Link
            href="/"
            className={cn(
              'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground'
            )}
          >
            <ChevronLeft className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Back to Store</span>}
          </Link>
          <a
            href="/api/auth/logout"
            className={cn(
              'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground'
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Log out</span>}
          </a>
        </div>
      </aside>

      {/* Mobile toggle button */}
      <Button
        variant="outline"
        size="icon"
        className="fixed left-4 top-4 z-30 lg:hidden"
        onClick={() => setCollapsed(false)}
        aria-label="Open sidebar"
      >
        <Menu className="h-4 w-4" />
      </Button>
    </>
  )
}
