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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Plus,
  Search,
  MoreHorizontal,
  Pencil,
  Trash2,
  Folder,
  FolderOpen,
  ImagePlus,
  X,
  CornerDownRight,
} from 'lucide-react'
import Image from 'next/image'
import type { Category } from '@/lib/admin/types'
import { cn } from '@/lib/utils'
import { useRouter } from 'next/navigation'
import { storefrontCategoryPath } from '@/lib/storefront-links'
import { CopyStorefrontLink } from '@/components/admin/copy-storefront-link'

interface CategoriesTableProps {
  categories: Category[]
}

function depthOf(c: Category, byId: Map<string, Category>): number {
  let d = 0
  let id: string | undefined = c.parent
  const seen = new Set<string>()
  while (id) {
    if (seen.has(id)) break
    seen.add(id)
    d++
    id = byId.get(id)?.parent
    if (d > 64) break
  }
  return d
}

/** Pre-order: parent rows first, then nested children (sorted by name at each level). */
function orderCategoriesTree(categories: Category[]): Category[] {
  const childrenMap = new Map<string, Category[]>()
  for (const c of categories) {
    const k = c.parent ?? ''
    if (!childrenMap.has(k)) childrenMap.set(k, [])
    childrenMap.get(k)!.push(c)
  }
  for (const arr of childrenMap.values()) {
    arr.sort((a, b) => a.name.localeCompare(b.name))
  }
  const out: Category[] = []
  const walk = (parentKey: string) => {
    for (const c of childrenMap.get(parentKey) ?? []) {
      out.push(c)
      walk(c.id)
    }
  }
  walk('')
  return out
}

