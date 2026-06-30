'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { DiscoveryTester } from '@/lib/discovery-testers'
import { ImagePlus, MoreHorizontal, Pencil, Plus, Search, Trash2, X } from 'lucide-react'

type Props = {
  initialTesters: DiscoveryTester[]
  brands: { id: string; name: string }[]
}

export function TestersTable({ initialTesters, brands }: Props) {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [brandId, setBrandId] = useState('')
  const [topNotes, setTopNotes] = useState('')
  const [heartNotes, setHeartNotes] = useState('')
  const [baseNotes, setBaseNotes] = useState('')
  const [stock, setStock] = useState(0)
  const [image, setImage] = useState('')
  const [bottleNumber, setBottleNumber] = useState('')
  const [uploadingImage, setUploadingImage] = useState(false)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return initialTesters
    return initialTesters.filter((t) =>
      [t.name, t.id, t.brandName, t.topNotes, t.heartNotes, t.baseNotes, String(t.stock)]
        .join(' ')
        .toLowerCase()
        .includes(q)
    )
  }, [initialTesters, search])

  const editing = editId
    ? initialTesters.find((t) => t.id === editId) ?? null
    : null

  function resetForm() {
    setName('')
    setBrandId('')
    setTopNotes('')
    setHeartNotes('')
    setBaseNotes('')
    setStock(0)
    setImage('')
    setBottleNumber('')
  }

  function openAdd() {
    resetForm()
    setIsAddOpen(true)
  }

  function openEdit(t: DiscoveryTester) {
    setEditId(t.id)
    setName(t.name)
    setBrandId(t.brandId ?? brands.find((b) => b.name === t.brandName)?.id ?? '')
    setTopNotes(t.topNotes)
    setHeartNotes(t.heartNotes)
    setBaseNotes(t.baseNotes)
    setStock(t.stock)
    setImage(t.image ?? '')
    setBottleNumber(t.bottleNumber)
  }

  async function uploadImage(file: File) {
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
    if (data.url) setImage(data.url)
  }

  async function save() {
    const selectedBrand = brands.find((b) => b.id === brandId)
    const payload = {
      name,
      brandId,
      brandName: selectedBrand?.name ?? editing?.brandName ?? '',
      topNotes,
      heartNotes,
      baseNotes,
      stock: Math.max(0, Math.floor(Number(stock) || 0)),
      image,
      bottleNumber,
    }
    const res = await fetch(
      editId ? `/api/admin/testers/${encodeURIComponent(editId)}` : '/api/admin/testers',
      {
        method: editId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    )
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      alert(data.error || 'Could not save tester')
      return
    }
    setIsAddOpen(false)
    setEditId(null)
    router.refresh()
  }

  async function remove() {
    if (!deleteId) return
    const res = await fetch(`/api/admin/testers/${encodeURIComponent(deleteId)}`, {
      method: 'DELETE',
    })
    setDeleteId(null)
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      alert(data.error || 'Could not delete tester')
      return
    }
    router.refresh()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search testers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 sm:w-72"
          />
        </div>
        <Button onClick={openAdd}>
          <Plus className="mr-2 h-4 w-4" />
          Add Tester
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-14">#</TableHead>
              <TableHead className="w-16">Image</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Brand</TableHead>
              <TableHead>Notes</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  No testers found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <Badge variant="outline">{t.bottleNumber}</Badge>
                  </TableCell>
                  <TableCell>
                    {t.image ? (
                      <div className="h-10 w-10 overflow-hidden rounded border border-border bg-muted/20">
                        <img src={t.image} alt={t.name} className="h-full w-full object-cover" />
                      </div>
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded border border-border bg-muted/20 text-[10px] text-muted-foreground">
                        -
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <p className="font-medium">{t.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{t.id}</p>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{t.brandName || '-'}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    <div className="space-y-1">
                      <div>
                        <span className="font-medium text-foreground/70">Top:</span>{' '}
                        {t.topNotes || '-'}
                      </div>
                      <div>
                        <span className="font-medium text-foreground/70">Heart:</span>{' '}
                        {t.heartNotes || '-'}
                      </div>
                      <div>
                        <span className="font-medium text-foreground/70">Base:</span>{' '}
                        {t.baseNotes || '-'}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={t.stock <= 2 ? 'destructive' : 'secondary'}>{t.stock}</Badge>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEdit(t)}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => setDeleteId(t.id)}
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

      <Dialog
        open={isAddOpen || !!editing}
        onOpenChange={(open) => {
          if (!open) {
            setIsAddOpen(false)
            setEditId(null)
          }
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif">{editing ? 'Edit Tester' : 'Add Tester'}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Tester image</Label>
              {image ? (
                <div className="relative inline-block">
                  <div className="h-20 w-20 overflow-hidden rounded border border-border bg-muted/20">
                    <img src={image} alt="Tester preview" className="h-full w-full object-cover" />
                  </div>
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute -right-2 -top-2 h-6 w-6"
                    onClick={() => setImage('')}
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
              <Input
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="https://... or uploaded /uploads/..."
              />
              <p className="text-xs text-muted-foreground">
                {uploadingImage ? 'Uploading image...' : 'Shown on /discovery-set card.'}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tester-name">Name</Label>
              <Input
                id="tester-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Oud Imperiale"
              />
              <p className="text-xs text-muted-foreground">
                Slug is generated automatically from the tester name.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tester-brand">Brand</Label>
              <Select value={brandId || '__none__'} onValueChange={(v) => setBrandId(v === '__none__' ? '' : v)}>
                <SelectTrigger id="tester-brand">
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
            <div className="space-y-2">
              <Label htmlFor="tester-top-notes">Top notes</Label>
              <Textarea
                id="tester-top-notes"
                value={topNotes}
                onChange={(e) => setTopNotes(e.target.value)}
                placeholder="Bergamot, pink pepper"
                rows={2}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tester-heart-notes">Heart notes</Label>
              <Textarea
                id="tester-heart-notes"
                value={heartNotes}
                onChange={(e) => setHeartNotes(e.target.value)}
                placeholder="Rose, oud accord"
                rows={2}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tester-base-notes">Base notes</Label>
              <Textarea
                id="tester-base-notes"
                value={baseNotes}
                onChange={(e) => setBaseNotes(e.target.value)}
                placeholder="Amber, musk, vetiver"
                rows={2}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tester-bottle">Bottle number</Label>
              <Input
                id="tester-bottle"
                value={bottleNumber}
                onChange={(e) => setBottleNumber(e.target.value)}
                placeholder="01"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tester-stock">Stock</Label>
              <Input
                id="tester-stock"
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                placeholder="0"
              />
              <p className="text-xs text-muted-foreground">
                Admin receives an email alert when stock reaches 2 or below after checkout.
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setIsAddOpen(false)
                setEditId(null)
              }}
            >
              Cancel
            </Button>
            <Button onClick={() => void save()}>{editing ? 'Update' : 'Create'}</Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete tester</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the tester from Discovery Set options.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void remove()}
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
