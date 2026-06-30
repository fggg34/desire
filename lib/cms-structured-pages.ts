import type { Prisma } from '@prisma/client'

/** Storefront templates managed as JSON in `Page.structuredContent`. */
export const STRUCTURED_PAGE_SLUGS = ['shipping', 'payment', 'faq', 'stores', 'blog', 'contact', 'about'] as const
export type StructuredPageSlug = (typeof STRUCTURED_PAGE_SLUGS)[number]

export const RESERVED_CMS_PAGE_SLUGS = [...STRUCTURED_PAGE_SLUGS] as const

export function isStructuredPageSlug(s: string): s is StructuredPageSlug {
  return (STRUCTURED_PAGE_SLUGS as readonly string[]).includes(s)
}

export function isReservedCmsPageSlug(s: string): boolean {
  return (RESERVED_CMS_PAGE_SLUGS as readonly string[]).includes(s)
}

function pickStr(v: unknown, fallback: string): string {
  return typeof v === 'string' ? v : fallback
}

export type ShippingStructured = {
  heroEyebrow: string
  heroTitle: string
  heroLead: string
  speedTitle: string
  speedBody: string
  safetyTitle: string
  safetyBody: string
  pricingTitle: string
  pricingLine1: string
  pricingLine2: string
  returnsTitle: string
  returnsBody: string
  stepsSectionTitle: string
  step1Title: string
  step1Body: string
  step2Title: string
  step2Body: string
  step3Title: string
  step3Body: string
}

export const DEFAULT_SHIPPING_STRUCTURED: ShippingStructured = {
  heroEyebrow: 'Garanci pa shqetësim',
  heroTitle: 'Dërgesat dhe kthimet',
  heroLead:
    'Logjistika e thjeshtë, e përkthyer në qetësi për ju: dërgojmë me kujdes, informojmë qartë dhe mbështesim kur diçka nuk shkon siç duhet.',
  speedTitle: 'Shpejtësia',
  speedBody:
    'Në Tiranë, shërbimi ynë premium me derë-në-derë synon dërgesën brenda 24 orëve — një ritëm që respekton natyrën e parfumit si zgjedhje e menjëhershme dhe personale. Për pjesën tjetër të Shqipërisë, porositë mbërrijnë zakonisht brenda 72 orëve, me gjurmim dhe komunikim të rregullt që ju mbajnë të informuar deri në momentin kur paketa arrin në duart tuaja.',
  safetyTitle: 'Siguria në paketim',
  safetyBody:
    'Shishe luksoze kërkojnë mbrojtje luksoze. Çdo porosi paketohet me kujdes për të amortizuar goditjet, fiksim të sigurt të kapakëve dhe shtresa që reduktojnë rrezikun e thyerjes gjatë transportit. Synimi ynë është që produkti të mbërrijë në gjendjen e njëjtë elegante si në raftin e dyqanit.',
  pricingTitle: 'Tarifat e dërgesës',
  pricingLine1: 'Falas për porosi mbi 9.500 Lek (vlera e mallrave).',
  pricingLine2: 'Nën këtë prag: 200 Lek për dërgesë në Tiranë; 300 Lek për dërgesë në të gjithë vendin.',
  returnsTitle: 'Kthimet',
  returnsBody:
    'Pranojmë kthime kur produkti është i dëmtuar, i gabuar (porosi e keqe) ose nuk përputhet me përshkrimin. Para se të dërgoni paketën, ju lutemi na kontaktoni me telefon ose email që të përshpejtojmë zgjidhjen dhe të konfirmojmë hapat e ardhshëm.',
  stepsSectionTitle: 'Si funksionon kthimi — 3 hapa',
  step1Title: 'Na kontaktoni',
  step1Body:
    'Shkruani ose telefononi me numrin e porosisë dhe një foto të shkurtër, nëse ndihmon (p.sh. dëmtim ose mospërputhje). Ekipi ynë përgjigjet me profesionalizëm.',
  step2Title: 'Konfirmimi',
  step2Body:
    'Pas verifikimit të shpejtë, ju dërgojmë udhëzime të qarta: si të paketoni dhe ku të dërgoni kthimin, që procesi të jetë i parashikueshëm.',
  step3Title: 'Dërgimi i kthimit',
  step3Body:
    'Ridërgoni produktin sipas udhëzimeve. Pas marrjes, përpunojmë zëvendësimin, rregullimin ose rimbursimin sipas rastit — gjithmonë me komunikim të drejtpërdrejtë me ju.',
}

