'use client'

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Heart, Menu, Search, X, ChevronDown, ChevronLeft, ChevronRight, Gift, Sparkles, ShieldCheck } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useCart } from '@/lib/cart-context'
import { useWishlist } from '@/lib/wishlist-store'
import { SITE_NAME } from '@/lib/site'
import { HeaderSearch } from '@/components/header-search'
import { NAV_DEFAULTS, parseNavCategorySubmenuType, type NavCategory } from '@/lib/site-settings'
import { cn } from '@/lib/utils'
import { useT } from '@/lib/i18n/use-t'
import { CartIcon } from '@/components/cart-icon'
import {
  SignOutConfirmButton,
  signOutTriggerClassName,
} from '@/components/sign-out-confirm-button'

function AccountIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 21" fill="none" xmlns="http://www.w3.org/2000/svg" className={cn('h-6 w-6 shrink-0', className)}>
      <path fillRule="evenodd" clipRule="evenodd" fill="currentColor" d="M11.5,4.2l0.2,0c0-0.7-0.2-1.5-0.6-2.1c-0.4-0.6-1-1.1-1.7-1.4C8.7,0.5,7.9,0.4,7.2,0.6c-0.7,0.1-1.4,0.5-1.9,1 c-0.5,0.5-0.9,1.2-1,1.9S4.2,5,4.5,5.7c0.3,0.7,0.8,1.3,1.4,1.7C6.5,7.7,7.2,7.9,8,7.9l0,0h0l0,0v0c1,0,1.9-0.4,2.6-1.1 c0.7-0.7,1.1-1.6,1.1-2.6l0,0c0,0,0,0,0,0l0,0L11.5,4.2z M7.9,6.9c-1.5,0-2.6-1.2-2.6-2.6c0-1.5,1.2-2.6,2.6-2.6s2.6,1.2,2.6,2.6 C10.6,5.7,9.4,6.9,7.9,6.9z" />
      <path fillRule="evenodd" clipRule="evenodd" fill="currentColor" d="M0.7,16.5c0,0-0.4-7.6,7.4-7.6s7,7.5,7,7.5s-0.2,0.4-0.5,0.4S14,16.6,14,16.4s0.6-6.4-5.8-6.4s-6.3,6.4-6.3,6.4 s-0.1,0.4-0.5,0.4S0.7,16.5,0.7,16.5z" />
    </svg>
  )
}

function GuestAuthBenefits() {
  const t = useT()
  const benefits = [
    { icon: Gift, text: t('sf.auth.benefit_1') },
    { icon: Sparkles, text: t('sf.auth.benefit_2') },
    { icon: ShieldCheck, text: t('sf.auth.benefit_3') },
  ].filter((b) => b.text.trim())

  if (!benefits.length) return null

  return (
    <ul className="mt-1.5 space-y-3">
      {benefits.map((b, i) => (
        <li key={i} className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-foreground/20 text-foreground/65">
            <b.icon size={14} strokeWidth={1.6} />
          </span>
          <span className="text-[12px] leading-relaxed text-foreground/85">{b.text}</span>
        </li>
      ))}
    </ul>
  )
}

type HeaderProps = {
  /** Public URL to a PNG, JPG, WebP, or SVG in `/uploads` or elsewhere. */
  logoUrl?: string | null
  /** Main-menu categories. Falls back to bundled defaults when omitted/empty. */
  navCategories?: NavCategory[]
  /** Slug of the published gift-card product, used to render a highlighted nav entry. */
  giftCardSlug?: string | null
  /** Header gift shortcut; controlled from Admin → Settings → Main navigation. */
  showGiftCardInNav?: boolean
}

/** Hover-intent delays for the desktop megamenu. */
const MENU_OPEN_DELAY = 160
const MENU_CLOSE_DELAY = 140

/** Mobile drill-down: child panel stacks over parent, slides in from the right. */
const MOBILE_MENU_SLIDE_MS = 1000
const mobileMenuPanelBaseClass =
  'absolute inset-0 overflow-y-auto bg-background transition-transform duration-[1000ms] ease-in-out'
const mobileMenuOverlayPanelClass =
  'z-10 shadow-[-10px_0_36px_-12px_rgba(0,0,0,0.16)]'

type MobileMenuNode = {
  id: string
  label: string
  href?: string
  children?: MobileMenuNode[]
}

