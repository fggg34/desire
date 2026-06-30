import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { ComingSoonPage } from '@/components/coming-soon/coming-soon-page'
import { getAdminUserIdFromCookie } from '@/lib/admin-cookie-session'

export const metadata: Metadata = {
  title: 'Desire | Coming Soon',
  description:
    'Something irresistible is coming soon. A new destination for passion, intimacy, and pleasure.',
  openGraph: {
    title: 'Desire | Coming Soon',
    description:
      'Something irresistible is coming soon. A new destination for passion, intimacy, and pleasure.',
    url: 'https://desire.al',
    type: 'website',
    images: [{ url: 'https://desire.al/og-image.png' }],
  },
  twitter: {
    card: 'summary_large_image',
  },
}

type Props = {
  searchParams: Promise<{ status?: string }>
}

export default async function HomePage({ searchParams }: Props) {
  const adminId = await getAdminUserIdFromCookie()
  if (adminId) {
    redirect('/admin')
  }

  const { status } = await searchParams
  return <ComingSoonPage subscribed={status === 'success'} />
}
