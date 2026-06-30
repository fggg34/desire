import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { CmsPageForm, type PageFormInitial } from '@/components/admin/pages/page-form'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ id: string }> }

export default async function EditAdminPage({ params }: Props) {
  const { id } = await params
  const page = await prisma.page.findUnique({ where: { id } })
  if (!page) notFound()

  const initial: PageFormInitial = {
    id: page.id,
    title: page.title,
    slug: page.slug,
    metaTitle: page.metaTitle,
    metaDescription: page.metaDescription,
    content: page.content,
    structuredContent: page.structuredContent,
  }

  return <CmsPageForm page={initial} />
}
