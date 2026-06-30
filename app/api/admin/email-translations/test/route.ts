import { NextResponse } from 'next/server'
import { jsonError } from '@/lib/api-helpers'
import { isValidEmailType, type EmailTypeId } from '@/lib/i18n/email-string-catalog'
import { sendEmailTemplateTest } from '@/lib/mail'

export const dynamic = 'force-dynamic'

type PostBody = { emailType?: unknown }

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as PostBody
  const raw = typeof body?.emailType === 'string' ? body.emailType.trim() : ''
  if (!isValidEmailType(raw)) {
    return jsonError('Invalid emailType')
  }

  const result = await sendEmailTemplateTest(raw as EmailTypeId)
  if (!result.ok) {
    return jsonError(result.error, 400)
  }
  return NextResponse.json({ ok: true, sentTo: result.sentTo })
}
