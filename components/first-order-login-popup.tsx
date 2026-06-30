'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Check, Gift, X } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useFirstOrderPromo } from '@/lib/use-first-order-eligible'
import {
  clearFirstOrderLoginToastPending,
  consumeFirstOrderLoginToastPending,
  peekFirstOrderLoginToastPending,
  getStorefrontShopPath,
} from '@/lib/first-order-login-toast'
import type { FirstOrderLoginPopupConfig } from '@/lib/first-order-login-popup-config'

/** Brand palette — Dimo Center */
const PREMIUM_WHITE = '#f5f4eb'
const CHILEAN_HEATH = '#fffbe6'
const SHINGLE_FAWN = '#664b30'
const GONDOLA = '#241413'
const ACCENT = '#490004'

const OVERLAY_SCRIM = 'bg-[#241413]/55 backdrop-blur-[2px]'

function hasCopy(text: string): boolean {
  return text.trim().length > 0
}

/**
 * After login/register, eligible customers see a centered welcome dialog.
 * Does not open on `/login` (same layout as the rest of the site). Pending flag
 * is consumed when the dialog is shown (after a short delay) so Strict Mode /
 * navigations do not drop the flag before the UI opens.
 * Overlay / Escape do not dismiss; ✕ and “Maybe later” close.
 */
