'use client'

import { useRef, useState } from 'react'
import { ArrowRight, Check, Instagram, Upload } from 'lucide-react'
import { cn } from '@/lib/utils'
import { StorefrontPhoneInput } from '@/components/storefront-phone-input'
import {
  INFLUENCER_AGE_GROUPS,
  INFLUENCER_CONTENT_CATEGORIES,
  INFLUENCER_CONTENT_TYPES,
} from '@/lib/influencer-application'

function TikTokGlyph({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  )
}
const fieldClass = cn(
  'w-full min-h-[48px] border border-[#1a1a1a]/18 bg-white px-4 py-2.5 text-[14px] leading-snug text-[#1a1a1a]',
  'rounded-none outline-none transition-[border-color,box-shadow] duration-150',
  'placeholder:text-[#1a1a1a]/40',
  'hover:border-[#1a1a1a]/35',
  'focus:border-[#1a1a1a] focus:ring-1 focus:ring-[#1a1a1a]/10',
  'disabled:cursor-not-allowed disabled:opacity-60',
)

const textareaClass = cn(fieldClass, 'min-h-[120px] resize-y py-3 leading-relaxed')

const statLabelClass = 'min-h-[2.75rem] items-end'

const phoneInputClass = cn(
  'min-h-[48px] rounded-none border-[#1a1a1a]/18 bg-white px-4 text-[14px] text-[#1a1a1a]',
  'hover:border-[#1a1a1a]/35 focus-within:border-[#1a1a1a] focus-within:ring-1 focus-within:ring-[#1a1a1a]/10',
)

type Status =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'success'; fullName: string; instagramHandle: string }
  | { kind: 'error'; message: string }

