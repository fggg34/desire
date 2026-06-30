/**
 * Outbound email copy: defaults per locale + admin overrides (`EmailTranslation`).
 * Send-time locale: `EMAIL_CONTENT_LOCALE` (`en` | `sq`), default `en`.
 */
import type { AppLocale } from '@/lib/i18n/string-catalog'

export const EMAIL_TYPE_IDS = [
  'customer_order_confirmation',
  'customer_order_cancelled',
  'admin_new_order',
  'customer_registered',
  'customer_password_reset',
  'gift_card',
  'discovery_tester_low_stock',
  'contact_form_admin',
] as const

export type EmailTypeId = (typeof EMAIL_TYPE_IDS)[number]

export type EmailCatalogEntry = {
  emailType: EmailTypeId
  key: string
  description?: string
  en: string
  sq: string
}

export const EMAIL_TYPE_LABELS: Record<EmailTypeId, string> = {
  customer_order_confirmation: 'Customer · Order confirmation',
  customer_order_cancelled: 'Customer · Order cancelled',
  admin_new_order: 'Admin · New order alert',
  customer_registered: 'Customer · Welcome (create account)',
  customer_password_reset: 'Customer · Forgot password / reset',
  gift_card: 'Customer · Gift card',
  discovery_tester_low_stock: 'Admin · Discovery tester low stock',
  contact_form_admin: 'Admin · Contact form submission',
}

