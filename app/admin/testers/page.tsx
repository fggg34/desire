import { prisma } from '@/lib/prisma'
import { TestersTable } from '@/components/admin/testers/testers-table'
import {
  DISCOVERY_TESTERS_SECTION_KEY,
  parseDiscoveryTesters,
} from '@/lib/discovery-testers-config'

export const dynamic = 'force-dynamic'

export default async function AdminTestersPage() {
  const [row, brands] = await Promise.all([
    prisma.homepageSectionConfig.findUnique({
      where: { key: DISCOVERY_TESTERS_SECTION_KEY },
    }),
    prisma.brand.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    }),
  ])
  const testers = parseDiscoveryTesters(row?.data)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold tracking-tight">Testers</h1>
        <p className="text-muted-foreground">
          Manage Discovery Set tester cards and bottle styling.
        </p>
      </div>
      <TestersTable initialTesters={testers} brands={brands} />
    </div>
  )
}
