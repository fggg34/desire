/** SessionStorage key: show first-order welcome toast once after credentials login/register. */
export const FIRST_ORDER_LOGIN_TOAST_STORAGE_KEY = 'dimocenter_show_first_order_login_toast'

export function markFirstOrderLoginToastPending(): void {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.setItem(FIRST_ORDER_LOGIN_TOAST_STORAGE_KEY, '1')
  } catch {
    /* private mode */
  }
}

/** True if post-login popup should run (does not clear the flag). */
export function peekFirstOrderLoginToastPending(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return sessionStorage.getItem(FIRST_ORDER_LOGIN_TOAST_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

/** Returns true once and clears the flag so refresh does not repeat the toast. */
export function consumeFirstOrderLoginToastPending(): boolean {
  if (typeof window === 'undefined') return false
  try {
    if (sessionStorage.getItem(FIRST_ORDER_LOGIN_TOAST_STORAGE_KEY) === '1') {
      sessionStorage.removeItem(FIRST_ORDER_LOGIN_TOAST_STORAGE_KEY)
      return true
    }
  } catch {
    /* */
  }
  return false
}

/** Drop pending toast without showing (e.g. account already used first-order discount). */
export function clearFirstOrderLoginToastPending(): void {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.removeItem(FIRST_ORDER_LOGIN_TOAST_STORAGE_KEY)
  } catch {
    /* */
  }
}

/** PDP / modal CTA: Designer perfumes category (override via env if your slug differs). */
export function getDesignerPerfumesCategoryPath(): string {
  const slug =
    process.env.NEXT_PUBLIC_FIRST_ORDER_DESIGNER_CATEGORY_SLUG?.trim() || 'designer-perfumes'
  return `/category/${slug}`
}

/** First-order popup: Niche collection category (override via env if your slug differs). */
export function getNicheCollectionCategoryPath(): string {
  const slug =
    process.env.NEXT_PUBLIC_FIRST_ORDER_NICHE_CATEGORY_SLUG?.trim() || 'niche-collection'
  return `/category/${slug}`
}

/** Main catalogue URL for first-order popup CTAs (default `/shop`). */
export function getStorefrontShopPath(): string {
  const p = process.env.NEXT_PUBLIC_STOREFRONT_SHOP_PATH?.trim()
  if (p && p.startsWith('/')) return p
  return '/shop'
}