export function mergeShippingStructured(raw: unknown): ShippingStructured {
  const d = DEFAULT_SHIPPING_STRUCTURED
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  return {
    heroEyebrow: pickStr(o.heroEyebrow, d.heroEyebrow),
    heroTitle: pickStr(o.heroTitle, d.heroTitle),
    heroLead: pickStr(o.heroLead, d.heroLead),
    speedTitle: pickStr(o.speedTitle, d.speedTitle),
    speedBody: pickStr(o.speedBody, d.speedBody),
    safetyTitle: pickStr(o.safetyTitle, d.safetyTitle),
    safetyBody: pickStr(o.safetyBody, d.safetyBody),
    pricingTitle: pickStr(o.pricingTitle, d.pricingTitle),
    pricingLine1: pickStr(o.pricingLine1, d.pricingLine1),
    pricingLine2: pickStr(o.pricingLine2, d.pricingLine2),
    returnsTitle: pickStr(o.returnsTitle, d.returnsTitle),
    returnsBody: pickStr(o.returnsBody, d.returnsBody),
    stepsSectionTitle: pickStr(o.stepsSectionTitle, d.stepsSectionTitle),
    step1Title: pickStr(o.step1Title, d.step1Title),
    step1Body: pickStr(o.step1Body, d.step1Body),
    step2Title: pickStr(o.step2Title, d.step2Title),
    step2Body: pickStr(o.step2Body, d.step2Body),
    step3Title: pickStr(o.step3Title, d.step3Title),
    step3Body: pickStr(o.step3Body, d.step3Body),
  }
}

export type PaymentStructured = {
  heroEyebrow: string
  heroTitle: string
  heroLead: string
  codTitle: string
  codBody: string
  futureTitle: string
  futureBody: string
  securityLead: string
  securityBody: string
}

export const DEFAULT_PAYMENT_STRUCTURED: PaymentStructured = {
  heroEyebrow: 'Transparencë & besim',
  heroTitle: 'Blerje të sigurta, në ritmin tuaj',
  heroLead:
    'Titulli ynë është thjeshtësia me standarde të larta: ju dini saktësisht si paguani, dhe ne mbajmë të njëjtin nivel kujdesi për çdo transaksion.',
  codTitle: 'Pagesë në dorëzim',
  codBody:
    'Sot, pagesa kryhet në momentin kur produkti është në duart tuaja. Ju vlerësoni paketën, pastaj paguani kurrierin — një model i qartë që ul pasigurinë dhe forcon besimin: nuk paguani për diçka që nuk e keni parë ende. Është zgjedhja jonë aktuale për një përvojë të drejtpërdrejtë, njerëzore dhe të kontrolluar.',
  futureTitle: 'Pagesat e ardhshme',
  futureBody:
    'Po punojmë me kujdes për integrimin e kartave të kreditit dhe debitit dhe të zgjidhjeve të tjera digitale, që të shtojmë fleksibilitet pa kompromis në siguri. Do t’ju njoftojmë kur të jenë gati — një hap përpara për të njëjtën përvojë boutique, edhe online.',
  securityLead: 'Distinktivi i sigurisë:',
  securityBody:
    'çdo transaksion dhe të dhënë personale trajtohen me privatësi të plotë dhe kujdes maksimal — nga porosia deri te komunikimi me ekipin tonë.',
}

export function mergePaymentStructured(raw: unknown): PaymentStructured {
  const d = DEFAULT_PAYMENT_STRUCTURED
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  return {
    heroEyebrow: pickStr(o.heroEyebrow, d.heroEyebrow),
    heroTitle: pickStr(o.heroTitle, d.heroTitle),
    heroLead: pickStr(o.heroLead, d.heroLead),
    codTitle: pickStr(o.codTitle, d.codTitle),
    codBody: pickStr(o.codBody, d.codBody),
    futureTitle: pickStr(o.futureTitle, d.futureTitle),
    futureBody: pickStr(o.futureBody, d.futureBody),
    securityLead: pickStr(o.securityLead, d.securityLead),
    securityBody: pickStr(o.securityBody, d.securityBody),
  }
}

export type FaqItem = { q: string; a: string }

export type FaqTopicGroup = {
  /** Anchor id for sidebar links (slug); must be unique */
  id: string
  label: string
  items: FaqItem[]
}

export type FaqSocialLink = {
  label: string
  href: string
}

export type FaqStructured = {
  /** Large serif title in the left column (e.g. FAQ's) */
  sidebarTitle: string
  /** Label above topic pills (e.g. Topics) */
  topicsHeading: string
  /** Legacy hero fields kept for merge/back-compat; storefront uses sidebar layout */
  heroEyebrow: string
  heroTitle: string
  heroLead: string
  groups: FaqTopicGroup[]
  openingHoursTitle: string
  openingHoursLines: string[]
  getInTouchTitle: string
  phone: string
  email: string
  followUsTitle: string
  socialLinks: FaqSocialLink[]
  footerTitle: string
  footerLead: string
  /** Single CTA link label under the footer strip (e.g. Contact us) */
  footerContactLabel: string
}

