/** Maps Prisma / admin order status slugs to `sf.account_page.order_status_*` keys. */
export const ORDER_STATUS_TO_COPY_KEY: Record<string, string> = {
  pending: 'sf.account_page.order_status_pending',
  paid: 'sf.account_page.order_status_paid',
  processing: 'sf.account_page.order_status_processing',
  'on-hold': 'sf.account_page.order_status_on_hold',
  completed: 'sf.account_page.order_status_completed',
  delivered: 'sf.account_page.order_status_delivered',
  cancelled: 'sf.account_page.order_status_cancelled',
  refunded: 'sf.account_page.order_status_refunded',
}

export function orderStatusLabel(status: string, d: Record<string, string>): string {
  const key = ORDER_STATUS_TO_COPY_KEY[status.toLowerCase()]
  if (key && d[key]) return d[key]
  return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase()
}

/** Three customer-facing phases shown on order detail timeline and status chips. */
export const SIMPLIFIED_ORDER_TIMELINE_STEPS = ['confirmed', 'in_transit', 'delivered'] as const

export type SimplifiedOrderTimelineStep = (typeof SIMPLIFIED_ORDER_TIMELINE_STEPS)[number]

const TIMELINE_STEP_TO_KEY: Record<SimplifiedOrderTimelineStep, string> = {
  confirmed: 'sf.account_page.order_timeline_confirmed',
  in_transit: 'sf.account_page.order_timeline_in_transit',
  delivered: 'sf.account_page.order_timeline_delivered',
}

/** Maps stored order status to the active timeline step index (0–2). */
export function orderStatusToSimplifiedTimelineIndex(status: string): number {
  const s = status.toLowerCase()
  if (s === 'pending' || s === 'paid') return 0
  if (s === 'processing' || s === 'on-hold') return 1
  if (s === 'completed' || s === 'delivered') return 2
  return 0
}

export function simplifiedOrderTimelineStepLabel(
  step: SimplifiedOrderTimelineStep,
  d: Record<string, string>,
): string {
  const key = TIMELINE_STEP_TO_KEY[step]
  return (key && d[key]) || step
}

/** Status badge on account / success: three phases, or cancelled / refunded. */
export function orderCustomerStatusLabel(status: string, d: Record<string, string>): string {
  const s = status.toLowerCase()
  if (s === 'cancelled' || s === 'refunded') return orderStatusLabel(status, d)
  const idx = orderStatusToSimplifiedTimelineIndex(status)
  const step = SIMPLIFIED_ORDER_TIMELINE_STEPS[idx]
  return simplifiedOrderTimelineStepLabel(step, d)
}
