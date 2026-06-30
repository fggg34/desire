import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { jsonError } from '@/lib/api-helpers'
import { deleteAdminCustomers } from '@/lib/admin/customer-delete'

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const ids = Array.isArray(body?.ids)
    ? body.ids.filter((id: unknown): id is string => typeof id === 'string' && id.trim().length > 0)
    : []

  if (ids.length === 0) return jsonError('No customers selected', 400)

  try {
    const results = await deleteAdminCustomers(ids)
    const deleted = results.filter((r) => r.ok)
    const failed = results.filter((r) => !r.ok)

    revalidatePath('/admin/customers')

    return NextResponse.json({
      ok: failed.length === 0,
      deletedCount: deleted.length,
      failedCount: failed.length,
      results,
    })
  } catch (e) {
    console.error('[admin/customers/bulk] POST', e)
    return jsonError('Could not delete customers', 500)
  }
}