export const DEFAULT_FAQ_ITEMS: FaqItem[] = [
  {
    q: 'A janë të gjitha produktet origjinale?',
    a: 'Po. Dimo Center punon vetëm me brende të autorizuara dhe kanale zyrtare distribucioni. Çdo artikull që shihni në faqe përputhet me standardet e dyqanit tonë fizik.',
  },
  {
    q: 'Si funksionon pagesa për porositë online?',
    a: 'Aktualisht pranojmë pagesë në dorëzim: paguani kur merrni paketën në dorë, pasi ta keni kontrolluar. Kjo ju jep qetësi të plotë para se të kryhet transaksioni.',
  },
  {
    q: 'Sa shpejt mbërrin porosia ime?',
    a: 'Synojmë dërgesë brenda 24 orëve në Tiranë dhe brenda 72 orëve në të gjithë Shqipërinë. Kohët mund të ndryshojnë pak në periudha të ngarkuara; në çdo rast ju mbajmë të informuar.',
  },
  {
    q: 'Kur është transporti falas?',
    a: 'Dërgesa është falas për porosi mbi 9.500 Lek (vlera e mallrave). Nën këtë prag aplikohen tarifat standarde: 200 Lek në Tiranë dhe 300 Lek në pjesën tjetër të vendit.',
  },
  {
    q: 'A marr mostra falas me porosinë?',
    a: 'Si pjesë e ofertës sonë, porositë online përfshijnë tre mostra të përzgjedhura që ju ndihmojnë të zbuloni aroma të reja. Për përjashtime të rralla (stoku), ekipi ju njofton.',
  },
  {
    q: 'Si veproj nëse produkti është i dëmtuar ose nuk përputhet me përshkrimin?',
    a: 'Ju lutemi na kontaktoni menjëherë me telefon ose email, bashkë me numrin e porosisë dhe, nëse është e mundur, një foto. Pas konfirmimit, ju udhëzojmë për hapin e ardhshëm — zëvendësim ose rregullim sipas rastit.',
  },
  {
    q: 'A mund të ndryshoj ose të anuloj porosinë pasi ta kem vendosur?',
    a: 'Nëse porosia nuk është ende përpunuar për dërgesë, shpesh mund ta ndryshojmë ose ta anulojmë. Shkruani në kontakt sa më shpejt me numrin e porosisë; nëse paketa është nisur, zbatohen rregullat e kthimit për rastet e përshtatshme.',
  },
  {
    q: 'Si krijoj llogari dhe çfarë përfitoj?',
    a: 'Nga faqja «Regjistrohu» mund të hapni një llogari për të ruajtur adresën, të ndjekni porositë dhe të përshpejtoni blerjet e ardhshme. Të dhënat tuaja trajtohen me kujdes dhe privatësi.',
  },
  {
    q: 'A ofroni këshillim për zgjedhjen e parfumit?',
    a: 'Po. Ekipi ynë në dyqan dhe përmes kanaleve të kontaktit mund t’ju ndihmë me nota, përdorim dhe sezon. Mos hezitoni të na shkruani — këshillimi është pjesë e ADN-së së Dimo Center.',
  },
  {
    q: 'Ku mund të lexoj më hollësisht për dërgesa, pagesa dhe kthime?',
    a: 'Më poshtë gjeni lidhje të drejtpërdrejta te faqet «Dërgesat dhe kthimet» dhe «Mënyrat e pagesës», me të njëjtat politika të strukturuara për referencë të shpejtë.',
  },
]

export const DEFAULT_FAQ_STRUCTURED: FaqStructured = {
  sidebarTitle: 'Faq',
  topicsHeading: 'Temat',
  heroEyebrow: 'Qartësi në çdo hap',
  heroTitle: 'Pyetje të shpeshta',
  heroLead:
    'Përmbledhje e përgjigjeve më të kërkuara për blerjet online, dërgesat dhe shërbimin tonë. Nëse diçka mungon, jemi këtu për ju.',
  groups: [{ id: 'te-pergjithshme', label: 'Të përgjithshme', items: DEFAULT_FAQ_ITEMS }],
  openingHoursTitle: 'Orari',
  openingHoursLines: ['Hënë — Premte 9:00–21:00', 'Shtunë 10:00–19:00'],
  getInTouchTitle: 'Na kontaktoni',
  phone: '+355 69 000 0000',
  email: 'info@dimocenter.al',
  followUsTitle: 'Na ndiqni',
  socialLinks: [
    { label: 'Instagram', href: 'https://www.instagram.com/' },
    { label: 'Facebook', href: 'https://www.facebook.com/' },
    { label: 'TikTok', href: 'https://www.tiktok.com/' },
    { label: 'YouTube', href: 'https://www.youtube.com/' },
  ],
  footerTitle: 'Nuk e gjeni përgjigjen që po kërkoni?',
  footerLead:
    'Ju ftojmë të kontaktoni ekipin tonë të kujdesit ndaj klientit për më shumë ndihmë.',
  footerContactLabel: 'Na kontaktoni',
}

function parseFaqItemsFromLegacy(raw: unknown[]): FaqItem[] {
  return raw
    .map((it) => ({
      q: pickStr((it as Record<string, unknown>)?.q, ''),
      a: pickStr((it as Record<string, unknown>)?.a, ''),
    }))
    .filter((x) => x.q.trim() && x.a.trim())
}

function dedupeFaqGroupIds(groups: FaqTopicGroup[]): FaqTopicGroup[] {
  const seen = new Set<string>()
  return groups.map((g, i) => {
    let id = g.id.trim()
    if (!id) id = `topic-${i}`
    if (seen.has(id)) id = `${id}-${i}`
    seen.add(id)
    return { ...g, id }
  })
}

