import { NextResponse } from 'next/server'
import path from 'node:path'
import { unlink } from 'node:fs/promises'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'
import { getAdminUserIdFromCookie } from '@/lib/admin-cookie-session'
import { getUploadsDir } from '@/lib/upload-storage'
import type { InfluencerApplicationStatus } from '@/lib/influencer-application'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ id: string }> }

const ALLOWED_STATUSES: InfluencerApplicationStatus[] = ['pending', 'approved', 'rejected']

function parseScreenshotPaths(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw.filter((p): p is string => typeof p === 'string' && p.trim() !== '')
}

async function deleteScreenshotFiles(paths: string[]) {
  const uploadsRoot = path.resolve(getUploadsDir())
  for (const urlPath of paths) {
    if (!urlPath.startsWith('/uploads/')) continue
    const rel = urlPath.replace(/^\/uploads\/?/, '')
    if (!rel || rel.includes('..')) continue
    const abs = path.resolve(uploadsRoot, rel)
    if (abs !== uploadsRoot && !abs.startsWith(`${uploadsRoot}${path.sep}`)) continue
    try {
      await unlink(abs)
    } catch {
      // File may already be missing; ignore.
    }
  }
}

export async function PATCH(req: Request, ctx: Ctx) {
  const adminId = await getAdminUserIdFromCookie()
  if (!adminId) return jsonError('Unauthorized', 401)

  const { id } = await ctx.params
  if (!id?.trim()) return jsonError('Invalid id', 400)

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const status = String((body as { status?: unknown }).status ?? '').trim() as InfluencerApplicationStatus
  if (!ALLOWED_STATUSES.includes(status)) {
    return jsonError('Invalid status', 400)
  }

  try {
    const updated = await prisma.influencerApplication.update({
      where: { id },
      data: { status },
      select: { id: true, status: true },
    })
    return NextResponse.json({ ok: true, ...updated })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? String((e as { code: unknown }).code) : ''
    if (code === 'P2025') return jsonError('Application not found', 404)
    console.error('[influencer-apply] PATCH', e)
    return jsonError('Could not update application', 500)
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const adminId = await getAdminUserIdFromCookie()
  if (!adminId) return jsonError('Unauthorized', 401)

  const { id } = await ctx.params
  if (!id?.trim()) return jsonError('Invalid id', 400)

  try {
    const existing = await prisma.influencerApplication.findUnique({
      where: { id },
      select: { screenshotPaths: true },
    })
    if (!existing) return jsonError('Application not found', 404)

    await prisma.influencerApplication.delete({ where: { id } })
    await deleteScreenshotFiles(parseScreenshotPaths(existing.screenshotPaths))

    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('[influencer-apply] DELETE', e)
    return jsonError('Could not delete application', 500)
  }
}
