'use client'

import { useCallback, useMemo, useState } from 'react'
import Image from 'next/image'
import {
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ChevronDown, GripVertical, Plus, Trash2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import type {
  NavCategory,
  NavCategorySubmenuType,
  NavMenuFeature,
  NavMenuGroup,
  NavMenuItem,
} from '@/lib/site-settings'

/**
 * Admin editor for the main menu + megamenu.
 *
 * Structure (matches what the storefront renders):
 *   Category[]
 *     label, href
 *     groups[]
 *       title
 *       items[] { label, href }
 *     features[] { title?, subtitle?, image, href, cta? }
 *
 * Every row uses a stable client-side id (never persisted) so we can track
 * row identity across re-renders without relying on array index.
 */

let uidCounter = 0
function uid(prefix: string) {
  uidCounter += 1
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`
}

type ItemRow = NavMenuItem & { _id: string }
type GroupRow = Omit<NavMenuGroup, 'items'> & { _id: string; items: ItemRow[] }
type FeatureRow = NavMenuFeature & { _id: string }
type CategoryRow = Omit<NavCategory, 'groups' | 'features'> & {
  _id: string
  groups: GroupRow[]
  features: FeatureRow[]
}

function toItemRow(item: NavMenuItem): ItemRow {
  return { _id: uid('i'), label: item.label, href: item.href }
}

function toGroupRow(group: NavMenuGroup): GroupRow {
  return {
    _id: uid('g'),
    title: group.title,
    items: group.items.map(toItemRow),
  }
}

function toFeatureRow(feature: NavMenuFeature): FeatureRow {
  return {
    _id: uid('f'),
    title: feature.title ?? '',
    subtitle: feature.subtitle,
    image: feature.image,
    href: feature.href,
    cta: feature.cta,
  }
}

function toCategoryRow(cat: NavCategory): CategoryRow {
  return {
    _id: uid('c'),
    label: cat.label,
    href: cat.href,
    submenuType: cat.submenuType ?? 'megamenu',
    groups: cat.groups.map(toGroupRow),
    features: (cat.features ?? []).map(toFeatureRow),
  }
}

function emptyItem(): ItemRow {
  return { _id: uid('i'), label: '', href: '' }
}

function emptyGroup(): GroupRow {
  return { _id: uid('g'), title: '', items: [emptyItem()] }
}

function emptyFeature(): FeatureRow {
  return {
    _id: uid('f'),
    title: '',
    subtitle: '',
    image: '',
    href: '',
    cta: '',
  }
}

function emptyCategory(): CategoryRow {
  return {
    _id: uid('c'),
    label: '',
    href: '',
    submenuType: 'megamenu',
    groups: [emptyGroup()],
    features: [],
  }
}

function toPayload(categories: CategoryRow[]): NavCategory[] {
  return categories
    .map<NavCategory | null>((cat) => {
      const label = cat.label.trim()
      const href = cat.href.trim()
      if (!label || !href) return null
      const groups = cat.groups
        .map<NavMenuGroup | null>((g) => {
          const title = g.title.trim()
          if (!title) return null
          const items = g.items
            .map<NavMenuItem | null>((it) => {
              const itLabel = it.label.trim()
              const itHref = it.href.trim()
              if (!itLabel || !itHref) return null
              return { label: itLabel, href: itHref }
            })
            .filter((x): x is NavMenuItem => x !== null)
          return { title, items }
        })
        .filter((x): x is NavMenuGroup => x !== null)

      const featuresPayload = cat.features
        .map((f): NavMenuFeature | null => {
          const fImage = f.image.trim()
          const fHref = f.href.trim()
          if (!fImage || !fHref) return null
          const out: NavMenuFeature = { image: fImage, href: fHref }
          const fTitle = f.title?.trim()
          if (fTitle) out.title = fTitle
          const sub = f.subtitle?.trim()
          if (sub) out.subtitle = sub
          const cta = f.cta?.trim()
          if (cta) out.cta = cta
          return out
        })
        .filter((x): x is NavMenuFeature => x !== null)

      const result: NavCategory = {
        label,
        href,
        groups,
        submenuType: cat.submenuType ?? 'megamenu',
      }
      if (featuresPayload.length > 0) result.features = featuresPayload
      return result
    })
    .filter((c): c is NavCategory => c !== null)
}

function reorderCategories(
  prev: CategoryRow[],
  activeId: string,
  overId: string
): CategoryRow[] | null {
  const oldIdx = prev.findIndex((c) => c._id === activeId)
  const newIdx = prev.findIndex((c) => c._id === overId)
  if (oldIdx === -1 || newIdx === -1 || oldIdx === newIdx) return null
  return arrayMove(prev, oldIdx, newIdx)
}

function reorderGroups(
  prev: CategoryRow[],
  catId: string,
  activeId: string,
  overId: string
): CategoryRow[] | null {
  const cat = prev.find((c) => c._id === catId)
  if (!cat) return null
  const oldIdx = cat.groups.findIndex((g) => g._id === activeId)
  const newIdx = cat.groups.findIndex((g) => g._id === overId)
  if (oldIdx === -1 || newIdx === -1 || oldIdx === newIdx) return null
  return prev.map((c) =>
    c._id === catId
      ? { ...c, groups: arrayMove(c.groups, oldIdx, newIdx) }
      : c
  )
}

function reorderItems(
  prev: CategoryRow[],
  catId: string,
  groupId: string,
  activeId: string,
  overId: string
): CategoryRow[] | null {
  const cat = prev.find((c) => c._id === catId)
  if (!cat) return null
  const group = cat.groups.find((g) => g._id === groupId)
  if (!group) return null
  const oldIdx = group.items.findIndex((i) => i._id === activeId)
  const newIdx = group.items.findIndex((i) => i._id === overId)
  if (oldIdx === -1 || newIdx === -1 || oldIdx === newIdx) return null
  return prev.map((c) =>
    c._id !== catId
      ? c
      : {
          ...c,
          groups: c.groups.map((g) =>
            g._id !== groupId
              ? g
              : { ...g, items: arrayMove(g.items, oldIdx, newIdx) }
          ),
        }
  )
}

function reorderFeatures(
  prev: CategoryRow[],
  catId: string,
  activeId: string,
  overId: string
): CategoryRow[] | null {
  const cat = prev.find((c) => c._id === catId)
  if (!cat) return null
  const oldIdx = cat.features.findIndex((f) => f._id === activeId)
  const newIdx = cat.features.findIndex((f) => f._id === overId)
  if (oldIdx === -1 || newIdx === -1 || oldIdx === newIdx) return null
  return prev.map((c) =>
    c._id === catId
      ? { ...c, features: arrayMove(c.features, oldIdx, newIdx) }
      : c
  )
}

function handleNavigationDragEnd(
  prev: CategoryRow[],
  event: DragEndEvent
): CategoryRow[] {
  const { active, over } = event
  if (!over || active.id === over.id) return prev
  const activeId = String(active.id)
  const overId = String(over.id)

  const nextCats = reorderCategories(prev, activeId, overId)
  if (nextCats) return nextCats

  for (const cat of prev) {
    const nextGroups = reorderGroups(prev, cat._id, activeId, overId)
    if (nextGroups) return nextGroups
  }

  for (const cat of prev) {
    const nextFeats = reorderFeatures(prev, cat._id, activeId, overId)
    if (nextFeats) return nextFeats
  }

  for (const cat of prev) {
    for (const group of cat.groups) {
      const nextItems = reorderItems(prev, cat._id, group._id, activeId, overId)
      if (nextItems) return nextItems
    }
  }

  return prev
}

function SortableFeatureBlock({
  catId,
  feature,
  updateFeatureBlock,
  removeFeatureBlock,
  uploadFeatureImage,
}: {
  catId: string
  feature: FeatureRow
  updateFeatureBlock: (
    catId: string,
    featureId: string,
    patch: Partial<FeatureRow>
  ) => void
  removeFeatureBlock: (catId: string, featureId: string) => void
  uploadFeatureImage: (
    catId: string,
    featureId: string,
    file: File
  ) => Promise<void>
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: feature._id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const fileInputId = `feature-file-${catId}-${feature._id}`

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'rounded-md border bg-background p-3',
        isDragging && 'relative z-10 shadow-md ring-2 ring-primary/25'
      )}
    >
      <div className="mb-3 flex items-center gap-2">
        <button
          type="button"
          className={cn(
            'flex h-9 w-9 shrink-0 touch-none items-center justify-center rounded-md border border-transparent text-muted-foreground hover:border-border hover:bg-muted/60 hover:text-foreground',
            isDragging && 'cursor-grabbing border-border bg-muted',
            !isDragging && 'cursor-grab'
          )}
          aria-label="Drag to reorder feature block"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <span className="min-w-0 flex-1 text-[11px] leading-snug text-muted-foreground">
          Requires image + link URL to appear on the storefront. Title is optional.
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => removeFeatureBlock(catId, feature._id)}
          className="shrink-0 text-muted-foreground hover:text-destructive"
          aria-label="Remove feature block"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[140px_1fr]">
        <div className="flex flex-col gap-2">
          <div className="relative flex aspect-[3/4] max-h-[200px] items-center justify-center overflow-hidden border bg-muted">
            {feature.image ? (
              <Image
                src={feature.image}
                alt={feature.title?.trim() || 'Feature block'}
                fill
                className="object-cover"
                unoptimized
              />
            ) : (
              <span className="px-2 text-center text-[10px] uppercase tracking-wider text-muted-foreground">
                No image
              </span>
            )}
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="gap-1.5"
            onClick={() => document.getElementById(fileInputId)?.click()}
          >
            <Upload className="h-3.5 w-3.5" />
            Upload
          </Button>
          <input
            id={fileInputId}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,.svg"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void uploadFeatureImage(catId, feature._id, f)
              e.target.value = ''
            }}
          />
        </div>

        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`feat-title-${feature._id}`} className="text-xs">
                Title (optional)
              </Label>
              <Input
                id={`feat-title-${feature._id}`}
                value={feature.title ?? ''}
                onChange={(e) =>
                  updateFeatureBlock(catId, feature._id, { title: e.target.value })
                }
                placeholder="Signature scents"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`feat-cta-${feature._id}`} className="text-xs">
                Button label (optional)
              </Label>
              <Input
                id={`feat-cta-${feature._id}`}
                value={feature.cta ?? ''}
                onChange={(e) =>
                  updateFeatureBlock(catId, feature._id, { cta: e.target.value })
                }
                placeholder="Shop new"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`feat-sub-${feature._id}`} className="text-xs">
              Subtitle (optional)
            </Label>
            <Input
              id={`feat-sub-${feature._id}`}
              value={feature.subtitle ?? ''}
              onChange={(e) =>
                updateFeatureBlock(catId, feature._id, { subtitle: e.target.value })
              }
              placeholder="Short line under the title."
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr]">
            <div className="space-y-1.5">
              <Label htmlFor={`feat-image-${feature._id}`} className="text-xs">
                Image URL
              </Label>
              <Input
                id={`feat-image-${feature._id}`}
                value={feature.image}
                onChange={(e) =>
                  updateFeatureBlock(catId, feature._id, { image: e.target.value })
                }
                placeholder="/uploads/... or https://..."
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`feat-href-${feature._id}`} className="text-xs">
                Link URL
              </Label>
              <Input
                id={`feat-href-${feature._id}`}
                value={feature.href}
                onChange={(e) =>
                  updateFeatureBlock(catId, feature._id, { href: e.target.value })
                }
                placeholder="/shop?sort=newest"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function SortableCategoryBlock({
  cat,
  isOpen,
  onToggleOpen,
  updateCategory,
  removeCategory,
  addGroup,
  removeGroup,
  updateGroup,
  updateItem,
  addItem,
  removeItem,
  addFeatureBlock,
  updateFeatureBlock,
  removeFeatureBlock,
  uploadFeatureImage,
}: {
  cat: CategoryRow
  isOpen: boolean
  onToggleOpen: () => void
  updateCategory: (id: string, patch: Partial<CategoryRow>) => void
  removeCategory: (id: string) => void
  addGroup: (catId: string) => void
  removeGroup: (catId: string, groupId: string) => void
  updateGroup: (catId: string, groupId: string, patch: Partial<GroupRow>) => void
  updateItem: (
    catId: string,
    groupId: string,
    itemId: string,
    patch: Partial<ItemRow>
  ) => void
  addItem: (catId: string, groupId: string) => void
  removeItem: (catId: string, groupId: string, itemId: string) => void
  addFeatureBlock: (catId: string) => void
  updateFeatureBlock: (
    catId: string,
    featureId: string,
    patch: Partial<FeatureRow>
  ) => void
  removeFeatureBlock: (catId: string, featureId: string) => void
  uploadFeatureImage: (
    catId: string,
    featureId: string,
    file: File
  ) => Promise<void>
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: cat._id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <Collapsible
      open={isOpen}
      onOpenChange={onToggleOpen}
      className="rounded-md border bg-muted/10"
    >
      <div
        ref={setNodeRef}
        style={style}
        className={cn(isDragging && 'relative z-10 opacity-90 shadow-md ring-2 ring-primary/25')}
      >
        {/* Category header row */}
        <div className="flex items-center gap-2 p-3">
          <button
            type="button"
            className={cn(
              'flex h-9 w-9 shrink-0 touch-none items-center justify-center rounded-md border border-transparent text-muted-foreground hover:border-border hover:bg-muted/60 hover:text-foreground',
              isDragging && 'cursor-grabbing border-border bg-muted',
              !isDragging && 'cursor-grab'
            )}
            aria-label="Drag to reorder category"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-4 w-4" />
          </button>
          <CollapsibleTrigger asChild>
            <button
              type="button"
              className="flex min-w-0 flex-1 items-center gap-2 text-left"
            >
              <ChevronDown
                className={cn(
                  'h-4 w-4 shrink-0 text-muted-foreground transition-transform',
                  isOpen && 'rotate-180'
                )}
              />
              <span className="min-w-0 truncate text-sm font-medium">
                {cat.label.trim() || (
                  <span className="italic text-muted-foreground">Untitled category</span>
                )}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {cat.groups.length} group{cat.groups.length === 1 ? '' : 's'}
                {cat.features.length > 0
                  ? ` · ${cat.features.length} feature${cat.features.length === 1 ? '' : 's'}`
                  : ''}
              </span>
            </button>
          </CollapsibleTrigger>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => removeCategory(cat._id)}
            className="shrink-0 text-muted-foreground hover:text-destructive"
            aria-label="Remove category"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>

        <CollapsibleContent>
          <Separator />
          <div className="space-y-6 p-4">
            {/* Category label + href */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor={`cat-label-${cat._id}`} className="text-xs">
                  Label
                </Label>
                <Input
                  id={`cat-label-${cat._id}`}
                  value={cat.label}
                  onChange={(e) => updateCategory(cat._id, { label: e.target.value })}
                  placeholder="Perfumes"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`cat-href-${cat._id}`} className="text-xs">
                  URL (used when clicking the tab)
                </Label>
                <Input
                  id={`cat-href-${cat._id}`}
                  value={cat.href}
                  onChange={(e) => updateCategory(cat._id, { href: e.target.value })}
                  placeholder="/category/perfumes"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`cat-submenu-${cat._id}`} className="text-xs">
                Desktop submenu for this tab
              </Label>
              <select
                id={`cat-submenu-${cat._id}`}
                value={cat.submenuType ?? 'megamenu'}
                onChange={(e) =>
                  updateCategory(cat._id, {
                    submenuType: e.target.value as NavCategorySubmenuType,
                  })
                }
                className="flex h-9 w-full max-w-md rounded-md border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="megamenu">Megamenu — full-width panel + feature blocks</option>
                <option value="simple">Simple — compact dropdown under this tab</option>
                <option value="link">Link only — no submenu (goes straight to URL)</option>
              </select>
              <p className="text-[11px] text-muted-foreground">
                Feature blocks and wide promos apply only to megamenu. Columns and links are still
                used for simple dropdowns and for the mobile menu.
              </p>
            </div>

            {/* Groups */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Megamenu columns
                </h4>
                <p className="text-[11px] text-muted-foreground">
                  Drag the grip to reorder columns and links.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => addGroup(cat._id)}
                  className="gap-1.5"
                >
                  <Plus className="h-3 w-3" />
                  Add column
                </Button>
              </div>

              <SortableContext
                id={`nav-groups-${cat._id}`}
                items={cat.groups.map((g) => g._id)}
                strategy={verticalListSortingStrategy}
              >
                {cat.groups.map((group) => (
                  <SortableGroupBlock
                    key={group._id}
                    catId={cat._id}
                    group={group}
                    updateGroup={updateGroup}
                    removeGroup={removeGroup}
                    updateItem={updateItem}
                    addItem={addItem}
                    removeItem={removeItem}
                  />
                ))}
              </SortableContext>
            </div>

            {/* Feature blocks (megamenu right column) */}
            <div className="space-y-3 rounded-md border border-dashed bg-muted/10 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Feature blocks (right side of megamenu)
                </h4>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => addFeatureBlock(cat._id)}
                  className="gap-1.5"
                >
                  <Plus className="h-3 w-3" />
                  Add block
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Drag the grip on each block to reorder. Multiple blocks stack in the megamenu
                column.
              </p>

              {cat.features.length > 0 && (
                <SortableContext
                  id={`nav-features-${cat._id}`}
                  items={cat.features.map((f) => f._id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="space-y-3">
                    {cat.features.map((feat) => (
                      <SortableFeatureBlock
                        key={feat._id}
                        catId={cat._id}
                        feature={feat}
                        updateFeatureBlock={updateFeatureBlock}
                        removeFeatureBlock={removeFeatureBlock}
                        uploadFeatureImage={uploadFeatureImage}
                      />
                    ))}
                  </div>
                </SortableContext>
              )}
            </div>
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  )
}

function SortableGroupBlock({
  catId,
  group,
  updateGroup,
  removeGroup,
  updateItem,
  addItem,
  removeItem,
}: {
  catId: string
  group: GroupRow
  updateGroup: (catId: string, groupId: string, patch: Partial<GroupRow>) => void
  removeGroup: (catId: string, groupId: string) => void
  updateItem: (
    catId: string,
    groupId: string,
    itemId: string,
    patch: Partial<ItemRow>
  ) => void
  addItem: (catId: string, groupId: string) => void
  removeItem: (catId: string, groupId: string, itemId: string) => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: group._id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'rounded-md border bg-background p-3',
        isDragging && 'relative z-10 shadow-md ring-2 ring-primary/25'
      )}
    >
      <div className="mb-3 flex items-start gap-2">
        <button
          type="button"
          className={cn(
            'mt-6 flex h-9 w-9 shrink-0 touch-none items-center justify-center rounded-md border border-transparent text-muted-foreground hover:border-border hover:bg-muted/60 hover:text-foreground',
            isDragging && 'cursor-grabbing border-border bg-muted',
            !isDragging && 'cursor-grab'
          )}
          aria-label="Drag to reorder column"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <div className="min-w-0 flex-1 space-y-1.5">
          <Label htmlFor={`group-title-${group._id}`} className="text-xs">
            Column heading
          </Label>
          <Input
            id={`group-title-${group._id}`}
            value={group.title}
            onChange={(e) =>
              updateGroup(catId, group._id, {
                title: e.target.value,
              })
            }
            placeholder="Shop by edit"
          />
        </div>
        <div className="shrink-0 pt-6">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => removeGroup(catId, group._id)}
            className="text-muted-foreground hover:text-destructive"
            aria-label="Remove column"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <SortableContext
        id={`nav-items-${catId}-${group._id}`}
        items={group.items.map((i) => i._id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="space-y-2">
          {group.items.map((item) => (
            <SortableItemRow
              key={item._id}
              catId={catId}
              groupId={group._id}
              item={item}
              updateItem={updateItem}
              removeItem={removeItem}
            />
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => addItem(catId, group._id)}
            className="gap-1.5"
          >
            <Plus className="h-3 w-3" />
            Add link
          </Button>
        </div>
      </SortableContext>
    </div>
  )
}

function SortableItemRow({
  catId,
  groupId,
  item,
  updateItem,
  removeItem,
}: {
  catId: string
  groupId: string
  item: ItemRow
  updateItem: (
    catId: string,
    groupId: string,
    itemId: string,
    patch: Partial<ItemRow>
  ) => void
  removeItem: (catId: string, groupId: string, itemId: string) => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item._id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'grid gap-2 sm:grid-cols-[auto_1fr_1fr_auto] sm:items-center',
        isDragging && 'relative z-10 rounded-md bg-muted/30 p-1 shadow-md ring-2 ring-primary/25'
      )}
    >
      <button
        type="button"
        className={cn(
          'flex h-9 w-9 touch-none items-center justify-center justify-self-start rounded-md border border-transparent text-muted-foreground hover:border-border hover:bg-muted/60 hover:text-foreground sm:mt-0',
          isDragging && 'cursor-grabbing border-border bg-muted',
          !isDragging && 'cursor-grab'
        )}
        aria-label="Drag to reorder link"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <Input
        value={item.label}
        onChange={(e) =>
          updateItem(catId, groupId, item._id, {
            label: e.target.value,
          })
        }
        placeholder="Link label"
        className="min-w-0"
      />
      <Input
        value={item.href}
        onChange={(e) =>
          updateItem(catId, groupId, item._id, {
            href: e.target.value,
          })
        }
        placeholder="/shop?sort=newest"
        className="min-w-0"
      />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => removeItem(catId, groupId, item._id)}
        className="text-muted-foreground hover:text-destructive"
        aria-label="Remove link"
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  )
}

export function NavigationForm({
  initialCategories,
  initialShowGiftCardInNav = true,
}: {
  initialCategories: NavCategory[]
  initialShowGiftCardInNav?: boolean
}) {
  const [categories, setCategories] = useState<CategoryRow[]>(
    initialCategories.length > 0
      ? initialCategories.map(toCategoryRow)
      : [emptyCategory()]
  )
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set<string>())
  const [showGiftCardInNav, setShowGiftCardInNav] = useState(initialShowGiftCardInNav)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const categoryIds = useMemo(() => categories.map((c) => c._id), [categories])

  const onDragEnd = useCallback((event: DragEndEvent) => {
    setCategories((prev) => handleNavigationDragEnd(prev, event))
  }, [])

  // --- Category-level operations ---
  const toggleOpen = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const updateCategory = (id: string, patch: Partial<CategoryRow>) => {
    setCategories((prev) => prev.map((c) => (c._id === id ? { ...c, ...patch } : c)))
  }

  const addCategory = () => {
    const fresh = emptyCategory()
    setCategories((prev) => [...prev, fresh])
    setOpenIds((prev) => new Set(prev).add(fresh._id))
  }

  const removeCategory = (id: string) => {
    setCategories((prev) => prev.filter((c) => c._id !== id))
  }

  // --- Group-level operations ---
  const updateGroup = (catId: string, groupId: string, patch: Partial<GroupRow>) => {
    setCategories((prev) =>
      prev.map((c) =>
        c._id === catId
          ? {
              ...c,
              groups: c.groups.map((g) => (g._id === groupId ? { ...g, ...patch } : g)),
            }
          : c
      )
    )
  }

  const addGroup = (catId: string) => {
    setCategories((prev) =>
      prev.map((c) =>
        c._id === catId ? { ...c, groups: [...c.groups, emptyGroup()] } : c
      )
    )
  }

  const removeGroup = (catId: string, groupId: string) => {
    setCategories((prev) =>
      prev.map((c) =>
        c._id === catId
          ? { ...c, groups: c.groups.filter((g) => g._id !== groupId) }
          : c
      )
    )
  }

  // --- Item-level operations ---
  const updateItem = (
    catId: string,
    groupId: string,
    itemId: string,
    patch: Partial<ItemRow>
  ) => {
    setCategories((prev) =>
      prev.map((c) =>
        c._id === catId
          ? {
              ...c,
              groups: c.groups.map((g) =>
                g._id === groupId
                  ? {
                      ...g,
                      items: g.items.map((it) =>
                        it._id === itemId ? { ...it, ...patch } : it
                      ),
                    }
                  : g
              ),
            }
          : c
      )
    )
  }

  const addItem = (catId: string, groupId: string) => {
    setCategories((prev) =>
      prev.map((c) =>
        c._id === catId
          ? {
              ...c,
              groups: c.groups.map((g) =>
                g._id === groupId ? { ...g, items: [...g.items, emptyItem()] } : g
              ),
            }
          : c
      )
    )
  }

  const removeItem = (catId: string, groupId: string, itemId: string) => {
    setCategories((prev) =>
      prev.map((c) =>
        c._id === catId
          ? {
              ...c,
              groups: c.groups.map((g) =>
                g._id === groupId
                  ? { ...g, items: g.items.filter((it) => it._id !== itemId) }
                  : g
              ),
            }
          : c
      )
    )
  }

  // --- Megamenu feature blocks ---
  const addFeatureBlock = (catId: string) => {
    setCategories((prev) =>
      prev.map((c) =>
        c._id === catId ? { ...c, features: [...c.features, emptyFeature()] } : c
      )
    )
  }

  const updateFeatureBlock = (
    catId: string,
    featureId: string,
    patch: Partial<FeatureRow>
  ) => {
    setCategories((prev) =>
      prev.map((c) =>
        c._id !== catId
          ? c
          : {
              ...c,
              features: c.features.map((f) =>
                f._id === featureId ? { ...f, ...patch } : f
              ),
            }
      )
    )
  }

  const removeFeatureBlock = (catId: string, featureId: string) => {
    setCategories((prev) =>
      prev.map((c) =>
        c._id === catId
          ? { ...c, features: c.features.filter((f) => f._id !== featureId) }
          : c
      )
    )
  }

  const uploadFeatureImage = useCallback(
    async (catId: string, featureId: string, file: File) => {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/admin/upload', { method: 'POST', body: formData })
      if (!res.ok) {
        setError('Upload failed')
        return
      }
      const data = (await res.json()) as { url?: string; error?: string }
      if (data.error) {
        setError(data.error)
        return
      }
      const url = data.url
      if (url) {
        setCategories((prev) =>
          prev.map((c) =>
            c._id !== catId
              ? c
              : {
                  ...c,
                  features: c.features.map((f) =>
                    f._id === featureId ? { ...f, image: url } : f
                  ),
                }
          )
        )
      }
    },
    []
  )

  const save = async () => {
    setSaving(true)
    setMessage(null)
    setError(null)
    const payload = toPayload(categories)
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        navigation: payload,
        showGiftCardInNav,
      }),
    })
    setSaving(false)
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: string }
      setError(j.error ?? 'Save failed')
      return
    }
    const data = (await res.json()) as {
      navigation?: NavCategory[]
      showGiftCardInNav?: boolean
    }
    const next = (data.navigation ?? []).map(toCategoryRow)
    setCategories(next.length > 0 ? next : [emptyCategory()])
    if (typeof data.showGiftCardInNav === 'boolean') {
      setShowGiftCardInNav(data.showGiftCardInNav)
    }
    setMessage('Navigation saved.')
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Main navigation</CardTitle>
        <CardDescription>
          For each category, pick megamenu, a simple dropdown, or a single link (no desktop submenu).
          Megamenu uses a full-width panel with optional feature tiles; simple uses a compact panel
          under that tab only. Mobile always keeps a drill-down menu. Drag the grip icons to
          reorder categories, columns, links, and feature blocks.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex items-start gap-3 rounded-md border border-border bg-muted/30 px-4 py-3">
          <Checkbox
            id="show-gift-card-nav"
            checked={showGiftCardInNav}
            onCheckedChange={(c) => setShowGiftCardInNav(c === true)}
            className="mt-0.5"
          />
          <div className="min-w-0 space-y-0.5">
            <Label htmlFor="show-gift-card-nav" className="cursor-pointer text-sm font-medium">
              Show gift card in the main menu
            </Label>
            <p className="text-xs text-muted-foreground">
              When on, a highlighted &ldquo;Gift card&rdquo; link appears at the end of the desktop
              top navigation. Requires a published gift card product. Saved together with
              &ldquo;Save navigation&rdquo;.
            </p>
          </div>
        </div>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
        >
          <div className="space-y-3">
            <SortableContext
              id="nav-root-categories"
              items={categoryIds}
              strategy={verticalListSortingStrategy}
            >
              {categories.map((cat) => {
                const isOpen = openIds.has(cat._id)
                return (
                  <SortableCategoryBlock
                    key={cat._id}
                    cat={cat}
                    isOpen={isOpen}
                    onToggleOpen={() => toggleOpen(cat._id)}
                    updateCategory={updateCategory}
                    removeCategory={removeCategory}
                    addGroup={addGroup}
                    removeGroup={removeGroup}
                    updateGroup={updateGroup}
                    updateItem={updateItem}
                    addItem={addItem}
                    removeItem={removeItem}
                    addFeatureBlock={addFeatureBlock}
                    updateFeatureBlock={updateFeatureBlock}
                    removeFeatureBlock={removeFeatureBlock}
                    uploadFeatureImage={uploadFeatureImage}
                  />
                )
              })}
            </SortableContext>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addCategory}
              className="gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Add category
            </Button>
          </div>
        </DndContext>

        <div className="flex flex-wrap items-center gap-3 border-t pt-4">
          <Button type="button" onClick={() => void save()} disabled={saving}>
            {saving ? 'Saving…' : 'Save navigation'}
          </Button>
          {message && <span className="text-sm text-green-600">{message}</span>}
          {error && <span className="text-sm text-destructive">{error}</span>}
        </div>
      </CardContent>
    </Card>
  )
}
