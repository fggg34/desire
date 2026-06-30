export type DiscoveryTester = {
  id: string
  name: string
  brandId?: string
  brandName: string
  topNotes: string
  heartNotes: string
  baseNotes: string
  /** Optional card image shown on /discovery-set. */
  image?: string
  bottleNumber: string
  /** Available units for Discovery Set selection. */
  stock: number
}

export const discoveryTesters: DiscoveryTester[] = [
  {
    id: 'oud-imperiale',
    name: 'Oud Imperiale',
    brandName: 'Maison Oud',
    topNotes: 'Saffron, pink pepper',
    heartNotes: 'Oud resin, rose',
    baseNotes: 'Amber, vetiver',
    bottleNumber: '01',
    stock: 12,
  },
  {
    id: 'sel-marin',
    name: 'Sel Marin',
    brandName: 'Maison Marine',
    topNotes: 'Sea breeze, bergamot',
    heartNotes: 'Sea salt, white cedar',
    baseNotes: 'Musk, driftwood',
    bottleNumber: '02',
    stock: 12,
  },
  {
    id: 'rose-nocturne',
    name: 'Rose Nocturne',
    brandName: 'Maison Rose',
    topNotes: 'Pink pepper, violet leaf',
    heartNotes: 'Turkish rose, peony',
    baseNotes: 'Labdanum, patchouli',
    bottleNumber: '03',
    stock: 12,
  },
  {
    id: 'foret-verte',
    name: 'Foret Verte',
    brandName: 'Maison Verte',
    topNotes: 'Green mandarin, basil',
    heartNotes: 'Fern, Siberian fir',
    baseNotes: 'Wet moss, cedarwood',
    bottleNumber: '04',
    stock: 12,
  },
  {
    id: 'ambre-dore',
    name: 'Ambre Dore',
    brandName: 'Maison Ambre',
    topNotes: 'Cinnamon, orange zest',
    heartNotes: 'Benzoin, praline',
    baseNotes: 'Vanilla, tonka bean',
    bottleNumber: '05',
    stock: 12,
  },
  {
    id: 'iris-noir',
    name: 'Iris Noir',
    brandName: 'Maison Iris',
    topNotes: 'Violet leaf, cardamom',
    heartNotes: 'Orris butter, heliotrope',
    baseNotes: 'Birch tar, suede accord',
    bottleNumber: '06',
    stock: 12,
  },
  {
    id: 'nuit-blanche',
    name: 'Nuit Blanche',
    brandName: 'Maison Blanche',
    topNotes: 'Bergamot, lemon rind',
    heartNotes: 'Iris, white tea',
    baseNotes: 'Sandalwood, musk',
    bottleNumber: '07',
    stock: 12,
  },
  {
    id: 'jardin-sauvage',
    name: 'Jardin Sauvage',
    brandName: 'Maison Jardin',
    topNotes: 'Thyme, green apple',
    heartNotes: 'Geranium, clary sage',
    baseNotes: 'Damp earth, oakmoss',
    bottleNumber: '08',
    stock: 12,
  },
]
