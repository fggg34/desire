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

export type CustomerResetPasswordEmailVars = {
  customerEmail: string
  resetUrl: string
  requestIp: string
  requestDate: string
}

/**
 * Password reset request — same shell / header / footer as order confirmation.
 * Copy is Albanian per product spec.
 */
export async function buildCustomerResetPasswordEmailHtml(
  branding: { siteUrl: string; logoUrl: string | null },
  storeName: string,
  vars: CustomerResetPasswordEmailVars
): Promise<{ html: string; attachments: Mail.Attachment[] }> {
  const attachments: Mail.Attachment[] = []
  const { footerCopyrightHtml, socialRow } = await buildTransactionalFooterParts(
    branding.siteUrl,
    storeName,
    attachments
  )

  const logoHeaderInner = buildLogoHeaderInnerHtml(branding.siteUrl, branding.logoUrl, storeName)
  const metaTitle = `Rivendosni fjalëkalimin tuaj — ${storeName}`
  const kicker = 'SIGURIA E LLOGARISË'
  const heading = 'Rivendosni fjalëkalimin'
  const sub =
    'Morëm një kërkesë për të rivendosur fjalëkalimin e llogarisë suaj. Klikoni butonin më poshtë brenda 30 minutave para se lidhja të skadojë.'

  const heroRow = `<tr>
          <td class="oe-bg-hero oe-pad" style="background:${ORDER_EMAIL_TX.cream};padding:36px 32px;text-align:center;" data-darkreader-inline-bgcolor="${ORDER_EMAIL_TX.cream}">
            <p class="oe-text-sec" style="margin:0 0 12px 0;font-family:${OE_SANS};font-size:10px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:${ORDER_EMAIL_TX.brown};line-height:1.4;">${escapeHtml(kicker)}</p>
            <p class="oe-text" style="margin:0 0 16px 0;font-family:${OE_SERIF};font-size:22px;font-weight:400;color:${ORDER_EMAIL_TX.dark};line-height:1.25;">${escapeHtml(heading)}</p>
            <p class="oe-text-sec" style="margin:0 auto;max-width:420px;font-family:${OE_SANS};font-size:14px;color:${ORDER_EMAIL_TX.brown};line-height:1.6;text-align:center;">${escapeHtml(sub)}</p>
          </td>
        </tr>`

  const ctaRow = buildTransactionalPrimaryCtaRow(vars.resetUrl, 'Rivendos fjalëkalimin')

  const securityRow = `<tr>
          <td class="oe-bg-shell oe-pad" align="center" style="background:${ORDER_EMAIL_TX.white};padding:20px 32px 8px;text-align:center;" data-darkreader-inline-bgcolor="${ORDER_EMAIL_TX.white}">
            <p class="oe-text-muted" style="margin:0;font-family:${OE_SANS};font-size:12px;color:${ORDER_EMAIL_TX.muted};line-height:1.55;text-align:center;">${escapeHtml(`Kërkesa u bë për llogarinë: ${vars.customerEmail}`)}</p>
            <p class="oe-text-muted" style="margin:8px 0 0 0;font-family:${OE_SANS};font-size:12px;color:${ORDER_EMAIL_TX.muted};line-height:1.55;text-align:center;">${escapeHtml(`IP: ${vars.requestIp} · ${vars.requestDate}`)}</p>
          </td>
        </tr>`

  const innerRowsHtml = `${heroRow}${ctaRow}${securityRow}`

  const html = wrapDimoTransactionalEmailDocument({
    metaTitle,
    lang: 'sq',
    logoHeaderInner,
    innerRowsHtml,
    footerCopyrightHtml,
    socialRow,
  })

  return { html, attachments }
}

export function buildCustomerResetPasswordEmailText(
  storeName: string,
  vars: CustomerResetPasswordEmailVars
): string {
  return [
    `Rivendosni fjalëkalimin — ${storeName}`,
    '',
    `Lidhja (e vlefshme 30 minuta): ${vars.resetUrl}`,
    '',
    `Kërkesa për: ${vars.customerEmail}`,
    `IP: ${vars.requestIp} · ${vars.requestDate}`,
  ].join('\n')
}
