import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { getUploadsDir } from '@/lib/upload-storage'

export const dynamic = 'force-dynamic'

const MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
}

type Ctx = { params: Promise<{ path: string[] }> }

function isSafeSegment(s: string) {
  return /^[a-zA-Z0-9._-]+$/.test(s) && !s.includes('..')
}

function uploadRoots(): string[] {
  const primary = path.resolve(getUploadsDir())
  const fallback = path.resolve(process.cwd(), 'public', 'uploads')
  return primary === fallback ? [primary] : [primary, fallback]
}

export async function GET(_req: Request, ctx: Ctx) {
  const { path: segments } = await ctx.params
  if (!segments?.length) {
    return new NextResponse('Not found', { status: 404 })
  }
  const decoded = segments.map((s) => {
    try {
      return decodeURIComponent(s)
    } catch {
      return s
    }
  })
  if (decoded.some((s) => !isSafeSegment(s))) {
    return new NextResponse('Not found', { status: 404 })
  }

  for (const base of uploadRoots()) {
    const filePath = path.join(base, ...decoded)
    const resolved = path.resolve(filePath)
    const resolvedBase = path.resolve(base)
    const rel = path.relative(resolvedBase, resolved)
    if (rel.startsWith('..') || path.isAbsolute(rel)) {
      continue
    }
    try {
      const buf = await readFile(resolved)
      const ext = path.extname(decoded[decoded.length - 1] ?? '').toLowerCase()
      const contentType = MIME[ext] || 'application/octet-stream'
      return new NextResponse(buf, {
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      })
    } catch {
      /* try next root */
    }
  }

  return new NextResponse('Not found', { status: 404 })
}
