import { prisma } from '@/lib/prisma'
import { EmailTranslationsManager } from '@/components/admin/email-translations-manager'
import { resolveOrderNotifyEmail } from '@/lib/mail'

export const dynamic = 'force-dynamic'

export default async function AdminEmailTranslationsPage() {
  const [initialRows, orderNotifyEmail] = await Promise.all([
    prisma.emailTranslation
      .findMany({
        orderBy: [{ emailType: 'asc' }, { key: 'asc' }, { locale: 'asc' }],
      })
      .catch(() => [] as { id: string; emailType: string; key: string; locale: string; value: string }[]),
    resolveOrderNotifyEmail(),
  ])

  return <EmailTranslationsManager initialRows={initialRows} orderNotifyEmail={orderNotifyEmail} />
}