export function mergeFaqStructured(raw: unknown): FaqStructured {
  const d = DEFAULT_FAQ_STRUCTURED
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}

  let groups: FaqTopicGroup[] = d.groups
  let groupsFromParse = false

  if (Array.isArray(o.groups)) {
    const parsed: FaqTopicGroup[] = []
    o.groups.forEach((g, index) => {
      if (!g || typeof g !== 'object') return
      const rec = g as Record<string, unknown>
      const label = pickStr(rec.label, '').trim()
      let id = pickStr(rec.id, '').trim()
      const itemsRaw = Array.isArray(rec.items) ? rec.items : []
      const items = parseFaqItemsFromLegacy(itemsRaw as unknown[])
      if (!label) return
      if (!id) id = `topic-${index}`
      parsed.push({ id, label, items })
    })
    if (parsed.length > 0) {
      groups = dedupeFaqGroupIds(parsed)
      groupsFromParse = true
    }
  }

  const legacyItems = Array.isArray(o.items) ? parseFaqItemsFromLegacy(o.items as unknown[]) : []
  if (!groupsFromParse && legacyItems.length > 0) {
    groups = dedupeFaqGroupIds([{ id: 'te-pergjithshme', label: 'Të përgjithshme', items: legacyItems }])
  }

  let openingHoursLines = d.openingHoursLines
  if (Array.isArray(o.openingHoursLines)) {
    const parsed = (o.openingHoursLines as unknown[])
      .map((line) => pickStr(line, '').trim())
      .filter(Boolean)
    if (parsed.length > 0) openingHoursLines = parsed
  }

  let socialLinks = d.socialLinks
  if (Array.isArray(o.socialLinks)) {
    const parsed: FaqSocialLink[] = []
    for (const link of o.socialLinks) {
      if (!link || typeof link !== 'object') continue
      const r = link as Record<string, unknown>
      const label = pickStr(r.label, '').trim()
      const href = pickStr(r.href, '').trim()
      if (!href) continue
      parsed.push({ label: label || href, href })
    }
    if (parsed.length > 0) socialLinks = parsed
  }

  const sidebarTitleFallback =
    pickStr(o.sidebarTitle, '').trim() ||
    pickStr(o.heroTitle, '').trim() ||
    d.sidebarTitle

  return {
    sidebarTitle: sidebarTitleFallback,
    topicsHeading: pickStr(o.topicsHeading, d.topicsHeading),
    heroEyebrow: pickStr(o.heroEyebrow, d.heroEyebrow),
    heroTitle: pickStr(o.heroTitle, d.heroTitle),
    heroLead: pickStr(o.heroLead, d.heroLead),
    groups,
    openingHoursTitle: pickStr(o.openingHoursTitle, d.openingHoursTitle),
    openingHoursLines,
    getInTouchTitle: pickStr(o.getInTouchTitle, d.getInTouchTitle),
    phone: pickStr(o.phone, d.phone),
    email: pickStr(o.email, d.email),
    followUsTitle: pickStr(o.followUsTitle, d.followUsTitle),
    socialLinks,
    footerTitle: pickStr(o.footerTitle, d.footerTitle),
    footerLead: pickStr(o.footerLead, d.footerLead),
    footerContactLabel: pickStr(o.footerContactLabel, d.footerContactLabel),
  }
}

export type ContactQuickLink = { href: string; label: string }

/** Storefront `/contact` — sidebar + form intro (form UI stays code-driven). */
export type ContactStructured = {
  sidebarTitle: string
  quickLinksHeading: string
  quickLinks: ContactQuickLink[]
  openingHoursTitle: string
  openingHoursLines: string[]
  getInTouchTitle: string
  phone: string
  email: string
  followUsTitle: string
  socialLinks: FaqSocialLink[]
  formEyebrow: string
  formTitle: string
  formLead: string
}

export const DEFAULT_CONTACT_STRUCTURED: ContactStructured = {
  sidebarTitle: 'Contact',
  quickLinksHeading: 'Quick links',
  quickLinks: [
    { href: '/faq', label: 'FAQ' },
    { href: '/shipping', label: 'Shipping' },
    { href: '/payment', label: 'Payment' },
  ],
  openingHoursTitle: DEFAULT_FAQ_STRUCTURED.openingHoursTitle,
  openingHoursLines: [...DEFAULT_FAQ_STRUCTURED.openingHoursLines],
  getInTouchTitle: DEFAULT_FAQ_STRUCTURED.getInTouchTitle,
  phone: DEFAULT_FAQ_STRUCTURED.phone,
  email: DEFAULT_FAQ_STRUCTURED.email,
  followUsTitle: DEFAULT_FAQ_STRUCTURED.followUsTitle,
  socialLinks: DEFAULT_FAQ_STRUCTURED.socialLinks.map((l) => ({ ...l })),
  formEyebrow: 'Send a message',
  formTitle: 'Tell us a little about what you\u2019re looking for.',
  formLead:
    'The more we know — a note you loved, an occasion, a budget — the better we can guide you. Nothing you share is used outside of this conversation.',
}

