'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { getCheckoutEligibility } from '@/actions/get-checkout-eligibility'
import {
  DEFAULT_FIRST_ORDER_EXCLUSIONS,
  type FirstOrderExclusions,
} from '@/lib/first-order-exclusions'

export type FirstOrderPromo = {
  /** Account has no prior orders (signed in). */
  eligible: boolean
  /** Brands / products excluded from the 10% first-order discount (admin settings). */
  exclusions: FirstOrderExclusions
  loading: boolean
}

/** Signed-in first-order eligibility + admin exclusion rules (single fetch). */
export function useFirstOrderPromo(): FirstOrderPromo {
  const { status } = useSession()
  const [eligible, setEligible] = useState(false)
  const [exclusions, setExclusions] = useState<FirstOrderExclusions>(DEFAULT_FIRST_ORDER_EXCLUSIONS)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === 'loading') {
      setLoading(true)
      return
    }
    if (status !== 'authenticated') {
      setEligible(false)
      setExclusions(DEFAULT_FIRST_ORDER_EXCLUSIONS)
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    void getCheckoutEligibility().then((r) => {
      if (cancelled) return
      setEligible(r.firstOrderEligible)
      setExclusions(r.firstOrderExclusions)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [status])

  return { eligible, exclusions, loading }
}

/** True when signed in and the account has no orders yet (ignores product-level exclusions). */
export function useFirstOrderEligible(): boolean {
  const { eligible } = useFirstOrderPromo()
  return eligible
}
