export type HeroSlide = {
  image: string
  /** When set, this video is shown instead of the image (image is still used as poster when provided). */
  videoUrl?: string | null
  /** Below `md`: optional image; if set without mobile video, replaces desktop video on small screens. */
  mobileImage?: string | null
  /** Below `md`: optional video URL. */
  mobileVideoUrl?: string | null
  alt: string
  title: string
  subtitle: string
  href: string
}

export async function getStorefrontHeroSlides(): Promise<HeroSlide[]> {
  try {
    const { prisma } = await import('@/lib/prisma')
    const rows = await prisma.heroSlide.findMany({
      orderBy: { sortOrder: 'asc' },
      select: {
        image: true,
        videoUrl: true,
        mobileImage: true,
        mobileVideoUrl: true,
        alt: true,
        title: true,
        subtitle: true,
        href: true,
      },
    })
    return rows.map((r) => ({
      image: r.image,
      videoUrl: r.videoUrl?.trim() || null,
      mobileImage: r.mobileImage?.trim() || null,
      mobileVideoUrl: r.mobileVideoUrl?.trim() || null,
      alt: r.alt || r.title,
      title: r.title,
      subtitle: r.subtitle,
      href: r.href || '/',
    }))
  } catch {
    // Table missing (migration not run), DB down, or Prisma out of sync — fall back to HeroBanner defaults
    return []
  }
}