export function FirstOrderLoginPopup({ copy }: { copy: FirstOrderLoginPopupConfig }) {
  const pathname = usePathname()
  const { status } = useSession()
  const { eligible, loading } = useFirstOrderPromo()
  const [welcomeOpen, setWelcomeOpen] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)
  const shopPath = getStorefrontShopPath()

  const dismissWelcome = useCallback(() => {
    clearFirstOrderLoginToastPending()
    setWelcomeOpen(false)
  }, [])

  useEffect(() => {
    if (status !== 'authenticated' || loading) return
    if (pathname === '/login') return
    if (!eligible) {
      if (peekFirstOrderLoginToastPending()) clearFirstOrderLoginToastPending()
      return
    }
    if (!peekFirstOrderLoginToastPending()) return

    const id = window.setTimeout(() => {
      if (!consumeFirstOrderLoginToastPending()) return
      setWelcomeOpen(true)
    }, 50)

    return () => window.clearTimeout(id)
  }, [status, loading, eligible, pathname])

  const learnMoreVisible = hasCopy(copy.learnMoreLabel)
  const showHeadline = hasCopy(copy.popupHeadline)
  const showDescription = hasCopy(copy.popupDescription)
  const showIncludedRow = hasCopy(copy.includedLabel) || hasCopy(copy.includedDetail)
  const showExcludedRow = hasCopy(copy.excludedLabel) || hasCopy(copy.excludedDetail)
  const showEligibilitySection =
    hasCopy(copy.eligibilitySectionTitle) || showIncludedRow || showExcludedRow
  const showShopCta = hasCopy(copy.shopCtaLabel)
  const showDismiss = hasCopy(copy.dismissLabel)
  const showActions = showShopCta || learnMoreVisible || showDismiss

  const panelBackground = `linear-gradient(165deg, ${CHILEAN_HEATH} 0%, ${PREMIUM_WHITE} 42%, ${CHILEAN_HEATH} 100%)`

  return (
    <>
      <Dialog open={welcomeOpen} onOpenChange={() => {}}>
        <DialogContent
          showCloseButton={false}
          overlayClassName={OVERLAY_SCRIM}
          className={cn(
            'z-[200] max-w-[calc(100%-2rem)] gap-0 overflow-hidden p-0 text-center shadow-xl sm:max-w-[420px]',
            'rounded-[22px] border border-[#664b30]/20',
          )}
          style={{
            background: panelBackground,
            color: GONDOLA,
            boxShadow:
              '0 24px 48px rgba(36, 20, 19, 0.12), 0 0 0 1px rgba(102, 75, 48, 0.08) inset',
          }}
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => e.preventDefault()}
        >
          <div className="relative px-8 pb-8 pt-10 text-left sm:px-10 sm:pb-9 sm:pt-11">
            <button
              type="button"
              onClick={dismissWelcome}
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-lg border transition-colors"
              style={{
                borderColor: `${SHINGLE_FAWN}40`,
                color: GONDOLA,
                backgroundColor: `${PREMIUM_WHITE}99`,
              }}
              aria-label="Close"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>

            <div className="text-center">
              <div
                className={cn(
                  'mx-auto flex h-[52px] w-[52px] items-center justify-center rounded-full shadow-sm',
                  showHeadline || showDescription ? 'mb-5' : 'mb-0',
                )}
                style={{
                  backgroundColor: PREMIUM_WHITE,
                  boxShadow: `inset 0 0 0 1px ${SHINGLE_FAWN}22`,
                }}
              >
                <Gift className="h-[26px] w-[26px]" style={{ color: ACCENT }} strokeWidth={1.75} />
              </div>

              {showHeadline && (
                <h2
                  className="font-sans text-xl font-bold leading-tight tracking-tight sm:text-[1.35rem]"
                  style={{ color: GONDOLA }}
                >
                  {copy.popupHeadline}
                </h2>
              )}
              {showDescription && (
                <p
                  className={cn(
                    'mx-auto max-w-sm text-sm leading-relaxed whitespace-pre-wrap',
                    showHeadline ? 'mt-3' : 'mt-0',
                  )}
                  style={{ color: SHINGLE_FAWN }}
                >
                  {copy.popupDescription}
                </p>
              )}
            </div>

            {showEligibilitySection && (
              <div
                className={cn(
                  'rounded-xl border p-4',
                  showHeadline || showDescription ? 'mt-6' : 'mt-4',
                )}
                style={{ borderColor: `${SHINGLE_FAWN}22`, backgroundColor: `${PREMIUM_WHITE}99` }}
              >
                {hasCopy(copy.eligibilitySectionTitle) && (
                  <p
                    className="text-center text-xs font-semibold uppercase tracking-[0.12em]"
                    style={{ color: SHINGLE_FAWN }}
                  >
                    {copy.eligibilitySectionTitle}
                  </p>
                )}
                <ul className={cn('space-y-4', hasCopy(copy.eligibilitySectionTitle) ? 'mt-4' : 'mt-0')}>
                  {showIncludedRow && (
                    <li className="flex gap-3">
                      <span
                        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                        style={{ backgroundColor: `${ACCENT}18`, color: ACCENT }}
                        aria-hidden
                      >
                        <Check className="h-4 w-4" strokeWidth={2.5} />
                      </span>
                      <div className="min-w-0">
                        {hasCopy(copy.includedLabel) && (
                          <p className="text-sm font-semibold" style={{ color: GONDOLA }}>
                            {copy.includedLabel}
                          </p>
                        )}
                        {hasCopy(copy.includedDetail) && (
                          <p
                            className={cn(
                              'text-sm leading-relaxed',
                              hasCopy(copy.includedLabel) ? 'mt-1' : 'mt-0',
                            )}
                            style={{ color: SHINGLE_FAWN }}
                          >
                            {copy.includedDetail}
                          </p>
                        )}
                      </div>
                    </li>
                  )}
                  {showExcludedRow && (
                    <li className="flex gap-3">
                      <span
                        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold leading-none"
                        style={{
                          borderColor: `${SHINGLE_FAWN}55`,
                          color: SHINGLE_FAWN,
                        }}
                        aria-hidden
                      >
                        ×
                      </span>
                      <div className="min-w-0">
                        {hasCopy(copy.excludedLabel) && (
                          <p className="text-sm font-semibold" style={{ color: GONDOLA }}>
                            {copy.excludedLabel}
                          </p>
                        )}
                        {hasCopy(copy.excludedDetail) && (
                          <p
                            className={cn(
                              'text-sm leading-relaxed',
                              hasCopy(copy.excludedLabel) ? 'mt-1' : 'mt-0',
                            )}
                            style={{ color: SHINGLE_FAWN }}
                          >
                            {copy.excludedDetail}
                          </p>
                        )}
                      </div>
                    </li>
                  )}
                </ul>
              </div>
            )}

            {showActions && (
              <>
                {(showHeadline ||
                  showDescription ||
                  showEligibilitySection) && (
                  <div className="my-6 border-t" style={{ borderColor: `${SHINGLE_FAWN}22` }} />
                )}

                {showShopCta && (
                  <Button
                    asChild
                    className="h-12 w-full rounded-lg border-0 text-base font-semibold shadow-md transition-colors"
                    style={{
                      backgroundColor: ACCENT,
                      color: PREMIUM_WHITE,
                    }}
                  >
                    <Link
                      href={shopPath}
                      onClick={dismissWelcome}
                      className="hover:opacity-[0.92]"
                    >
                      {copy.shopCtaLabel}
                    </Link>
                  </Button>
                )}

                {learnMoreVisible && (
                  <button
                    type="button"
                    onClick={() => setInfoOpen(true)}
                    className={cn(
                      'w-full text-center text-sm font-medium underline-offset-2 transition-colors hover:underline',
                      showShopCta ? 'mt-3' : 'mt-0',
                    )}
                    style={{ color: SHINGLE_FAWN }}
                  >
                    {copy.learnMoreLabel}
                  </button>
                )}

                {showDismiss && (
                  <button
                    type="button"
                    onClick={dismissWelcome}
                    className={cn(
                      'w-full text-center text-sm transition-colors',
                      showShopCta || learnMoreVisible ? 'mt-5' : 'mt-0',
                    )}
                    style={{ color: `${SHINGLE_FAWN}cc` }}
                  >
                    {copy.dismissLabel}
                  </button>
                )}
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <FirstOrderDiscountInfoDialog
        open={infoOpen}
        onOpenChange={setInfoOpen}
        shopPath={shopPath}
        copy={copy}
      />
    </>
  )
}

