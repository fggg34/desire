import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { jsonError } from '@/lib/api-helpers'
import { deleteAdminCustomer } from '@/lib/admin/customer-delete'

type Ctx = { params: Promise<{ id: string }> }

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  if (!id?.trim()) return jsonError('Invalid id', 400)

  try {
    const result = await deleteAdminCustomer(id)
    revalidatePath('/admin/customers')
    return NextResponse.json({ ok: true, ...result })
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Could not delete customer'
    if (message === 'Customer not found') return jsonError(message, 404)
    if (message.startsWith('Cannot delete')) return jsonError(message, 409)
    if (message === 'Invalid customer id') return jsonError(message, 400)
    console.error('[admin/customers] DELETE', e)
    return jsonError('Could not delete customer', 500)
  }
}
