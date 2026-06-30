import type { OrderStatus } from '@/lib/admin/types'
import {
  orderStatusToSimplifiedTimelineIndex,
  SIMPLIFIED_ORDER_TIMELINE_STEPS,
  type SimplifiedOrderTimelineStep,
} from '@/lib/account/order-i18n'

/** Customer-facing workflow steps — same options as the account order timeline. */
export type OrderWorkflowStatus = SimplifiedOrderTimelineStep | 'cancelled'

export const ADMIN_ORDER_WORKFLOW_STATUSES: OrderWorkflowStatus[] = [
  ...SIMPLIFIED_ORDER_TIMELINE_STEPS,
  'cancelled',
]

const PHASE_CONFIRMED = 'Porosia u konfirmua'
const PHASE_TRANSIT = 'Rrugës drejt jush'
const PHASE_DELIVERED = 'E dorëzuar'

const WORKFLOW_LABELS: Record<OrderWorkflowStatus, string> = {
  confirmed: PHASE_CONFIRMED,
  in_transit: PHASE_TRANSIT,
  delivered: PHASE_DELIVERED,
  cancelled: 'Anulluar',
}

const PHASE_STATUSES: Record<SimplifiedOrderTimelineStep, OrderStatus[]> = {
  confirmed: ['pending', 'paid'],
  in_transit: ['processing', 'on-hold'],
  delivered: ['completed', 'delivered'],
}

const PHASE_DEFAULTS: Record<SimplifiedOrderTimelineStep, OrderStatus> = {
  confirmed: 'pending',
  in_transit: 'processing',
  delivered: 'delivered',
}

/** Maps stored order status to the simplified workflow value shown in admin. */
export function orderStatusToWorkflowStatus(status: OrderStatus): OrderWorkflowStatus {
  const s = status.toLowerCase()
  if (s === 'cancelled' || s === 'refunded') return 'cancelled'
  return SIMPLIFIED_ORDER_TIMELINE_STEPS[orderStatusToSimplifiedTimelineIndex(status)]
}

/** Maps admin workflow selection to a stored order status, preserving equivalent internal states when possible. */
export function workflowStatusToOrderStatus(
  workflow: OrderWorkflowStatus,
  currentStatus: OrderStatus
): OrderStatus {
  if (workflow === 'cancelled') return 'cancelled'
  const allowed = PHASE_STATUSES[workflow]
  if (allowed.includes(currentStatus)) return currentStatus
  return PHASE_DEFAULTS[workflow]
}

export function adminOrderWorkflowSelectLabel(workflow: OrderWorkflowStatus): string {
  return WORKFLOW_LABELS[workflow]
}

/** Customer-facing timeline phases (Albanian), reused in admin badges. */

function badgeLabel(status: OrderStatus): string {
  switch (status) {
    case 'pending':
    case 'paid':
      return PHASE_CONFIRMED
    case 'processing':
    case 'on-hold':
      return PHASE_TRANSIT
    case 'completed':
    case 'delivered':
      return PHASE_DELIVERED
    case 'cancelled':
    case 'refunded':
      return 'Anulluar'
  }
}

function badgeClassName(status: OrderStatus): string {
  switch (status) {
    case 'pending':
      return 'border-yellow-200 bg-yellow-50 text-yellow-700'
    case 'paid':
      return 'border-amber-200 bg-amber-50 text-amber-900'
    case 'processing':
      return 'border-blue-200 bg-blue-50 text-blue-700'
    case 'on-hold':
      return 'border-gray-200 bg-gray-50 text-gray-700'
    case 'completed':
      return 'border-green-200 bg-green-50 text-green-700'
    case 'delivered':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800'
    case 'cancelled':
    case 'refunded':
      return 'border-red-200 bg-red-50 text-red-800'
  }
}

/** Badge label + styles for admin lists and detail (outline badge). */
export function adminOrderStatusBadge(status: OrderStatus): { label: string; className: string } {
  return { label: badgeLabel(status), className: badgeClassName(status) }
}

/**
 * Distinct label for status filters (internal slug + phase where useful).
 */
export function adminOrderStatusSelectLabel(status: OrderStatus): string {
  if (status === 'cancelled' || status === 'refunded') {
    return badgeLabel(status)
  }
  return adminOrderWorkflowSelectLabel(orderStatusToWorkflowStatus(status))
}

export const ALL_ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'paid',
  'processing',
  'on-hold',
  'completed',
  'delivered',
  'cancelled',
]
