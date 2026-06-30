import Link from 'next/link'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { defaultStructuredJsonForSlug, type StructuredPageSlug } from '@/lib/cms-structured-pages'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { PageDeleteButton } from '@/components/admin/pages/page-delete-button'

export const dynamic = 'force-dynamic'

const STATIC_PAGE_PRESETS = [{ slug: 'about', title: 'Our Story' }] as const

const STRUCTURED_PAGE_PRESETS: {
  slug: StructuredPageSlug
  title: string
  metaTitle: string
  metaDescription: string
}[] = [
  {
    slug: 'about',
    title: 'Our Story',
    metaTitle: `Rreth nesh — Dimo Center`,
    metaDescription: 'Dimo Center — parfumeri dhe kozmetikë me prestigj.',
  },
  {
    slug: 'shipping',
    title: 'Dërgesat dhe kthimet (faqe)',
    metaTitle: 'Dërgesat dhe kthimet — Dimo Center',
    metaDescription:
      'Dërgesë brenda 24 orëve në Tiranë, 72 orë në gjithë vendin. Transport falas mbi 9.500 Lek. Paketim i sigurt për parfume luksoze. Udhëzues i qartë për kthime.',
  },
  {
    slug: 'payment',
    title: 'Mënyrat e pagesës (faqe)',
    metaTitle: 'Mënyrat e pagesës — Dimo Center',
    metaDescription:
      'Blerje të sigurta me pagesë në dorëzim. Zgjidhje digitale në zhvillim. Privatësi dhe kujdes për të dhënat tuaja.',
  },
  {
    slug: 'faq',
    title: 'Pyetje të shpeshta (faqe)',
    metaTitle: 'Pyetje të shpeshta — Dimo Center',
    metaDescription:
      'Përgjigje të shkurtra për porositë, dërgesat, pagesat, mostrat dhe kthimet në Dimo Center — parfumeri dhe kozmetikë origjinale.',
  },
  {
    slug: 'blog',
    title: 'Hapësira jonë magjike (blog)',
    metaTitle: 'Hapësira jonë magjike — Dimo Center',
    metaDescription:
      'Revista e aromave: udhëzime, zbulime niche, histori dhe sezone. Dimo Center — lexim sensorial dhe ekspertizë.',
  },
  {
    slug: 'stores',
    title: 'Our Boutiques',
    metaTitle: 'Our boutiques — Dimo Center',
    metaDescription:
      'Visit our boutiques for private consultations, exclusive launches and the full library of maisons.',
  },
  {
    slug: 'contact',
    title: 'Contact',
    metaTitle: 'Contact — Dimo Center',
    metaDescription:
      'Write to the concierge, visit the boutique, or reach us on social. We read everything and reply within one working day.',
  },
]

function fmtDate(d: Date) {
  return d.toLocaleString()
}

export default async function AdminPagesPage() {
  await Promise.all(
    STRUCTURED_PAGE_PRESETS.map((preset) =>
      prisma.page.upsert({
        where: { slug: preset.slug },
        update: {},
        create: {
          slug: preset.slug,
          title: preset.title,
          content: '<p></p>',
          structuredContent: defaultStructuredJsonForSlug(preset.slug),
          metaTitle: preset.metaTitle,
          metaDescription: preset.metaDescription,
        },
      }),
    ),
  )

  await prisma.page.updateMany({
    where: { slug: 'about', structuredContent: { equals: Prisma.DbNull } },
    data: { structuredContent: defaultStructuredJsonForSlug('about') },
  })

  await prisma.page.updateMany({
    where: { slug: 'contact', structuredContent: { equals: Prisma.DbNull } },
    data: { structuredContent: defaultStructuredJsonForSlug('contact') },
  })

  const pages = await prisma.page.findMany({
    orderBy: { updatedAt: 'desc' },
    select: {
      id: true,
      title: true,
      slug: true,
      updatedAt: true,
      metaTitle: true,
      metaDescription: true,
    },
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-light">Pages</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage content and SEO for About, Contact, Stores, Shipping, Payment, FAQ, and the blog landing
            page.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/pages/new">New page</Link>
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>SEO</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead className="w-40 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pages.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                  No pages yet.
                </TableCell>
              </TableRow>
            ) : (
              pages.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.title}</TableCell>
                  <TableCell className="font-mono text-xs">/{p.slug}</TableCell>
                  <TableCell className="max-w-[320px] text-xs text-muted-foreground">
                    {p.metaTitle || p.metaDescription ? (
                      <>
                        {p.metaTitle || 'No meta title'}
                        <br />
                        {p.metaDescription || 'No meta description'}
                      </>
                    ) : (
                      'Uses title/content fallback'
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{fmtDate(p.updatedAt)}</TableCell>
                  <TableCell className="space-x-1 text-right">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/admin/pages/${p.id}`}>Edit</Link>
                    </Button>
                    <PageDeleteButton id={p.id} title={p.title} slug={p.slug} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
