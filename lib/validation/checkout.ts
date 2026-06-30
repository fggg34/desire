import { z } from 'zod'
import { isStorefrontPhoneValid } from '@/lib/storefront-phone'
import { isValidDestination } from '@/lib/shipping-zones'

const storefrontPhoneSchema = z
  .string()
  .trim()
  .refine((v) => isStorefrontPhoneValid(v), { message: 'sf.checkout_page.validation_phone' })

export const giftRecipientSchema = z.object({
  firstName: z.string().trim().min(1, 'sf.checkout_page.validation_gift_recipient_first').max(80),
  lastName: z.string().trim().min(1, 'sf.checkout_page.validation_gift_recipient_last').max(80),
  email: z.preprocess(
    (val) => (typeof val === 'string' ? val.trim() : ''),
    z.union([
      z.literal(''),
      z.string().email('sf.checkout_page.validation_gift_recipient_email').max(160),
    ])
  ),
  phone: storefrontPhoneSchema,
  message: z.string().trim().max(600).optional().or(z.literal('')),
})

const checkoutLineMetaSchema = z
  .object({
    discoverySet: z
      .object({
        testerIds: z.array(z.string().trim().min(1)).min(5).max(5),
        testerNames: z.array(z.string().trim().min(1)).max(5).optional(),
      })
      .optional(),
  })
  .optional()

export const checkoutLineSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1),
  quantity: z.coerce.number().int().positive(),
  giftRecipient: giftRecipientSchema.optional(),
  lineMeta: checkoutLineMetaSchema,
})

/** Plain object schema — use `.extend()` only on this, not on refined schemas. */
const checkoutAddressBaseSchema = z.object({
  email: z.string().email('sf.checkout_page.validation_email'),
  fullName: z.string().min(2, 'sf.checkout_page.validation_full_name'),
  phone: storefrontPhoneSchema,
  street: z.string().min(3, 'sf.checkout_page.validation_address'),
  city: z.string().min(1, 'sf.checkout_page.validation_city'),
  state: z.string().min(1, 'sf.checkout_page.validation_state'),
  postcode: z.string().max(30).default(''),
  country: z.enum(['Albania', 'Kosovo']),
})

function refineDestination(data: { country: string; city: string }, ctx: z.RefinementCtx) {
  if (!isValidDestination(data.country, data.city)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'sf.checkout_page.validation_city_country_match',
      path: ['city'],
    })
  }
}

export const checkoutAddressFieldsSchema = checkoutAddressBaseSchema.superRefine(refineDestination)

export const checkoutFormSchema = checkoutAddressBaseSchema
  .extend({
    lines: z.array(checkoutLineSchema).min(1, 'sf.checkout_page.validation_cart_empty'),
    couponCode: z.string().trim().optional(),
    /** Whole Lek; server clamps to balance and order total. */
    cashbackToUseLek: z.coerce.number().int().min(0).max(1_000_000_000).optional(),
    /** Gift-card wallet (whole Lek); server clamps to balance and order total. */
    giftCardBalanceToUseLek: z.coerce.number().int().min(0).max(1_000_000_000).optional(),
    isGiftOrder: z.boolean().optional().default(false),
    giftMessage: z.string().trim().max(500).optional().or(z.literal('')),
  })
  .superRefine(refineDestination)

export type CheckoutFormValues = z.infer<typeof checkoutFormSchema>

/** Address fields only (lines and coupon added at submit). */
export const checkoutAddressSchema = checkoutAddressFieldsSchema
export type CheckoutAddressValues = z.infer<typeof checkoutAddressFieldsSchema>

/** Shopify-style split fields; maps to {@link checkoutUIViewToAddress} for `placeOrder`. */
export const checkoutUIViewSchema = z
  .object({
    email: z.string().email('sf.checkout_page.validation_email'),
    firstName: z.string().trim().min(1, 'sf.checkout_page.validation_first_name'),
    lastName: z.string().trim().min(1, 'sf.checkout_page.validation_last_name'),
    address: z.string().trim().min(3, 'sf.checkout_page.validation_address'),
    phone: storefrontPhoneSchema,
    city: z.string().trim().min(1, 'sf.checkout_page.validation_city'),
    state: z.string().trim().min(1, 'sf.checkout_page.validation_state'),
    country: z.enum(['Albania', 'Kosovo']),
    newsletter: z.boolean().optional().default(false),
    saveInfo: z.boolean().optional().default(false),
  })
  .superRefine(refineDestination)

export type CheckoutUIViewValues = z.infer<typeof checkoutUIViewSchema>

export function checkoutUIViewToAddress(v: CheckoutUIViewValues): CheckoutAddressValues {
  return {
    email: v.email.trim().toLowerCase(),
    fullName: `${v.firstName.trim()} ${v.lastName.trim()}`.trim(),
    phone: v.phone.trim(),
    street: v.address.trim(),
    city: v.city.trim(),
    state: v.state.trim(),
    postcode: '',
    country: v.country,
  }
}