export function CategoriesTable({ categories }: CategoriesTableProps) {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [deleteCategory, setDeleteCategory] = useState<Category | null>(null)
  const [editCategory, setEditCategory] = useState<Category | null>(null)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  
  // Form state
  const [formName, setFormName] = useState('')
  const [formSlug, setFormSlug] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formParent, setFormParent] = useState<string>('')
  const [formImage, setFormImage] = useState('')
  const [uploadingImage, setUploadingImage] = useState(false)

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

  const byId = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])

  const depthById = useMemo(() => {
    const m = new Map<string, number>()
    for (const c of categories) {
      m.set(c.id, depthOf(c, byId))
    }
    return m
  }, [categories, byId])

  /** Tree order when not searching; when searching, flat list sorted by depth then label. */
  const displayedCategories = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) {
      return orderCategoriesTree(categories)
    }
    const filtered = categories.filter((category) => {
      const path = (category.pathLabel ?? category.name).toLowerCase()
      return (
        category.name.toLowerCase().includes(q) ||
        path.includes(q) ||
        category.slug.toLowerCase().includes(q)
      )
    })
    return filtered.sort((a, b) => {
      const da = depthOf(a, byId)
      const db = depthOf(b, byId)
      if (da !== db) return da - db
      return (a.pathLabel ?? a.name).localeCompare(b.pathLabel ?? b.name)
    })
  }, [categories, search, byId])

  // Get root categories (no parent)
  const rootCategories = categories.filter((c) => !c.parent)

  const handleDelete = async () => {
    if (!deleteCategory) return
    const res = await fetch(`/api/admin/categories/${deleteCategory.id}`, { method: 'DELETE' })
    setDeleteCategory(null)
    if (res.ok) {
      router.refresh()
      return
    }
    const data = (await res.json().catch(() => ({}))) as { error?: string }
    alert(data.error || 'Could not delete category')
  }

  const openEditDialog = (category: Category) => {
    setFormName(category.name)
    setFormSlug(category.slug)
    setFormDescription(category.description || '')
    setFormParent(category.parent || '')
    setFormImage(category.image || '')
    setEditCategory(category)
  }

  const openAddDialog = () => {
    setFormName('')
    setFormSlug('')
    setFormDescription('')
    setFormParent('')
    setFormImage('')
    setIsAddDialogOpen(true)
  }

  const handleSave = async () => {
    const data = {
      name: formName,
      slug: formSlug,
      description: formDescription,
      parent: formParent || undefined,
      image: formImage.trim() || null,
    }

    if (editCategory) {
      const res = await fetch(`/api/admin/categories/${editCategory.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      setEditCategory(null)
      if (res.ok) router.refresh()
    } else {
      const res = await fetch('/api/admin/categories', {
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

  const getParentName = (parentId: string | undefined) => {
    if (!parentId) return null
    const parent = categories.find((c) => c.id === parentId)
    return parent?.name
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search categories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 sm:w-64"
          />
        </div>
        <Button onClick={openAddDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Add Category
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">Image</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead className="whitespace-nowrap">Store link</TableHead>
              <TableHead>Parent</TableHead>
              <TableHead>Products</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayedCategories.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  No categories found.
                </TableCell>
              </TableRow>
            ) : (
              displayedCategories.map((category) => {
                const parentName = getParentName(category.parent)
                const hasChildren = categories.some((c) => c.parent === category.id)
                const depth = depthById.get(category.id) ?? 0

                return (
                  <TableRow
                    key={category.id}
                    className={cn(depth > 0 && 'bg-muted/30 hover:bg-muted/40')}
                  >
                    <TableCell>
                      {category.image ? (
                        <div className="relative h-10 w-10 overflow-hidden rounded-md">
                          <Image
                            src={category.image}
                            alt={category.name}
                            fill
                            className="object-cover"
                          />
                        </div>
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-muted">
                          {hasChildren ? (
                            <FolderOpen className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <Folder className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="max-w-[320px]">
                      <div
                        className="flex items-start gap-2"
                        style={{ paddingLeft: `${depth * 1.125}rem` }}
                      >
                        {depth > 0 && (
                          <CornerDownRight
                            className="mt-1 h-3.5 w-3.5 shrink-0 text-muted-foreground/80"
                            aria-hidden
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium leading-snug">{category.name}</p>
                            {depth > 0 && (
                              <Badge variant="outline" className="text-[10px] font-normal uppercase tracking-wide">
                                Subcategory
                              </Badge>
                            )}
                          </div>
                          {category.pathLabel && category.pathLabel !== category.name && (
                            <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
                              {category.pathLabel}
                            </p>
                          )}
                          {category.description && (
                            <p className="mt-0.5 text-sm text-muted-foreground line-clamp-1">
                              {category.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <code className="rounded bg-muted px-2 py-1 text-sm">
                        {category.slug}
                      </code>
                    </TableCell>
                    <TableCell>
                      <div className="flex max-w-[200px] flex-col gap-1">
                        <code
                          className="truncate rounded bg-muted/80 px-2 py-1 text-[11px] text-muted-foreground"
                          title={storefrontCategoryPath(category.slug)}
                        >
                          {storefrontCategoryPath(category.slug)}
                        </code>
                        <CopyStorefrontLink href={storefrontCategoryPath(category.slug)} />
                      </div>
                    </TableCell>
                    <TableCell>
                      {parentName ? (
                        <Badge variant="secondary">{parentName}</Badge>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{category.productCount}</Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEditDialog(category)}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => setDeleteCategory(category)}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Add/Edit Dialog */}
      <Dialog 
        open={isAddDialogOpen || !!editCategory} 
        onOpenChange={(open) => {
          if (!open) {
            setIsAddDialogOpen(false)
            setEditCategory(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif">
              {editCategory ? 'Edit Category' : 'Add Category'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {/* Image Upload */}
            <div className="space-y-2">
              <Label>Category Image</Label>
              {formImage ? (
                <div className="relative inline-block">
                  <div className="relative h-20 w-20 overflow-hidden rounded-md border">
                    <Image
                      src={formImage}
                      alt="Category preview"
                      fill
                      className="object-cover"
                    />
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
                {uploadingImage ? 'Uploading...' : 'Click to upload image'}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="cat-name">Name</Label>
              <Input
                id="cat-name"
                value={formName}
                onChange={(e) => {
                  setFormName(e.target.value)
                  if (!editCategory) {
                    setFormSlug(generateSlug(e.target.value))
                  }
                }}
                placeholder="Category name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cat-slug">Slug</Label>
              <Input
                id="cat-slug"
                value={formSlug}
                onChange={(e) => setFormSlug(e.target.value)}
                placeholder="category-slug"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cat-parent">Parent Category</Label>
              <Select value={formParent || "none"} onValueChange={(val) => setFormParent(val === "none" ? "" : val)}>
                <SelectTrigger>
                  <SelectValue placeholder="None (Top level)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None (Top level)</SelectItem>
                  {rootCategories
                    .filter((c) => c.id !== editCategory?.id)
                    .map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="cat-desc">Description</Label>
              <Textarea
                id="cat-desc"
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Category description"
                rows={3}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setIsAddDialogOpen(false)
                setEditCategory(null)
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleSave}>
              {editCategory ? 'Update' : 'Create'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteCategory} onOpenChange={() => setDeleteCategory(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Category</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{deleteCategory?.name}&quot;? Products in this
              category will not be deleted but will need to be reassigned.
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
