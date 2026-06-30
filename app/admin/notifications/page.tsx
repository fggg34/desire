import { getAdminNotificationFeed } from '@/lib/admin-notifications'
import { AdminNotificationListItem } from '@/components/admin/admin-notification-item'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export const dynamic = 'force-dynamic'

export default async function AdminNotificationsPage() {
  const items = await getAdminNotificationFeed()

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold tracking-tight">Notifications</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Open orders, simple products at zero stock, and Discovery tester alerts — newest first.
        </p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Activity</CardTitle>
          <CardDescription>
            This list is generated from your catalogue and orders. It is not a persisted inbox.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {items.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-foreground">All caught up</p>
              <p className="mt-1 text-sm text-muted-foreground">No notifications right now.</p>
            </div>
          ) : (
            <ul className="divide-y">
              {items.map((n) => (
                <li key={n.id}>
                  <AdminNotificationListItem item={n} className="px-5 py-4" />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