export function mergeContactStructured(raw: unknown): ContactStructured {
  const d = DEFAULT_CONTACT_STRUCTURED
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}

  let quickLinks = d.quickLinks
  if (Array.isArray(o.quickLinks)) {
    const parsed: ContactQuickLink[] = []
    for (const it of o.quickLinks) {
      if (!it || typeof it !== 'object') continue
      const r = it as Record<string, unknown>
      const href = pickStr(r.href, '').trim()
      const label = pickStr(r.label, '').trim()
      if (!href) continue
      parsed.push({ href, label: label || href })
    }
    if (parsed.length > 0) quickLinks = parsed
  }

  let openingHoursLines = d.openingHoursLines
  if (Array.isArray(o.openingHoursLines)) {
    const parsed = (o.openingHoursLines as unknown[])
      .map((line) => pickStr(line, '').trim())
      .filter(Boolean)
    if (parsed.length > 0) openingHoursLines = parsed
  }

  let socialLinks = d.socialLinks
  if (Array.isArray(o.socialLinks)) {
    const parsed: FaqSocialLink[] = []
    for (const link of o.socialLinks) {
      if (!link || typeof link !== 'object') continue
      const r = link as Record<string, unknown>
      const label = pickStr(r.label, '').trim()
      const href = pickStr(r.href, '').trim()
      if (!href) continue
      parsed.push({ label: label || href, href })
    }
    if (parsed.length > 0) socialLinks = parsed
  }

  return {
    sidebarTitle: pickStr(o.sidebarTitle, d.sidebarTitle),
    quickLinksHeading: pickStr(o.quickLinksHeading, d.quickLinksHeading),
    quickLinks,
    openingHoursTitle: pickStr(o.openingHoursTitle, d.openingHoursTitle),
    openingHoursLines,
    getInTouchTitle: pickStr(o.getInTouchTitle, d.getInTouchTitle),
    phone: pickStr(o.phone, d.phone),
    email: pickStr(o.email, d.email),
    followUsTitle: pickStr(o.followUsTitle, d.followUsTitle),
    socialLinks,
    formEyebrow: pickStr(o.formEyebrow, d.formEyebrow),
    formTitle: pickStr(o.formTitle, d.formTitle),
    formLead: pickStr(o.formLead, d.formLead),
  }
}

/** Split band on `/about` — image + copy (+ optional CTA). Desktop column order via `imageColumn`. */
export type AboutSplitSection = {
  /** Stable id for `aria-labelledby` (e.g. about-vision-heading) */
  headingId: string
  heading: string
  body: string
  /** `/uploads/...`, `/api/uploads/...`, or site-relative path */
  imageSrc: string
  imageAlt: string
  ctaLabel: string
  ctaHref: string
  /** `first` = image left on desktop; `second` = image right on desktop (mobile keeps image first). */
  imageColumn: 'first' | 'second'
}

/** Storefront `/about` — hero, alternating splits, métiers band (slider still from categories), then more splits. */
export type AboutStructured = {
  heroAriaLabel: string
  heroImageSrc: string
  heroImageAlt: string
  heroEyebrow: string
  heroTitle: string
  heroLead: string
  /** Intro above the Instagram reels band (middle section). */
  metiersHeading: string
  metiersLead: string
  /**
   * Split blocks in order: first two render above the métiers slider, the rest below.
   * Default layout matches the original four story bands.
   */
  splits: AboutSplitSection[]
}

export const EMPTY_ABOUT_SPLIT_SECTION: AboutSplitSection = {
  headingId: 'about-band-heading',
  heading: '',
  body: '',
  imageSrc: '',
  imageAlt: '',
  ctaLabel: '',
  ctaHref: '#',
  imageColumn: 'first',
}

export const DEFAULT_ABOUT_SPLITS: AboutSplitSection[] = [
  {
    headingId: 'about-vision-heading',
    heading: 'The vision: beauty for nearly two hundred years',
    body:
      'The House of Guerlain has been driven since its beginnings by a resolutely contemporary spirit and has built itself with an absolute obsession: to be at the cutting edge and avant-garde and to show the way to Beauty. Its nearly two centuries of history are proof of this.',
    imageSrc: '/uploads/HeroBanner_HP_1920x1080_2_e7fce72a-da72-4488-af8c-b9bef8c8fe01.webp',
    imageAlt: 'Dimo Center — vizioni ynë',
    ctaLabel: 'Discover the history',
    ctaHref: '#',
    imageColumn: 'first',
  },
  {
    headingId: 'about-creators-heading',
    heading: 'Creations & creators since 1828',
    body:
      'The House of Guerlain is above all a House of creation and creators. Since 1828, five generations have succeeded one another and produced timeless beauty creations.',
    imageSrc: '/uploads/HeroBanner_HP_1920x1080_2_e7fce72a-da72-4488-af8c-b9bef8c8fe01.webp',
    imageAlt: 'Dimo Center — creators',
    ctaLabel: 'Discover the creators',
    ctaHref: '#',
    imageColumn: 'second',
  },
  {
    headingId: 'about-transmission-heading',
    heading: 'Transmission & excellence',
    body:
      'From one generation to the next, savoir-faire is passed on with precision and passion. Each creation reflects a commitment to excellence, crafted to endure beyond trends.',
    imageSrc: '/uploads/HeroBanner_HP_1920x1080_2_e7fce72a-da72-4488-af8c-b9bef8c8fe01.webp',
    imageAlt: 'Dimo Center — transmission',
    ctaLabel: 'Discover the savoir-faire',
    ctaHref: '#',
    imageColumn: 'first',
  },
  {
    headingId: 'about-craft-heading',
    heading: 'Craft & innovation',
    body:
      'Heritage techniques meet modern innovation to shape every formula, texture and scent. This duality of craft and progress defines the spirit of the House.',
    imageSrc: '/uploads/HeroBanner_HP_1920x1080_2_e7fce72a-da72-4488-af8c-b9bef8c8fe01.webp',
    imageAlt: 'Dimo Center — craft',
    ctaLabel: 'Discover the craft',
    ctaHref: '#',
    imageColumn: 'second',
  },
]

