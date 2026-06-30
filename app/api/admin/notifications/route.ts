import { NextResponse } from 'next/server'
import { getAdminNotificationFeed } from '@/lib/admin-notifications'

export const dynamic = 'force-dynamic'

export async function GET() {
  const items = await getAdminNotificationFeed()
  return NextResponse.json({ items })
}
