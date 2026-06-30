'use client'

import { useId, useMemo } from 'react'
import Select, { type GroupBase, type StylesConfig } from 'react-select'
import { useT } from '@/lib/i18n/use-t'

export type CheckoutSelectOption = { value: string; label: string }

/** Select2-style searchable dropdowns for checkout (react-select; native Select2 is jQuery-based). */
const BRAND = '#490004'

/** Matches Tailwind `h-12` (3rem) — scales with root font-size (e.g. 112.5% html → ~54px). */
const FIELD_HEIGHT = '3rem'
const BRAND_BORDER = '#c8c0a8'
const BRAND_FOCUS_RING = '0 0 0 2px rgba(73, 0, 4, 0.08)'
const FIELD_BG = '#ffffff'

function buildStyles(
  invalid: boolean
): StylesConfig<CheckoutSelectOption, false, GroupBase<CheckoutSelectOption>> {
  const errBorder = '#dc2626'
  return {
    control: (base, state) => ({
      ...base,
      minHeight: FIELD_HEIGHT,
      height: FIELD_HEIGHT,
      alignItems: 'center',
      borderRadius: 4,
      borderWidth: '0.5px',
      borderStyle: 'solid',
      borderColor: invalid ? errBorder : state.isFocused ? BRAND : BRAND_BORDER,
      boxShadow: state.isFocused && !invalid ? BRAND_FOCUS_RING : 'none',
      backgroundColor: FIELD_BG,
      cursor: 'pointer',
      '&:hover': {
        borderColor: invalid ? errBorder : BRAND,
      },
    }),
    valueContainer: (base) => ({
      ...base,
      padding: '0 12px',
    }),
    indicatorsContainer: (base) => ({
      ...base,
      height: FIELD_HEIGHT,
    }),
    menu: (base) => ({
      ...base,
      borderRadius: 4,
      zIndex: 50,
      border: `0.5px solid ${BRAND_BORDER}`,
      boxShadow: '0 10px 40px -10px rgba(36,20,19,0.12)',
      backgroundColor: FIELD_BG,
    }),
    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
    menuList: (base) => ({ ...base, padding: 0 }),
    option: (base, state) => ({
      ...base,
      fontSize: '15px',
      minHeight: 44,
      cursor: 'pointer',
      backgroundColor: state.isSelected
        ? BRAND
        : state.isFocused
          ? 'color-mix(in oklab, #490004 10%, #ffffff)'
          : FIELD_BG,
      color: state.isSelected ? '#F5F4EB' : '#241413',
    }),
    singleValue: (base) => ({ ...base, color: '#241413', fontSize: '15px' }),
    placeholder: (base) => ({ ...base, color: '#998870', fontSize: '15px' }),
    input: (base) => ({ ...base, color: '#241413', fontSize: '15px', margin: 0, padding: 0 }),
    indicatorSeparator: () => ({ display: 'none' }),
    dropdownIndicator: (base, state) => ({
      ...base,
      color: '#998870',
      padding: '0 10px 0 4px',
      transform: state.selectProps.menuIsOpen ? 'rotate(180deg)' : undefined,
      transition: 'transform 0.15s ease',
    }),
  }
}

type CheckoutSelectProps = {
  value: string
  onChange: (v: string) => void
  onBlur?: () => void
  options: CheckoutSelectOption[]
  placeholder?: string
  inputId?: string
  invalid?: boolean
  /** e.g. city — allow clearing empty selection */
  isClearable?: boolean
}

export function CheckoutSelect({
  value,
  onChange,
  onBlur,
  options,
  placeholder,
  inputId,
  invalid,
  isClearable,
}: CheckoutSelectProps) {
  const t = useT()
  const reactSelectId = useId()
  const selected = useMemo(
    () => options.find((o) => o.value === value) ?? null,
    [options, value]
  )
  const styles = useMemo(() => buildStyles(!!invalid), [invalid])

  return (
    <Select<CheckoutSelectOption, false, GroupBase<CheckoutSelectOption>>
      instanceId={reactSelectId}
      inputId={inputId}
      options={options}
      value={selected}
      onChange={(opt) => onChange(opt?.value ?? '')}
      onBlur={onBlur}
      placeholder={placeholder}
      isClearable={isClearable}
      isSearchable
      styles={styles}
      menuPortalTarget={typeof document !== 'undefined' ? document.body : null}
      menuPosition="fixed"
      noOptionsMessage={() => t('sf.checkout_page.select_no_matches')}
    />
  )
}
