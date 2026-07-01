'use client'

import { usePathname } from 'next/navigation'
import { SidebarNav } from '@/components/admin/sidebar-nav'
import { AdminHeader } from '@/components/admin/admin-header'

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  if (pathname === '/admin/login') {
    return <div className="admin-theme min-h-screen bg-background">{children}</div>
  }
  return (
    <div className="admin-theme flex min-h-0 overflow-hidden bg-background">
      <SidebarNav />
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <AdminHeader />
        <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-4 lg:p-6">{children}</main>
      </div>
    </div>
  )
}
