'use client'

import { Component, type ReactNode } from 'react'

type Props = { children: ReactNode }

type State = { failed: boolean }

/** Prevents a bad persisted cart from breaking every storefront page. */
export class CartDrawerBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error('[CartDrawer] render failed', error)
  }

  render() {
    if (this.state.failed) return null
    return this.props.children
  }
}
