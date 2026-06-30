'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Separator } from '@/components/ui/separator'
import { ArrowLeft, Upload, X, Plus, Trash2 } from 'lucide-react'
import type { Product, Variation, Category, ProductAttribute } from '@/lib/admin/types'
import { useUnsavedChanges, UNSAVED_CHANGES_MESSAGE } from '@/hooks/use-unsaved-changes'
import { formatPrice } from '@/lib/admin/types'
import { slugify } from '@/lib/slug'
import { variationIsSellable } from '@/lib/pricing'
import {
  DEFAULT_GIFT_CARD_PDP,
  parseGiftCardPdp,
  type GiftCardPdpContent,
} from '@/lib/gift-card-pdp'

const ProductDescriptionEditor = dynamic(
  () =>
    import('./product-description-editor').then((mod) => mod.ProductDescriptionEditor),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[420px] items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
        Loading editor…
      </div>
    ),
  }
)

type BrandOption = { id: string; name: string }

/** Single attribute key for gift-card denominations (label shown on storefront). */
const GIFT_AMOUNT_KEY = 'Gift value'

function normalizeGiftVariations(vars: Variation[]): Variation[] {
  return vars.map((v) => {
    const direct = v.attributes[GIFT_AMOUNT_KEY]?.trim()
    const fallback = Object.entries(v.attributes)
      .filter(([k]) => k !== GIFT_AMOUNT_KEY)
      .map(([, val]) => String(val).trim())
      .filter(Boolean)
      .join(' · ')
    return {
      ...v,
      attributes: { [GIFT_AMOUNT_KEY]: direct || fallback || '' },
      stock: v.stock > 0 ? v.stock : 999_999,
    }
  })
}

interface ProductFormProps {
  product?: Product
  categories: Category[]
  brands: BrandOption[]
  attributes: ProductAttribute[]
}

