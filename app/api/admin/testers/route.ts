import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/slug'
import { jsonError } from '@/lib/api-helpers'
import type { DiscoveryTester } from '@/lib/discovery-testers'
import {
  DISCOVERY_TESTERS_SECTION_KEY,
  parseDiscoveryTesters,
  serializeDiscoveryTesters,
} from '@/lib/discovery-testers-config'

async function loadTesters() {
  const row = await prisma.homepageSectionConfig.findUnique({
    where: { key: DISCOVERY_TESTERS_SECTION_KEY },
  })
  return parseDiscoveryTesters(row?.data)
}

async function saveTesters(testers: DiscoveryTester[]) {
  await prisma.homepageSectionConfig.upsert({
    where: { key: DISCOVERY_TESTERS_SECTION_KEY },
    create: {
      key: DISCOVERY_TESTERS_SECTION_KEY,
      enabled: true,
      data: serializeDiscoveryTesters(testers) as unknown as object,
    },
    update: {
      data: serializeDiscoveryTesters(testers) as unknown as object,
    },
  })
  revalidatePath('/discovery-set')
  revalidatePath('/admin/testers')
}

export async function GET() {
  const testers = await loadTesters()
  return NextResponse.json(testers)
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  if (!name) return jsonError('Name is required')

  const testers = await loadTesters()
  const brandId =
    typeof body.brandId === 'string' && body.brandId.trim() ? body.brandId.trim() : undefined
  const brandName = typeof body.brandName === 'string' ? body.brandName.trim() : ''
  const nextId = slugify(name) || `tester-${Date.now()}`
  if (testers.some((t) => t.id === nextId)) {
    return jsonError('A tester with this name/slug already exists', 409)
  }
  const next: DiscoveryTester = {
    id: nextId,
    name,
    brandId,
    brandName,
    topNotes: typeof body.topNotes === 'string' ? body.topNotes.trim() : '',
    heartNotes: typeof body.heartNotes === 'string' ? body.heartNotes.trim() : '',
    baseNotes: typeof body.baseNotes === 'string' ? body.baseNotes.trim() : '',
    stock: Math.max(
      0,
      Math.floor(
        typeof body.stock === 'number' || typeof body.stock === 'string' ? Number(body.stock) : 0
      )
    ),
    image:
      typeof body.image === 'string' && body.image.trim() ? body.image.trim() : undefined,
    bottleNumber:
      typeof body.bottleNumber === 'string' && body.bottleNumber.trim()
        ? body.bottleNumber.trim()
        : String(testers.length + 1).padStart(2, '0'),
  }
  await saveTesters([...testers, next])
  return NextResponse.json({ ok: true, tester: next })
}
