import { redirect } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { getAdminUserEmailFromCookie } from '@/lib/admin-cookie-session'

export const dynamic = 'force-dynamic'

export default async function AdminProfilePage() {
  const email = await getAdminUserEmailFromCookie()
  if (!email) {
    redirect('/admin/login')
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold tracking-tight">Profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Signed-in Dimo Center admin account (separate from storefront customers).
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Admin email</CardTitle>
          <CardDescription>This is the address you use to sign in to the admin panel.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="rounded-md border bg-muted/40 px-3 py-2 font-mono text-sm">{email}</p>
        </CardContent>
      </Card>
    </div>
  )
}