export function ProductForm({ product, categories, brands, attributes }: ProductFormProps) {
  const router = useRouter()
  const isEditing = !!product

  /** New products start with no brand; editing uses product.brandId or name match only (never default to a random brand). */
  const initialBrandId = product
    ? product.brandId || brands.find((b) => b.name === product.brand)?.id || ''
    : ''

  // Form state
  const [name, setName] = useState(product?.name || '')
  const [slug, setSlug] = useState(product?.slug || '')
  const [description, setDescription] = useState(product?.description || '')
  const [shortDescription, setShortDescription] = useState(product?.shortDescription || '')
  const [sku, setSku] = useState(product?.sku ?? '')
  const [productType, setProductType] = useState<'simple' | 'variable'>(product?.type || 'simple')
  const [categoryIds, setCategoryIds] = useState<string[]>(product?.categoryIds ?? [])
  const [brandId, setBrandId] = useState(initialBrandId)
  const [howToUse, setHowToUse] = useState(product?.howToUse || '')
  const [topNotes, setTopNotes] = useState(product?.topNotes || '')
  const [middleNotes, setMiddleNotes] = useState(product?.middleNotes || '')
  const [baseNotes, setBaseNotes] = useState(product?.baseNotes || '')
  const [showIngredients, setShowIngredients] = useState(product?.showIngredients ?? false)
  const [ingredients, setIngredients] = useState(product?.ingredients || '')
  const [tagsStr, setTagsStr] = useState((product?.tags ?? []).join(', '))
  const [isNew, setIsNew] = useState(product?.isNew ?? false)
  const [isBestseller, setIsBestseller] = useState(product?.isBestseller ?? false)
  const [isGiftCard, setIsGiftCard] = useState(product?.isGiftCard ?? false)
  const [gcPdp, setGcPdp] = useState<GiftCardPdpContent>(() =>
    product?.isGiftCard ? parseGiftCardPdp(product.giftCardPdp) : { ...DEFAULT_GIFT_CARD_PDP }
  )
  const [status, setStatus] = useState<'draft' | 'published'>(product?.status ?? 'draft')
  const [price, setPrice] = useState(product?.price?.toString() || '')
  const [salePrice, setSalePrice] = useState(product?.salePrice?.toString() || '')
  const [simpleStockStatus, setSimpleStockStatus] = useState<'in-stock' | 'out-of-stock'>(() => {
    if (!product || product.type !== 'simple') return 'in-stock'
    return product.stock > 0 ? 'in-stock' : 'out-of-stock'
  })
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string[]>>(
    product?.attributes || {}
  )
  /** Free-text buffer per attribute name when adding values (esp. orphan keys). */
  const [attrValueDraft, setAttrValueDraft] = useState<Record<string, string>>({})
  const [variations, setVariations] = useState<Variation[]>(() =>
    product?.isGiftCard && product.variations?.length
      ? normalizeGiftVariations(product.variations)
      : product?.variations || []
  )
  const [mainImage, setMainImage] = useState(product?.image || '')
  const [galleryImages, setGalleryImages] = useState<string[]>(product?.gallery || [])
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadingGallery, setUploadingGallery] = useState(false)

  const productKey = product?.id ?? 'new'
  const snapshot = useMemo(() => {
    const sortAttrs = (attrs: Record<string, string[]>) => {
      const out: Record<string, string[]> = {}
      for (const k of Object.keys(attrs).sort()) {
        out[k] = [...(attrs[k] ?? [])].sort()
      }
      return out
    }
    const vars = [...variations].sort((a, b) => a.id.localeCompare(b.id))
    return JSON.stringify({
      name,
      slug,
      description,
      shortDescription,
      sku,
      productType,
      categoryIds: [...categoryIds].sort(),
      brandId,
      howToUse,
      topNotes,
      middleNotes,
      baseNotes,
      showIngredients,
      ingredients,
      tagsStr,
      isNew,
      isBestseller,
      isGiftCard,
      ...(isGiftCard ? { gcPdp } : {}),
      price,
      salePrice,
      selectedAttributes: sortAttrs(selectedAttributes),
      variations: vars,
      mainImage,
      galleryImages: [...galleryImages].sort(),
      status,
      simpleStockStatus,
    })
  }, [
    name,
    slug,
    description,
    shortDescription,
    sku,
    productType,
    categoryIds,
    brandId,
    howToUse,
    topNotes,
    middleNotes,
    baseNotes,
    showIngredients,
    ingredients,
    tagsStr,
    isNew,
    isBestseller,
    isGiftCard,
    gcPdp,
    price,
    salePrice,
    selectedAttributes,
    variations,
    mainImage,
    galleryImages,
    status,
    simpleStockStatus,
  ])

  const baselineRef = useRef<{ key: string; snap: string }>({ key: '', snap: '' })
  if (baselineRef.current.key !== productKey) {
    baselineRef.current = { key: productKey, snap: snapshot }
  }
  const isDirty = snapshot !== baselineRef.current.snap
  useUnsavedChanges(isDirty)

  useEffect(() => {
    if (product?.isGiftCard) {
      setGcPdp(parseGiftCardPdp(product.giftCardPdp))
    }
  }, [product?.id, product?.isGiftCard])

  useEffect(() => {
    if (product?.isGiftCard) {
      setProductType('variable')
    }
  }, [product?.id, product?.isGiftCard])

  useEffect(() => {
    if (!product || product.type !== 'simple') {
      setSimpleStockStatus('in-stock')
      return
    }
    setSimpleStockStatus(product.stock > 0 ? 'in-stock' : 'out-of-stock')
  }, [product?.id, product?.stock, product?.type])

  useEffect(() => {
    if (isGiftCard || productType !== 'simple') return
    const p = parseFloat(price) || 0
    const sp = salePrice.trim() ? parseFloat(salePrice) : NaN
    const sale = Number.isFinite(sp) ? sp : null
    if (!variationIsSellable(p, sale)) {
      setSimpleStockStatus('out-of-stock')
    }
  }, [price, salePrice, productType, isGiftCard])

  const requestLeave = () => {
    if (isDirty && !window.confirm(UNSAVED_CHANGES_MESSAGE)) return
    router.back()
  }

  const categoriesSorted = useMemo(
    () =>
      [...categories].sort((a, b) =>
        (a.pathLabel ?? a.name).localeCompare(b.pathLabel ?? b.name, undefined, {
          sensitivity: 'base',
        })
      ),
    [categories]
  )

  const toggleCategory = (id: string) => {
    setCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const uploadImage = async (file: File, onSuccess: (url: string) => void, mode: 'main' | 'gallery') => {
    if (mode === 'main') setUploadingImage(true)
    else setUploadingGallery(true)
    const formData = new FormData()
    formData.append('file', file)
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      body: formData,
    })
    if (mode === 'main') setUploadingImage(false)
    else setUploadingGallery(false)
    if (!res.ok) return
    const data = (await res.json()) as { url?: string }
    if (data.url) onSuccess(data.url)
  }

  const removeGalleryImage = (url: string) => {
    setGalleryImages((prev) => prev.filter((img) => img !== url))
  }

  const handleAddAttribute = (attrName: string) => {
    if (!selectedAttributes[attrName]) {
      setSelectedAttributes((prev) => ({ ...prev, [attrName]: [] }))
    }
  }

  const handleAddAttributeValue = (attrName: string, value: string) => {
    const v = value.trim()
    if (!v) return
    setSelectedAttributes((prev) => {
      const cur = prev[attrName] || []
      if (cur.includes(v)) return prev
      return { ...prev, [attrName]: [...cur, v] }
    })
  }

  const handleRemoveAttributeValue = (attrName: string, value: string) => {
    setSelectedAttributes((prev) => ({
      ...prev,
      [attrName]: prev[attrName]?.filter((v) => v !== value) || [],
    }))
  }

  const handleRemoveAttribute = (attrName: string) => {
    setSelectedAttributes((prev) => {
      const next = { ...prev }
      delete next[attrName]
      return next
    })
  }

  const generateVariations = () => {
    const attrNames = Object.keys(selectedAttributes)
    if (attrNames.length === 0) return

    const combinations: Record<string, string>[] = []

    const generate = (index: number, current: Record<string, string>) => {
      if (index === attrNames.length) {
        combinations.push({ ...current })
        return
      }
      const attrName = attrNames[index]
      const values = selectedAttributes[attrName]
      for (const value of values) {
        generate(index + 1, { ...current, [attrName]: value })
      }
    }

    generate(0, {})

    const newVariations: Variation[] = combinations.map((attrs, i) => ({
      id: `var-new-${i}`,
      attributes: attrs,
      sku: sku.trim()
        ? `${sku}-${Object.values(attrs).join('-')}`.toUpperCase()
        : null,
      price: parseFloat(price) || 0,
      stock: 1,
    }))

    setVariations(newVariations)
  }

  const updateVariation = (id: string, field: keyof Variation, value: string | number) => {
    setVariations((prev) =>
      prev.map((v) => (v.id === id ? { ...v, [field]: value } : v))
    )
  }

  const removeVariation = (id: string) => {
    setVariations((prev) => prev.filter((v) => v.id !== id))
  }

  const addGiftAmountRow = () => {
    setVariations((prev) => [
      ...prev,
      {
        id: `gc-${crypto.randomUUID()}`,
        attributes: { [GIFT_AMOUNT_KEY]: '' },
        sku: null,
        price: 0,
        stock: 999_999,
      },
    ])
  }

  const updateGiftAmountLabel = (id: string, label: string) => {
    setVariations((prev) =>
      prev.map((v) =>
        v.id === id
          ? { ...v, attributes: { [GIFT_AMOUNT_KEY]: label } }
          : v
      )
    )
  }

  const handleShowIngredientsToggle = (checked: boolean) => {
    setShowIngredients(checked)
    if (checked) {
      setTopNotes('')
      setMiddleNotes('')
      setBaseNotes('')
    } else {
      setIngredients('')
    }
  }

  const handleGiftCardToggle = (checked: boolean) => {
    setIsGiftCard(checked)
    if (checked) {
      setShowIngredients(false)
      setIngredients('')
      setTopNotes('')
      setMiddleNotes('')
      setBaseNotes('')
      setGcPdp(parseGiftCardPdp(product?.giftCardPdp))
      setProductType('variable')
      setSelectedAttributes({})
      setVariations((prev) =>
        prev.length > 0
          ? normalizeGiftVariations(prev)
          : [
              {
                id: `gc-${crypto.randomUUID()}`,
                attributes: { [GIFT_AMOUNT_KEY]: '' },
                sku: null,
                price: 10_000,
                stock: 999_999,
              },
            ]
      )
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    let payload: Record<string, unknown>

    if (isGiftCard) {
      const giftVariations = variations
        .map((v) => {
          const label = String(v.attributes[GIFT_AMOUNT_KEY] ?? '').trim()
          return {
            ...v,
            attributes: { [GIFT_AMOUNT_KEY]: label },
            sku: null as string | null,
            price: Math.max(0, Number(v.price) || 0),
            stock: 999_999,
          }
        })
        .filter((v) => v.attributes[GIFT_AMOUNT_KEY].length > 0 && v.price > 0)

      if (giftVariations.length === 0) {
        alert('Add at least one denomination: enter a label (e.g. 10 000 Lek) and price.')
        return
      }

      const minPrice = Math.min(...giftVariations.map((v) => v.price))

      payload = {
        name,
        slug: slug.trim() ? slugify(slug) : slugify(name),
        description,
        shortDescription: '',
        sku: null,
        type: 'variable',
        categoryIds,
        brandId: brandId || null,
        price: minPrice,
        salePrice: null,
        manageStock: true,
        stock: 0,
        backorders: 'disallow' as const,
        productAttrs: {},
        variations: giftVariations.map((v) => ({
          ...v,
          sku: null,
          stock: 999_999,
        })),
        image: mainImage || '/images/product-1.jpg',
        gallery: galleryImages,
        howToUse: null,
        topNotes: null,
        middleNotes: null,
        baseNotes: null,
        showIngredients: false,
        ingredients: null,
        tags: [],
        isNew: false,
        isBestseller: false,
        isGiftCard: true,
        giftCardPdp: gcPdp,
        status,
      }
    } else {
      payload = {
        name,
        slug: slug.trim() ? slugify(slug) : slugify(name),
        description,
        shortDescription,
        sku: sku.trim() || null,
        type: productType,
        categoryIds,
        brandId: brandId || null,
        price: parseFloat(price),
        salePrice: salePrice ? parseFloat(salePrice) : null,
        manageStock: true,
        stock:
          productType === 'simple' ? (simpleStockStatus === 'in-stock' ? 1 : 0) : 0,
        backorders: 'disallow' as const,
        productAttrs: selectedAttributes,
        variations:
          productType === 'variable'
            ? variations.map((v) => ({
                ...v,
                sku: v.sku && String(v.sku).trim() ? String(v.sku).trim() : null,
                stock: Math.max(0, Math.floor(Number(v.stock) || 0)),
              }))
            : [],
        image: mainImage || '/images/product-1.jpg',
        gallery: galleryImages,
        howToUse,
        showIngredients,
        ingredients:
          showIngredients && ingredients.trim() ? ingredients.trim() : null,
        topNotes: showIngredients ? '' : topNotes,
        middleNotes: showIngredients ? '' : middleNotes,
        baseNotes: showIngredients ? '' : baseNotes,
        tags: tagsStr.split(',').map((t) => t.trim()).filter(Boolean),
        isNew,
        isBestseller,
        isGiftCard: false,
        status,
      }
    }
    const url = isEditing ? `/api/admin/products/${product!.id}` : '/api/admin/products'
    const method = isEditing ? 'PATCH' : 'POST'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string }
      alert(err.error || 'Could not save product')
      return
    }
    router.push('/admin/products')
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="min-h-0">
      <div className="mb-6 flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          onClick={requestLeave}
          className="gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={requestLeave}>
            Cancel
          </Button>
          <Button type="submit">{isEditing ? 'Update Product' : 'Create Product'}</Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main content */}
        <div className="space-y-6 lg:col-span-2">
          <Tabs
            key={isGiftCard ? 'gift-mode' : 'full-product'}
            defaultValue={isGiftCard ? 'gc-details' : 'general'}
            className="w-full"
          >
            <TabsList className="w-full justify-start">
              {isGiftCard ? (
                <>
                  <TabsTrigger value="gc-details">Details</TabsTrigger>
                  <TabsTrigger value="gc-amounts">Amounts</TabsTrigger>
                </>
              ) : (
                <>
                  <TabsTrigger value="general">General</TabsTrigger>
                  <TabsTrigger value="pricing">Pricing</TabsTrigger>
                  {productType === 'variable' && (
                    <TabsTrigger value="variations">Variations</TabsTrigger>
                  )}
                </>
              )}
            </TabsList>

            {isGiftCard ? (
              <>
                <TabsContent value="gc-details" className="space-y-4">
                  <Card className="border-amber-200/60 bg-amber-50/30 dark:bg-amber-950/10">
                    <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4 space-y-0 pb-2">
                      <div>
                        <CardTitle className="text-base">Digital gift card</CardTitle>
                        <CardDescription>
                          Title and description only. Use the sidebar for main image and gallery. Set
                          prices on the Amounts tab.
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Switch
                          id="gc-exit"
                          checked={isGiftCard}
                          onCheckedChange={handleGiftCardToggle}
                        />
                        <Label htmlFor="gc-exit">Gift card mode</Label>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="gc-name">Title</Label>
                        <Input
                          id="gc-name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g. Dimo Center Gift Card"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="gc-desc">Description</Label>
                        <ProductDescriptionEditor
                          id="gc-desc"
                          value={description}
                          onChange={setDescription}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="gc-slug">URL slug (optional)</Label>
                        <Input
                          id="gc-slug"
                          value={slug}
                          onChange={(e) => setSlug(e.target.value)}
                          placeholder="auto from title"
                        />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Storefront — gift card sections</CardTitle>
                      <CardDescription>
                        Copy for the hero band, quote column, and three ritual steps under the product
                        gallery. Empty fields fall back to the template defaults.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="gc-pdp-eyebrow">Hero eyebrow (small caps line)</Label>
                          <Input
                            id="gc-pdp-eyebrow"
                            value={gcPdp.heroEyebrow}
                            onChange={(e) => setGcPdp((p) => ({ ...p, heroEyebrow: e.target.value }))}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="gc-pdp-ritual-h">Ritual section title</Label>
                          <Input
                            id="gc-pdp-ritual-h"
                            value={gcPdp.ritualTitle}
                            onChange={(e) => setGcPdp((p) => ({ ...p, ritualTitle: e.target.value }))}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="gc-pdp-hero-title">Hero headline</Label>
                        <Input
                          id="gc-pdp-hero-title"
                          value={gcPdp.heroTitle}
                          onChange={(e) => setGcPdp((p) => ({ ...p, heroTitle: e.target.value }))}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="gc-pdp-hero-body">Hero supporting text</Label>
                        <Textarea
                          id="gc-pdp-hero-body"
                          rows={3}
                          value={gcPdp.heroBody}
                          onChange={(e) => setGcPdp((p) => ({ ...p, heroBody: e.target.value }))}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="gc-pdp-quote">Quote</Label>
                        <Textarea
                          id="gc-pdp-quote"
                          rows={2}
                          value={gcPdp.quote}
                          onChange={(e) => setGcPdp((p) => ({ ...p, quote: e.target.value }))}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="gc-pdp-quote-by">Quote attribution</Label>
                        <Input
                          id="gc-pdp-quote-by"
                          value={gcPdp.quoteAttribution}
                          onChange={(e) => setGcPdp((p) => ({ ...p, quoteAttribution: e.target.value }))}
                        />
                      </div>
                      <Separator />
                      <p className="text-xs font-medium text-muted-foreground">Ritual steps (1–3)</p>
                      <div className="space-y-4">
                        {gcPdp.ritualSteps.map((row, i) => (
                          <div
                            key={i}
                            className="space-y-3 rounded-lg border bg-muted/30 p-4 md:grid md:grid-cols-[4.5rem_1fr_minmax(0,1.2fr)] md:items-start md:gap-3 md:space-y-0"
                          >
                            <div className="space-y-2">
                              <Label className="text-xs">Step label</Label>
                              <Input
                                value={row.step}
                                onChange={(e) =>
                                  setGcPdp((p) => ({
                                    ...p,
                                    ritualSteps: p.ritualSteps.map((s, j) =>
                                      j === i ? { ...s, step: e.target.value } : s
                                    ),
                                  }))
                                }
                                placeholder="I"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label className="text-xs">Step title</Label>
                              <Input
                                value={row.title}
                                onChange={(e) =>
                                  setGcPdp((p) => ({
                                    ...p,
                                    ritualSteps: p.ritualSteps.map((s, j) =>
                                      j === i ? { ...s, title: e.target.value } : s
                                    ),
                                  }))
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <Label className="text-xs">Step description</Label>
                              <Textarea
                                rows={2}
                                value={row.body}
                                onChange={(e) =>
                                  setGcPdp((p) => ({
                                    ...p,
                                    ritualSteps: p.ritualSteps.map((s, j) =>
                                      j === i ? { ...s, body: e.target.value } : s
                                    ),
                                  }))
                                }
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="gc-amounts" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Denominations</CardTitle>
                      <CardDescription>
                        Add one row per value (e.g. label <span className="font-medium">10 000 Lek</span>{' '}
                        with price <span className="font-medium">10000</span>). Customers pick an
                        amount on the product page.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {variations.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          No amounts yet. Click &quot;Add amount&quot; below.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {variations.map((v) => (
                            <div
                              key={v.id}
                              className="flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-end"
                            >
                              <div className="min-w-0 flex-1 space-y-2">
                                <Label className="text-xs">Label (shown to customers)</Label>
                                <Input
                                  value={v.attributes[GIFT_AMOUNT_KEY] ?? ''}
                                  onChange={(e) => updateGiftAmountLabel(v.id, e.target.value)}
                                  placeholder="e.g. 10 000 Lek"
                                />
                              </div>
                              <div className="w-full space-y-2 sm:w-40">
                                <Label className="text-xs">Price (Lek)</Label>
                                <Input
                                  type="number"
                                  step="1"
                                  min="0"
                                  value={v.price === 0 ? 0 : v.price || ''}
                                  onChange={(e) =>
                                    updateVariation(
                                      v.id,
                                      'price',
                                      parseFloat(e.target.value) || 0
                                    )
                                  }
                                />
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="shrink-0 text-destructive"
                                onClick={() => removeVariation(v.id)}
                                aria-label="Remove amount"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                      <Button type="button" variant="outline" className="gap-2" onClick={addGiftAmountRow}>
                        <Plus className="h-4 w-4" />
                        Add amount
                      </Button>
                    </CardContent>
                  </Card>
                </TabsContent>
              </>
            ) : (
              <>
            {/* General Tab */}
            <TabsContent value="general" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Product Name</Label>
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter product name"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="shortDesc">Short Description</Label>
                    <Textarea
                      id="shortDesc"
                      value={shortDescription}
                      onChange={(e) => setShortDescription(e.target.value)}
                      placeholder="Brief product description"
                      rows={2}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Full Description (HTML)</Label>
                    <ProductDescriptionEditor
                      id="description"
                      value={description}
                      onChange={setDescription}
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2 sm:col-span-2">
                      <Label>Categories</Label>
                      <p className="text-xs text-muted-foreground">
                        Select one or more; labels show parent › child when nested.
                      </p>
                      <div className="max-h-52 space-y-2 overflow-y-auto rounded-md border p-3">
                        {categoriesSorted.length === 0 ? (
                          <p className="text-sm text-muted-foreground">No categories yet.</p>
                        ) : (
                          categoriesSorted.map((cat) => {
                            const label = cat.pathLabel ?? cat.name
                            return (
                              <label
                                key={cat.id}
                                className="flex cursor-pointer items-start gap-3 rounded-sm py-1.5 text-sm leading-snug hover:bg-muted/50"
                              >
                                <Checkbox
                                  checked={categoryIds.includes(cat.id)}
                                  onCheckedChange={() => toggleCategory(cat.id)}
                                  className="mt-0.5"
                                />
                                <span>{label}</span>
                              </label>
                            )
                          })
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="brand">Brand</Label>
                      <Select value={brandId || '__none__'} onValueChange={(v) => setBrandId(v === '__none__' ? '' : v)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select brand" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__none__">No brand</SelectItem>
                          {brands.map((b) => (
                            <SelectItem key={b.id} value={b.id}>
                              {b.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="slug">URL slug (optional)</Label>
                    <Input
                      id="slug"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="auto from name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sku">SKU (optional)</Label>
                    <Input
                      id="sku"
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                      placeholder="Leave empty if not used"
                    />
                  </div>
                  <div className="space-y-4 rounded-md border border-border/80 bg-muted/20 p-4">
                    <div className="flex items-center gap-2">
                      <Switch
                        id="showIngredients"
                        checked={showIngredients}
                        onCheckedChange={handleShowIngredientsToggle}
                      />
                      <Label htmlFor="showIngredients" className="font-medium">
                        Show ingredients (instead of fragrance notes)
                      </Label>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Only one block appears on the product page: either the fragrance pyramid or
                      ingredients — not both.
                    </p>
                    {showIngredients ? (
                      <div className="space-y-2">
                        <Label htmlFor="ingredients">Ingredients (storefront)</Label>
                        <Textarea
                          id="ingredients"
                          value={ingredients}
                          onChange={(e) => setIngredients(e.target.value)}
                          placeholder="e.g. Aqua, Glycerin, Niacinamide — comma or line separated"
                          rows={4}
                        />
                      </div>
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-1">
                        <div className="space-y-2">
                          <Label htmlFor="topNotes">Top notes (storefront)</Label>
                          <Textarea
                            id="topNotes"
                            value={topNotes}
                            onChange={(e) => setTopNotes(e.target.value)}
                            placeholder="e.g. Bergamot, pink pepper, cardamom"
                            rows={2}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="middleNotes">Middle notes (storefront)</Label>
                          <Textarea
                            id="middleNotes"
                            value={middleNotes}
                            onChange={(e) => setMiddleNotes(e.target.value)}
                            placeholder="e.g. Rose, iris, jasmine"
                            rows={2}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="baseNotes">Base notes (storefront)</Label>
                          <Textarea
                            id="baseNotes"
                            value={baseNotes}
                            onChange={(e) => setBaseNotes(e.target.value)}
                            placeholder="e.g. Sandalwood, vanilla, musk"
                            rows={2}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="howToUse">How to use (storefront)</Label>
                    <Textarea
                      id="howToUse"
                      value={howToUse}
                      onChange={(e) => setHowToUse(e.target.value)}
                      rows={2}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tags">Tags (comma-separated)</Label>
                    <Input
                      id="tags"
                      value={tagsStr}
                      onChange={(e) => setTagsStr(e.target.value)}
                      placeholder="woody, oud, fresh"
                    />
                  </div>
                  <div className="flex flex-wrap gap-6">
                    <div className="flex items-center gap-2">
                      <Switch id="isNew" checked={isNew} onCheckedChange={setIsNew} />
                      <Label htmlFor="isNew">New arrival</Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch id="isBestseller" checked={isBestseller} onCheckedChange={setIsBestseller} />
                      <Label htmlFor="isBestseller">Bestseller</Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch id="isGiftCard" checked={isGiftCard} onCheckedChange={handleGiftCardToggle} />
                      <Label htmlFor="isGiftCard">Gift card (digital)</Label>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Attributes */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Product Attributes</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {Object.keys(selectedAttributes).some(
                    (name) => !attributes.some((a) => a.name === name)
                  ) && (
                    <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[13px] text-amber-950 dark:text-amber-100">
                      Some attributes on this product are not in the catalogue (they may have
                      been deleted from{' '}
                      <span className="font-medium">Attributes</span> while product data still
                      references them). Filters still read from product JSON. Run{' '}
                      <code className="rounded bg-background/80 px-1 py-0.5 text-xs">
                        npm run db:sync-attributes
                      </code>{' '}
                      on the server to recreate missing attributes and terms from all products, or
                      remove the block below and save to drop those values.
                    </p>
                  )}
                  <div className="flex gap-2">
                    <Select onValueChange={handleAddAttribute}>
                      <SelectTrigger className="w-48">
                        <SelectValue placeholder="Add attribute" />
                      </SelectTrigger>
                      <SelectContent>
                        {attributes
                          .filter((a) => !selectedAttributes[a.name])
                          .map((attr) => (
                            <SelectItem key={attr.id} value={attr.name}>
                              {attr.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {Object.entries(selectedAttributes).map(([attrName, values]) => {
                    const attr = attributes.find((a) => a.name === attrName)
                    const isOrphan = !attr
                    return (
                      <div key={attrName} className="rounded-lg border p-4">
                        <div className="mb-3 flex items-center justify-between">
                          <div className="flex flex-col gap-0.5">
                            <Label className="font-medium">{attrName}</Label>
                            {isOrphan && (
                              <span className="text-[11px] text-muted-foreground">
                                Not in catalogue — add values manually or run sync script.
                              </span>
                            )}
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveAttribute(attrName)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {values.map((value) => (
                            <Badge key={value} variant="secondary" className="gap-1">
                              {value}
                              <button
                                type="button"
                                onClick={() => handleRemoveAttributeValue(attrName, value)}
                                className="ml-1 hover:text-destructive"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </Badge>
                          ))}
                          {isOrphan ? (
                            <div className="flex flex-wrap items-center gap-2">
                              <Input
                                className="h-8 max-w-[200px] text-xs"
                                placeholder="Add value…"
                                value={attrValueDraft[attrName] ?? ''}
                                onChange={(e) =>
                                  setAttrValueDraft((d) => ({
                                    ...d,
                                    [attrName]: e.target.value,
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault()
                                    const raw = attrValueDraft[attrName] ?? ''
                                    handleAddAttributeValue(attrName, raw)
                                    setAttrValueDraft((d) => ({ ...d, [attrName]: '' }))
                                  }
                                }}
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-8 text-xs"
                                onClick={() => {
                                  const raw = attrValueDraft[attrName] ?? ''
                                  handleAddAttributeValue(attrName, raw)
                                  setAttrValueDraft((d) => ({ ...d, [attrName]: '' }))
                                }}
                              >
                                Add
                              </Button>
                            </div>
                          ) : (
                            <Select
                              onValueChange={(v) => handleAddAttributeValue(attrName, v)}
                            >
                              <SelectTrigger className="h-6 w-24 text-xs">
                                <SelectValue placeholder="Add..." />
                              </SelectTrigger>
                              <SelectContent>
                                {attr.terms
                                  .filter((t) => !values.includes(t.name))
                                  .map((term) => (
                                    <SelectItem key={term.id} value={term.name}>
                                      {term.name}
                                    </SelectItem>
                                  ))}
                              </SelectContent>
                            </Select>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Pricing Tab */}
            <TabsContent value="pricing" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Product Data</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Product Type</Label>
                    <Select
                      value={productType}
                      onValueChange={(v: 'simple' | 'variable') => setProductType(v)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="simple">Simple Product</SelectItem>
                        <SelectItem value="variable">Variable Product</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <Separator />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="price">Regular Price (Lek)</Label>
                      <Input
                        id="price"
                        type="number"
                        step="0.01"
                        min="0"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder="0.00"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="salePrice">Sale Price (Lek)</Label>
                      <Input
                        id="salePrice"
                        type="number"
                        step="0.01"
                        min="0"
                        value={salePrice}
                        onChange={(e) => setSalePrice(e.target.value)}
                        placeholder="0.00"
                      />
                    </div>
                  </div>

                  {!isGiftCard && productType === 'simple' && (
                    <>
                      <Separator />
                      <div className="space-y-2">
                        <Label>Stock</Label>
                        <p className="text-xs text-muted-foreground">
                          Storefront availability for this simple product. If the effective price is
                          zero, it stays out of stock until a valid price is set.
                        </p>
                        <Select
                          value={simpleStockStatus}
                          onValueChange={(v) =>
                            setSimpleStockStatus(v as 'in-stock' | 'out-of-stock')
                          }
                          disabled={
                            !variationIsSellable(
                              parseFloat(price) || 0,
                              salePrice.trim() ? parseFloat(salePrice) : null
                            )
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="in-stock">In stock</SelectItem>
                            <SelectItem value="out-of-stock">Out of stock</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Variations Tab */}
            {productType === 'variable' && (
              <TabsContent value="variations" className="space-y-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-base">Product Variations</CardTitle>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={generateVariations}
                      disabled={Object.keys(selectedAttributes).length === 0}
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Generate Variations
                    </Button>
                  </CardHeader>
                  <CardContent>
                    {variations.length === 0 ? (
                      <p className="py-8 text-center text-sm text-muted-foreground">
                        Add attributes and generate variations to set variant pricing.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {variations.map((variation) => (
                          <div
                            key={variation.id}
                            className="rounded-lg border p-4"
                          >
                            <div className="mb-3 flex items-center justify-between">
                              <div className="flex gap-2">
                                {Object.entries(variation.attributes).map(([attr, val]) => (
                                  <Badge key={attr} variant="outline">
                                    {attr}: {val}
                                  </Badge>
                                ))}
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeVariation(variation.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-3">
                              <div className="space-y-1">
                                <Label className="text-xs">SKU (optional)</Label>
                                <Input
                                  value={variation.sku ?? ''}
                                  onChange={(e) =>
                                    updateVariation(variation.id, 'sku', e.target.value)
                                  }
                                  className="h-8"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-xs">Price (Lek)</Label>
                                <Input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={variation.price}
                                  onChange={(e) =>
                                    updateVariation(
                                      variation.id,
                                      'price',
                                      parseFloat(e.target.value) || 0
                                    )
                                  }
                                  className="h-8"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-xs">Stock</Label>
                                <Select
                                  value={variation.stock > 0 ? 'in-stock' : 'out-of-stock'}
                                  onValueChange={(val) =>
                                    updateVariation(
                                      variation.id,
                                      'stock',
                                      val === 'in-stock' ? 1 : 0
                                    )
                                  }
                                >
                                  <SelectTrigger className="h-8">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="in-stock">In stock</SelectItem>
                                    <SelectItem value="out-of-stock">Out of stock</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            )}
              </>
            )}
          </Tabs>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Product Image</CardTitle>
            </CardHeader>
            <CardContent>
              {mainImage ? (
                <div className="relative aspect-square overflow-hidden rounded-lg border">
                  <Image src={mainImage} alt="Product" fill className="object-cover" />
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="absolute right-2 top-2"
                    onClick={() => setMainImage('')}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <label className="flex aspect-square w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed text-muted-foreground transition-colors hover:border-primary hover:text-foreground">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) void uploadImage(file, (url) => setMainImage(url), 'main')
                    }}
                  />
                  <Upload className="mb-2 h-8 w-8" />
                  <span className="text-sm">{uploadingImage ? 'Uploading...' : 'Upload Image'}</span>
                </label>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Gallery Images</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <label className="flex cursor-pointer items-center justify-center rounded-lg border-2 border-dashed p-4 text-muted-foreground transition-colors hover:border-primary hover:text-foreground">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || [])
                    for (const file of files) {
                      void uploadImage(
                        file,
                        (url) => setGalleryImages((prev) => [...prev, url]),
                        'gallery'
                      )
                    }
                  }}
                />
                <span className="text-sm">{uploadingGallery ? 'Uploading...' : 'Add Gallery Images'}</span>
              </label>
              {galleryImages.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {galleryImages.map((img) => (
                    <div key={img} className="relative aspect-square overflow-hidden rounded border">
                      <Image src={img} alt="Gallery" fill className="object-cover" />
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon"
                        className="absolute right-1 top-1 h-6 w-6"
                        onClick={() => removeGalleryImage(img)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Publish</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="text-muted-foreground">Status</Label>
                <Select
                  value={status}
                  onValueChange={(v) => setStatus(v as 'draft' | 'published')}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft (hidden on storefront)</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {isGiftCard && variations.length > 0 && (
                <div className="flex flex-col gap-1 text-sm">
                  <span className="text-muted-foreground">Denomination range</span>
                  <span className="font-medium">
                    {(() => {
                      const nums = variations
                        .map((v) => Number(v.price))
                        .filter((n) => Number.isFinite(n) && n > 0)
                      if (nums.length === 0) return '—'
                      const lo = Math.min(...nums)
                      const hi = Math.max(...nums)
                      return lo === hi ? formatPrice(lo) : `${formatPrice(lo)} – ${formatPrice(hi)}`
                    })()}
                  </span>
                </div>
              )}
              {!isGiftCard && productType === 'simple' && price && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Price</span>
                  <span className="font-medium">
                    {salePrice ? (
                      <>
                        <span className="text-destructive">{formatPrice(parseFloat(salePrice))}</span>
                        <span className="ml-1 text-xs line-through">{formatPrice(parseFloat(price))}</span>
                      </>
                    ) : (
                      formatPrice(parseFloat(price))
                    )}
                  </span>
                </div>
              )}
              <Separator />
              <Button type="submit" className="w-full">
                {isEditing ? 'Update Product' : 'Publish Product'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  )
}
