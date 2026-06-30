import { getSiteFooterConfig } from '@/lib/footer-config'
import { FooterConfigForm } from '@/components/admin/footer/footer-form'

export const dynamic = 'force-dynamic'

export default async function AdminFooterPage() {
  const initial = await getSiteFooterConfig()

  return (
    <div className="max-w-5xl space-y-2">
      <h1 className="font-serif text-2xl font-semibold">Footer</h1>
      <p className="text-sm text-muted-foreground">
        Edit newsletter copy, footer columns, and the bottom social/agency block. The storefront
        uses the values below for the active language (EN/SQ) where applicable.
      </p>
      <FooterConfigForm initial={initial} />
    </div>
  )
}
