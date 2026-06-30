import { prisma } from '@/lib/prisma'
import { STRING_CATALOG } from '@/lib/i18n/string-catalog'
import { TranslationsManager } from '@/components/admin/translations-manager'

export const dynamic = 'force-dynamic'

export default async function AdminTranslationsPage() {
  const initialRows = await prisma.storefrontTranslation
    .findMany({
      orderBy: [{ key: 'asc' }, { locale: 'asc' }],
    })
    .catch(() => [] as { id: string; key: string; locale: string; value: string }[])

  return <TranslationsManager catalog={STRING_CATALOG} initialRows={initialRows} />
}