export const DEFAULT_ABOUT_STRUCTURED: AboutStructured = {
  heroAriaLabel: 'Rreth nesh — hyrje',
  heroImageSrc: '/api/uploads/section-1.png',
  heroImageAlt: '',
  heroEyebrow: 'LA MAISON GUERLAIN',
  heroTitle: 'Guerlain Paris, since 1828',
  heroLead:
    'Hapësira ku tradita dhe arti i parfumit takohen — një përshkrim i shkurtër do të plotësohet këtu me zërin tuaj, në të njëjtin frymëzim vizual dhe emocional si kjo hyrje.',
  metiersHeading: 'Follow us on Instagram',
  metiersLead:
    'Discover the latest from Dimo Center — beauty tips, new arrivals, and behind-the-scenes moments from our team.',
  splits: DEFAULT_ABOUT_SPLITS.map((s) => ({ ...s })),
}

const MAX_ABOUT_SPLITS = 12

function mergeAboutSplit(raw: unknown, fallback: AboutSplitSection): AboutSplitSection {
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const col = pickStr(o.imageColumn, fallback.imageColumn)
  return {
    headingId: pickStr(o.headingId, fallback.headingId),
    heading: pickStr(o.heading, fallback.heading),
    body: pickStr(o.body, fallback.body),
    imageSrc: pickStr(o.imageSrc, fallback.imageSrc),
    imageAlt: pickStr(o.imageAlt, fallback.imageAlt),
    ctaLabel: pickStr(o.ctaLabel, fallback.ctaLabel),
    ctaHref: pickStr(o.ctaHref, fallback.ctaHref),
    imageColumn: col === 'second' ? 'second' : 'first',
  }
}

export function mergeAboutStructured(raw: unknown): AboutStructured {
  const d = DEFAULT_ABOUT_STRUCTURED
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}

  let splits: AboutSplitSection[] = [...d.splits]
  if (Array.isArray(o.splits)) {
    const rawSplits = o.splits.slice(0, MAX_ABOUT_SPLITS)
    splits = rawSplits.map((item, i) =>
      mergeAboutSplit(item, d.splits[i] ?? EMPTY_ABOUT_SPLIT_SECTION),
    )
    if (rawSplits.length < d.splits.length) {
      for (let i = rawSplits.length; i < d.splits.length; i++) {
        splits.push({ ...d.splits[i]! })
      }
    }
  }

  return {
    heroAriaLabel: pickStr(o.heroAriaLabel, d.heroAriaLabel),
    heroImageSrc: pickStr(o.heroImageSrc, d.heroImageSrc),
    heroImageAlt: pickStr(o.heroImageAlt, d.heroImageAlt),
    heroEyebrow: pickStr(o.heroEyebrow, d.heroEyebrow),
    heroTitle: pickStr(o.heroTitle, d.heroTitle),
    heroLead: pickStr(o.heroLead, d.heroLead),
    metiersHeading: pickStr(o.metiersHeading, d.metiersHeading),
    metiersLead: pickStr(o.metiersLead, d.metiersLead),
    splits,
  }
}

function pickStoreCoordinate(v: unknown): number | null {
  if (v == null || v === '') return null
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string') {
    const t = v.trim()
    if (!t) return null
    const n = Number(t)
    return Number.isFinite(n) ? n : null
  }
  return null
}

/** Both coordinates set and within geographic bounds → show embedded map on `/stores`. */
export function storeLocationCoordsValid(lat: unknown, lng: unknown): boolean {
  const la = typeof lat === 'number' ? lat : null
  const lo = typeof lng === 'number' ? lng : null
  if (la == null || lo == null || !Number.isFinite(la) || !Number.isFinite(lo)) return false
  return la >= -90 && la <= 90 && lo >= -180 && lo <= 180
}

/** One boutique row in the stores repeater (text + square image or embedded map; layout alternates per row). */
export type StoreLocationEntry = {
  /** Square image — used when lat/long are not both set: `/uploads/...` or `https://...` */
  imageUrl: string
  /** Decimal degrees — when both are valid, storefront shows a map instead of the square image */
  latitude: number | null
  longitude: number | null
  /** Store name & address — shown bold; line breaks preserved */
  nameAndAddress: string
  /** Opening hours — slightly muted styling; line breaks preserved */
  openingHours: string
  phone: string
  /** Destination URL for the map link */
  mapUrl: string
  /** Link label next to the map icon (e.g. See Map) */
  mapLinkLabel: string
}

/** Stores page — built section-by-section; first block is full-width image + two-column intro. */
export type StoresStructured = {
  /** Hero image: site path (`/uploads/...`, `/images/...`) or `https://...` */
  heroImageUrl: string
  /** Left column heading (e.g. OUR SHOPS) */
  introHeading: string
  /** Right column body */
  introBody: string
  /** Boutique rows (odd = text left / image right; even = reversed). */
  locations: StoreLocationEntry[]
}

