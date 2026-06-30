'use client'

import { useEffect } from 'react'

const MESSAGE =
  'You have unsaved changes. Are you sure you want to leave? Your changes will be lost.'

/**
 * Warns on tab close/refresh and intercepts in-app link clicks when `isDirty` is true.
 */
export function useUnsavedChanges(isDirty: boolean) {
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isDirty) return
      e.preventDefault()
      e.returnValue = MESSAGE
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [isDirty])

  useEffect(() => {
    if (!isDirty) return
    const onClickCapture = (e: MouseEvent) => {
      const target = e.target
      if (!(target instanceof Element)) return
      const anchor = target.closest('a[href]')
      if (!anchor) return
      if (anchor.hasAttribute('download')) return
      const href = anchor.getAttribute('href')
      if (!href || href.startsWith('#')) return
      if (href.startsWith('mailto:') || href.startsWith('tel:')) return
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
      if (!window.confirm(MESSAGE)) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    document.addEventListener('click', onClickCapture, true)
    return () => document.removeEventListener('click', onClickCapture, true)
  }, [isDirty])
}

export { MESSAGE as UNSAVED_CHANGES_MESSAGE }
