import { Component } from 'react'

// If an optional part fails (e.g. a lazy chunk can't load offline), hide
// just that part instead of blanking the whole page (CLAUDE.md §2.2).
export default class Boundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {}
  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children
  }
}
