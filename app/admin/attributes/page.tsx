import { AttributesManager } from '@/components/admin/attributes/attributes-manager'
import { prisma } from '@/lib/prisma'
import { attributeToAdmin } from '@/lib/catalog'

export const dynamic = 'force-dynamic'

export default async function AttributesPage() {
  const attrs = await prisma.attribute.findMany({
    orderBy: { name: 'asc' },
    include: { terms: { orderBy: { name: 'asc' } } },
  })

  return <AttributesManager attributes={attrs.map(attributeToAdmin)} />
}
