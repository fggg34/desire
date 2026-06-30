import type { ReactNode } from 'react'
import Image from 'next/image'
import { MapPin } from 'lucide-react'
import {
  storeLocationCoordsValid,
  type StoreLocationEntry,
  type StoresStructured,
} from '@/lib/cms-structured-pages'

function StoresHeroImage({ src, alt }: { src: string; alt: string }) {
  const t = src.trim()
  if (!t) {
    return (
      <div
        className="aspect-[21/6] min-h-[140px] w-full bg-[#ece8e1]"
        role="img"
        aria-label={alt || 'Stores'}
      />
    )
  }
  const isRemote = t.startsWith('http://') || t.startsWith('https://')
  if (isRemote) {
    return (
      <div className="relative aspect-[21/6] min-h-[140px] w-full overflow-hidden bg-[#ece8e1]">
        {/* eslint-disable-next-line @next/next/no-img-element -- remote CMS URLs */}
        <img src={t} alt={alt} className="h-full w-full object-cover object-center" />
      </div>
    )
  }
  return (
    <div className="relative aspect-[21/6] min-h-[140px] w-full overflow-hidden bg-[#ece8e1]">
      <Image
        src={t}
        alt={alt}
        fill
        className="object-cover object-center"
        sizes="100vw"
        priority
      />
    </div>
  )
}

function StoreLocationSquareImage({ src, alt }: { src: string; alt: string }) {
  const t = src.trim()
  if (!t) {
    return (
      <div
        className="aspect-square w-full max-w-[520px] bg-[#ece8e1] lg:mx-auto"
        role="img"
        aria-label={alt || 'Store'}
      />
    )
  }
  const isRemote = t.startsWith('http://') || t.startsWith('https://')
  if (isRemote) {
    return (
      <div className="relative aspect-square w-full max-w-[520px] overflow-hidden bg-[#ece8e1] lg:mx-auto">
        {/* eslint-disable-next-line @next/next/no-img-element -- remote CMS URLs */}
        <img src={t} alt={alt} className="h-full w-full object-cover object-center" />
      </div>
    )
  }
  return (
    <div className="relative aspect-square w-full max-w-[520px] overflow-hidden bg-[#ece8e1] lg:mx-auto">
      <Image src={t} alt={alt} fill className="object-cover object-center" sizes="(min-width: 1024px) 40vw, 100vw" />
    </div>
  )
}

/** Same outer dimensions as the square image; Google Maps iframe with site-toned frame. */
function StoreLocationMapEmbed({ lat, lng, title }: { lat: number; lng: number; title: string }) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY?.trim()
  const src = apiKey
    ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(apiKey)}&q=${encodeURIComponent(`${lat},${lng}`)}&zoom=16&maptype=roadmap`
    : `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}&z=16&output=embed`

  return (
    <div className="relative aspect-square w-full max-w-[520px] overflow-hidden border border-[#1a1a1a]/12 bg-[#ece8e1] shadow-[inset_0_0_0_1px_rgba(26,26,26,0.05)] lg:mx-auto">
      <iframe
        title={title ? `Map · ${title}` : 'Store location map'}
        src={src}
        className="absolute inset-0 h-full w-full border-0 contrast-[0.98] [filter:saturate(0.92)]"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />
    </div>
  )
}

function StoreLocationBlock({ row, index }: { row: StoreLocationEntry; index: number }) {
  const reversed = index % 2 === 1
  const titleLines = row.nameAndAddress.trim()
  const hoursLines = row.openingHours.trim()
  const phone = row.phone.trim()
  const mapUrl = row.mapUrl.trim()
  const mapLabel = row.mapLinkLabel.trim() || 'See Map'
  const imgAlt = titleLines.split('\n')[0]?.trim() || `Boutique ${index + 1}`

  const lat = row.latitude
  const lng = row.longitude

  let imageCol: ReactNode
  if (lat != null && lng != null && storeLocationCoordsValid(lat, lng)) {
    imageCol = <StoreLocationMapEmbed lat={lat} lng={lng} title={imgAlt} />
  } else {
    imageCol = <StoreLocationSquareImage src={row.imageUrl} alt={imgAlt} />
  }

  const textCol = (
    <div className="flex flex-col justify-center space-y-5 text-left">
      {titleLines ? (
        <p className="whitespace-normal text-[24px] font-bold leading-snug text-[#1a1a1a] md:whitespace-pre-wrap md:leading-relaxed">
          {titleLines}
        </p>
      ) : null}
      {hoursLines ? (
        <p className="whitespace-normal text-[18px] font-normal leading-relaxed text-[#6b6b6b] md:whitespace-pre-wrap">
          {hoursLines}
        </p>
      ) : null}
      {phone ? <p className="text-[18px] font-normal text-[#1a1a1a]">{phone}</p> : null}
      {mapUrl ? (
        <a
          href={mapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-fit items-center gap-2 text-[18px] font-normal text-[#1a1a1a] underline underline-offset-[3px] decoration-[#1a1a1a]/60 hover:decoration-[#1a1a1a]"
        >
          <MapPin className="h-[1.1em] w-[1.1em] shrink-0" aria-hidden />
          {mapLabel}
        </a>
      ) : null}
    </div>
  )

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-x-16 lg:gap-y-0 lg:items-center">
      <div className={reversed ? 'lg:order-2' : 'lg:order-1'}>{textCol}</div>
      <div className={reversed ? 'lg:order-1' : 'lg:order-2'}>{imageCol}</div>
    </div>
  )
}

export function StoresPageView({ data }: { data: StoresStructured }) {
  const heading = data.introHeading.trim() || 'OUR SHOPS'
  const imageAlt = heading

  return (
    <article className="bg-white text-[#1a1a1a]">
      <header className="w-full">
        <StoresHeroImage src={data.heroImageUrl} alt={imageAlt} />
      </header>

      <section className="border-t border-[#1a1a1a]/8 bg-white" aria-labelledby="stores-intro-heading">
        <div className="mx-auto max-w-6xl px-6 py-14 md:px-12 md:py-20 lg:py-24">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-x-14 lg:gap-y-0 lg:items-start">
            <div className="lg:col-span-4">
              <h1
                id="stores-intro-heading"
                className="text-sm font-bold uppercase leading-snug tracking-[0.18em] text-[#1a1a1a] sm:text-base md:text-[17px] md:tracking-[0.2em] lg:text-[20px] lg:tracking-[0.18em]"
              >
                {heading}
              </h1>
            </div>
            <div className="lg:col-span-8">
              <p className="text-base font-normal leading-relaxed text-[#1a1a1a] md:text-lg md:leading-[1.75] lg:text-xl lg:leading-[1.75] xl:text-[22px] xl:leading-[1.72] whitespace-pre-wrap">
                {data.introBody}
              </p>
            </div>
          </div>
        </div>
      </section>

      {data.locations.length > 0 ? (
        <section className="border-t border-[#1a1a1a]/8 bg-white" aria-label="Boutique locations">
          <div className="mx-auto max-w-6xl px-6 py-14 md:px-12 md:py-20 lg:py-24">
            <div className="flex flex-col divide-y divide-[#1a1a1a]/10">
              {data.locations.map((row, index) => (
                <div key={index} className="py-12 first:pt-0 last:pb-0 md:py-16">
                  <StoreLocationBlock row={row} index={index} />
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </article>
  )
}
