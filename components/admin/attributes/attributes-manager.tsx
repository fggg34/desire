'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Plus, MoreHorizontal, Pencil, Trash2, Tags, Settings2, X } from 'lucide-react'
import type { ProductAttribute } from '@/lib/admin/types'
import { cn } from '@/lib/utils'
import { storefrontShopAttributeTermHref } from '@/lib/storefront-links'
import { CopyStorefrontLink } from '@/components/admin/copy-storefront-link'

interface AttributesManagerProps {
  attributes: ProductAttribute[]
}

export function AttributesManager({ attributes: initialAttributes }: AttributesManagerProps) {
  const router = useRouter()
  const [attributes, setAttributes] = useState(initialAttributes)

  useEffect(() => {
    setAttributes(initialAttributes)
  }, [initialAttributes])
  const [selectedAttribute, setSelectedAttribute] = useState<ProductAttribute | null>(null)
  const [editAttribute, setEditAttribute] = useState<ProductAttribute | null>(null)
  const [deleteAttribute, setDeleteAttribute] = useState<ProductAttribute | null>(null)
  const [deleteTermId, setDeleteTermId] = useState<string | null>(null)
  
  // New attribute form
  const [newName, setNewName] = useState('')
  const [newSlug, setNewSlug] = useState('')
  const [newType, setNewType] = useState<'select' | 'text' | 'color'>('select')
  
  // New term form
  const [newTermName, setNewTermName] = useState('')
  const [newTermSlug, setNewTermSlug] = useState('')

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
  }

  const handleCreateAttribute = async () => {
    if (!newName.trim()) return
    const res = await fetch('/api/admin/attributes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newName,
        slug: newSlug || generateSlug(newName),
        type: newType,
      }),
    })
    if (!res.ok) return
    setNewName('')
    setNewSlug('')
    setNewType('select')
    router.refresh()
  }

  const handleUpdateAttribute = async () => {
    if (!editAttribute) return
    const res = await fetch(`/api/admin/attributes/${editAttribute.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: editAttribute.name,
        slug: editAttribute.slug,
        type: editAttribute.type,
      }),
    })
    if (!res.ok) return
    setEditAttribute(null)
    router.refresh()
  }

  const handleDeleteAttribute = async () => {
    if (!deleteAttribute) return
    const res = await fetch(`/api/admin/attributes/${deleteAttribute.id}`, { method: 'DELETE' })
    if (selectedAttribute?.id === deleteAttribute.id) setSelectedAttribute(null)
    setDeleteAttribute(null)
    if (res.ok) router.refresh()
  }

  const handleAddTerm = async () => {
    if (!selectedAttribute || !newTermName.trim()) return
    const res = await fetch(`/api/admin/attributes/${selectedAttribute.id}/terms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newTermName,
        slug: newTermSlug || generateSlug(newTermName),
      }),
    })
    if (!res.ok) return
    setNewTermName('')
    setNewTermSlug('')
    router.refresh()
  }

  const handleDeleteTerm = async () => {
    if (!deleteTermId) return
    const res = await fetch(`/api/admin/terms/${deleteTermId}`, { method: 'DELETE' })
    setDeleteTermId(null)
    if (res.ok) router.refresh()
  }

  const typeLabels = {
    select: 'Dropdown Select',
    text: 'Text Input',
    color: 'Color Picker',
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Left side - Add new & list */}
      <div className="space-y-6">
        {/* Add new attribute form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Plus className="h-4 w-4" />
              Add New Attribute
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="attr-name">Name</Label>
              <Input
                id="attr-name"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value)
                  setNewSlug(generateSlug(e.target.value))
                }}
                placeholder="e.g., Size, Color, Scent Family"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="attr-slug">Slug</Label>
              <Input
                id="attr-slug"
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                placeholder="attribute-slug"
              />
            </div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={newType} onValueChange={(v: 'select' | 'text' | 'color') => setNewType(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="select">Dropdown Select</SelectItem>
                  <SelectItem value="text">Text Input</SelectItem>
                  <SelectItem value="color">Color Picker</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleCreateAttribute} className="w-full">
              Add Attribute
            </Button>
          </CardContent>
        </Card>

        {/* Attributes list */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Tags className="h-4 w-4" />
              Existing Attributes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Attribute</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Terms</TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attributes.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="h-24 text-center">
                        No attributes found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    attributes.map((attribute) => (
                      <TableRow
                        key={attribute.id}
                        className={cn(
                          'cursor-pointer transition-colors',
                          selectedAttribute?.id === attribute.id && 'bg-muted/50'
                        )}
                        onClick={() => setSelectedAttribute(attribute)}
                      >
                        <TableCell>
                          <div>
                            <p className="font-medium">{attribute.name}</p>
                            <code className="text-xs text-muted-foreground">
                              {attribute.slug}
                            </code>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-xs">
                            {typeLabels[attribute.type]}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{attribute.terms.length}</Badge>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setEditAttribute({ ...attribute })
                                }}
                              >
                                <Pencil className="mr-2 h-4 w-4" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setDeleteAttribute(attribute)
                                }}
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
          </CardContent>
        </Card>
      </div>

      {/* Right side - Configure terms */}
      <div>
        <Card className="sticky top-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Settings2 className="h-4 w-4" />
              {selectedAttribute ? `Configure "${selectedAttribute.name}" Terms` : 'Configure Terms'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!selectedAttribute ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Tags className="mb-4 h-12 w-12 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">
                  Select an attribute from the list to configure its terms
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Add new term */}
                <div className="rounded-lg border p-4">
                  <h4 className="mb-3 text-sm font-medium">Add New Term</h4>
                  <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label htmlFor="term-name" className="text-xs">
                          Name
                        </Label>
                        <Input
                          id="term-name"
                          value={newTermName}
                          onChange={(e) => {
                            setNewTermName(e.target.value)
                            setNewTermSlug(generateSlug(e.target.value))
                          }}
                          placeholder="e.g., Large, Red, Woody"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="term-slug" className="text-xs">
                          Slug
                        </Label>
                        <Input
                          id="term-slug"
                          value={newTermSlug}
                          onChange={(e) => setNewTermSlug(e.target.value)}
                          placeholder="term-slug"
                        />
                      </div>
                    </div>
                    <Button onClick={handleAddTerm} size="sm" className="w-full">
                      <Plus className="mr-2 h-3 w-3" />
                      Add Term
                    </Button>
                  </div>
                </div>

                {/* Terms list */}
                <div>
                  <h4 className="mb-3 text-sm font-medium">
                    Terms ({selectedAttribute.terms.length})
                  </h4>
                  <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
                    Use <strong>Copy link</strong> for a shop URL that applies this term as a filter
                    (<code className="rounded bg-muted px-1">attr.{selectedAttribute.slug}</code>), e.g.
                    for megamenu links.
                  </p>
                  {selectedAttribute.terms.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">
                      No terms yet. Add your first term above.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {selectedAttribute.terms.map((term) => {
                        const shopHref = storefrontShopAttributeTermHref(
                          selectedAttribute.slug,
                          term.slug
                        )
                        return (
                          <div
                            key={term.id}
                            className="flex flex-col gap-2 rounded-lg border px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium">{term.name}</p>
                              <code className="text-xs text-muted-foreground">{term.slug}</code>
                              <p
                                className="mt-1 truncate font-mono text-[10px] text-muted-foreground"
                                title={shopHref}
                              >
                                {shopHref}
                              </p>
                            </div>
                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                              <CopyStorefrontLink href={shopHref} />
                              <Badge variant="outline" className="text-xs">
                                {term.count} products
                              </Badge>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => setDeleteTermId(term.id)}
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Edit attribute dialog */}
      <Dialog open={!!editAttribute} onOpenChange={() => setEditAttribute(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif">Edit Attribute</DialogTitle>
          </DialogHeader>
          {editAttribute && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Name</Label>
                <Input
                  id="edit-name"
                  value={editAttribute.name}
                  onChange={(e) =>
                    setEditAttribute({ ...editAttribute, name: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-slug">Slug</Label>
                <Input
                  id="edit-slug"
                  value={editAttribute.slug}
                  onChange={(e) =>
                    setEditAttribute({ ...editAttribute, slug: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Type</Label>
                <Select
                  value={editAttribute.type}
                  onValueChange={(v: 'select' | 'text' | 'color') =>
                    setEditAttribute({ ...editAttribute, type: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="select">Dropdown Select</SelectItem>
                    <SelectItem value="text">Text Input</SelectItem>
                    <SelectItem value="color">Color Picker</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditAttribute(null)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateAttribute}>Update</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete attribute confirmation */}
      <AlertDialog open={!!deleteAttribute} onOpenChange={() => setDeleteAttribute(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Attribute</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{deleteAttribute?.name}&quot;? This will remove
              the attribute and all its terms from all products.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAttribute}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete term confirmation */}
      <AlertDialog open={!!deleteTermId} onOpenChange={() => setDeleteTermId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Term</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this term? Products using this term will need to be
              updated.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteTerm}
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
