import Link from 'next/link'
import { Lock, Truck, RotateCcw } from 'lucide-react'

type Props = {
  eyebrow: string
  title: string
  intro?: string
  children: React.ReactNode
  altLink?: {
    prompt: string
    href: string
    label: string
  }
}

export function AuthShell({ eyebrow, title, intro, children, altLink }: Props) {
  return (
    <section className="relative bg-[#faf7f0]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-beige/70 via-beige/20 to-transparent"
      />

      <div className="relative mx-auto flex max-w-[1400px] flex-col px-5 py-12 md:px-10 md:py-16 lg:px-14 lg:py-20">
        <nav className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <span className="mx-2 text-foreground/30">/</span>
          <span className="text-foreground">{eyebrow}</span>
        </nav>

        <div className="mx-auto mt-10 flex w-full max-w-[520px] flex-col items-center">
          <div className="w-full text-center">
            <h1 className="mt-3 font-serif text-[30px] font-light uppercase leading-tight tracking-[0.1em] md:text-[40px]">
              {title}
            </h1>
          </div>

          <div className="mt-10 w-full border border-foreground/10 bg-background p-6 shadow-[0_1px_0_rgba(0,0,0,0.02)] sm:p-8 md:p-10">
            {children}
          </div>

          {altLink && (
            <p className="mt-6 text-center text-[12px] text-muted-foreground">
              {altLink.prompt}{' '}
              <Link
                href={altLink.href}
                className="text-foreground underline underline-offset-4 hover:opacity-75"
              >
                {altLink.label}
              </Link>
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

function TrustItem({
  icon,
  label,
  hint,
}: {
  icon: React.ReactNode
  label: string
  hint: string
}) {
  return (
    <li className="flex flex-col items-center gap-2 px-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-foreground/15 text-foreground/70">
        {icon}
      </span>
      <span className="text-[10px] uppercase tracking-[0.22em] text-foreground/80">
        {label}
      </span>
      <span className="text-[10px] leading-snug text-muted-foreground">
        {hint}
      </span>
    </li>
  )
}

export function AuthField({
  label,
  children,
  hint,
  trailing,
}: {
  label: string
  children: React.ReactNode
  hint?: React.ReactNode
  trailing?: React.ReactNode
}) {
  return (
    <label className="flex flex-col text-[11px] uppercase tracking-[0.24em] text-muted-foreground">
      <span className="flex items-center justify-between">
        <span>{label}</span>
        {trailing}
      </span>
      <span className="mt-2">{children}</span>
      {hint && (
        <span className="mt-1.5 text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
          {hint}
        </span>
      )}
    </label>
  )
}

export const authInputClass =
  'w-full border border-foreground/20 bg-background px-4 py-3 text-[13px] normal-case tracking-normal text-foreground outline-none transition-colors focus:border-foreground'

export const authButtonClass =
  'w-full border border-foreground bg-foreground px-6 py-3.5 text-[11px] uppercase tracking-[0.28em] font-semibold text-background transition-colors hover:bg-background hover:text-foreground disabled:opacity-60'
