import { useEffect, useRef, type ReactNode } from 'react'

/** A native modal dialog: it traps focus and closes on Escape or a click outside. */
export default function Modal({ label, className, onClose, children }: {
  label: string
  className?: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={`border bg-background p-0 text-foreground backdrop:bg-black/60 ${className ?? ''}`}
      onClose={onClose}
      // The content fills the dialog, so only a click on the backdrop targets the dialog itself.
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      {children}
    </dialog>
  )
}
