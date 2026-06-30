import { NextResponse } from 'next/server'
import { resendGiftCardEmail } from '@/lib/gift-card-fulfillment'

type Ctx = { params: Promise<{ id: string }> }

export async function POST(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  const result = await resendGiftCardEmail(id)
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 })
  }
  return NextResponse.json({ ok: true })
}