export function InfluencerApplicationForm() {
  const formRef = useRef<HTMLFormElement>(null)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [contentCategories, setContentCategories] = useState<string[]>([])
  const [audienceAgeGroups, setAudienceAgeGroups] = useState<string[]>([])
  const [contentTypes, setContentTypes] = useState<string[]>([])
  const [prBoxWilling, setPrBoxWilling] = useState<string>('')
  const [phone, setPhone] = useState('')
  const [screenshotFiles, setScreenshotFiles] = useState<File[]>([])

  const submitting = status.kind === 'loading'

  function toggleValue(list: string[], value: string, checked: boolean): string[] {
    if (checked) return list.includes(value) ? list : [...list, value]
    return list.filter((v) => v !== value)
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setStatus({ kind: 'loading' })

    try {
      const form = formRef.current
      if (!form) throw new Error('Formulari nuk u gjet.')

      const formData = new FormData(form)
      if (!phone.trim()) {
        throw new Error('Numri i telefonit është i detyrueshëm.')
      }
      formData.set('phone', phone)
      contentCategories.forEach((v) => formData.append('contentCategories', v))
      audienceAgeGroups.forEach((v) => formData.append('audienceAgeGroups', v))
      contentTypes.forEach((v) => formData.append('contentTypes', v))
      if (prBoxWilling) formData.set('prBoxWilling', prBoxWilling)

      const res = await fetch('/api/influencer-apply', {
        method: 'POST',
        body: formData,
      })
      const data = (await res.json().catch(() => null)) as {
        error?: string
        fullName?: string
        instagramHandle?: string
      } | null

      if (!res.ok) {
        throw new Error(data?.error ?? 'Aplikimi nuk u dërgua. Ju lutemi provoni përsëri.')
      }

      setStatus({
        kind: 'success',
        fullName: data?.fullName ?? '',
        instagramHandle: data?.instagramHandle ?? '',
      })
      form.reset()
      setContentCategories([])
      setAudienceAgeGroups([])
      setContentTypes([])
      setPrBoxWilling('')
      setPhone('')
      setScreenshotFiles([])
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Ndodhi një gabim i papritur.'
      setStatus({ kind: 'error', message })
    }
  }

  if (status.kind === 'success') {
    return (
      <div className="border border-[#1a1a1a]/12 bg-[#faf9f6] px-8 py-14 text-center md:px-12 md:py-16">
        <div className="mx-auto flex h-14 w-14 items-center justify-center border border-[#1a1a1a]/15 bg-white">
          <Check className="h-6 w-6 text-[#1a1a1a]/70" strokeWidth={1.5} />
        </div>
        <p className="mx-auto mt-6 max-w-xl font-serif text-xl font-light leading-snug text-[#1a1a1a] md:text-2xl">
          Faleminderit! Aplikimi juaj u dërgua me sukses. Do t&apos;ju kontaktojmë së shpejti.
        </p>
        {(status.fullName || status.instagramHandle) && (
          <p className="mt-4 text-[13px] text-[#1a1a1a]/65">
            {status.fullName}
            {status.instagramHandle ? ` · ${status.instagramHandle}` : null}
          </p>
        )}
      </div>
    )
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-6 md:space-y-8" aria-label="Apliko për PR Box">
      <FormSection title="Të Dhënat Bazë">
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Emri dhe Mbiemri" required>
            <input type="text" name="fullName" required autoComplete="name" className={fieldClass} />
          </Field>
          <Field label="Email" required>
            <input type="email" name="email" required autoComplete="email" className={fieldClass} />
          </Field>
          <Field label="Numri i telefonit" required>
            <StorefrontPhoneInput
              variant="pdp"
              name="phone"
              value={phone}
              onChange={setPhone}
              autoComplete="tel"
              className={phoneInputClass}
            />
          </Field>
          <Field label="Qyteti">
            <input type="text" name="city" autoComplete="address-level2" className={fieldClass} />
          </Field>
          <Field label="Mosha">
            <input type="number" name="age" min={13} max={120} className={fieldClass} />
          </Field>
          <Field label="Profesioni">
            <input type="text" name="profession" className={fieldClass} />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Profilet Sociale">
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Instagram URL — @username" required>
            <input type="text" name="instagramUrl" required placeholder="@username" className={fieldClass} />
          </Field>
          <Field label="TikTok URL — @username" required>
            <input type="text" name="tiktokUrl" required placeholder="@username" className={fieldClass} />
          </Field>
          <Field label="YouTube URL">
            <input type="text" name="youtubeUrl" className={fieldClass} />
          </Field>
          <Field label="Blog / Website">
            <input type="text" name="websiteUrl" className={fieldClass} />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Statistikat e Audiencës">
        <SubsectionLabel icon={<Instagram size={14} strokeWidth={1.5} className="shrink-0" />}>
          Instagram
        </SubsectionLabel>
        <div className="mb-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Numri i ndjekësve" labelClassName={statLabelClass}>
            <input type="number" name="instagramFollowers" min={0} className={fieldClass} />
          </Field>
          <Field label="Mesatarja e shikimeve në Reels" labelClassName={statLabelClass}>
            <input type="number" name="instagramReelsViews" min={0} className={fieldClass} />
          </Field>
          <Field label="Mesatarja e Story Views" labelClassName={statLabelClass}>
            <input type="number" name="instagramStoryViews" min={0} className={fieldClass} />
          </Field>
          <Field label="Mesatarja e Like-ve" labelClassName={statLabelClass}>
            <input type="number" name="instagramAvgLikes" min={0} className={fieldClass} />
          </Field>
          <Field label="Mesatarja e Komenteve" labelClassName={statLabelClass}>
            <input type="number" name="instagramAvgComments" min={0} className={fieldClass} />
          </Field>
        </div>
        <SubsectionLabel icon={<TikTokGlyph className="h-3.5 w-3.5 shrink-0" />}>
          TikTok
        </SubsectionLabel>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Numri i ndjekësve" labelClassName={statLabelClass}>
            <input type="number" name="tiktokFollowers" min={0} className={fieldClass} />
          </Field>
          <Field label="Mesatarja e shikimeve për video" labelClassName={statLabelClass}>
            <input type="number" name="tiktokAvgViews" min={0} className={fieldClass} />
          </Field>
          <Field label="Mesatarja e engagement" labelClassName={statLabelClass}>
            <input type="text" name="tiktokEngagement" placeholder="p.sh. 5%" className={fieldClass} />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Audience Insights">
        <p className="mb-6 text-[13px] leading-relaxed text-[#1a1a1a]/70">
          Ju lutemi ngarkoni screenshot nga Instagram Insights ose TikTok Analytics që tregojnë:
          Followers Growth, Audience Gender, Audience Age, Top Countries, Top Cities, Reach 30 ditët e
          fundit.
        </p>
        <FileUploadField
          name="screenshots"
          accept="image/*"
          multiple
          label="Ngarko Screenshot"
          hint="Mund të zgjidhni disa foto (PNG, JPG)"
          files={screenshotFiles}
          onFilesChange={setScreenshotFiles}
        />
      </FormSection>

      <FormSection title="Demografia e Audiencës">
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Femra %">
            <input type="number" name="audienceFemalePct" min={0} max={100} className={fieldClass} />
          </Field>
          <Field label="Meshkuj %">
            <input type="number" name="audienceMalePct" min={0} max={100} className={fieldClass} />
          </Field>
        </div>
        <div className="mt-8">
          <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#1a1a1a]/55">
            Grupmoshat kryesore
          </p>
          <div className="flex flex-wrap gap-2">
            {INFLUENCER_AGE_GROUPS.map((group) => (
              <CheckboxLabel
                key={group.value}
                label={group.label}
                checked={audienceAgeGroups.includes(group.value)}
                onChange={(checked) =>
                  setAudienceAgeGroups((prev) => toggleValue(prev, group.value, checked))
                }
              />
            ))}
          </div>
        </div>
        <div className="mt-8">
          <Field label="Shtetet kryesore">
            <input
              type="text"
              name="audienceTopCountries"
              placeholder="Shqipëri, Kosovë"
              className={fieldClass}
            />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Përmbajtja">
        <p className="mb-4 text-[13px] text-[#1a1a1a]/70">Në cilat kategori krijoni përmbajtje?</p>
        <div className="flex flex-wrap gap-2">
          {INFLUENCER_CONTENT_CATEGORIES.map((cat) => (
            <CheckboxLabel
              key={cat.value}
              label={cat.label}
              checked={contentCategories.includes(cat.value)}
              onChange={(checked) =>
                setContentCategories((prev) => toggleValue(prev, cat.value, checked))
              }
            />
          ))}
        </div>
      </FormSection>

      <FormSection title="Bashkëpunime të Mëparshme">
        <Field label="Me cilat marka keni bashkëpunuar?">
          <textarea name="pastBrands" rows={5} className={textareaClass} />
        </Field>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Link 1">
            <input type="text" name="collabLink1" className={fieldClass} />
          </Field>
          <Field label="Link 2">
            <input type="text" name="collabLink2" className={fieldClass} />
          </Field>
          <Field label="Link 3">
            <input type="text" name="collabLink3" className={fieldClass} />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Parfumet e Preferuara">
        <p className="mb-6 text-[13px] text-[#1a1a1a]/70">
          Cilat janë 3 parfumet tuaja të preferuara?
        </p>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Parfumi 1">
            <input type="text" name="perfume1" className={fieldClass} />
          </Field>
          <Field label="Parfumi 2">
            <input type="text" name="perfume2" className={fieldClass} />
          </Field>
          <Field label="Parfumi 3">
            <input type="text" name="perfume3" className={fieldClass} />
          </Field>
        </div>
      </FormSection>

      <FormSection title="PR Box Preferences">
        <p className="mb-4 text-[13px] text-[#1a1a1a]/70">
          A jeni të gatshëm të krijoni përmbajtje në këmbim të PR Box?
        </p>
        <div className="mb-8 flex flex-wrap gap-2">
          <RadioLabel
            name="prBoxWillingUi"
            label="Po"
            value="yes"
            checked={prBoxWilling === 'yes'}
            onChange={() => setPrBoxWilling('yes')}
          />
          <RadioLabel
            name="prBoxWillingUi"
            label="Jo"
            value="no"
            checked={prBoxWilling === 'no'}
            onChange={() => setPrBoxWilling('no')}
          />
        </div>
        <p className="mb-4 text-[13px] text-[#1a1a1a]/70">Çfarë lloj përmbajtjeje mund të krijoni?</p>
        <div className="flex flex-wrap gap-2">
          {INFLUENCER_CONTENT_TYPES.map((type) => (
            <CheckboxLabel
              key={type.value}
              label={type.label}
              checked={contentTypes.includes(type.value)}
              onChange={(checked) =>
                setContentTypes((prev) => toggleValue(prev, type.value, checked))
              }
            />
          ))}
        </div>
      </FormSection>

      <div className="flex flex-wrap items-center justify-between gap-5">
        <button
          type="submit"
          disabled={submitting}
          className={cn(
            'group inline-flex min-h-[48px] items-center gap-2 border border-[#490004] bg-[#490004] px-8 py-3 text-[11px] font-semibold uppercase tracking-[0.26em] text-white transition-colors hover:bg-white hover:text-[#490004] disabled:opacity-60',
          )}
        >
          {submitting ? 'Duke dërguar…' : 'Dërgo Aplikimin'}
          {!submitting && (
            <ArrowRight
              size={14}
              strokeWidth={1.75}
              className="transition-transform group-hover:translate-x-1"
            />
          )}
        </button>
        {status.kind === 'error' && (
          <p className="text-[12px] text-red-600">{status.message}</p>
        )}
      </div>
    </form>
  )
}

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border border-[#1a1a1a]/10 bg-white px-6 py-7 md:px-8 md:py-9 lg:px-10">
      <h2 className="mb-6 font-serif text-[22px] font-light tracking-[-0.01em] text-[#1a1a1a] md:text-[26px]">
        {title}
      </h2>
      <div className="space-y-6">{children}</div>
    </section>
  )
}

