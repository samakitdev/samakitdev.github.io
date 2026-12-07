import { useRef } from 'react'
import { trimCanvas } from '@/lib/stampCanvas'
import { Button } from './ui/button'

/** Draw with a mouse, pen or finger. Reports the trimmed drawing after each stroke. */
export default function SignaturePad({ color, onChange }: { color: string; onChange: (drawing: HTMLCanvasElement | null) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)

  const point = (e: React.PointerEvent) => {
    const canvas = ref.current!
    const box = canvas.getBoundingClientRect()
    return [((e.clientX - box.left) / box.width) * canvas.width, ((e.clientY - box.top) / box.height) * canvas.height] as const
  }
  const start = (e: React.PointerEvent) => {
    drawing.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    const context = ref.current!.getContext('2d')!
    context.strokeStyle = context.fillStyle = color
    context.lineWidth = 4
    context.lineCap = context.lineJoin = 'round'
    const [x, y] = point(e)
    context.beginPath()
    context.arc(x, y, 2, 0, Math.PI * 2) // a tap leaves a dot
    context.fill()
    context.beginPath()
    context.moveTo(x, y)
  }
  const move = (e: React.PointerEvent) => {
    if (!drawing.current) return
    const context = ref.current!.getContext('2d')!
    context.lineTo(...point(e))
    context.stroke()
  }
  const end = () => {
    if (!drawing.current) return
    drawing.current = false
    onChange(trimCanvas(ref.current!))
  }

  return (
    <div className="space-y-2">
      <canvas
        ref={ref}
        width={600}
        height={200}
        aria-label="Draw your signature here"
        className="w-full max-w-sm touch-none rounded-md border bg-white"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      />
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          ref.current!.getContext('2d')!.clearRect(0, 0, 600, 200)
          onChange(null)
        }}
      >
        Clear drawing
      </Button>
    </div>
  )
}