export function Header({
  logoUrl,
  navCategories: navCategoriesProp,
  giftCardSlug,
  showGiftCardInNav = true,
}: HeaderProps) {
  const navCategories: NavCategory[] =
    navCategoriesProp && navCategoriesProp.length > 0 ? navCategoriesProp : NAV_DEFAULTS
  const { data: session, status: sessionStatus } = useSession()
  const { totalItems, setIsCartOpen } = useCart()
  const { count: wishlistCount } = useWishlist()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const [activeMenu, setActiveMenu] = useState<string | null>(null)
  const activeDesktopSubmenu = useMemo(() => {
    if (!activeMenu) return null
    const cat = navCategories.find((c) => c.label === activeMenu)
    return cat ? parseNavCategorySubmenuType(cat.submenuType) : null
  }, [activeMenu, navCategories])
  const [mobileOpen, setMobileOpen] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [mobilePath, setMobilePath] = useState<MobileMenuNode[]>([])
  const [mobileTransition, setMobileTransition] = useState<{
    from: MobileMenuNode[]
    to: MobileMenuNode[]
    dir: 1 | -1
  } | null>(null)
  const [mobileTransitionEntered, setMobileTransitionEntered] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [signOutDialogOpen, setSignOutDialogOpen] = useState(false)
  const accountRef = useRef<HTMLDivElement | null>(null)
  const [guestAccountOpen, setGuestAccountOpen] = useState(false)
  const guestAccountRef = useRef<HTMLDivElement | null>(null)
  const t = useT()
  const pathname = usePathname()

  /** Competing mobile header controls: only one of nav strip / inline search / account should be active. */
  const mobileChromeSuspendedByNav = mobileOpen
  const mobileChromeSuspendedBySearch = mobileSearchOpen
  const suspendMobileAccountCart = mobileOpen || mobileSearchOpen

  /** Shop, category, brand archives; single product pages under `/products/[slug]`. */
  const showHeaderBottomBorder =
    pathname === '/shop' ||
    pathname.startsWith('/category/') ||
    pathname.startsWith('/brand/') ||
    pathname.startsWith('/products/')

  // Hover-intent timers for the megamenu so brushing past the nav doesn't open it.
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const cancelOpen = useCallback(() => {
    if (openTimer.current) {
      clearTimeout(openTimer.current)
      openTimer.current = null
    }
  }, [])

  const cancelClose = useCallback(() => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
  }, [])

  const scheduleOpen = useCallback(
    (label: string) => {
      cancelClose()
      if (activeMenu === label) return
      cancelOpen()
      if (activeMenu) {
        // A menu is already open — switch immediately, no hover-intent delay.
        setActiveMenu(label)
        return
      }
      openTimer.current = setTimeout(() => {
        setActiveMenu(label)
      }, MENU_OPEN_DELAY)
    },
    [activeMenu, cancelClose, cancelOpen]
  )

  const scheduleClose = useCallback(() => {
    cancelOpen()
    cancelClose()
    closeTimer.current = setTimeout(() => {
      setActiveMenu(null)
    }, MENU_CLOSE_DELAY)
  }, [cancelClose, cancelOpen])

  const closeNow = useCallback(() => {
    cancelOpen()
    cancelClose()
    setActiveMenu(null)
  }, [cancelClose, cancelOpen])

  useEffect(() => {
    return () => {
      if (openTimer.current) clearTimeout(openTimer.current)
      if (closeTimer.current) clearTimeout(closeTimer.current)
    }
  }, [])

  useEffect(() => {
    if (!accountOpen) return
    function onDocClick(e: MouseEvent) {
      if (!accountRef.current) return
      if (!accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [accountOpen])

  useEffect(() => {
    if (!guestAccountOpen) return
    function onDocClick(e: MouseEvent) {
      if (!guestAccountRef.current) return
      if (!guestAccountRef.current.contains(e.target as Node)) {
        setGuestAccountOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [guestAccountOpen])

  useEffect(() => {
    setMobileSearchOpen(false)
    setMobileOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!mobileOpen) {
      setMobilePath([])
      setMobileTransition(null)
      setMobileTransitionEntered(false)
      return
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [mobileOpen])

  const mobileMenuRoot = useMemo<MobileMenuNode[]>(
    () =>
      navCategories.map((cat, catIdx) => {
        const groupNodes: MobileMenuNode[] = cat.groups.map((group, groupIdx) => ({
          id: `cat-${catIdx}-group-${groupIdx}`,
          label: group.title,
          children: group.items.map((item, itemIdx) => ({
            id: `cat-${catIdx}-group-${groupIdx}-item-${itemIdx}`,
            label: item.label,
            href: item.href,
          })),
        }))

        return {
          id: `cat-${catIdx}`,
          label: cat.label,
          children: [
            {
              id: `cat-${catIdx}-shop-all`,
              label: `${t('sf.nav.shop_all')} ${cat.label}`,
              href: cat.href,
            },
            ...groupNodes,
            // Megamenu promo tiles (images) are desktop-only — not duplicated in mobile rows.
          ],
        }
      }),
    [navCategories, t]
  )

  const getLevelItems = useCallback(
    (path: MobileMenuNode[]) => (path.length ? path[path.length - 1]?.children ?? [] : mobileMenuRoot),
    [mobileMenuRoot]
  )

  const currentMobileTitle = mobilePath.length ? mobilePath[mobilePath.length - 1]?.label : t('sf.nav.mobile_nav')
  const currentMobileItems = getLevelItems(mobilePath)
  const fromMobileItems = mobileTransition ? getLevelItems(mobileTransition.from) : []

  const closeMobileMenu = useCallback(() => {
    setMobileOpen(false)
    setMobileSearchOpen(false)
  }, [])

  const enterMobileNode = useCallback(
    (node: MobileMenuNode) => {
      if (node.href) {
        closeMobileMenu()
        return
      }
      if (!node.children?.length) return
      const nextPath = [...mobilePath, node]
      setMobileTransitionEntered(false)
      setMobileTransition({ from: mobilePath, to: nextPath, dir: 1 })
      setMobilePath(nextPath)
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => setMobileTransitionEntered(true))
      })
      window.setTimeout(() => setMobileTransition(null), MOBILE_MENU_SLIDE_MS + 60)
    },
    [mobilePath, closeMobileMenu]
  )

  const backMobileLevel = useCallback(() => {
    if (mobilePath.length === 0) return
    const nextPath = mobilePath.slice(0, -1)
    setMobileTransitionEntered(false)
    setMobileTransition({ from: mobilePath, to: nextPath, dir: -1 })
    setMobilePath(nextPath)
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setMobileTransitionEntered(true))
    })
    window.setTimeout(() => setMobileTransition(null), MOBILE_MENU_SLIDE_MS + 60)
  }, [mobilePath])

  return (
    <>
      {/* Backdrop overlay behind the megamenu (desktop only).
          Sibling of <header>; megamenu panel stacks above this layer. */}
      {activeMenu && activeDesktopSubmenu && activeDesktopSubmenu !== 'link' && (
        <div
          className={cn(
            'hidden md:block fixed inset-0 z-30 animate-in fade-in duration-200',
            activeDesktopSubmenu === 'megamenu'
              ? 'bg-black/25 backdrop-blur-[1px]'
              : 'bg-black/10'
          )}
          aria-hidden="true"
          onMouseEnter={closeNow}
          onClick={closeNow}
        />
      )}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[35] bg-black/25 md:hidden"
          aria-hidden
          onClick={closeMobileMenu}
        />
      )}
      <header
        className={cn(
          // Sticky nav only (announcement bar above scrolls away). Above megamenu backdrop (z-30).
          'sticky top-0 z-[45] bg-background text-foreground overflow-visible',
          showHeaderBottomBorder && 'border-b border-[#1b1612]/15'
        )}
      >
      {/* Main header row — grid keeps logo centered (equal 1fr tracks + auto logo column). */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-x-3 px-3 sm:px-5 md:gap-x-8 md:px-10 min-h-[58px] py-2.5 md:min-h-0 md:h-24 md:py-0">
        {/* Left: mobile search toggle + menu / desktop search */}
        <div className="flex min-w-0 items-center justify-self-start gap-3 md:gap-3">
          <button
            type="button"
            disabled={mobileChromeSuspendedBySearch}
            className="inline-flex shrink-0 rounded-md py-1.5 px-0 text-foreground hover:bg-foreground/[0.06] hover:text-foreground/70 disabled:cursor-not-allowed disabled:opacity-40 md:hidden"
            onClick={() => {
              setMobileSearchOpen(false)
              setMobileOpen((v) => {
                const next = !v
                if (next) {
                  setAccountOpen(false)
                  setGuestAccountOpen(false)
                }
                return next
              })
            }}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? t('sf.nav.close_menu') : t('sf.nav.toggle_menu')}
          >
            {mobileOpen ? <X className="h-[22px] w-[22px]" strokeWidth={1.5} /> : <Menu className="h-[22px] w-[22px]" strokeWidth={1.5} />}
          </button>
          <button
            type="button"
            disabled={mobileChromeSuspendedByNav}
            className="inline-flex shrink-0 rounded-md py-1.5 px-0 text-foreground hover:text-foreground/80 disabled:cursor-not-allowed disabled:opacity-40 md:hidden"
            onClick={() => {
              setMobileSearchOpen((open) => {
                const next = !open
                if (next) {
                  setMobileOpen(false)
                  setAccountOpen(false)
                  setGuestAccountOpen(false)
                }
                return next
              })
            }}
            aria-expanded={mobileSearchOpen}
            aria-label={t('sf.nav.search')}
          >
            <Search className="h-[22px] w-[22px]" strokeWidth={1.5} aria-hidden />
          </button>

          <div className="hidden min-w-0 max-w-[min(340px,100%)] md:block">
            <HeaderSearch variant="desktop" />
          </div>
        </div>

        {/* Center: Logo (grid middle column = true center) */}
        <div className="flex min-w-0 flex-col items-center justify-center justify-self-center px-0.5 md:px-1">
          <Link
            href="/"
            className="flex max-w-[min(200px,min(46vw,240px))] flex-col items-center gap-0 text-foreground hover:text-foreground/80 sm:max-w-[min(220px,40vw)] md:max-w-[min(280px,34vw)]"
          >
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={SITE_NAME}
                className="h-7 w-auto max-h-8 max-w-full object-contain object-center sm:h-9 md:h-24 lg:h-28 logo-dimo"
              />
            ) : (
              <span className="block max-w-full text-center font-serif text-[clamp(0.9rem,3.8vw,1.35rem)] md:text-3xl lg:text-[32px] tracking-[0.22em] uppercase font-light">
                {SITE_NAME}
              </span>
            )}
          </Link>
        </div>

        {/* Right: icons */}
        <div className="flex shrink-0 items-center justify-self-end justify-end gap-3.5 md:gap-5">
          {sessionStatus === 'authenticated' && session ? (
            <>
            <div ref={accountRef} className="relative flex">
              <button
                type="button"
                disabled={suspendMobileAccountCart}
                aria-label={t('sf.nav.account_menu_aria')}
                aria-haspopup="menu"
                aria-expanded={accountOpen}
                onClick={() => setAccountOpen((v) => !v)}
                className="text-foreground transition-colors hover:text-foreground/65 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <AccountIcon className="h-[22px] w-[22px] text-foreground md:h-6 md:w-6" />
              </button>
              {accountOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-50 mt-3 w-64 border border-foreground/15 bg-background shadow-[0_16px_40px_-16px_rgba(0,0,0,0.18)]"
                >
                  <div className="border-b border-foreground/10 px-5 py-4">
                    <p className="text-[10px] uppercase tracking-[0.28em] text-muted-foreground">
                      {t('sf.account.signed_in_as')}
                    </p>
                    <p className="mt-1 truncate font-serif text-[15px]">
                      {session.user?.name || session.user?.email}
                    </p>
                  </div>
                  <ul className="py-2 text-[12px] uppercase tracking-[0.22em]">
                    {(
                      [
                        { href: '/account', k: 'sf.account.overview' as const },
                        { href: '/account/orders', k: 'sf.account.orders' as const },
                        { href: '/wishlist', k: 'sf.nav.wishlist' as const },
                        { href: '/account/addresses', k: 'sf.account.addresses' as const },
                        { href: '/account/profile', k: 'sf.account.profile' as const },
                      ] as const
                    ).map((item) =>
                      item.k === 'sf.nav.wishlist' ? (
                        <Fragment key="wishlist-nav">
                          <li className="lg:hidden">
                            <Link
                              href="/account/wishlist"
                              onClick={() => setAccountOpen(false)}
                              className="block px-5 py-2.5 text-foreground/80 hover:bg-[#edebde] hover:text-foreground"
                            >
                              {t(item.k)}
                            </Link>
                          </li>
                          <li className="hidden lg:block">
                            <Link
                              href="/wishlist"
                              onClick={() => setAccountOpen(false)}
                              className="block px-5 py-2.5 text-foreground/80 hover:bg-[#edebde] hover:text-foreground"
                            >
                              {t(item.k)}
                            </Link>
                          </li>
                        </Fragment>
                      ) : (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            onClick={() => setAccountOpen(false)}
                            className="block px-5 py-2.5 text-foreground/80 hover:bg-[#edebde] hover:text-foreground"
                          >
                            {t(item.k)}
                          </Link>
                        </li>
                      ),
                    )}
                  </ul>
                  <div className="border-t border-foreground/10 px-5 py-3">
                    <button
                      type="button"
                      className={signOutTriggerClassName('header-dropdown')}
                      onClick={() => {
                        setAccountOpen(false)
                        setSignOutDialogOpen(true)
                      }}
                    >
                      {t('sf.nav.sign_out')}
                    </button>
                  </div>
                </div>
              )}
            </div>
            <SignOutConfirmButton
              open={signOutDialogOpen}
              onOpenChange={setSignOutDialogOpen}
              trigger={false}
            />
            </>
          ) : sessionStatus === 'unauthenticated' ? (
            <>
              {/* Guest — mobile: tap popover only (isolated from desktop hover/focus-within group) */}
              <div ref={guestAccountRef} className="relative flex md:hidden">
                <button
                  type="button"
                  disabled={suspendMobileAccountCart}
                  aria-label={t('sf.nav.account_options_aria')}
                  aria-haspopup="dialog"
                  aria-expanded={guestAccountOpen}
                  onClick={() => setGuestAccountOpen((v) => !v)}
                  className="text-foreground transition-colors hover:text-foreground/65 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <AccountIcon className="h-[22px] w-[22px] text-foreground md:h-6 md:w-6" />
                </button>
                {guestAccountOpen && (
                  <div className="absolute right-0 top-full z-50 mt-2 w-[280px] border border-foreground/20 bg-background shadow-[0_16px_40px_-16px_rgba(0,0,0,0.18)]">
                    <div className="px-4 py-3 text-[13px] leading-snug text-foreground/85">
                      <p className="font-medium text-foreground">{t('sf.account.guest_rewards_title')}</p>
                      <GuestAuthBenefits />
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[12px]">
                        <Link
                          href="/login"
                          onClick={() => setGuestAccountOpen(false)}
                          className="underline underline-offset-2 decoration-foreground/60 hover:opacity-75"
                        >
                          {t('sf.nav.sign_in')}
                        </Link>
                        <span className="text-muted-foreground">{t('sf.account.or')}</span>
                        <Link
                          href="/login"
                          onClick={() => setGuestAccountOpen(false)}
                          className="underline underline-offset-2 decoration-foreground/60 hover:opacity-75"
                        >
                          {t('sf.account.join_free')}
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Guest — desktop: sign-in link + hover/focus rewards card */}
              <div className="group/account relative hidden md:flex">
                <Link
                  href="/login"
                  aria-label={t('sf.nav.sign_in')}
                  className="text-foreground hover:text-foreground/65 transition-colors"
                >
                  <AccountIcon className="text-foreground" />
                </Link>

                <div
                  className={cn(
                    'pointer-events-none invisible absolute right-0 top-full z-50 mt-0 w-[280px] border border-foreground/20 bg-background shadow-[0_16px_40px_-16px_rgba(0,0,0,0.18)] transition-all duration-200',
                    'opacity-0 translate-y-1',
                    'group-hover/account:visible group-hover/account:pointer-events-auto group-hover/account:opacity-100 group-hover/account:translate-y-0',
                    'group-focus-within/account:visible group-focus-within/account:pointer-events-auto group-focus-within/account:opacity-100 group-focus-within/account:translate-y-0'
                  )}
                >
                  <div className="px-4 py-3 text-[13px] leading-snug text-foreground/85">
                    <p className="font-medium text-foreground">{t('sf.account.guest_rewards_title')}</p>
                    <GuestAuthBenefits />
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[12px]">
                      <Link href="/login" className="underline underline-offset-2 decoration-foreground/60 hover:opacity-75">
                        {t('sf.nav.sign_in')}
                      </Link>
                      <span className="text-muted-foreground">{t('sf.account.or')}</span>
                      <Link href="/login" className="underline underline-offset-2 decoration-foreground/60 hover:opacity-75">
                        {t('sf.account.join_free')}
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="relative flex">
              <button
                type="button"
                disabled
                aria-busy
                aria-label={t('sf.nav.account_menu_aria')}
                className="cursor-wait text-foreground opacity-50"
              >
                <AccountIcon className="h-[22px] w-[22px] text-foreground md:h-6 md:w-6" />
              </button>
            </div>
          )}
          <Link
            href="/wishlist"
            aria-label={
              mounted && wishlistCount > 0
                ? `${t('sf.nav.wishlist')} (${wishlistCount} ${
                    wishlistCount === 1 ? t('sf.cart.item_singular') : t('sf.cart.item_plural')
                  })`
                : t('sf.nav.wishlist')
            }
            className="relative hidden text-foreground transition-colors hover:text-foreground/65 md:inline-flex"
          >
            <Heart
              strokeWidth={1.5}
              className="h-[22px] w-[22px] text-foreground md:h-6 md:w-6"
              aria-hidden
            />
            {mounted && wishlistCount > 0 && (
              <span className="absolute -top-1 -right-1.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-[#490004] px-0.5 text-[9px] font-medium text-background md:-top-1.5 md:-right-2 md:h-4 md:min-w-4 md:text-[10px]">
                {wishlistCount}
              </span>
            )}
          </Link>
          <button
            disabled={suspendMobileAccountCart}
            aria-label={
              totalItems > 0
                ? `${t('sf.nav.cart')} (${totalItems} ${
                    totalItems === 1 ? t('sf.cart.item_singular') : t('sf.cart.item_plural')
                  })`
                : t('sf.nav.cart')
            }
            onClick={() => {
              setMobileSearchOpen(false)
              setIsCartOpen(true)
            }}
            className="relative text-foreground transition-colors hover:text-foreground/65 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <CartIcon className="h-[22px] w-[22px] text-foreground md:h-6 md:w-6" />
            {totalItems > 0 && (
              <span className="absolute -top-1 -right-1.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-[#490004] px-0.5 text-[9px] font-medium text-background md:-top-1.5 md:-right-2 md:h-4 md:min-w-4 md:text-[10px]">
                {totalItems}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile: full-width search opens below the bar */}
      {mobileSearchOpen && (
        <div className="relative z-[45] border-t border-foreground/10 bg-background px-3 pb-3 pt-2 shadow-[0_10px_28px_-14px_rgba(0,0,0,0.18)] md:hidden">
          <HeaderSearch
            variant="mobile"
            autoFocus
            onNavigate={() => {
              setMobileSearchOpen(false)
              setMobileOpen(false)
            }}
          />
        </div>
      )}

      {/* Desktop navigation bar */}
      <nav
        className="hidden md:flex border-t border-foreground/10"
        onMouseLeave={scheduleClose}
        aria-label={t('sf.nav.main_nav')}
      >
        <ul className="flex mx-auto items-center">
          {navCategories.map((cat) => {
            const isActive = activeMenu === cat.label
            const mode = parseNavCategorySubmenuType(cat.submenuType)
            const triggerClass = `group relative flex items-center gap-1.5 px-6 py-4 text-[13px] lg:text-[14px] tracking-[0.22em] uppercase font-medium transition-colors ${
              isActive ? 'text-[#1b1612]' : 'text-[#1b1612]/70 hover:text-[#1b1612]'
            }`

            if (mode === 'link') {
              return (
                <li key={cat.label} className="relative">
                  <Link
                    href={cat.href}
                    className={triggerClass}
                    onMouseEnter={closeNow}
                  >
                    <span className="relative">{cat.label}</span>
                  </Link>
                </li>
              )
            }

            return (
              <li key={cat.label} className="relative">
                <button
                  type="button"
                  className={triggerClass}
                  onMouseEnter={() => scheduleOpen(cat.label)}
                  onMouseLeave={scheduleClose}
                  onFocus={() => scheduleOpen(cat.label)}
                  onClick={() => {
                    cancelOpen()
                    cancelClose()
                    setActiveMenu(isActive ? null : cat.label)
                  }}
                  aria-expanded={isActive}
                  aria-haspopup="true"
                >
                  <span className="relative">
                    {cat.label}
                    <span
                      className={`pointer-events-none absolute -bottom-[6px] left-0 right-0 h-px bg-[#1b1612] transition-opacity ${
                        isActive ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  </span>
                  <ChevronDown
                    size={13}
                    strokeWidth={1.5}
                    className={`text-[#1b1612]/70 transition-transform ${isActive ? 'rotate-180' : ''}`}
                  />
                </button>
                {mode === 'simple' && isActive ? (
                  <div
                    className="absolute left-0 top-[calc(100%-2px)] z-[60] w-[min(92vw,18rem)] border border-foreground/15 bg-background py-1 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.22)]"
                    onMouseEnter={cancelClose}
                    onMouseLeave={scheduleClose}
                    role="menu"
                  >
                    {cat.groups.map((group) => (
                      <div
                        key={group.title}
                        className="border-b border-foreground/10 px-3 py-2 last:border-b-0"
                      >
                        <p className="text-[9px] font-medium uppercase tracking-[0.28em] text-foreground/50">
                          {group.title}
                        </p>
                        <ul className="mt-2 space-y-1">
                          {group.items.map((item) => (
                            <li key={`${group.title}-${item.label}`}>
                              <Link
                                href={item.href}
                                onClick={closeNow}
                                className="block py-1 text-[12px] leading-snug text-foreground/85 transition-colors hover:text-foreground"
                              >
                                {item.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                    <div className="border-t border-foreground/10 px-3 py-2.5">
                      <Link
                        href={cat.href}
                        onClick={closeNow}
                        className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-foreground hover:opacity-80"
                      >
                        {t('sf.nav.shop_all')} {cat.label}
                        <ChevronDown
                          size={11}
                          className="-rotate-90 text-foreground"
                          aria-hidden
                        />
                      </Link>
                    </div>
                  </div>
                ) : null}
              </li>
            )
          })}
          {showGiftCardInNav && giftCardSlug ? (
            <li className="relative ml-2">
              <Link
                href={`/products/${giftCardSlug}`}
                onMouseEnter={scheduleClose}
                onFocus={scheduleClose}
                className={cn(
                  'group inline-flex items-center gap-2 rounded-full border border-[#4a0001] bg-[#4a0001] px-4 py-2 text-[12px] lg:text-[12.5px] tracking-[0.22em] uppercase font-medium text-[#edebde] shadow-sm transition-colors',
                  'hover:bg-[#490004] hover:border-[#490004] focus:outline-none focus:ring-2 focus:ring-[#4a0001]/30 focus:ring-offset-2'
                )}
              >
                <Gift size={14} strokeWidth={1.6} className="shrink-0" aria-hidden />
                <span>{t('sf.nav.gift_card')}</span>
              </Link>
            </li>
          ) : null}
        </ul>
      </nav>

      {/* Mega menu dropdown (desktop, full-width — only for categories set to megamenu) */}
      {activeMenu &&
        parseNavCategorySubmenuType(
          navCategories.find((c) => c.label === activeMenu)?.submenuType
        ) === 'megamenu' && (
        <div
          className="hidden md:block absolute left-0 right-0 z-50 border-t border-foreground/10 bg-background shadow-[0_24px_48px_-24px_rgba(0,0,0,0.25)]"
          onMouseEnter={cancelClose}
          onMouseLeave={scheduleClose}
        >
          {(() => {
            const cat = navCategories.find((c) => c.label === activeMenu)
            if (!cat) return null
            const features = cat.features ?? []
            const hasFeatures = features.length > 0
            const close = closeNow
            return (
              <div className="mx-auto w-full max-w-[1400px] px-10 py-7 lg:px-14 lg:py-8">
                <div
                  className={cn(
                    'grid gap-10',
                    /* Link columns + promos: split 50/50 on large screens so feature tiles can sit in a wide row */
                    hasFeatures ? 'lg:grid-cols-2' : ''
                  )}
                >
                  <div
                    className={cn(
                      'grid gap-10',
                      hasFeatures
                        ? 'sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3'
                        : 'lg:grid-cols-3'
                    )}
                  >
                    {cat.groups.map((group) => (
                      <div key={group.title} className="min-w-0">
                        <p className="text-[10px] font-medium uppercase tracking-[0.32em] text-foreground/55">
                          {group.title}
                        </p>
                        <ul className="mt-3.5 space-y-2">
                          {group.items.map((item) => (
                            <li key={`${group.title}-${item.label}`}>
                              <Link
                                href={item.href}
                                onClick={close}
                                className="inline-flex items-center gap-2 text-[13px] leading-snug text-foreground/80 transition-colors hover:text-foreground"
                              >
                                <span className="relative after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-foreground after:transition-transform after:duration-300 hover:after:scale-x-100">
                                  {item.label}
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  {hasFeatures && (
                    <div
                      className={cn(
                        'grid min-h-[200px] min-w-0 gap-4 self-stretch',
                        /* One row of tiles, parallel — same band as link columns */
                        features.length === 1 && 'grid-cols-1',
                        features.length === 2 && 'grid-cols-1 sm:grid-cols-2',
                        features.length >= 3 && 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                      )}
                    >
                      {features.map((feat, featIdx) => {
                        const alt =
                          feat.title?.trim() ||
                          feat.cta?.trim() ||
                          `${cat.label} highlight ${featIdx + 1}`
                        const compactTile = features.length > 1
                        return (
                          <Link
                            key={`${feat.href}-${featIdx}`}
                            href={feat.href}
                            onClick={close}
                            className={cn(
                              'group relative flex min-h-[200px] min-w-0 overflow-hidden bg-beige/40',
                              features.length === 1 ? 'min-h-[240px] lg:min-h-[280px]' : 'min-h-[200px]'
                            )}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={feat.image}
                              alt={alt}
                              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
                            <div className="relative mt-auto flex w-full flex-col justify-end p-4 lg:p-5">
                              {feat.subtitle?.trim() && (
                                <p className="line-clamp-2 text-[10px] leading-relaxed text-white/85">
                                  {feat.subtitle.trim()}
                                </p>
                              )}
                              {feat.title?.trim() && (
                                <p
                                  className={cn(
                                    'font-serif uppercase tracking-[0.1em] text-white',
                                    feat.subtitle?.trim() ? 'mt-1.5' : '',
                                    compactTile
                                      ? 'line-clamp-2 text-base leading-tight lg:text-lg'
                                      : 'text-xl'
                                  )}
                                >
                                  {feat.title.trim()}
                                </p>
                              )}
                              <span className="mt-2 inline-flex w-fit border-b border-white pb-0.5 text-[10px] font-semibold uppercase tracking-[0.28em] text-white">
                                {(feat.cta ?? '').trim() || t('sf.nav.shop_now')}
                              </span>
                            </div>
                          </Link>
                        )
                      })}
                    </div>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-foreground/10 pt-4">
                  <Link
                    href={cat.href}
                    onClick={close}
                    className="group inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-foreground"
                  >
                    <span className="relative pb-0.5 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-px after:bg-foreground">
                      {t('sf.nav.shop_all')} {cat.label}
                    </span>
                    <ChevronDown size={12} className="-rotate-90 text-foreground transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </div>
            )
          })()}
        </div>
      )}

      {/* Mobile drill-down menu — panel below header; main bar toggle shows X to close */}
      {mobileOpen && (
        <div
          className="absolute left-0 right-0 top-full z-[95] flex max-h-[min(calc(100dvh-3rem),90vh)] flex-col border-t border-foreground/10 bg-background shadow-[0_24px_48px_-20px_rgba(0,0,0,0.22)] md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={t('sf.nav.mobile_nav')}
        >
          <nav className="relative min-h-[min(280px,45vh)] flex-1 overflow-hidden" aria-label={currentMobileTitle}>
            <div className="relative h-[min(65vh,calc(100dvh-10rem))] w-full max-h-[calc(100dvh-9rem)]">
              {mobileTransition && (
                <ul
                  className={cn(
                    mobileMenuPanelBaseClass,
                    mobileTransition.dir === 1
                      ? 'pointer-events-none z-0 translate-x-0'
                      : cn(
                          mobileMenuOverlayPanelClass,
                          mobileTransitionEntered
                            ? 'pointer-events-none translate-x-full'
                            : 'translate-x-0'
                        )
                  )}
                  aria-hidden
                >
                  {mobileTransition.from.length > 0 && (
                    <li className="border-b border-foreground/10">
                      <button
                        type="button"
                        onClick={backMobileLevel}
                        className="flex min-h-[52px] w-full items-center gap-2 px-4 text-left text-[13px] uppercase tracking-[0.18em] text-foreground"
                        aria-label="Back"
                      >
                        <ChevronLeft size={14} strokeWidth={1.8} />
                        <span>Back</span>
                      </button>
                    </li>
                  )}
                  {fromMobileItems.map((item) => (
                    <li key={item.id} className="border-b border-foreground/10">
                      {item.href ? (
                        <Link
                          href={item.href}
                          onClick={closeMobileMenu}
                          className="flex min-h-[52px] w-full items-center justify-between px-4 text-[13px] uppercase tracking-[0.18em] text-foreground"
                        >
                          <span className="truncate">{item.label}</span>
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => enterMobileNode(item)}
                          className="flex min-h-[52px] w-full items-center justify-between px-4 text-left text-[13px] uppercase tracking-[0.18em] text-foreground"
                        >
                          <span className="truncate">{item.label}</span>
                          <ChevronRight size={14} strokeWidth={1.7} className="text-foreground/65" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              <ul
                className={cn(
                  mobileMenuPanelBaseClass,
                  mobileTransition
                    ? mobileTransition.dir === 1
                      ? cn(
                          mobileMenuOverlayPanelClass,
                          mobileTransitionEntered ? 'translate-x-0' : 'translate-x-full'
                        )
                      : 'pointer-events-none z-0 translate-x-0'
                    : 'z-0 translate-x-0'
                )}
              >
                {mobilePath.length > 0 && (
                  <li className="border-b border-foreground/10">
                    <button
                      type="button"
                      onClick={backMobileLevel}
                      className="flex min-h-[52px] w-full items-center gap-2 px-4 text-left text-[13px] uppercase tracking-[0.18em] text-foreground"
                      aria-label="Back"
                    >
                      <ChevronLeft size={14} strokeWidth={1.8} />
                      <span>Back</span>
                    </button>
                  </li>
                )}
                {currentMobileItems.map((item) => (
                  <li key={item.id} className="border-b border-foreground/10">
                    {item.href ? (
                      <Link
                        href={item.href}
                        onClick={closeMobileMenu}
                        className="flex min-h-[52px] w-full items-center justify-between px-4 text-[13px] uppercase tracking-[0.18em] text-foreground"
                      >
                        <span className="truncate">{item.label}</span>
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => enterMobileNode(item)}
                        className="flex min-h-[52px] w-full items-center justify-between px-4 text-left text-[13px] uppercase tracking-[0.18em] text-foreground"
                      >
                        <span className="truncate">{item.label}</span>
                        <ChevronRight size={14} strokeWidth={1.7} className="text-foreground/65" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        </div>
      )}
      </header>
    </>
  )
}
