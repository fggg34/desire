'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter, usePathname } from 'next/navigation'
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
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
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
import { Plus, Search, MoreHorizontal, Pencil, Trash2, ArrowUpDown } from 'lucide-react'
import type { Product } from '@/lib/admin/types'
import { formatPrice } from '@/lib/admin/types'
import type { AdminProductsListParams } from '@/lib/admin-products-list'
import { productsListHref } from '@/lib/admin-products-list'

type SortField = 'name' | 'price' | 'updatedAt'

interface ProductsTableProps {
  products: Product[]
  categoryOptions: { id: string; label: string }[]
  listParams: AdminProductsListParams
  totalMatching: number
  page: number
  pageSize: number
}

function nextSort(prev: AdminProductsListParams, field: SortField): Partial<AdminProductsListParams> {
  if (prev.sortField === field) {
    return {
      sortField: field,
      sortOrder: prev.sortOrder === 'asc' ? 'desc' : 'asc',
      page: 1,
    }
  }
  return {
    sortField: field,
    sortOrder: field === 'updatedAt' ? 'desc' : 'asc',
    page: 1,
  }
}

export function ProductsTable({
  products,
  categoryOptions,
  listParams,
  totalMatching,
  page,
  pageSize,
}: ProductsTableProps) {
  const router = useRouter()
  const pathname = usePathname() || '/admin/products'

  const [draftQ, setDraftQ] = useState(listParams.q)
  const [deleteProduct, setDeleteProduct] = useState<Product | null>(null)

  useEffect(() => {
    setDraftQ(listParams.q)
  }, [listParams.q])

  const navigate = useCallback(
    (patch: Partial<AdminProductsListParams>) => {
      router.push(productsListHref(pathname, listParams, patch))
    },
    [router, pathname, listParams],
  )

  const applySearch = () => {
    navigate({ q: draftQ.trim(), page: 1 })
  }

  const totalPages = Math.max(1, Math.ceil(totalMatching / pageSize))

  const rangeLabel = useMemo(() => {
    if (totalMatching === 0) return 'Showing 0 of 0 products'
    const start = (page - 1) * pageSize + 1
    const end = Math.min(page * pageSize, totalMatching)
    return `Showing ${start}–${end} of ${totalMatching} products`
  }, [totalMatching, page, pageSize])

  const handleSort = (field: SortField) => {
    navigate(nextSort(listParams, field))
  }

  const handleDelete = async () => {
    if (!deleteProduct) return
    const res = await fetch(`/api/admin/products/${deleteProduct.id}`, { method: 'DELETE' })
    setDeleteProduct(null)
    if (res.ok) {
      router.refresh()
      return
    }
    const data = (await res.json().catch(() => ({}))) as { error?: string }
    alert(data.error || 'Could not delete product')
  }

  const prevHref = productsListHref(pathname, listParams, { page: page - 1 })
  const nextHref = productsListHref(pathname, listParams, { page: page + 1 })

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:flex-wrap">
          <div className="relative flex w-full min-w-0 flex-1 gap-2 sm:max-w-md">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search products…"
                value={draftQ}
                onChange={(e) => setDraftQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    applySearch()
                  }
                }}
                className="w-full min-w-0 pl-9"
              />
            </div>
            <Button type="button" variant="secondary" className="shrink-0" onClick={applySearch}>
              Search
            </Button>
          </div>
          <Select value={listParams.category} onValueChange={(v) => navigate({ category: v, page: 1 })}>
            <SelectTrigger className="w-full min-w-0 sm:max-w-md sm:w-72">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categoryOptions.map((opt) => (
                <SelectItem key={opt.id} value={opt.id}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={listParams.type} onValueChange={(v) => navigate({ type: v, page: 1 })}>
            <SelectTrigger className="w-full sm:w-36">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="simple">Simple</SelectItem>
              <SelectItem value="variable">Variable</SelectItem>
            </SelectContent>
          </Select>
          <Select value={listParams.status} onValueChange={(v) => navigate({ status: v, page: 1 })}>
            <SelectTrigger className="w-full sm:w-36">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button asChild>
          <Link href="/admin/products/new">
            <Plus className="mr-2 h-4 w-4" />
            Add Product
          </Link>
        </Button>
      </div>

      <p className="text-sm text-muted-foreground">{rangeLabel}</p>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12" />
              <TableHead>
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-3 h-8 font-medium"
                  type="button"
                  onClick={() => handleSort('name')}
                >
                  Product
                  <ArrowUpDown className="ml-2 h-3 w-3" />
                </Button>
              </TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-3 h-8 font-medium"
                  type="button"
                  onClick={() => handleSort('updatedAt')}
                >
                  Updated
                  <ArrowUpDown className="ml-2 h-3 w-3" />
                </Button>
              </TableHead>
              <TableHead>
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-3 h-8 font-medium"
                  type="button"
                  onClick={() => handleSort('price')}
                >
                  Price
                  <ArrowUpDown className="ml-2 h-3 w-3" />
                </Button>
              </TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center">
                  No products found.
                </TableCell>
              </TableRow>
            ) : (
              products.map((product) => {
                return (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="relative h-10 w-10 overflow-hidden rounded bg-muted">
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                    </TableCell>
                    <TableCell>
                      <Link href={`/admin/products/${product.id}`} className="font-medium hover:underline">
                        {product.name}
                      </Link>
                      <p className="text-sm text-muted-foreground">{product.category}</p>
                    </TableCell>
                    <TableCell className="font-mono text-sm">{product.sku ?? '—'}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="capitalize">
                        {product.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={product.status === 'draft' ? 'outline' : 'default'}>
                        {product.status === 'draft' ? 'Draft' : 'Published'}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {new Date(product.updatedAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">
                        {product.salePrice != null ? (
                          <>
                            <span className="text-destructive">{formatPrice(product.salePrice)}</span>
                            <span className="ml-2 text-sm text-muted-foreground line-through">
                              {formatPrice(product.price)}
                            </span>
                          </>
                        ) : (
                          formatPrice(product.price)
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => router.push(`/admin/products/${product.id}`)}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive" onClick={() => setDeleteProduct(product)}>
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

      {totalPages > 1 ? (
        <Pagination>
          <PaginationContent className="flex-wrap gap-4 sm:flex-nowrap sm:justify-between">
            <PaginationItem className="w-full justify-center sm:w-auto">
              {page <= 1 ? (
                <span className="inline-flex h-10 items-center gap-2 rounded-md px-4 text-muted-foreground opacity-50">
                  Previous
                </span>
              ) : (
                <PaginationPrevious href={prevHref} className="w-full justify-center sm:w-auto sm:justify-start" />
              )}
            </PaginationItem>
            <PaginationItem>
              <span className="px-4 text-center text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </span>
            </PaginationItem>
            <PaginationItem className="w-full justify-center sm:w-auto">
              {page >= totalPages ? (
                <span className="inline-flex h-10 items-center gap-2 rounded-md px-4 text-muted-foreground opacity-50">
                  Next
                </span>
              ) : (
                <PaginationNext href={nextHref} className="w-full justify-center sm:w-auto sm:justify-end" />
              )}
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      ) : null}

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteProduct} onOpenChange={() => setDeleteProduct(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Product</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{deleteProduct?.name}&quot;? This action cannot be undone.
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