export const DEFAULT_STORES_STRUCTURED: StoresStructured = {
  heroImageUrl: '',
  introHeading: 'OUR SHOPS',
  introBody:
    'Each boutique reflects the personality of its neighbourhood — intimate yet inviting, designed as a private salon where clients may take time to explore our perfumes at leisure.',
  locations: [],
}

function mergeStoreLocationEntry(raw: unknown, fallback: StoreLocationEntry): StoreLocationEntry {
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const latPick = pickStoreCoordinate(o.latitude ?? o.lat)
  const lngPick = pickStoreCoordinate(o.longitude ?? o.lng)
  return {
    imageUrl: pickStr(o.imageUrl, fallback.imageUrl),
    latitude: latPick ?? null,
    longitude: lngPick ?? null,
    nameAndAddress: pickStr(o.nameAndAddress, fallback.nameAndAddress),
    openingHours: pickStr(o.openingHours, fallback.openingHours),
    phone: pickStr(o.phone, fallback.phone),
    mapUrl: pickStr(o.mapUrl, fallback.mapUrl),
    mapLinkLabel: pickStr(o.mapLinkLabel, fallback.mapLinkLabel),
  }
}

const EMPTY_LOCATION: StoreLocationEntry = {
  imageUrl: '',
  latitude: null,
  longitude: null,
  nameAndAddress: '',
  openingHours: '',
  phone: '',
  mapUrl: '',
  mapLinkLabel: 'See Map',
}

export function mergeStoresStructured(raw: unknown): StoresStructured {
  const d = DEFAULT_STORES_STRUCTURED
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}

  let locations: StoreLocationEntry[] = d.locations
  if (Array.isArray(o.locations)) {
    locations = o.locations.map((it) => mergeStoreLocationEntry(it, EMPTY_LOCATION))
  }

  return {
    heroImageUrl: pickStr(o.heroImageUrl, d.heroImageUrl),
    introHeading: pickStr(o.introHeading, d.introHeading),
    introBody: pickStr(o.introBody, d.introBody),
    locations,
  }
}

export type BlogCategory = { id: string; label: string }
export type BlogTeaser = { category: string; title: string; summary: string }

export type BlogJournalStructured = {
  heroMagazineLabel: string
  heroTitle: string
  heroIntro: string
  categories: BlogCategory[]
  editorialEyebrow: string
  editorialTitle: string
  editorialLead: string
  teasers: BlogTeaser[]
  teaserFootnote: string
  archiveTitle: string
  archiveLead: string
  archiveAllFilterLabel: string
  emptyArchiveMessage: string
  readArticleCta: string
  placeholderCoverLabel: string
  excerptFallback: string
  newsletterEyebrow: string
  newsletterTitle: string
  newsletterLead: string
  newsletterPlaceholder: string
  newsletterButton: string
}

export const DEFAULT_BLOG_JOURNAL_STRUCTURED: BlogJournalStructured = {
  heroMagazineLabel: 'Revista e aromave',
  heroTitle: 'Hapësira jonë magjike',
  heroIntro:
    'Era nuk është thjesht një notë që vjen dhe ikon — është një udhëtim që ndërton kujtesë, humor dhe prani. Në këtë hapësirë, e trajtojmë atë si art: me durim, nuancë dhe kuriozitet që frymëzon.',
  categories: [
    { id: 'nuanca', label: 'Udhërrëfyesi i Nuancave' },
    { id: 'niche', label: 'Zbulime Niche' },
    { id: 'kronika', label: 'Kronikat e Teksturës' },
    { id: 'sezon', label: 'Ritmi i Sezoneve' },
  ],
  editorialEyebrow: 'Nga redaksia',
  editorialTitle: 'Lexime që zgjojnë shqisat',
  editorialLead:
    'Përzgjedhje editoriale — udhëzime, histori dhe ritme sezonale për raftin dhe jetën tuaj të parfumit.',
  teasers: [
    {
      category: 'Udhërrëfyesi i Nuancave',
      title: 'Si të zgjidhni aromën tuaj të nënshkrimit pa u humbur në mijëra shishe',
      summary:
        'Një udhëtim i qetë përmes lëkurës, klimës dhe kujtesës — si të lexoni trupin tuaj si një skenë ku aroma duhet të rrëfejë veten, jo të mbulojë.',
    },
    {
      category: 'Kronikat e Teksturës',
      title: 'Nga vanilja te kafja: si lindi universi «gourmand» i parfumit',
      summary:
        'Nga eksperimentet e hershme te ikonat moderne: një vështrim i thellë mbi aromat që të fusin në kuzhinë, ëndërr dhe nostalgji.',
    },
    {
      category: 'Ritmi i Sezoneve',
      title: 'Kur dielli zbutet: kalimi eleganter nga verë në vjeshtë në raftin tuaj të parfumit',
      summary:
        'Si të ulni gradualisht freskinë dhe të hapni hapësirë për dru, balsamë dhe pellgë të ngrohta — pa braktisur identitetin tuaj.',
    },
  ],
  teaserFootnote: 'Së shpejti në revistë',
  archiveTitle: 'Nga arkiva jonë',
  archiveLead: 'Artikuj të publikuar — klikoni për leximin e plotë.',
  archiveAllFilterLabel: 'Të gjitha',
  emptyArchiveMessage: 'Artikujt e rinj do të shfaqen këtu sapo të publikohen.',
  readArticleCta: 'Hap artikullin',
  placeholderCoverLabel: 'Hapësira jonë magjike',
  excerptFallback: 'Vazhdoni leximin në revistën tonë.',
  newsletterEyebrow: 'Rrjeti ynë i lexuesve',
  newsletterTitle: 'Një ftesë, jo një njoftim',
  newsletterLead:
    'Bashkohuni me një komunitet të vogël që merr fillimisht histori aromash, përzgjedhje të kuruar dhe momente të rezervuara nga Dimo Center — pa zhurmë, me respekt për kutinë tuaj.',
  newsletterPlaceholder: 'Adresa juaj e email-it',
  newsletterButton: 'Hyr në listë',
}

