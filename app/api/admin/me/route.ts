import { NextResponse } from 'next/server'
import { jsonError } from '@/lib/api-helpers'
import { getAdminUserEmailFromCookie } from '@/lib/admin-cookie-session'

export const dynamic = 'force-dynamic'

export async function GET() {
  const email = await getAdminUserEmailFromCookie()
  if (!email) {
    return jsonError('Unauthorized', 401)
  }
  return NextResponse.json({ email })
}
