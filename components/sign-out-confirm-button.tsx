'use client'

import { useState } from 'react'
import { signOut } from 'next-auth/react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useT } from '@/lib/i18n/use-t'
import { cn } from '@/lib/utils'

export type SignOutConfirmVariant = 'account-mobile-strip' | 'account-sidebar' | 'header-dropdown'

export function signOutTriggerClassName(
  variant: SignOutConfirmVariant = 'account-sidebar',
  className?: string,
) {
  return cn(
    variant === 'account-mobile-strip' &&
      'inline-block px-4 py-4 text-[11px] uppercase tracking-[0.24em] text-muted-foreground hover:text-foreground',
    variant === 'account-sidebar' &&
      'mt-5 self-start text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground',
    variant === 'header-dropdown' &&
      'text-[11px] uppercase tracking-[0.24em] text-muted-foreground underline underline-offset-4 hover:text-foreground',
    className,
  )
}

export type SignOutConfirmButtonProps = {
  /** Visually matches each placement */
  variant?: SignOutConfirmVariant
  className?: string
  /** Runs when the user asks to sign out (e.g. close parent dropdown) before the dialog opens */
  onOpenConfirm?: () => void
  /** Controlled dialog — use with `trigger={false}` so the dialog survives parent unmount (e.g. header menu) */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** When false, only the confirm dialog is rendered (parent supplies the trigger) */
  trigger?: boolean
}

function SignOutConfirmDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const t = useT()

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="z-[110] gap-6 sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-serif text-lg">
            {t('sf.account.sign_out_confirm_title')}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-[13px] leading-relaxed">
            {t('sf.account.sign_out_confirm_description')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-3 sm:flex-row sm:justify-end">
          <AlertDialogCancel className="mt-0 border-foreground/20 sm:mt-0">
            {t('sf.account.sign_out_confirm_cancel')}
          </AlertDialogCancel>
          <AlertDialogAction
            className="bg-[#490004] text-white hover:bg-[#350003]"
            onClick={() => void signOut({ callbackUrl: '/' })}
          >
            {t('sf.account.sign_out_confirm_confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function SignOutConfirmButton({
  variant = 'account-sidebar',
  className,
  onOpenConfirm,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  trigger = true,
}: SignOutConfirmButtonProps) {
  const t = useT()
  const [internalOpen, setInternalOpen] = useState(false)
  const isControlled = controlledOpen !== undefined && controlledOnOpenChange !== undefined
  const open = isControlled ? controlledOpen : internalOpen
  const setOpen = isControlled ? controlledOnOpenChange : setInternalOpen

  if (!trigger) {
    if (!isControlled) return null
    return <SignOutConfirmDialog open={open} onOpenChange={setOpen} />
  }

  return (
    <>
      <button
        type="button"
        className={signOutTriggerClassName(variant, className)}
        onClick={() => {
          setOpen(true)
          onOpenConfirm?.()
        }}
      >
        {t('sf.nav.sign_out')}
      </button>
      <SignOutConfirmDialog open={open} onOpenChange={setOpen} />
    </>
  )
}