export function mergeBlogJournalStructured(raw: unknown): BlogJournalStructured {
  const d = DEFAULT_BLOG_JOURNAL_STRUCTURED
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}

  let categories = d.categories
  if (Array.isArray(o.categories)) {
    const parsed = o.categories
      .map((it) => ({
        id: pickStr((it as Record<string, unknown>)?.id, ''),
        label: pickStr((it as Record<string, unknown>)?.label, ''),
      }))
      .filter((x) => x.id.trim() && x.label.trim())
    if (parsed.length === 4) categories = parsed
  }

  let teasers = d.teasers
  if (Array.isArray(o.teasers)) {
    const parsed = o.teasers
      .map((it) => ({
        category: pickStr((it as Record<string, unknown>)?.category, ''),
        title: pickStr((it as Record<string, unknown>)?.title, ''),
        summary: pickStr((it as Record<string, unknown>)?.summary, ''),
      }))
      .filter((x) => x.title.trim())
    if (parsed.length === 3) teasers = parsed
  }

  return {
    heroMagazineLabel: pickStr(o.heroMagazineLabel, d.heroMagazineLabel),
    heroTitle: pickStr(o.heroTitle, d.heroTitle),
    heroIntro: pickStr(o.heroIntro, d.heroIntro),
    categories,
    editorialEyebrow: pickStr(o.editorialEyebrow, d.editorialEyebrow),
    editorialTitle: pickStr(o.editorialTitle, d.editorialTitle),
    editorialLead: pickStr(o.editorialLead, d.editorialLead),
    teasers,
    teaserFootnote: pickStr(o.teaserFootnote, d.teaserFootnote),
    archiveTitle: pickStr(o.archiveTitle, d.archiveTitle),
    archiveLead: pickStr(o.archiveLead, d.archiveLead),
    archiveAllFilterLabel: pickStr(o.archiveAllFilterLabel, d.archiveAllFilterLabel),
    emptyArchiveMessage: pickStr(o.emptyArchiveMessage, d.emptyArchiveMessage),
    readArticleCta: pickStr(o.readArticleCta, d.readArticleCta),
    placeholderCoverLabel: pickStr(o.placeholderCoverLabel, d.placeholderCoverLabel),
    excerptFallback: pickStr(o.excerptFallback, d.excerptFallback),
    newsletterEyebrow: pickStr(o.newsletterEyebrow, d.newsletterEyebrow),
    newsletterTitle: pickStr(o.newsletterTitle, d.newsletterTitle),
    newsletterLead: pickStr(o.newsletterLead, d.newsletterLead),
    newsletterPlaceholder: pickStr(o.newsletterPlaceholder, d.newsletterPlaceholder),
    newsletterButton: pickStr(o.newsletterButton, d.newsletterButton),
  }
}

export function mergeStructuredForSlug(
  slug: string,
  raw: Prisma.JsonValue | null | undefined,
):
  | ShippingStructured
  | PaymentStructured
  | FaqStructured
  | StoresStructured
  | BlogJournalStructured
  | ContactStructured
  | AboutStructured
  | null {
  if (!isStructuredPageSlug(slug)) return null
  if (slug === 'shipping') return mergeShippingStructured(raw)
  if (slug === 'payment') return mergePaymentStructured(raw)
  if (slug === 'faq') return mergeFaqStructured(raw)
  if (slug === 'stores') return mergeStoresStructured(raw)
  if (slug === 'contact') return mergeContactStructured(raw)
  if (slug === 'about') return mergeAboutStructured(raw)
  return mergeBlogJournalStructured(raw)
}

export function defaultStructuredJsonForSlug(slug: StructuredPageSlug): Prisma.InputJsonValue {
  if (slug === 'shipping') return DEFAULT_SHIPPING_STRUCTURED as unknown as Prisma.InputJsonValue
  if (slug === 'payment') return DEFAULT_PAYMENT_STRUCTURED as unknown as Prisma.InputJsonValue
  if (slug === 'faq') return DEFAULT_FAQ_STRUCTURED as unknown as Prisma.InputJsonValue
  if (slug === 'stores') return DEFAULT_STORES_STRUCTURED as unknown as Prisma.InputJsonValue
  if (slug === 'contact') return DEFAULT_CONTACT_STRUCTURED as unknown as Prisma.InputJsonValue
  if (slug === 'about') return DEFAULT_ABOUT_STRUCTURED as unknown as Prisma.InputJsonValue
  return DEFAULT_BLOG_JOURNAL_STRUCTURED as unknown as Prisma.InputJsonValue
}