function FirstOrderDiscountInfoDialog({
  open,
  onOpenChange,
  shopPath,
  copy,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  shopPath: string
  copy: FirstOrderLoginPopupConfig
}) {
  const showModalTitle = hasCopy(copy.modalTitle)
  const showModalIntro = hasCopy(copy.modalIntro)
  const showModalDesigner = hasCopy(copy.modalDesignerLine)
  const showModalNiche = hasCopy(copy.modalNicheLine)
  const modalBullets = [
    copy.modalBullet1,
    copy.modalBullet2,
    copy.modalBullet3,
    copy.modalBullet4,
  ].filter(hasCopy)
  const showModalCta = hasCopy(copy.modalCtaLabel)
  const showModalHeader = showModalTitle || showModalIntro

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        overlayClassName={OVERLAY_SCRIM}
        className="z-[210] max-h-[90vh] overflow-y-auto border-[#664b30]/20 sm:max-w-md"
        style={{
          background: `linear-gradient(180deg, ${PREMIUM_WHITE} 0%, ${CHILEAN_HEATH} 100%)`,
          color: GONDOLA,
        }}
      >
        {showModalHeader && (
          <DialogHeader>
            {showModalTitle && (
              <DialogTitle className="font-serif text-xl" style={{ color: GONDOLA }}>
                {copy.modalTitle}
              </DialogTitle>
            )}
            {showModalIntro && (
              <DialogDescription className="text-left text-sm" style={{ color: SHINGLE_FAWN }}>
                {copy.modalIntro}
              </DialogDescription>
            )}
          </DialogHeader>
        )}
        {(showModalDesigner || showModalNiche) && (
          <ul className="space-y-2 text-sm" style={{ color: GONDOLA }}>
            {showModalDesigner && (
              <li className="flex gap-2">
                <span className="shrink-0 font-semibold" style={{ color: ACCENT }}>
                  ✓
                </span>
                <span className="whitespace-pre-wrap">{copy.modalDesignerLine}</span>
              </li>
            )}
            {showModalNiche && (
              <li className="flex gap-2">
                <span className="shrink-0 font-semibold" style={{ color: SHINGLE_FAWN }}>
                  ✗
                </span>
                <span className="whitespace-pre-wrap">{copy.modalNicheLine}</span>
              </li>
            )}
          </ul>
        )}
        {modalBullets.length > 0 && (
          <ul
            className={cn(
              'list-disc space-y-1.5 pl-5 text-sm',
              showModalDesigner || showModalNiche ? 'mt-4' : 'mt-0',
            )}
            style={{ color: SHINGLE_FAWN }}
          >
            {modalBullets.map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>
        )}
        {showModalCta && (
          <Button
            asChild
            className="mt-2 w-full border-0 font-semibold shadow-md"
            style={{ backgroundColor: ACCENT, color: PREMIUM_WHITE }}
          >
            <Link href={shopPath} onClick={() => onOpenChange(false)} className="hover:opacity-[0.92]">
              {copy.modalCtaLabel}
            </Link>
          </Button>
        )}
      </DialogContent>
    </Dialog>
  )
}
