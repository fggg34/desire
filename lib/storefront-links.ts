/**
 * Relative paths for the public storefront (suitable for megamenu / navigation).
 * Query keys match `CatalogView` (`attr.{attributeSlug}`).
 */
export function storefrontCategoryPath(categorySlug: string): string {
  const s = categorySlug.trim()
  return `/category/${encodeURIComponent(s)}`
}

/** Shop URL filtered by one attribute term (slug). */
export function storefrontShopAttributeTermHref(
  attributeSlug: string,
  termSlug: string
): string {
  const a = attributeSlug.trim()
  const t = termSlug.trim()
  const key = `attr.${a}`
  const params = new URLSearchParams([[key, t]])
  return `/shop?${params.toString()}`
}
