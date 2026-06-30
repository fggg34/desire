import type Mail from 'nodemailer/lib/mailer'
import {
  ORDER_EMAIL_TX,
  OE_SANS,
  OE_SERIF,
  buildLogoHeaderInnerHtml,
  buildTransactionalFooterParts,
  buildTransactionalPrimaryCtaRow,
  escapeHtml,
  wrapDimoTransactionalEmailDocument,
} from '@/lib/order-email-transactional'

export type CustomerRegisteredEmailVars = {
  /** Shown in hero and subject */
  firstName: string
  /** Account email */
  customerEmail: string
  /** Pre-formatted registration date/time (Albanian locale) */
  registrationDate: string
  /** Absolute URL to account area, e.g. https://…/account */
  accountUrl: string
}

/**
 * Welcome email after registration — same shell / header / footer as order confirmation.
 * Copy is Albanian per product spec.
 */
export async function buildCustomerRegisteredEmailHtml(
  branding: { siteUrl: string; logoUrl: string | null },
  storeName: string,
  vars: CustomerRegisteredEmailVars
): Promise<{ html: string; attachments: Mail.Attachment[] }> {
  const attachments: Mail.Attachment[] = []
  const { footerCopyrightHtml, socialRow } = await buildTransactionalFooterParts(
    branding.siteUrl,
    storeName,
    attachments
  )

  const logoHeaderInner = buildLogoHeaderInnerHtml(branding.siteUrl, branding.logoUrl, storeName)
  const subject = `Mirë se vini në ${storeName}, ${vars.firstName}!`
  const kicker = 'LLOGARIA JUAJ'
  const heading = `Mirë se vini, ${vars.firstName}!`
  const sub = `Llogaria juaj në ${storeName} është krijuar me sukses. Tani mund të ndiqni porositë tuaja, të ruani adresat dhe të shfrytëzoni ofertat ekskluzive.`

  const heroRow = `<tr>
          <td class="oe-bg-hero oe-pad" style="background:${ORDER_EMAIL_TX.cream};padding:36px 32px;text-align:center;" data-darkreader-inline-bgcolor="${ORDER_EMAIL_TX.cream}">
            <p class="oe-text-sec" style="margin:0 0 12px 0;font-family:${OE_SANS};font-size:10px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:${ORDER_EMAIL_TX.brown};line-height:1.4;">${escapeHtml(kicker)}</p>
            <p class="oe-text" style="margin:0 0 16px 0;font-family:${OE_SERIF};font-size:24px;font-weight:400;color:${ORDER_EMAIL_TX.dark};line-height:1.25;">${escapeHtml(heading)}</p>
            <p class="oe-text-sec" style="margin:0 auto;max-width:360px;font-family:${OE_SANS};font-size:14px;color:${ORDER_EMAIL_TX.brown};line-height:1.6;text-align:center;">${escapeHtml(sub)}</p>
          </td>
        </tr>`

  const lblEmail = 'Email i llogarisë'
  const lblDate = 'Data e regjistrimit'
  const accountCardRow = `<tr>
          <td class="oe-bg-shell oe-pad" style="background:${ORDER_EMAIL_TX.white};padding:24px 32px 0;" data-darkreader-inline-bgcolor="${ORDER_EMAIL_TX.white}">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="oe-bg-card oe-br" style="border:0.5px solid ${ORDER_EMAIL_TX.border};border-radius:6px;border-collapse:separate;background:${ORDER_EMAIL_TX.white};" data-darkreader-inline-bgcolor="${ORDER_EMAIL_TX.white}">
              <tr>
                <td style="padding:18px 22px;">
                  <p class="oe-text-sec" style="margin:0 0 6px 0;font-family:${OE_SANS};font-size:9px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;color:${ORDER_EMAIL_TX.brown};line-height:1.3;">${escapeHtml(lblEmail)}</p>
                  <p class="oe-text" style="margin:0;font-family:${OE_SANS};font-size:13px;font-weight:500;color:${ORDER_EMAIL_TX.dark};line-height:1.4;">${escapeHtml(vars.customerEmail)}</p>
                  <div class="oe-br" style="margin:14px 0;border-top:0.5px solid ${ORDER_EMAIL_TX.border};font-size:0;line-height:0;">&nbsp;</div>
                  <p class="oe-text-sec" style="margin:0 0 6px 0;font-family:${OE_SANS};font-size:9px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;color:${ORDER_EMAIL_TX.brown};line-height:1.3;">${escapeHtml(lblDate)}</p>
                  <p class="oe-text" style="margin:0;font-family:${OE_SANS};font-size:13px;font-weight:500;color:${ORDER_EMAIL_TX.dark};line-height:1.4;">${escapeHtml(vars.registrationDate)}</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>`

  const ctaRow = buildTransactionalPrimaryCtaRow(vars.accountUrl, 'Shko te llogaria')

  const innerRowsHtml = `${heroRow}${accountCardRow}${ctaRow}`

  const html = wrapDimoTransactionalEmailDocument({
    metaTitle: subject,
    lang: 'sq',
    logoHeaderInner,
    innerRowsHtml,
    footerCopyrightHtml,
    socialRow,
  })

  return { html, attachments }
}

/** Plain text companion (minimal). */
export function buildCustomerRegisteredEmailText(vars: CustomerRegisteredEmailVars): string {
  return [
    `Mirë se vini, ${vars.firstName}!`,
    '',
    'Llogaria juaj në Dimo Center është krijuar me sukses.',
    `Email: ${vars.customerEmail}`,
    `Data e regjistrimit: ${vars.registrationDate}`,
    '',
    `Hapni llogarinë: ${vars.accountUrl}`,
  ].join('\n')
}