/** Flat catalog for APIs and Prisma validation */
export const EMAIL_STRING_CATALOG: EmailCatalogEntry[] = [
  /* ─── customer_order_confirmation ─── */
  {
    emailType: 'customer_order_confirmation',
    key: 'subject',
    description: 'Placeholders: {storeName}, {orderNumber}',
    en: '{storeName} — {orderNumber}',
    sq: '{storeName} — {orderNumber}',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'text.body',
    description:
      'Plain text. Placeholders: {orderNumber}, {total}, {paymentSummary}, {surplusSuffix}',
    en: 'Thank you. Your order {orderNumber} is confirmed. Total: {total}. {paymentSummary}{surplusSuffix}',
    sq: 'Faleminderit. Porosia {orderNumber} u konfirmua. Totali: {total}. {paymentSummary}{surplusSuffix}',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.meta_title',
    description: 'HTML document title. Placeholders: {storeName}, {orderNumber}',
    en: '{storeName} — Order {orderNumber}',
    sq: '{storeName} — Porosia {orderNumber}',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.since_line',
    description: 'Subtitle under logo on dark header',
    en: 'Since 1997',
    sq: 'Që nga 1997',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.hero_kicker',
    en: 'YOUR ORDER CONFIRMATION',
    sq: 'KONFIRMIMI I POROSISË SUAJ',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.thank_you',
    description: 'Placeholder optional: {firstName}',
    en: 'Thank you for your order!',
    sq: 'Faleminderit për porosinë tuaj!',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.intro',
    en: 'We have received your order and are preparing it for shipment. We will let you know again when your package is on its way to you.',
    sq: "Porosia juaj është pranuar dhe po bëhet gati për dërgim. Do t'ju njoftojmë përsëri kur pakoja të niset drejt jush.",
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.meta_label_order',
    en: 'Order number',
    sq: 'Numri i porosisë',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.meta_label_date',
    en: 'Date',
    sq: 'Data',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.meta_label_payment',
    en: 'Payment',
    sq: 'Pagesa',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.section_summary',
    en: 'Order details',
    sq: 'Detajet e porosisë',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.section_total',
    en: 'Order total',
    sq: 'Totali i porosisë',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.section_addresses',
    en: 'Billing and shipping',
    sq: 'Faturë dhe dërgim',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.lbl_subtotal',
    en: 'Subtotal',
    sq: 'Nëntotali',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.lbl_discount',
    en: 'Discount',
    sq: 'Zbritje',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.lbl_shipping',
    en: 'Shipping',
    sq: 'Transporti',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.shipping_free',
    en: 'Free',
    sq: 'Falas',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.lbl_total',
    en: 'Total',
    sq: 'Totali',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.lbl_payment_method',
    en: 'Payment method',
    sq: 'Metoda e pagesës',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.lbl_shipping_method',
    en: 'Shipping method',
    sq: 'Metoda e dërgimit',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.shipping_standard',
    en: 'Standard shipping',
    sq: 'Transport standard',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.cta_view_order',
    en: 'View order',
    sq: 'Shiko porosinë',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.lbl_billing',
    en: 'Billing details',
    sq: 'Të dhënat e faturës',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.lbl_shipping_address',
    en: 'Shipping details',
    sq: 'Të dhënat e dërgimit',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.footer_order_line',
    description: 'Placeholders: {orderNumber}, {storeName}',
    en: '{orderNumber} · {storeName}',
    sq: '{orderNumber} · {storeName}',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.footer_copyright',
    description: 'Used when Footer → Bottom bar copyright is empty. Placeholders: {year}, {storeName}, {rights}',
    en: '© {year} {storeName}. {rights}',
    sq: '© {year} {storeName}. {rights}',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.footer_rights_reserved',
    en: 'All rights reserved.',
    sq: 'Të gjitha të drejtat e rezervuara.',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.footer_facebook_url',
    description: 'Facebook profile URL for email footer icon; leave empty to hide',
    en: '',
    sq: '',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.footer_aria_instagram',
    en: 'Instagram',
    sq: 'Instagram',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.footer_aria_facebook',
    en: 'Facebook',
    sq: 'Facebook',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.footer_aria_tiktok',
    en: 'TikTok',
    sq: 'TikTok',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.footer_aria_youtube',
    en: 'YouTube',
    sq: 'YouTube',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.footer_aria_whatsapp',
    en: 'WhatsApp',
    sq: 'WhatsApp',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.lbl_product',
    en: 'Product',
    sq: 'Product',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.lbl_unit_price',
    en: 'Unit price',
    sq: 'Unit price',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.lbl_line_total',
    en: 'Line total',
    sq: 'Line total',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.payment_cod',
    en: 'Cash on delivery',
    sq: 'Paguaj në dorëzim',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.surplus_credited',
    description: 'Placeholder: {amount} (formatted Lek)',
    en: 'We added {amount} to your gift card balance on your account — this is the unused value from your gift card after this order.',
    sq: 'Shtuam {amount} në balancën tuaj të kartës dhuratë — kjo është vlera e papërdorur e kartës pas kësaj porosie.',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'html.surplus_guest',
    description: 'Placeholder: {amount}',
    en: 'Your gift card had {amount} remaining after we applied it to this order. Unused gift value is saved to your account when you place orders while signed in.',
    sq: 'Kartës suaj i mbeti {amount} pasi e aplikuam në këtë porosi. Vlera e papërdorur ruhet në llogarinë tuaj kur blini të regjistruar.',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'text.surplus_credited',
    description: 'Appended to plain body. Placeholder: {amount}',
    en: ' Unused gift card value ({amount}) was added to your gift card balance.',
    sq: ' Vlera e papërdorur e kartës ({amount}) u shtua në balancën tuaj të kartës dhuratë.',
  },
  {
    emailType: 'customer_order_confirmation',
    key: 'text.surplus_guest',
    en: ' Gift card remainder ({amount}) was not saved as store credit (guest checkout).',
    sq: ' Gift card remainder ({amount}) was not saved as store credit (guest checkout).',
  },

  /* ─── customer_order_cancelled ─── */
  {
    emailType: 'customer_order_cancelled',
    key: 'subject',
    description: 'Placeholders: {storeName}, {orderNumber}',
    en: '{storeName} — Order {orderNumber} cancelled',
    sq: '{storeName} — Porosia {orderNumber} u anulua',
  },
  {
    emailType: 'customer_order_cancelled',
    key: 'text.body',
    description: 'Plain text. Placeholders: {orderNumber}',
    en: 'Your order {orderNumber} has been cancelled. If you have questions, contact our team.',
    sq: 'Porosia juaj {orderNumber} është anuluar. Nëse keni pyetje, kontaktoni ekipin tonë.',
  },
  {
    emailType: 'customer_order_cancelled',
    key: 'html.meta_title',
    description: 'HTML document title. Placeholders: {storeName}, {orderNumber}',
    en: '{storeName} — Order {orderNumber} cancelled',
    sq: '{storeName} — Porosia {orderNumber} u anulua',
  },
  {
    emailType: 'customer_order_cancelled',
    key: 'html.hero_kicker',
    en: 'ORDER CANCELLED',
    sq: 'POROSIA U ANULUA',
  },
  {
    emailType: 'customer_order_cancelled',
    key: 'html.thank_you',
    description: 'Placeholder optional: {firstName}',
    en: 'Your order has been cancelled',
    sq: 'Porosia juaj është anuluar',
  },
  {
    emailType: 'customer_order_cancelled',
    key: 'html.intro',
    en: 'We are sorry — this order will not be shipped. If this was a mistake or you would like help placing a new order, please contact us.',
    sq: 'Na vjen keq — kjo porosi nuk do të dërgohet. Nëse ishte një gabim ose dëshironi ndihmë për një porosi të re, ju lutemi na kontaktoni.',
  },

  /* ─── admin_new_order ─── */
  {
    emailType: 'admin_new_order',
    key: 'subject',
    description: 'Placeholders: {storeName}, {orderNumber}',
    en: 'New order {orderNumber} — {storeName}',
    sq: 'Porosi e re {orderNumber} — {storeName}',
  },
  {
    emailType: 'admin_new_order',
    key: 'text.body',
    description: 'Placeholders: {orderNumber}, {total}, {customerEmail}',
    en: 'New order {orderNumber}. Total {total}. Customer {customerEmail}',
    sq: 'Keni marrë një porosi të re.\n\nPorosia {orderNumber}. Totali {total}. Klienti {customerEmail}',
  },
  {
    emailType: 'admin_new_order',
    key: 'html.admin_banner',
    description:
      'Legacy: admin new-order email uses a dedicated HTML layout; this key is unused. Placeholders were: {orderNumber}, {customerEmail}.',
    en: '<p style="margin:0;">You have received a new order.</p><p style="margin:10px 0 0 0;font-size:12px;font-weight:500;color:#5c5c5c;">Order {orderNumber} · {customerEmail}</p>',
    sq: '<p style="margin:0;">Keni marrë një porosi të re.</p><p style="margin:10px 0 0 0;font-size:12px;font-weight:500;color:#5c5c5c;">Porosia {orderNumber} · {customerEmail}</p>',
  },
  {
    emailType: 'admin_new_order',
    key: 'html.lead',
    description: 'Legacy; admin HTML is built in code (buildAdminNewOrderHtml).',
    en: '<p><strong>New order</strong> {orderNumber}</p><p>Customer: {customerEmail}</p>',
    sq: '<p><strong>New order</strong> {orderNumber}</p><p>Customer: {customerEmail}</p>',
  },
  {
    emailType: 'admin_new_order',
    key: 'snippet.th_item',
    en: 'Item',
    sq: 'Item',
  },
  {
    emailType: 'admin_new_order',
    key: 'snippet.th_total',
    en: 'Total',
    sq: 'Total',
  },
  {
    emailType: 'admin_new_order',
    key: 'snippet.subtotal',
    en: 'Subtotal',
    sq: 'Subtotal',
  },
  {
    emailType: 'admin_new_order',
    key: 'snippet.coupon_prefix',
    en: 'Coupon / gift card',
    sq: 'Coupon / gift card',
  },
  {
    emailType: 'admin_new_order',
    key: 'snippet.first_order_discount',
    en: 'First order (10%)',
    sq: 'First order (10%)',
  },
  {
    emailType: 'admin_new_order',
    key: 'snippet.shipping',
    en: 'Shipping',
    sq: 'Shipping',
  },
  {
    emailType: 'admin_new_order',
    key: 'snippet.free',
    en: 'Free',
    sq: 'Free',
  },
  {
    emailType: 'admin_new_order',
    key: 'snippet.total',
    en: 'Total',
    sq: 'Total',
  },
  {
    emailType: 'admin_new_order',
    key: 'snippet.remainder_logged_in',
    description: 'Placeholder: {amount}',
    en: 'Gift card remainder: {amount} (credited to customer cashback)',
    sq: 'Gift card remainder: {amount} (credited to customer cashback)',
  },
  {
    emailType: 'admin_new_order',
    key: 'snippet.remainder_guest',
    en: 'Gift card remainder: {amount} (guest — not credited to cashback)',
    sq: 'Gift card remainder: {amount} (guest — not credited to cashback)',
  },

  /* ─── gift_card ─── */
  {
    emailType: 'gift_card',
    key: 'subject.with_name',
    description: 'Placeholders: {greetingName}, {storeName}',
    en: '{greetingName}, a gift is waiting for you · {storeName}',
    sq: '{greetingName}, a gift is waiting for you · {storeName}',
  },
  {
    emailType: 'gift_card',
    key: 'subject.generic',
    en: 'A gift, just for you · {storeName}',
    sq: 'A gift, just for you · {storeName}',
  },
  {
    emailType: 'gift_card',
    key: 'html.document_title',
    en: 'A gift for you — {storeName}',
    sq: 'A gift for you — {storeName}',
  },
  {
    emailType: 'gift_card',
    key: 'html.preheader',
    description:
      'Hidden preview line. Placeholders: {greetingPart}, {fromPart}, {amount}, {storeName}',
    en: '{greetingPart}{fromPart}a gift is waiting — {amount} to spend at {storeName}.',
    sq: '{greetingPart}{fromPart}a gift is waiting — {amount} to spend at {storeName}.',
  },
  {
    emailType: 'gift_card',
    key: 'html.badge',
    en: 'A gift for you',
    sq: 'A gift for you',
  },
  {
    emailType: 'gift_card',
    key: 'html.intro.dear_open',
    description: 'Opening when recipient name known; placeholder {greetingName}',
    en: 'Dear {greetingName},',
    sq: 'Dear {greetingName},',
  },
  {
    emailType: 'gift_card',
    key: 'html.intro.from_sender',
    description:
      'Follows dear_open. Placeholders: {fromBold} (HTML), {storeName}. Do not remove {fromBold}.',
    en: '{fromBold} sent you a gift from {storeName}. Use the code below to pick something you love.',
    sq: '{fromBold} sent you a gift from {storeName}. Use the code below to pick something you love.',
  },
  {
    emailType: 'gift_card',
    key: 'html.intro.generic_recipient',
    description: 'When recipient has name but no fromName. Placeholder: {storeName}',
    en: 'You have received a gift from {storeName}. Use the code below to pick something you love.',
    sq: 'You have received a gift from {storeName}. Use the code below to pick something you love.',
  },
  {
    emailType: 'gift_card',
    key: 'html.intro.no_recipient',
    en: 'Your gift card is ready. Use the code below at checkout.',
    sq: 'Your gift card is ready. Use the code below at checkout.',
  },
  {
    emailType: 'gift_card',
    key: 'html.code_label',
    description: 'Placeholder: {amount}',
    en: 'Gift card · {amount}',
    sq: 'Gift card · {amount}',
  },
  {
    emailType: 'gift_card',
    key: 'html.checkout_line',
    description: 'Promo code label wrapped in strong in code after fill',
    en: 'At checkout, paste the code into the {promoLabel} field.',
    sq: 'At checkout, paste the code into the {promoLabel} field.',
  },
  {
    emailType: 'gift_card',
    key: 'html.promo_label',
    en: 'Promo code',
    sq: 'Promo code',
  },
  {
    emailType: 'gift_card',
    key: 'html.total_value',
    description: 'Placeholder: {amount}',
    en: 'Total value: {amount}',
    sq: 'Total value: {amount}',
  },
  {
    emailType: 'gift_card',
    key: 'html.footer_lines',
    description: 'Two lines separated by | ; placeholders: {orderNumber}',
    en: 'Keep this code private — treat it like cash.|Order {orderNumber}',
    sq: 'Keep this code private — treat it like cash.|Order {orderNumber}',
  },
  /** Luxury transactional card (HTML layout) — use {orderNumber}, {giftSiteHost}, {shopUrlHref} where noted */
  {
    emailType: 'gift_card',
    key: 'html.lux.brand_tagline',
    en: 'Parfumeri · Since 1997',
    sq: 'Parfumeri · Që nga 1997',
  },
  {
    emailType: 'gift_card',
    key: 'html.lux.hero_eyebrow',
    en: 'A gift for you',
    sq: 'Një dhuratë për ju',
  },
  {
    emailType: 'gift_card',
    key: 'html.lux.currency_label',
    en: 'Lek',
    sq: 'Lek',
  },
  {
    emailType: 'gift_card',
    key: 'html.lux.recipient_label',
    en: 'For',
    sq: 'Për',
  },
  {
    emailType: 'gift_card',
    key: 'html.lux.codes_heading_one',
    en: 'Gift code',
    sq: 'Kodi i dhuratës',
  },
  {
    emailType: 'gift_card',
    key: 'html.lux.codes_heading_many',
    en: 'Gift codes',
    sq: 'Kodet e dhuratës',
  },
  {
    emailType: 'gift_card',
    key: 'html.lux.code_line_label',
    description: 'Per-code row when sending multiple denominations. Placeholders: {amount}',
    en: 'Gift · {amount}',
    sq: 'Dhurata · {amount}',
  },
  {
    emailType: 'gift_card',
    key: 'html.lux.checkout_hint',
    en: 'Enter the code in the Promo code box at checkout.',
    sq: 'Vendosni kodin në shportë gjatë pagesës.',
  },
  {
    emailType: 'gift_card',
    key: 'html.lux.footer_order',
    description: 'Placeholders: {orderNumber}',
    en: 'Order {orderNumber}',
    sq: 'Porosia {orderNumber}',
  },
  {
    emailType: 'gift_card',
    key: 'cta.shop_now',
    en: 'Shop now',
    sq: 'Shop now',
  },
  {
    emailType: 'gift_card',
    key: 'cta.visit_shop',
    en: 'Visit our shop',
    sq: 'Visit our shop',
  },
  {
    emailType: 'gift_card',
    key: 'text.opening',
    en: 'A gift, just for you.',
    sq: 'A gift, just for you.',
  },
  {
    emailType: 'gift_card',
    key: 'text.dear',
    en: 'Dear {greetingName},',
    sq: 'Dear {greetingName},',
  },
  {
    emailType: 'gift_card',
    key: 'text.hello',
    en: 'Hello,',
    sq: 'Hello,',
  },
  {
    emailType: 'gift_card',
    key: 'text.body_from',
    description: 'Placeholder: {fromLabel}, {storeName}',
    en: '{fromLabel} wanted to make you smile today, so they chose something special from {storeName} — for you to pick yourself.',
    sq: '{fromLabel} wanted to make you smile today, so they chose something special from {storeName} — for you to pick yourself.',
  },
  {
    emailType: 'gift_card',
    key: 'text.body_anon',
    en: 'Someone wanted to make you smile today, so they chose something special from {storeName} — for you to pick yourself.',
    sq: 'Someone wanted to make you smile today, so they chose something special from {storeName} — for you to pick yourself.',
  },
  {
    emailType: 'gift_card',
    key: 'text.cards_one',
    en: 'Your gift card:',
    sq: 'Your gift card:',
  },
  {
    emailType: 'gift_card',
    key: 'text.cards_many',
    en: 'Your gift cards:',
    sq: 'Your gift cards:',
  },
  {
    emailType: 'gift_card',
    key: 'text.redeem_title',
    en: 'How to redeem:',
    sq: 'How to redeem:',
  },
  {
    emailType: 'gift_card',
    key: 'text.redeem_step1',
    description: 'Placeholders: {storeName}, {shopUrlPart} (e.g. " (https://…)" or empty)',
    en: 'Pick what speaks to you at {storeName}{shopUrlPart}.',
    sq: 'Pick what speaks to you at {storeName}{shopUrlPart}.',
  },
  {
    emailType: 'gift_card',
    key: 'text.redeem_step2',
    en: 'At checkout, paste the code into the Promo code field.',
    sq: 'At checkout, paste the code into the Promo code field.',
  },
  {
    emailType: 'gift_card',
    key: 'text.redeem_step3',
    en: 'Enjoy — we will take care of the rest.',
    sq: 'Enjoy — we will take care of the rest.',
  },
  {
    emailType: 'gift_card',
    key: 'text.keep_private',
    en: 'Keep your code private — anyone with it can use your balance.',
    sq: 'Keep your code private — anyone with it can use your balance.',
  },
  {
    emailType: 'gift_card',
    key: 'text.order_line',
    en: 'Order {orderNumber}.',
    sq: 'Order {orderNumber}.',
  },
  {
    emailType: 'gift_card',
    key: 'text.signoff',
    en: 'With love, from {storeName}.',
    sq: 'With love, from {storeName}.',
  },

  /* ─── discovery_tester_low_stock ─── */
  {
    emailType: 'discovery_tester_low_stock',
    key: 'subject.one',
    en: 'Low stock alert: 1 discovery tester',
    sq: 'Low stock alert: 1 discovery tester',
  },
  {
    emailType: 'discovery_tester_low_stock',
    key: 'subject.many',
    description: 'Placeholder: {count}',
    en: 'Low stock alert: {count} discovery testers',
    sq: 'Low stock alert: {count} discovery testers',
  },
  {
    emailType: 'discovery_tester_low_stock',
    key: 'text.lines_intro',
    en: 'The following Discovery Set testers are low on stock (2 or less):',
    sq: 'The following Discovery Set testers are low on stock (2 or less):',
  },
  {
    emailType: 'discovery_tester_low_stock',
    key: 'html.intro',
    en: '<p>The following Discovery Set testers are low on stock (2 or less):</p>',
    sq: '<p>The following Discovery Set testers are low on stock (2 or less):</p>',
  },
  {
    emailType: 'discovery_tester_low_stock',
    key: 'html.th_name',
    en: 'Name',
    sq: 'Name',
  },
  {
    emailType: 'discovery_tester_low_stock',
    key: 'html.th_slug',
    en: 'Slug',
    sq: 'Slug',
  },
  {
    emailType: 'discovery_tester_low_stock',
    key: 'html.th_brand',
    en: 'Brand',
    sq: 'Brand',
  },
  {
    emailType: 'discovery_tester_low_stock',
    key: 'html.th_stock',
    en: 'Stock',
    sq: 'Stock',
  },

  /* ─── contact_form_admin ─── */
  {
    emailType: 'contact_form_admin',
    key: 'subject',
    description: 'Placeholder: {subject}',
    en: 'Contact form — {subject}',
    sq: 'Contact form — {subject}',
  },
  {
    emailType: 'contact_form_admin',
    key: 'text.header',
    description: 'Placeholder: {siteName}',
    en: 'New contact message — {siteName}',
    sq: 'New contact message — {siteName}',
  },
  {
    emailType: 'contact_form_admin',
    key: 'html.title',
    en: 'New contact message',
    sq: 'New contact message',
  },
  {
    emailType: 'contact_form_admin',
    key: 'html.intro',
    description: 'Placeholder: {siteName}',
    en: 'Sent from the {siteName} contact form.',
    sq: 'Sent from the {siteName} contact form.',
  },
  {
    emailType: 'contact_form_admin',
    key: 'html.lbl_name',
    en: 'Name',
    sq: 'Name',
  },
  {
    emailType: 'contact_form_admin',
    key: 'html.lbl_email',
    en: 'Email',
    sq: 'Email',
  },
  {
    emailType: 'contact_form_admin',
    key: 'html.lbl_phone',
    en: 'Phone',
    sq: 'Phone',
  },
  {
    emailType: 'contact_form_admin',
    key: 'html.lbl_subject',
    en: 'Subject',
    sq: 'Subject',
  },
  {
    emailType: 'contact_form_admin',
    key: 'html.message_heading',
    en: 'Message',
    sq: 'Message',
  },

  /* ─── customer_registered ─── */
  {
    emailType: 'customer_registered',
    key: 'subject',
    description: 'Placeholders: {storeName}, {firstName}',
    en: 'Welcome to {storeName}, {firstName}!',
    sq: 'Mirë se vini në {storeName}, {firstName}!',
  },
  {
    emailType: 'customer_registered',
    key: 'text.body',
    description:
      'Plain text fallback. Placeholders: {firstName}, {customerEmail}, {registrationDate}, {accountUrl}',
    en: 'Welcome, {firstName}.\n\nYour account email: {customerEmail}\nRegistered: {registrationDate}\nOpen your account: {accountUrl}',
    sq: 'Mirë se vini, {firstName}.\n\nEmail i llogarisë: {customerEmail}\nData e regjistrimit: {registrationDate}\nLlogaria: {accountUrl}',
  },

  /* ─── customer_password_reset ─── */
  {
    emailType: 'customer_password_reset',
    key: 'subject',
    description: 'Placeholders: {storeName}',
    en: 'Reset your password — {storeName}',
    sq: 'Rivendosni fjalëkalimin tuaj — {storeName}',
  },
  {
    emailType: 'customer_password_reset',
    key: 'text.body',
    description:
      'Plain text fallback. Placeholders: {resetUrl}, {customerEmail}, {requestIp}, {requestDate}',
    en: 'Password reset (30 min):\n{resetUrl}\n\nAccount: {customerEmail}\nIP: {requestIp}\nWhen: {requestDate}',
    sq: 'Rivendos fjalëkalimin (30 min):\n{resetUrl}\n\nLlogaria: {customerEmail}\nIP: {requestIp}\nKoha: {requestDate}',
  },
]

const catalogKeySet = new Map<EmailTypeId, Set<string>>()
for (const t of EMAIL_TYPE_IDS) {
  catalogKeySet.set(
    t,
    new Set(EMAIL_STRING_CATALOG.filter((e) => e.emailType === t).map((e) => e.key))
  )
}

export function isValidEmailType(id: string): id is EmailTypeId {
  return EMAIL_TYPE_IDS.includes(id as EmailTypeId)
}

export function isValidEmailCatalogKey(emailType: EmailTypeId, key: string): boolean {
  return catalogKeySet.get(emailType)?.has(key) ?? false
}

export function getEmailCatalogDefault(
  emailType: EmailTypeId,
  key: string,
  locale: AppLocale
): string | null {
  const row = EMAIL_STRING_CATALOG.find((e) => e.emailType === emailType && e.key === key)
  if (!row) return null
  return locale === 'sq' ? row.sq : row.en
}

export function catalogEntriesForEmailType(emailType: EmailTypeId): EmailCatalogEntry[] {
  return EMAIL_STRING_CATALOG.filter((e) => e.emailType === emailType)
}
