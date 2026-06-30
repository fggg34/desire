import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getAdminUserIdFromCookie } from '@/lib/admin-cookie-session'
import { AdminUsersManager } from '@/components/admin/admin-users/admin-users-manager'

export const dynamic = 'force-dynamic'

export default async function AdminUsersPage() {
  const currentAdminId = await getAdminUserIdFromCookie()
  if (!currentAdminId) {
    redirect('/admin/login')
  }

  const rows = await prisma.adminUser.findMany({
    orderBy: { createdAt: 'asc' },
    select: { id: true, email: true, createdAt: true, updatedAt: true },
  })

  const initial = rows.map((row) => ({
    id: row.id,
    email: row.email,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }))

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold tracking-tight">Admin users</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage who can sign in to the Dimo Center admin panel. These accounts are separate from
          storefront customers.
        </p>
      </div>
      <AdminUsersManager initial={initial} currentAdminId={currentAdminId} />
    </div>
  )
}
