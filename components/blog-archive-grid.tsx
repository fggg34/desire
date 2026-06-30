'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export type BlogArchiveSerializedPost = {
  id: string
  title: string
  slug: string
  excerpt: string | null
  coverImage: string | null
  dateDisplay: string
  categorySlug: string | null
}

export type BlogArchiveCategoryOption = {
  id: string
  name: string
  slug: string
}

function splitIntoAlternatingRows<T>(items: T[]): T[][] {
  const rows: T[][] = []
  let i = 0
  let cols = 3
  while (i < items.length) {
    rows.push(items.slice(i, i + cols))
    i += cols
    cols = cols === 3 ? 2 : 3
  }
  return rows
}

type Props = {
  posts: BlogArchiveSerializedPost[]
  categories: BlogArchiveCategoryOption[]
  copy: {
    archiveTitle: string
    archiveLead: string
    allFilterLabel: string
    emptyArchiveMessage: string
    readArticleCta: string
    placeholderCoverLabel: string
    excerptFallback: string
  }
}

export function BlogArchiveGrid({ posts, categories, copy }: Props) {
  const [activeSlug, setActiveSlug] = useState<string | null>(null)

  const filtered = useMemo(() => {
    if (!activeSlug) return posts
    return posts.filter((p) => p.categorySlug === activeSlug)
  }, [posts, activeSlug])

  const rows = useMemo(() => splitIntoAlternatingRows(filtered), [filtered])

  return (
    <section
      className="w-full bg-[#faf9f6] py-14 md:py-20"
      aria-labelledby="blog-archive-heading"
    >
      <div className="w-full max-w-none px-5 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16">
        <h2
          id="blog-archive-heading"
          className="font-serif text-[clamp(1.85rem,4.2vw,2.65rem)] font-normal leading-[1.12] tracking-[-0.02em] text-[#1c2820]"
        >
          {copy.archiveTitle}
        </h2>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#5a5652] md:text-base">
          {copy.archiveLead}
        </p>

        {false ? (
          <div
            className="mt-9 flex flex-wrap gap-2.5 md:mt-10 md:gap-3"
            role="tablist"
            aria-label="Filtro sipas kategorisë"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeSlug === null}
              className={cn(
                'rounded-full px-4 py-2.5 text-[13px] font-medium tracking-wide transition-colors md:px-5 md:text-[14px]',
                activeSlug === null
                  ? 'bg-[#6d5447] text-white shadow-sm'
                  : 'bg-[#ebe8e2] text-[#2e2a27] hover:bg-[#e3dfd8]',
              )}
              onClick={() => setActiveSlug(null)}
            >
              {copy.allFilterLabel}
            </button>
            {categories.map((c) => {
              const selected = activeSlug === c.slug
              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={cn(
                    'rounded-full px-4 py-2.5 text-[13px] font-medium tracking-wide transition-colors md:px-5 md:text-[14px]',
                    selected
                      ? 'bg-[#6d5447] text-white shadow-sm'
                      : 'bg-[#ebe8e2] text-[#2e2a27] hover:bg-[#e3dfd8]',
                  )}
                  onClick={() => setActiveSlug(c.slug)}
                >
                  {c.name}
                </button>
              )
            })}
          </div>
        ) : null}

        {filtered.length === 0 ? (
          <div className="mt-12 rounded-xl border border-[#e5e0d8] bg-[#f5f2ec] px-6 py-14 text-center text-[15px] leading-relaxed text-[#6b6660]">
            {copy.emptyArchiveMessage}
          </div>
        ) : (
          <div className="mt-12 flex flex-col gap-10 md:mt-14 md:gap-12">
            {rows.map((row, ri) => (
              <div
                key={ri}
                className={cn(
                  'grid grid-cols-1 gap-8 md:gap-9',
                  row.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3',
                )}
              >
                {row.map((post) => (
                  <article
                    key={post.id}
                    className="flex flex-col overflow-hidden rounded-xl bg-[#f3efe8] shadow-[0_1px_0_rgba(0,0,0,0.04)]"
                  >
                    <Link href={`/blog/${post.slug}`} className="block shrink-0">
                      <div className="aspect-[16/10] overflow-hidden bg-[#e8e3dc] md:aspect-[4/3]">
                        {post.coverImage ? (
                          <img
                            src={post.coverImage}
                            alt={post.title}
                            className="h-full w-full object-cover transition duration-500 hover:scale-[1.02]"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center px-4 text-center text-[11px] font-medium uppercase tracking-[0.18em] text-[#9a9590]">
                            {copy.placeholderCoverLabel}
                          </div>
                        )}
                      </div>
                    </Link>
                    <div className="flex flex-1 flex-col px-5 pb-6 pt-5 md:px-6 md:pb-7 md:pt-6">
                      <p className="text-[12px] font-normal tracking-wide text-[#9a9590] md:text-[13px]">
                        {post.dateDisplay}
                      </p>
                      <h3 className="mt-2 font-serif text-[17px] font-semibold uppercase leading-snug tracking-[0.06em] text-[#1c2820] md:text-lg">
                        {post.title}
                      </h3>
                      <p className="mt-3 line-clamp-4 flex-1 text-[14px] leading-relaxed text-[#4a4643] md:text-[15px]">
                        {post.excerpt?.trim() || copy.excerptFallback}
                      </p>
                      <Link
                        href={`/blog/${post.slug}`}
                        className="mt-5 inline-flex items-center gap-1 text-[13px] font-semibold tracking-wide text-[#6d5447] transition-opacity hover:opacity-80 md:text-[14px]"
                      >
                        {copy.readArticleCta}
                        <ChevronRight className="h-4 w-4 shrink-0 opacity-90" aria-hidden />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
