'use client'

import { useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { signIn, getSession } from 'next-auth/react'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { XIcon } from 'lucide-react'
import { ForgotPasswordModal } from '@/components/forgot-password-modal'
import { RichStorefrontText } from '@/components/rich-storefront-text'
import { useT } from '@/lib/i18n/use-t'
import { cn } from '@/lib/utils'

const fieldInputCls =
  'h-12 w-full rounded-[4px] border-[0.5px] border-[#c8c0a8] bg-white px-3 text-[15px] text-[#241413] placeholder:text-[#998870] transition-[border-color,box-shadow] focus:border-[#490004] focus:shadow-[0_0_0_2px_rgba(73,0,4,0.08)] focus:outline-none'

const modalTitleSerif =
  'font-serif text-xl font-semibold leading-snug tracking-tight text-gray-900 sm:text-[1.35rem]'

/** Inline links inside checkout modals (footer, forgot password). */
const brandLinkClass =
  'cursor-pointer font-medium text-[#490004] underline decoration-[#490004] decoration-[0.5px] underline-offset-[3px] transition-colors hover:text-[#5a0005]'

/** Banner callout — bolder so login/register actions read clearly in body copy. */
const bannerLinkClass =
  'cursor-pointer rounded-sm px-0.5 font-semibold text-[#490004] underline decoration-[#490004] decoration-2 underline-offset-[5px] transition-[color,background-color,decoration-color] hover:bg-[#490004]/10 hover:text-[#5a0005] hover:decoration-[#5a0005] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#490004]/35'

const ctaRedClass =
  'h-12 w-full cursor-pointer rounded-[4px] bg-[#490004] text-[15px] font-semibold uppercase tracking-[0.06em] text-[#F5F4EB] transition-colors hover:bg-[#5a0005] disabled:cursor-not-allowed disabled:opacity-60'

const dialogContentClass = cn(
  'gap-0 overflow-hidden border-gray-200 p-0 shadow-lg sm:max-w-md',
  'max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:top-auto max-sm:left-0 max-sm:right-0 max-sm:max-h-[min(92dvh,100%)] max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:overflow-y-auto max-sm:rounded-b-none max-sm:rounded-t-2xl max-sm:border-x-0 max-sm:border-b-0',
)

/** Single admin-managed banner; `{{login:Label}}` / `{{register:Label}}` become buttons. */
const CHECKOUT_AUTH_BANNER_TOKEN = /\{\{(login|register):([\s\S]*?)\}\}/g

function renderCheckoutAuthBanner(
  source: string,
  openLogin: () => void,
  openRegister: () => void,
  linkClass: string,
): ReactNode {
  const nodes: ReactNode[] = []
  let i = 0
  const re = new RegExp(CHECKOUT_AUTH_BANNER_TOKEN.source, 'g')
  let m: RegExpExecArray | null
  let k = 0
  while ((m = re.exec(source)) !== null) {
    if (m.index > i) nodes.push(source.slice(i, m.index))
    const kind = m[1] as 'login' | 'register'
    const label = m[2].trim()
    nodes.push(
      <button
        key={`checkout-auth-banner-${k++}`}
        type="button"
        onClick={kind === 'login' ? openLogin : openRegister}
        className={linkClass}
      >
        {label}
      </button>,
    )
    i = re.lastIndex
  }
  if (i < source.length) nodes.push(source.slice(i))
  return nodes.length > 0 ? nodes : source
}

export type CheckoutAuthSuccessPayload = {
  email: string
  firstName?: string
  lastName?: string
}

type Props = {
  onAuthenticated: (payload: CheckoutAuthSuccessPayload) => void
}

export function CheckoutAuthGate({ onAuthenticated }: Props) {
  const t = useT()
  const router = useRouter()
  const [loginOpen, setLoginOpen] = useState(false)
  const [registerOpen, setRegisterOpen] = useState(false)
  const [forgotOpen, setForgotOpen] = useState(false)

  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)

  const [regFirst, setRegFirst] = useState('')
  const [regLast, setRegLast] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [registerError, setRegisterError] = useState('')
  const [registerLoading, setRegisterLoading] = useState(false)

  function openLogin() {
    setRegisterOpen(false)
    setLoginOpen(true)
  }

  function openRegister() {
    setLoginOpen(false)
    setRegisterOpen(true)
  }

  async function onLoginSubmit(e: React.FormEvent) {
    e.preventDefault()
    e.stopPropagation()
    setLoginError('')
    setLoginLoading(true)
    try {
      const res = await signIn('credentials', {
        email: loginEmail.trim().toLowerCase(),
        password: loginPassword,
        redirect: false,
      })
      setLoginLoading(false)
      if (res?.error === 'Configuration' || res?.status === 500) {
        setLoginError(t('sf.checkout_auth.login_error_config'))
        return
      }
      if (res?.error) {
        setLoginError(t('sf.checkout_auth.login_error_invalid'))
        return
      }
      await getSession()
      const email = loginEmail.trim().toLowerCase()
      setLoginOpen(false)
      setLoginPassword('')
      onAuthenticated({ email })
      router.refresh()
    } catch {
      setLoginLoading(false)
      setLoginError(t('sf.checkout_auth.login_error_generic'))
    }
  }

  async function onRegisterSubmit(e: React.FormEvent) {
    e.preventDefault()
    e.stopPropagation()
    setRegisterError('')
    setRegisterLoading(true)
    const email = regEmail.trim().toLowerCase()
    const name = `${regFirst.trim()} ${regLast.trim()}`.trim()

    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name || undefined,
        email,
        password: regPassword,
        marketingOptIn: true,
      }),
    })

    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      const raw = data.error ?? ''
      let msg = t('sf.checkout_auth.register_error_generic')
      if (raw.includes('already exists')) {
        msg = t('sf.checkout_auth.register_error_email_exists')
      } else if (raw.includes('min 8') || raw.includes('password')) {
        msg = t('sf.checkout_auth.register_error_password')
      } else if (raw.includes('Valid email')) {
        msg = t('sf.checkout_auth.register_error_validation')
      }
      setRegisterError(msg)
      setRegisterLoading(false)
      return
    }

    const sign = await signIn('credentials', {
      email,
      password: regPassword,
      redirect: false,
    })
    setRegisterLoading(false)
    if (sign?.error) {
      setRegisterError(t('sf.checkout_auth.register_error_signin_after_create'))
      openLogin()
      setLoginEmail(email)
      return
    }
    await getSession()
    setRegisterOpen(false)
    setRegPassword('')
    onAuthenticated({
      email,
      firstName: regFirst.trim() || undefined,
      lastName: regLast.trim() || undefined,
    })
    router.refresh()
  }

  return (
    <>
      <div className="mb-6 border-[0.5px] border-[#c8bc9a] border-l-[3px] border-l-[#490004] bg-beige/45 px-4 py-3.5 text-[14px] leading-relaxed text-[#241413]">
        <p>
          {renderCheckoutAuthBanner(t('sf.checkout_auth.banner'), openLogin, openRegister, bannerLinkClass)}
        </p>
      </div>

      <Dialog open={loginOpen} onOpenChange={setLoginOpen}>
        <DialogContent className={dialogContentClass} showCloseButton={false}>
          <DialogClose
            type="button"
            className="ring-offset-background focus:ring-ring absolute top-4 right-4 cursor-pointer rounded-xs p-2 text-gray-500 opacity-80 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden"
            aria-label={t('sf.checkout_auth.modal_close')}
          >
            <XIcon className="size-4" />
            <span className="sr-only">{t('sf.checkout_auth.modal_close')}</span>
          </DialogClose>
          <div className="border-b border-gray-100 px-5 pb-4 pt-5 sm:px-6 sm:pb-5 sm:pt-6">
            <DialogHeader className="space-y-0 text-left">
              <DialogTitle className={modalTitleSerif}>{t('sf.checkout_auth.login_title')}</DialogTitle>
            </DialogHeader>
          </div>
          <form onSubmit={onLoginSubmit} className="space-y-4 px-5 py-5 sm:px-6 sm:py-6">
            {loginError ? (
              <p className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
                {loginError}
              </p>
            ) : null}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-800">
                {t('sf.checkout_page.field_email')}
              </label>
              <input
                type="email"
                autoComplete="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className={fieldInputCls}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-800">
                {t('sf.checkout_auth.password_label')}
              </label>
              <input
                type="password"
                autoComplete="current-password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className={fieldInputCls}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setForgotOpen(true)
              }}
              className={`text-sm ${brandLinkClass}`}
            >
              {t('sf.checkout_auth.forgot_password')}
            </button>
            <button type="submit" disabled={loginLoading} className={ctaRedClass}>
              {loginLoading ? t('sf.checkout_auth.login_submitting') : t('sf.checkout_auth.login_submit')}
            </button>
            <p className="text-center text-sm text-gray-600">
              {t('sf.checkout_auth.footer_no_account')}{' '}
              <button type="button" onClick={() => openRegister()} className={brandLinkClass}>
                {t('sf.checkout_auth.banner_register_cta')}
              </button>
            </p>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={registerOpen} onOpenChange={setRegisterOpen}>
        <DialogContent className={dialogContentClass} showCloseButton={false}>
          <DialogClose
            type="button"
            className="ring-offset-background focus:ring-ring absolute top-4 right-4 cursor-pointer rounded-xs p-2 text-gray-500 opacity-80 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden"
            aria-label={t('sf.checkout_auth.modal_close')}
          >
            <XIcon className="size-4" />
            <span className="sr-only">{t('sf.checkout_auth.modal_close')}</span>
          </DialogClose>
          <div className="border-b border-gray-100 px-5 pb-4 pt-5 sm:px-6 sm:pb-5 sm:pt-6">
            <DialogHeader className="space-y-0 text-left">
              <DialogTitle className={modalTitleSerif}>{t('sf.checkout_auth.register_title')}</DialogTitle>
            </DialogHeader>
          </div>
          <div className="space-y-4 px-5 py-5 sm:px-6 sm:py-6">
            <div className="rounded-[8px] border border-[#490004]/20 bg-[#490004]/[0.06] px-3.5 py-3 text-[13px] leading-relaxed text-gray-900">
              <RichStorefrontText>{t('sf.checkout_auth.register_promo')}</RichStorefrontText>
            </div>
            <form onSubmit={onRegisterSubmit} className="space-y-4">
              {registerError ? (
                <p className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
                  {registerError}
                </p>
              ) : null}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-800">
                    {t('sf.checkout_page.field_first_name')}
                  </label>
                  <input
                    type="text"
                    autoComplete="given-name"
                    required
                    value={regFirst}
                    onChange={(e) => setRegFirst(e.target.value)}
                    className={fieldInputCls}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-800">
                    {t('sf.checkout_page.field_last_name')}
                  </label>
                  <input
                    type="text"
                    autoComplete="family-name"
                    required
                    value={regLast}
                    onChange={(e) => setRegLast(e.target.value)}
                    className={fieldInputCls}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-800">
                  {t('sf.checkout_page.field_email')}
                </label>
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  className={fieldInputCls}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-800">
                  {t('sf.checkout_auth.password_label')}
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className={fieldInputCls}
                />
              </div>
              <button type="submit" disabled={registerLoading} className={ctaRedClass}>
                {registerLoading
                  ? t('sf.checkout_auth.register_submitting')
                  : t('sf.checkout_auth.register_submit')}
              </button>
              <p className="text-center text-sm text-gray-600">
                {t('sf.checkout_auth.footer_have_account')}{' '}
                <button type="button" onClick={() => openLogin()} className={brandLinkClass}>
                  {t('sf.checkout_auth.banner_login_cta')}
                </button>
              </p>
            </form>
          </div>
        </DialogContent>
      </Dialog>

      <ForgotPasswordModal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        prefillEmail={loginEmail}
        title={t('sf.checkout_auth.forgot_title')}
        intro={t('sf.checkout_auth.forgot_intro')}
        emailLabel={t('sf.checkout_page.field_email')}
        sendCta={t('sf.checkout_auth.forgot_send')}
        sendingLabel={t('sf.checkout_auth.forgot_sending')}
        successTitle={t('sf.checkout_auth.forgot_success_title')}
        successBody={t('sf.checkout_auth.forgot_success_body')}
        differentEmail={t('sf.checkout_auth.forgot_different_email')}
        closeLabel={t('sf.checkout_auth.modal_close')}
      />
    </>
  )
}
