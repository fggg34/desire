'use client'

import { useState, useMemo } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Plus, Search, MoreHorizontal, Pencil, Trash2, ExternalLink, Building2, ImagePlus, X } from 'lucide-react'
import Image from 'next/image'
import type { Brand } from '@/lib/admin/types'
import { useRouter } from 'next/navigation'

function isSvgAssetUrl(url: string) {
  const base = url.split('?')[0]?.toLowerCase() ?? ''
  return base.endsWith('.svg')
}

interface BrandsTableProps {
  brands: Brand[]
}

export function BrandsTable({ brands }: BrandsTableProps) {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [deleteBrand, setDeleteBrand] = useState<Brand | null>(null)
  const [editBrand, setEditBrand] = useState<Brand | null>(null)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  
  // Form state
  const [formName, setFormName] = useState('')
  const [formSlug, setFormSlug] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formWebsite, setFormWebsite] = useState('')
  const [formImage, setFormImage] = useState('')
  const [formPageImage, setFormPageImage] = useState('')
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadingPageImage, setUploadingPageImage] = useState(false)

  const uploadImage = async (file: File) => {
    setUploadingImage(true)
    const formData = new FormData()
    formData.append('file', file)
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      body: formData,
    })
    setUploadingImage(false)
    if (!res.ok) return
    const data = (await res.json()) as { url?: string }
    if (data.url) setFormImage(data.url)
  }

  const uploadPageImage = async (file: File) => {
    setUploadingPageImage(true)
    const formData = new FormData()
    formData.append('file', file)
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      body: formData,
    })
    setUploadingPageImage(false)
    if (!res.ok) return
    const data = (await res.json()) as { url?: string }
    if (data.url) setFormPageImage(data.url)
  }

  const filteredBrands = useMemo(() => {
    return brands.filter((brand) =>
      brand.name.toLowerCase().includes(search.toLowerCase()) ||
      brand.slug.toLowerCase().includes(search.toLowerCase())
    )
  }, [brands, search])

  const handleDelete = async () => {
    if (!deleteBrand) return
    const res = await fetch(`/api/admin/brands/${deleteBrand.id}`, { method: 'DELETE' })
    setDeleteBrand(null)
    if (res.ok) {
      router.refresh()
      return
    }
    const data = (await res.json().catch(() => ({}))) as { error?: string }
    alert(data.error || 'Could not delete brand')
  }

  const openEditDialog = (brand: Brand) => {
    setFormName(brand.name)
    setFormSlug(brand.slug)
    setFormDescription(brand.description || '')
    setFormWebsite(brand.website || '')
    setFormImage(brand.image || '')
    setFormPageImage(brand.pageImage || '')
    setEditBrand(brand)
  }

  const openAddDialog = () => {
    setFormName('')
    setFormSlug('')
    setFormDescription('')
    setFormWebsite('')
    setFormImage('')
    setFormPageImage('')
    setIsAddDialogOpen(true)
  }

  const handleSave = async () => {
    const data = {
      name: formName,
      slug: formSlug,
      description: formDescription,
      website: formWebsite || undefined,
      image: formImage || undefined,
      pageImage: formPageImage || undefined,
    }

    if (editBrand) {
      const res = await fetch(`/api/admin/brands/${editBrand.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      setEditBrand(null)
      if (res.ok) router.refresh()
    } else {
      const res = await fetch('/api/admin/brands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      setIsAddDialogOpen(false)
      if (res.ok) router.refresh()
    }
  }

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search brands..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 sm:w-64"
          />
        </div>
        <Button onClick={openAddDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Add Brand
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">Image</TableHead>
              <TableHead>Brand</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Website</TableHead>
              <TableHead>Products</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredBrands.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  No brands found.
                </TableCell>
              </TableRow>
            ) : (
              filteredBrands.map((brand) => (
                <TableRow key={brand.id}>
                  <TableCell>
                    {brand.image ? (
                      <div className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-md bg-muted/30">
                        {isSvgAssetUrl(brand.image) ? (
                          <img
                            src={brand.image}
                            alt={brand.name}
                            className="max-h-full max-w-full object-contain p-0.5"
                          />
                        ) : (
                          <Image
                            src={brand.image}
                            alt={brand.name}
                            fill
                            className="object-cover"
                          />
                        )}
                      </div>
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-md bg-muted">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <p className="font-medium">{brand.name}</p>
                  </TableCell>
                  <TableCell>
                    <code className="rounded bg-muted px-2 py-1 text-sm">
                      {brand.slug}
                    </code>
                  </TableCell>
                  <TableCell>
                    {brand.website ? (
                      <a
                        href={brand.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                      >
                        Visit
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{brand.productCount}</Badge>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEditDialog(brand)}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => setDeleteBrand(brand)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Add/Edit Dialog */}
      <Dialog 
        open={isAddDialogOpen || !!editBrand} 
        onOpenChange={(open) => {
          if (!open) {
            setIsAddDialogOpen(false)
            setEditBrand(null)
          }
        }}
      >
        <DialogContent className="flex max-h-[90vh] flex-col gap-4 overflow-hidden sm:max-w-lg">
          <DialogHeader className="shrink-0">
            <DialogTitle className="font-serif">
              {editBrand ? 'Edit Brand' : 'Add Brand'}
            </DialogTitle>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
            <div className="space-y-4 py-1">
            {/* Logo / thumbnail */}
            <div className="space-y-2">
              <Label>Logo / thumbnail</Label>
              {formImage ? (
                <div className="relative inline-block">
                  <div className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-md border bg-muted/30">
                    {isSvgAssetUrl(formImage) ? (
                      <img
                        src={formImage}
                        alt="Brand preview"
                        className="max-h-full max-w-full object-contain p-1"
                      />
                    ) : (
                      <Image
                        src={formImage}
                        alt="Brand preview"
                        fill
                        className="object-cover"
                      />
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute -right-2 -top-2 h-6 w-6"
                    onClick={() => setFormImage('')}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ) : (
                <label className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-md border-2 border-dashed border-muted-foreground/25 hover:border-muted-foreground/50 transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) void uploadImage(file)
                    }}
                  />
                  <ImagePlus className="h-6 w-6 text-muted-foreground" />
                </label>
              )}
              <p className="text-xs text-muted-foreground">
                {uploadingImage ? 'Uploading...' : 'Used in admin list and small tiles'}
              </p>
            </div>

            {/* Brand page hero (right column on single brand page) */}
            <div className="space-y-2">
              <Label>Brand page image</Label>
              {formPageImage ? (
                <div className="relative inline-block w-full max-w-sm">
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md border bg-muted/30">
                    {isSvgAssetUrl(formPageImage) ? (
                      <img
                        src={formPageImage}
                        alt="Brand page preview"
                        className="h-full w-full object-contain p-2"
                      />
                    ) : (
                      <Image
                        src={formPageImage}
                        alt="Brand page preview"
                        fill
                        className="object-cover"
                      />
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute -right-2 -top-2 h-6 w-6"
                    onClick={() => setFormPageImage('')}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ) : (
                <label className="flex aspect-[4/3] w-full max-w-sm cursor-pointer items-center justify-center rounded-md border-2 border-dashed border-muted-foreground/25 hover:border-muted-foreground/50 transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) void uploadPageImage(file)
                    }}
                  />
                  <ImagePlus className="h-8 w-8 text-muted-foreground" />
                </label>
              )}
              <p className="text-xs text-muted-foreground">
                {uploadingPageImage ? 'Uploading...' : 'Large image on the brand page (right column)'}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="brand-name">Name</Label>
              <Input
                id="brand-name"
                value={formName}
                onChange={(e) => {
                  setFormName(e.target.value)
                  if (!editBrand) {
                    setFormSlug(generateSlug(e.target.value))
                  }
                }}
                placeholder="Brand name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="brand-slug">Slug</Label>
              <Input
                id="brand-slug"
                value={formSlug}
                onChange={(e) => setFormSlug(e.target.value)}
                placeholder="brand-slug"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="brand-website">Website URL</Label>
              <Input
                id="brand-website"
                type="url"
                value={formWebsite}
                onChange={(e) => setFormWebsite(e.target.value)}
                placeholder="https://example.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="brand-desc">Description</Label>
              <Textarea
                id="brand-desc"
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Brand description"
                rows={3}
              />
            </div>
            </div>
          </div>
          <div className="flex shrink-0 justify-end gap-2 border-t pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setIsAddDialogOpen(false)
                setEditBrand(null)
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleSave}>
              {editBrand ? 'Update' : 'Create'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteBrand} onOpenChange={() => setDeleteBrand(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Brand</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{deleteBrand?.name}&quot;? Products with this
              brand will not be deleted but will need to be reassigned.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
