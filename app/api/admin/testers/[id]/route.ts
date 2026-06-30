import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/slug'
import { jsonError } from '@/lib/api-helpers'
import {
  DISCOVERY_TESTERS_SECTION_KEY,
  parseDiscoveryTesters,
  serializeDiscoveryTesters,
} from '@/lib/discovery-testers-config'

type Ctx = { params: Promise<{ id: string }> }

async function loadTesters() {
  const row = await prisma.homepageSectionConfig.findUnique({
    where: { key: DISCOVERY_TESTERS_SECTION_KEY },
  })
  return parseDiscoveryTesters(row?.data)
}

async function save(raw: ReturnType<typeof parseDiscoveryTesters>) {
  await prisma.homepageSectionConfig.upsert({
    where: { key: DISCOVERY_TESTERS_SECTION_KEY },
    create: {
      key: DISCOVERY_TESTERS_SECTION_KEY,
      enabled: true,
      data: serializeDiscoveryTesters(raw) as unknown as object,
    },
    update: {
      data: serializeDiscoveryTesters(raw) as unknown as object,
    },
  })
  revalidatePath('/discovery-set')
  revalidatePath('/admin/testers')
}

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const testers = await loadTesters()
  const idx = testers.findIndex((t) => t.id === id)
  if (idx < 0) return jsonError('Tester not found', 404)

  const name = typeof body.name === 'string' ? body.name.trim() : testers[idx].name
  if (!name) return jsonError('Name is required')
  const nextId = slugify(name) || testers[idx].id
  if (nextId !== id && testers.some((t) => t.id === nextId)) {
    return jsonError('A tester with this name/slug already exists', 409)
  }

  const updated = {
    ...testers[idx],
    id: nextId,
    name,
    brandId:
      typeof body.brandId === 'string'
        ? body.brandId.trim() || undefined
        : testers[idx].brandId,
    brandName:
      typeof body.brandName === 'string' ? body.brandName.trim() : testers[idx].brandName,
    topNotes:
      typeof body.topNotes === 'string'
        ? body.topNotes.trim()
        : testers[idx].topNotes,
    heartNotes:
      typeof body.heartNotes === 'string'
        ? body.heartNotes.trim()
        : testers[idx].heartNotes,
    baseNotes:
      typeof body.baseNotes === 'string'
        ? body.baseNotes.trim()
        : testers[idx].baseNotes,
    stock:
      typeof body.stock === 'number' || typeof body.stock === 'string'
        ? Math.max(0, Math.floor(Number(body.stock) || 0))
        : testers[idx].stock,
    image:
      typeof body.image === 'string'
        ? body.image.trim() || undefined
        : testers[idx].image,
    bottleNumber:
      typeof body.bottleNumber === 'string' && body.bottleNumber.trim()
        ? body.bottleNumber.trim()
        : testers[idx].bottleNumber,
  }

  const next = [...testers]
  next[idx] = updated
  await save(next)
  return NextResponse.json({ ok: true, tester: updated })
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  const testers = await loadTesters()
  const next = testers.filter((t) => t.id !== id)
  if (next.length === testers.length) return jsonError('Tester not found', 404)
  await save(next)
  return NextResponse.json({ ok: true })
}
