'use client'

import type { CSSProperties } from 'react'
import PhoneInput from 'react-phone-number-input'
import 'react-phone-number-input/style.css'
import { cn } from '@/lib/utils'
import { STOREFRONT_DEFAULT_PHONE_COUNTRY } from '@/lib/storefront-phone'

export type StorefrontPhoneInputVariant = 'checkout' | 'account' | 'pdp'

type Props = {
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  disabled?: boolean
  id?: string
  name?: string
  autoComplete?: string
  /** Highlights the field as invalid (e.g. after submit or blur). */
  invalid?: boolean
  variant?: StorefrontPhoneInputVariant
  className?: string
}

const variantShell: Record<StorefrontPhoneInputVariant, string> = {
  checkout:
    'flex h-12 w-full items-center gap-1 rounded-[4px] border border-[#c8c0a8] bg-white px-2 text-[15px] text-[#241413] transition-[color,box-shadow] focus-within:border-[#490004] focus-within:shadow-[0_0_0_2px_rgba(73,0,4,0.08)] focus-within:outline-none [border-width:0.5px]',
  account:
    'flex h-[42px] w-full items-center gap-1 rounded-lg border border-foreground/20 bg-transparent px-2 text-[13px] text-foreground shadow-none transition-colors hover:border-foreground/35 focus-within:border-foreground/50 focus-within:outline-none focus-within:ring-2 focus-within:ring-foreground/10',
  pdp:
    'flex h-11 w-full items-center gap-1 border border-foreground/20 bg-background px-2 text-[13px] text-foreground transition-colors outline-none focus-within:border-foreground',
}

const focusVar: Record<StorefrontPhoneInputVariant, string> = {
  checkout: '#490004',
  account: 'currentColor',
  pdp: 'currentColor',
}

export function StorefrontPhoneInput({
  value,
  onChange,
  onBlur,
  disabled,
  id,
  name,
  autoComplete = 'tel',
  invalid,
  variant = 'checkout',
  className,
}: Props) {
  const shell = variantShell[variant]
  const focusColor = focusVar[variant]

  return (
    <div
      className={cn(
        shell,
        invalid &&
          (variant === 'checkout'
            ? 'border-red-600 focus-within:border-red-600 focus-within:shadow-[0_0_0_2px_rgba(220,38,38,0.12)]'
            : 'border-red-500/60 focus-within:border-red-500/60'),
        className,
      )}
      style={
        {
          '--PhoneInput-color--focus': focusColor,
          '--PhoneInputCountryFlag-borderColor--focus': focusColor,
          '--PhoneInputCountrySelectArrow-color--focus': focusColor,
        } as CSSProperties
      }
    >
      <PhoneInput
        international
        defaultCountry={STOREFRONT_DEFAULT_PHONE_COUNTRY}
        value={value.trim() ? value : undefined}
        onChange={(v) => onChange(typeof v === 'string' ? v : '')}
        onBlur={onBlur}
        disabled={disabled}
        id={id}
        name={name}
        autoComplete={autoComplete}
        className="PhoneInput !flex min-w-0 flex-1 items-center gap-1"
        numberInputProps={{
          'aria-invalid': invalid || undefined,
          className: cn(
            '!m-0 !min-h-0 min-w-0 flex-1 border-0 bg-transparent p-0 text-inherit shadow-none outline-none ring-0 focus:ring-0',
            variant === 'checkout'
              ? 'placeholder:text-[#998870]'
              : 'placeholder:text-muted-foreground/70',
          ),
        }}
      />
    </div>
  )
}
