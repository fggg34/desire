import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'

type SlideInput = {
  image?: unknown
  videoUrl?: unknown
  mobileImage?: unknown
  mobileVideoUrl?: unknown
  alt?: unknown
  title?: unknown
  subtitle?: unknown
  href?: unknown
}

function parseSlide(s: unknown): SlideInput | null {
  if (!s || typeof s !== 'object') return null
  return s as SlideInput
}

export async function GET() {
  const rows = await prisma.heroSlide.findMany({
    orderBy: { sortOrder: 'asc' },
  })
  return NextResponse.json(rows)
}

export async function PUT(req: Request) {
  const body = await req.json().catch(() => null)
  const raw = body?.slides
  if (!Array.isArray(raw)) return jsonError('Expected { slides: [...] }')

  const slides: SlideInput[] = []
  for (const item of raw) {
    const s = parseSlide(item)
    if (!s) return jsonError('Invalid slide')
    slides.push(s)
  }

  for (let i = 0; i < slides.length; i++) {
    const s = slides[i]
    const image = typeof s.image === 'string' ? s.image.trim() : ''
    const videoUrl =
      typeof s.videoUrl === 'string' && s.videoUrl.trim() ? s.videoUrl.trim() : ''
    if (!image && !videoUrl) {
      return jsonError(`Slide ${i + 1}: add an image URL and/or a video URL`)
    }
  }

  const data = slides.map((s, i) => {
    const videoUrlRaw = typeof s.videoUrl === 'string' ? s.videoUrl.trim() : ''
    const mobileVid =
      typeof s.mobileVideoUrl === 'string' && s.mobileVideoUrl.trim()
        ? s.mobileVideoUrl.trim()
        : ''
    const mobileImg =
      typeof s.mobileImage === 'string' && s.mobileImage.trim()
        ? s.mobileImage.trim()
        : ''
    return {
      sortOrder: i,
      image: (typeof s.image === 'string' ? s.image : '').trim(),
      videoUrl: videoUrlRaw || null,
      mobileImage: mobileImg || null,
      mobileVideoUrl: mobileVid || null,
      alt: typeof s.alt === 'string' ? s.alt.trim() : '',
      title: (typeof s.title === 'string' ? s.title : '').trim(),
      subtitle: typeof s.subtitle === 'string' ? s.subtitle.trim() : '',
      href: (() => {
        const h = typeof s.href === 'string' ? s.href.trim() : ''
        return h || '/'
      })(),
    }
  })

  await prisma.$transaction(async (tx) => {
    await tx.heroSlide.deleteMany({})
    if (data.length > 0) {
      await tx.heroSlide.createMany({ data })
    }
  })

  const saved = await prisma.heroSlide.findMany({
    orderBy: { sortOrder: 'asc' },
  })

  revalidatePath('/')
  revalidatePath('/admin/homepage')

  return NextResponse.json({ slides: saved })
}
