import { prisma } from '@/lib/prisma'
import {
  mergeAboutStructured,
  mergeBlogJournalStructured,
  mergeContactStructured,
  mergeFaqStructured,
  mergePaymentStructured,
  mergeShippingStructured,
  mergeStoresStructured,
  type AboutStructured,
  type BlogJournalStructured,
  type ContactStructured,
  type FaqStructured,
  type PaymentStructured,
  type ShippingStructured,
  type StoresStructured,
} from '@/lib/cms-structured-pages'

export async function getShippingStructuredPage(): Promise<{
  data: ShippingStructured
  metaTitle: string | null
  metaDescription: string | null
}> {
  const row = await prisma.page.findUnique({ where: { slug: 'shipping' } })
  return {
    data: mergeShippingStructured(row?.structuredContent),
    metaTitle: row?.metaTitle ?? null,
    metaDescription: row?.metaDescription ?? null,
  }
}

export async function getPaymentStructuredPage(): Promise<{
  data: PaymentStructured
  metaTitle: string | null
  metaDescription: string | null
}> {
  const row = await prisma.page.findUnique({ where: { slug: 'payment' } })
  return {
    data: mergePaymentStructured(row?.structuredContent),
    metaTitle: row?.metaTitle ?? null,
    metaDescription: row?.metaDescription ?? null,
  }
}

export async function getFaqStructuredPage(): Promise<{
  data: FaqStructured
  metaTitle: string | null
  metaDescription: string | null
}> {
  const row = await prisma.page.findUnique({ where: { slug: 'faq' } })
  return {
    data: mergeFaqStructured(row?.structuredContent),
    metaTitle: row?.metaTitle ?? null,
    metaDescription: row?.metaDescription ?? null,
  }
}

export async function getBlogJournalStructuredPage(): Promise<{
  data: BlogJournalStructured
  metaTitle: string | null
  metaDescription: string | null
}> {
  const row = await prisma.page.findUnique({ where: { slug: 'blog' } })
  return {
    data: mergeBlogJournalStructured(row?.structuredContent),
    metaTitle: row?.metaTitle ?? null,
    metaDescription: row?.metaDescription ?? null,
  }
}

export async function getStoresStructuredPage(): Promise<{
  data: StoresStructured
  metaTitle: string | null
  metaDescription: string | null
}> {
  const row = await prisma.page.findUnique({ where: { slug: 'stores' } })
  return {
    data: mergeStoresStructured(row?.structuredContent),
    metaTitle: row?.metaTitle ?? null,
    metaDescription: row?.metaDescription ?? null,
  }
}

export async function getContactStructuredPage(): Promise<{
  data: ContactStructured
  metaTitle: string | null
  metaDescription: string | null
}> {
  const row = await prisma.page.findUnique({ where: { slug: 'contact' } })
  return {
    data: mergeContactStructured(row?.structuredContent),
    metaTitle: row?.metaTitle ?? null,
    metaDescription: row?.metaDescription ?? null,
  }
}

export async function getAboutStructuredPage(): Promise<{
  data: AboutStructured
  metaTitle: string | null
  metaDescription: string | null
}> {
  const row = await prisma.page.findUnique({ where: { slug: 'about' } })
  return {
    data: mergeAboutStructured(row?.structuredContent),
    metaTitle: row?.metaTitle ?? null,
    metaDescription: row?.metaDescription ?? null,
  }
}
