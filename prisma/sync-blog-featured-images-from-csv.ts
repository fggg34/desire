/**
 * Download featured images from a WP All Export CSV and attach them to existing BlogPost rows.
 *
 * Matches posts using the same slug rule as import-wordpress-posts.ts:
 *   slug = `{slugify(title)}-{wordpress-id}` (truncated to 191 chars)
 *
 * Saves files under `public/uploads/blog/` and sets coverImage + metaImage to `/uploads/blog/...`.
 *
 * Usage (from project root):
 *   npx tsx prisma/sync-blog-featured-images-from-csv.ts [path/to/export.csv]
 *
 * Env:
 *   WP_BLOG_IMAGES_DRY_RUN=1 — no DB or network: only parse CSV and print slugs/URLs
 *   WP_BLOG_IMAGES_DELAY_MS=150 — pause between downloads (milliseconds)
 */

import fs from 'node:fs'
import fsPromises from 'node:fs/promises'
import path from 'node:path'
import { parse } from 'csv-parse/sync'
import { PrismaClient } from '@prisma/client'
import { slugify } from '../lib/slug'

const prisma = new PrismaClient()

const IMAGE_COLUMN = 'Image Featured'

type WpRow = Record<string, string | undefined>

function loadRows(csvPath: string): WpRow[] {
  const raw = fs.readFileSync(csvPath, 'utf8')
  const bom = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw
  return parse(bom, {
    columns: true,
    skip_empty_lines: true,
    relax_quotes: true,
    relax_column_count: true,
    trim: true,
  }) as WpRow[]
}

function importSlug(title: string, wpId: string): string {
  const base = slugify(title.trim()) || 'post'
  const s = `${base}-${wpId}`
  return s.length > 191 ? s.slice(0, 191) : s
}

function sanitizeFilenameSegment(name: string): string {
  return name
    .replace(/[^\p{L}\p{N}._-]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 120) || 'image'
}

function extFromUrlAndType(url: string, contentType: string | null): string {
  const ct = (contentType ?? '').toLowerCase()
  if (ct.includes('jpeg') || ct.includes('jpg')) return '.jpg'
  if (ct.includes('png')) return '.png'
  if (ct.includes('webp')) return '.webp'
  if (ct.includes('avif')) return '.avif'
  if (ct.includes('gif')) return '.gif'
  if (ct.includes('svg')) return '.svg'

  try {
    const pathname = new URL(url).pathname
    const fromPath = path.extname(pathname).toLowerCase()
    if (fromPath && fromPath.length <= 7 && /^\.[a-z0-9]+$/i.test(fromPath)) return fromPath
  } catch {
    /* ignore */
  }
  return '.bin'
}

function isAllowedImageUrl(url: string): boolean {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

async function fetchFeaturedImage(
  url: string,
): Promise<{ buffer: Buffer; ext: string } | null> {
  const res = await fetch(url, {
    redirect: 'follow',
    headers: {
      'User-Agent': 'DimoCenterBlogImageSync/1.0',
      Accept: 'image/*,*/*;q=0.8',
    },
  })
  if (!res.ok) {
    console.warn(`[warn] HTTP ${res.status} for ${url}`)
    return null
  }
  const ct = res.headers.get('content-type')
  const ctLower = (ct ?? '').toLowerCase()
  const looksLikeImage =
    ctLower.startsWith('image/') ||
    ctLower.includes('octet-stream') ||
    ctLower.includes('binary')
  if (ct && !looksLikeImage) {
    console.warn(`[warn] Unexpected content-type "${ct}" for ${url}`)
    return null
  }
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length < 64) {
    console.warn(`[warn] Response too small (${buf.length} bytes) for ${url}`)
    return null
  }
  const ext = extFromUrlAndType(url, ct)
  if (ext === '.bin') {
    console.warn(`[warn] Could not infer file extension for ${url}`)
    return null
  }
  return { buffer: buf, ext }
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

async function main() {
  const csvPath = path.resolve(
    process.argv[2] ?? path.join(process.cwd(), 'Posts-Export-2026-May-01-1357 (1).csv'),
  )
  if (!fs.existsSync(csvPath)) {
    console.error(`File not found: ${csvPath}`)
    process.exit(1)
  }

  const dry = process.env.WP_BLOG_IMAGES_DRY_RUN === '1'
  const delayMs = Math.max(0, parseInt(process.env.WP_BLOG_IMAGES_DELAY_MS ?? '150', 10) || 0)

  const publicRoot = path.join(process.cwd(), 'public')
  const uploadDir = path.join(publicRoot, 'uploads', 'blog')

  const rows = loadRows(csvPath)
  console.log(`Parsed ${rows.length} row(s) from ${path.basename(csvPath)}${dry ? ' [dry-run]' : ''}`)

  let updated = 0
  let skipped = 0
  let failed = 0

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!
    const wpId = (row.ID ?? '').trim() || `row-${i + 1}`
    const title = (row.Title ?? '').trim()
    const rawUrl = (row[IMAGE_COLUMN] ?? '').trim()

    if (!title) {
      console.warn(`[skip] WordPress ID ${wpId}: empty title`)
      skipped += 1
      continue
    }
    if (!rawUrl) {
      console.warn(`[skip] ${wpId}: no "${IMAGE_COLUMN}" URL`)
      skipped += 1
      continue
    }
    if (!isAllowedImageUrl(rawUrl)) {
      console.warn(`[skip] ${wpId}: invalid URL ${rawUrl}`)
      skipped += 1
      continue
    }

    const slug = importSlug(title, wpId)

    if (dry) {
      console.log(`[dry] ${wpId} slug=${slug} ← ${rawUrl}`)
      updated += 1
      continue
    }

    const post = await prisma.blogPost.findUnique({ where: { slug } })
    if (!post) {
      console.warn(`[skip] ${wpId}: no BlogPost with slug "${slug}" — import posts first`)
      skipped += 1
      continue
    }

    let pathname = ''
    try {
      pathname = new URL(rawUrl).pathname
    } catch {
      skipped += 1
      continue
    }
    const baseFromUrl = sanitizeFilenameSegment(path.basename(pathname, path.extname(pathname)) || `wp-${wpId}`)

    const fetched = await fetchFeaturedImage(rawUrl)
    if (!fetched) {
      failed += 1
      continue
    }

    const fileName = `${wpId}-${baseFromUrl}${fetched.ext}`
    const destFs = path.join(uploadDir, fileName)
    const publicPath = `/uploads/blog/${fileName}`

    await fsPromises.mkdir(path.dirname(destFs), { recursive: true })
    await fsPromises.writeFile(destFs, fetched.buffer)

    await prisma.blogPost.update({
      where: { id: post.id },
      data: {
        coverImage: publicPath,
        metaImage: publicPath,
      },
    })
    updated += 1
    console.log(`[ok] ${wpId} → ${publicPath}`)

    if (delayMs > 0 && i < rows.length - 1) await sleep(delayMs)
  }

  console.log(`Done. Updated ${updated}, skipped ${skipped}, download failures ${failed}.`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
