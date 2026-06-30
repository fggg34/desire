import Link from 'next/link'
import { BlogPostShareRow } from '@/components/blog-post-share'

function truncateForCrumb(title: string, max = 40) {
  const t = title.trim()
  if (t.length <= max) return t
  return `${t.slice(0, Math.max(0, max - 1))}…`
}

type Props = {
  title: string
  coverImage: string | null
  coverPlaceholder: string
  dateLabel: string
  bylineName: string
  shareUrl: string
  labels: {
    home: string
    journal: string
    share: string
    copyLink: string
    copied: string
  }
}

export function BlogPostHero({
  title,
  coverImage,
  coverPlaceholder,
  dateLabel,
  bylineName,
  shareUrl,
  labels,
}: Props) {
  const crumbTitle = truncateForCrumb(title)

  return (
    <>
      <section className="w-full bg-white px-5 py-4 md:px-[100px] md:py-5">
        <nav className="text-[12px] font-normal tracking-wide text-[#a39e98]" aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <li>
              <Link href="/" className="transition-colors hover:text-[#5c5855]">
                {labels.home}
              </Link>
            </li>
            <li aria-hidden className="text-[#c9c4be]">
              /
            </li>
            <li>
              <Link href="/blog" className="transition-colors hover:text-[#5c5855]">
                {labels.journal}
              </Link>
            </li>
            <li aria-hidden className="text-[#c9c4be]">
              /
            </li>
            <li className="max-w-[min(100%,28rem)] truncate text-[#8a8580]" title={title}>
              {crumbTitle}
            </li>
          </ol>
        </nav>
      </section>

      <header className="w-full px-5 md:px-[100px]">
        <div className="grid min-h-0 w-full md:grid-cols-2 md:items-stretch md:min-h-[min(44vh,480px)]">
          <div className="order-2 flex min-h-[min(36vh,380px)] flex-col justify-between bg-[#fcf9f6] px-5 py-10 md:order-1 md:min-h-0 md:px-[50px] md:py-12">
            <div>
              <p className="mt-0 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9a9590] md:text-[12px]">
                {dateLabel}
                {bylineName ? (
                  <>
                    {' '}
                    <span className="font-normal text-[#b5b0a9]">—</span> {bylineName}
                  </>
                ) : null}
              </p>

              <h1 className="mt-6 max-w-[40rem] font-serif text-[clamp(1.05rem,2.6vw,1.65rem)] font-semibold uppercase leading-[1.2] tracking-[0.04em] text-[#1c2820] md:mt-7">
                {title}
              </h1>
            </div>

            <BlogPostShareRow
              url={shareUrl}
              title={title}
              shareLabel={labels.share}
              copyLabel={labels.copyLink}
              copiedLabel={labels.copied}
            />
          </div>

          <div className="relative order-1 min-h-[200px] w-full md:order-2 md:min-h-0">
            {coverImage ? (
              <img
                src={coverImage}
                alt={title}
                className="h-full min-h-[200px] w-full object-cover md:absolute md:inset-0 md:min-h-full"
                sizes="(min-width: 768px) 50vw, 100vw"
              />
            ) : (
              <div className="flex h-full min-h-[200px] w-full items-center justify-center bg-[#e8e3dc] text-[11px] font-medium uppercase tracking-[0.2em] text-[#9a9590] md:absolute md:inset-0 md:min-h-full">
                {coverPlaceholder}
              </div>
            )}
          </div>
        </div>
    </header>
    </>
  )
}