function SubsectionLabel({
  children,
  icon,
}: {
  children: React.ReactNode
  icon?: React.ReactNode
}) {
  return (
    <p className="mb-5 inline-flex items-center gap-2 border border-[#1a1a1a]/12 bg-[#faf9f6] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#1a1a1a]/60">
      {icon}
      {children}
    </p>
  )
}

function FileUploadField({
  name,
  accept,
  multiple,
  label,
  hint,
  files,
  onFilesChange,
}: {
  name: string
  accept: string
  multiple?: boolean
  label: string
  hint?: string
  files: File[]
  onFilesChange: (files: File[]) => void
}) {
  return (
    <div className="flex w-full min-w-0 flex-col text-[10px] font-semibold uppercase tracking-[0.22em] text-[#1a1a1a]/55">
      <span className="mb-2">{label}</span>
      <label
        className={cn(
          'group flex cursor-pointer flex-col items-center justify-center gap-3 border border-dashed border-[#1a1a1a]/20 bg-[#faf9f6]/50 px-6 py-10 transition-colors',
          'hover:border-[#1a1a1a]/35 hover:bg-[#faf9f6]',
        )}
      >
        <input
          type="file"
          name={name}
          accept={accept}
          multiple={multiple}
          className="sr-only"
          onChange={(e) => onFilesChange(Array.from(e.target.files ?? []))}
        />
        <div className="flex h-12 w-12 items-center justify-center border border-[#1a1a1a]/12 bg-white transition-colors group-hover:border-[#1a1a1a]/25">
          <Upload className="h-5 w-5 text-[#1a1a1a]/45 transition-colors group-hover:text-[#490004]" strokeWidth={1.5} />
        </div>
        <div className="text-center normal-case tracking-normal">
          <p className="text-[13px] font-normal text-[#1a1a1a]/80">
            Klikoni për të zgjedhur skedarët
          </p>
          {hint ? <p className="mt-1 text-[11px] text-[#1a1a1a]/45">{hint}</p> : null}
        </div>
        {files.length > 0 ? (
          <ul className="mt-1 w-full max-w-md space-y-1 text-center text-[12px] font-normal normal-case tracking-normal text-[#1a1a1a]/65">
            {files.map((file) => (
              <li key={`${file.name}-${file.lastModified}`} className="truncate">
                {file.name}
              </li>
            ))}
          </ul>
        ) : null}
      </label>
    </div>
  )
}

