import type { LucideIcon } from 'lucide-react'

function Bone({ className }: { className: string }) {
  return <div className={`rounded-md bg-muted motion-safe:animate-pulse ${className}`} />
}

/** Placeholder shaped like a tool page, shown while its code loads. */
export default function ToolLoader({ label, icon: Icon }: { label: string; icon: LucideIcon }) {
  return (
    // The delayed fade keeps quick loads from flashing a placeholder.
    <div role="status" className="relative flex h-full flex-col gap-4 animate-in fade-in-0 duration-300 delay-150 fill-mode-backwards">
      <div aria-hidden className="flex flex-col gap-2">
        <Bone className="h-7 w-48" />
        <Bone className="h-4 w-72 max-w-full" />
      </div>

      <div aria-hidden className="grid min-h-[20rem] flex-1 grid-cols-1 gap-4 md:grid-cols-2">
        {[0, 1].map((panel) => (
          <div key={panel} className="flex flex-col gap-3 rounded-xl border p-4">
            <Bone className="h-5 w-24" />
            {['w-11/12', 'w-3/4', 'w-5/6', 'w-1/2'].map((width) => (
              <Bone key={width} className={`h-3 ${width}`} />
            ))}
          </div>
        ))}
      </div>

      <div className="absolute inset-0 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 rounded-2xl border bg-background/90 px-8 py-6 shadow-lg backdrop-blur">
          <div className="relative flex h-14 w-14 items-center justify-center">
            <div className="absolute inset-0 rounded-full border-2 border-muted border-t-foreground motion-safe:animate-spin" />
            <Icon aria-hidden className="h-6 w-6" />
          </div>
          <p className="text-sm text-muted-foreground">Opening {label}…</p>
        </div>
      </div>
    </div>
  )
}
