/**
 * Import WordPress posts from a WP All Export Pro CSV into BlogPost.
 *
 * Slugs are `{slugified-title}-{wordpress-id}` so re-running the import updates the same rows.
 * Expected columns (header row): ID, Title, Content, Date
 * — extend the WpRow type and mapping if you add Permalink, Excerpt, Image, Status, etc.
 *
 * Usage:
 *   npx tsx prisma/import-wordpress-posts.ts [path/to/export.csv]
 *
 * Env:
 *   WP_POST_IMPORT_CLEAR=1 — delete ALL existing blog posts first (tags unlinked automatically)
 *   WP_POST_IMPORT_DRY_RUN=1 — parse and print counts only, no DB writes
 */

import fs from 'node:fs'
import path from 'node:path'
import { parse } from 'csv-parse/sync'
import { PrismaClient } from '@prisma/client'
import { slugify } from '../lib/slug'

const prisma = new PrismaClient()

type WpRow = {
  ID?: string
  Title?: string
  Content?: string
  Date?: string
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function excerptFromContent(html: string, max = 320): string | null {
  const plain = stripHtml(html)
  if (!plain) return null
  if (plain.length <= max) return plain
  return `${plain.slice(0, max - 1).trim()}…`
}

function parseWpDate(raw: string | undefined): Date | null {
  const t = (raw ?? '').trim()
  if (!t) return null
  const normalized = t.includes('T') ? t : t.replace(' ', 'T')
  const d = new Date(normalized)
  return Number.isFinite(d.getTime()) ? d : null
}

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

async function main() {
  const csvPath = path.resolve(
    process.argv[2] ?? path.join(process.cwd(), 'Posts-Export-2026-May-01-1357.csv'),
  )
  if (!fs.existsSync(csvPath)) {
    console.error(`File not found: ${csvPath}`)
    process.exit(1)
  }

  const dry = process.env.WP_POST_IMPORT_DRY_RUN === '1'
  const clear = process.env.WP_POST_IMPORT_CLEAR === '1'

  const rows = loadRows(csvPath)
  console.log(`Parsed ${rows.length} row(s) from ${path.basename(csvPath)}`)

  if (dry) {
    const missingTitle = rows.filter((r) => !(r.Title ?? '').trim()).length
    console.log(`[dry-run] rows without title: ${missingTitle}`)
    process.exit(0)
  }

  if (clear) {
    const deleted = await prisma.blogPost.deleteMany({})
    console.log(`Cleared existing posts: ${deleted.count}`)
  }

  let upserted = 0
  let skipped = 0

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!
    const wpId = (row.ID ?? '').trim() || `row-${i + 1}`
    const title = (row.Title ?? '').trim()
    const content = row.Content ?? ''
    if (!title) {
      console.warn(`[skip] WordPress ID ${wpId}: empty title`)
      skipped += 1
      continue
    }

    const publishedAt = parseWpDate(row.Date) ?? new Date()
    const slug = importSlug(title, wpId)
    const excerpt = excerptFromContent(content)

    await prisma.blogPost.upsert({
      where: { slug },
      create: {
        title,
        slug,
        content: content.trim() || '<p></p>',
        excerpt,
        coverImage: null,
        published: true,
        publishedAt,
        metaTitle: null,
        metaDescription: excerpt ? excerpt.slice(0, 160) : null,
        metaImage: null,
      },
      update: {
        title,
        content: content.trim() || '<p></p>',
        excerpt,
        published: true,
        publishedAt,
        metaDescription: excerpt ? excerpt.slice(0, 160) : null,
      },
    })
    upserted += 1
    console.log(`[ok] ${wpId} → /blog/${slug}`)
  }

  console.log(`Done. Upserted ${upserted}, skipped ${skipped}.`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
