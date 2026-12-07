import { Component, type ReactNode } from 'react'
import { Button } from './ui/button'

export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return (
      <div role="alert" className="flex h-full flex-col items-center justify-center gap-3 text-sm">
        <p className="font-medium">This tool hit an error</p>
        <p className="text-muted-foreground">{error.message}</p>
        <Button size="sm" onClick={() => window.location.reload()}>Reload</Button>
      </div>
    )
  }
}
