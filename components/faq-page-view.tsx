import Link from 'next/link'
import { Plus } from 'lucide-react'
import type { FaqStructured } from '@/lib/cms-structured-pages'
import {
  FaqSupportBlocks,
  FaqTopicLinksFooterStyle,
  footerMenuSectionTitleClassName,
} from '@/components/faq-sidebar-support'

export function FaqPageView({ data: s }: { data: FaqStructured }) {
  const groups = s.groups ?? []
  const contactLabel = (s.footerContactLabel ?? 'Na kontaktoni').trim() || 'Na kontaktoni'

  return (
    <article className="bg-background">
      <div className="mx-auto max-w-6xl px-6 py-12 md:px-10 md:py-16 lg:py-20">
        <h1 className="mb-10 font-serif text-2xl font-light tracking-[-0.02em] text-foreground lg:hidden">{s.sidebarTitle}</h1>
        <div className="grid gap-8 lg:grid-cols-[minmax(240px,280px)_minmax(0,1fr)] lg:items-start lg:gap-16">
          <aside className="order-2 border-t-0 pt-0 lg:order-1 lg:sticky lg:top-36 lg:z-10 lg:max-h-[calc(100dvh-10rem)] lg:self-start lg:overflow-y-auto lg:border-r lg:border-foreground/10 lg:pt-0 lg:pr-10">
            <nav aria-label="FAQ" className="space-y-4 pb-2 lg:space-y-6">
              <h1 className="hidden font-serif text-3xl font-light tracking-[-0.02em] text-foreground lg:block md:text-[34px]">{s.sidebarTitle}</h1>

              <div className="pt-0 lg:border-t lg:border-foreground/10 lg:pt-5">
                <p className={footerMenuSectionTitleClassName}>{s.topicsHeading}</p>
                <div className="mt-2 lg:mt-3">
                  <FaqTopicLinksFooterStyle groups={groups.map((g) => ({ id: g.id, label: g.label }))} />
                </div>
              </div>

              <FaqSupportBlocks s={s} />
            </nav>
          </aside>

          <div className="order-1 min-w-0 lg:order-2">
            {groups.map((group) => (
              <section
                key={group.id}
                id={group.id}
                className="scroll-mt-28 pb-6 pt-2 first:pt-0 last:pb-0 md:pb-12 lg:scroll-mt-36"
              >
                <h2 className="font-serif text-xl font-light tracking-[-0.02em] text-foreground md:text-[28px]">{group.label}</h2>
                <ul className="mt-4 divide-y divide-foreground/10 md:mt-8">
                  {(group.items ?? []).map((item, index) => (
                    <li key={`${group.id}-${index}-${item.q.slice(0, 16)}`}>
                      <details className="group">
                        <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-4 text-left text-[15px] font-normal leading-snug text-foreground marker:hidden [&::-webkit-details-marker]:hidden md:text-base">
                          <span>{item.q}</span>
                          <Plus
                            size={18}
                            strokeWidth={1.5}
                            className="mt-0.5 shrink-0 text-foreground/60 transition-transform duration-200 group-open:rotate-45"
                            aria-hidden
                          />
                        </summary>
                        <div className="pb-5 pt-0">
                          <p className="text-sm leading-[1.75] text-muted-foreground md:text-[15px] whitespace-pre-wrap">{item.a}</p>
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            <section
              className="mt-10 border border-foreground/15 bg-background px-6 py-10 text-center md:mt-16 md:px-10 md:py-12"
              aria-label={s.footerTitle}
            >
              <h3 className="font-serif text-[22px] font-light tracking-[-0.02em] text-foreground md:text-[26px]">{s.footerTitle}</h3>
              <p className="mx-auto mt-5 max-w-xl text-[14px] leading-relaxed text-foreground/75 whitespace-pre-wrap">
                {s.footerLead}
              </p>
              <Link
                href="/contact"
                className="mt-8 inline-block border-b border-foreground pb-1 text-[13px] font-normal tracking-[0.02em] text-foreground transition-opacity hover:opacity-70"
              >
                {contactLabel}
              </Link>
            </section>
          </div>
        </div>
      </div>
    </article>
  )
}