function Field({
  label,
  required,
  hint,
  labelClassName,
  children,
}: {
  label: string
  required?: boolean
  hint?: string
  labelClassName?: string
  children: React.ReactNode
}) {
  return (
    <label className="flex w-full min-w-0 flex-col text-[10px] font-semibold uppercase tracking-[0.22em] text-[#1a1a1a]/55">
      <span
        className={cn(
          'mb-2 flex flex-wrap items-baseline gap-x-2 leading-snug',
          labelClassName,
        )}
      >
        <span>
          {label}
          {required ? <span className="text-[#1a1a1a]/35"> ·</span> : null}
        </span>
        {hint ? (
          <span className="normal-case tracking-normal text-[#1a1a1a]/40">{hint}</span>
        ) : null}
      </span>
      {children}
    </label>
  )
}

const chipClass = (selected: boolean) =>
  cn(
    'inline-flex cursor-pointer items-center gap-2 border px-4 py-2.5 text-[13px] transition-colors duration-150',
    selected
      ? 'border-[#1a1a1a] bg-[#1a1a1a] text-white'
      : 'border-[#1a1a1a]/18 bg-[#faf9f6]/40 text-[#1a1a1a]/75 hover:border-[#1a1a1a]/35 hover:bg-white',
  )

function CheckboxLabel({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className={chipClass(checked)}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      {checked ? <Check size={13} strokeWidth={2} /> : null}
      <span>{label}</span>
    </label>
  )
}

function RadioLabel({
  name,
  label,
  value,
  checked,
  onChange,
}: {
  name: string
  label: string
  value: string
  checked: boolean
  onChange: () => void
}) {
  return (
    <label className={chipClass(checked)}>
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      {checked ? <Check size={13} strokeWidth={2} /> : null}
      <span>{label}</span>
    </label>
  )
}
