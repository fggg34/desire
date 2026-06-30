import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  DISCOVERY_TESTERS_SECTION_KEY,
  parseDiscoveryTesters,
} from '@/lib/discovery-testers-config'

export async function GET() {
  const row = await prisma.homepageSectionConfig.findUnique({
    where: { key: DISCOVERY_TESTERS_SECTION_KEY },
  })
  const testers = parseDiscoveryTesters(row?.data)
  return NextResponse.json({ testers })
}
