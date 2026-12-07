/** Makes the transparent images that watermarks and signatures are stamped with. Browser only. */

export function emptyCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round(height))
  return { canvas, context: canvas.getContext('2d', { willReadFrequently: true })! }
}

/** Cuts away the fully transparent border. Returns null if nothing is visible. */
export function trimCanvas(source: HTMLCanvasElement): HTMLCanvasElement | null {
  const { data } = source.getContext('2d')!.getImageData(0, 0, source.width, source.height)
  let [left, top, right, bottom] = [source.width, source.height, -1, -1]
  for (let y = 0; y < source.height; y++) {
    for (let x = 0; x < source.width; x++) {
      if (data[(y * source.width + x) * 4 + 3] === 0) continue
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = y
    }
  }
  if (right < 0) return null
  const { canvas, context } = emptyCanvas(right - left + 1, bottom - top + 1)
  context.drawImage(source, -left, -top)
  return canvas
}

/** Text as an image, so any language the browser can show works. */
export function textCanvas(text: string, weight: 'bold' | '600', family: string, color: string): HTMLCanvasElement | null {
  const size = 160
  // The weight must come before the size, or the canvas ignores the whole font and draws at 10px.
  const css = `${weight} ${size}px ${family}`
  const measure = emptyCanvas(1, 1).context
  measure.font = css
  // Room above, below and beside for slanted and decorated letters.
  const { canvas, context } = emptyCanvas(Math.min(4000, measure.measureText(text).width + size), size * 2)
  context.font = css
  context.fillStyle = color
  context.textBaseline = 'middle'
  context.fillText(text, size / 2, size, canvas.width - size)
  return trimCanvas(canvas)
}

/** Reads an image file, optionally turning its white paper background transparent. */
export async function fileCanvas(file: File, removeWhite = false): Promise<HTMLCanvasElement | null> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch (e) {
    throw new Error(`${file.name} is not an image this browser can read.`, { cause: e })
  }
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
  const { canvas, context } = emptyCanvas(bitmap.width * scale, bitmap.height * scale)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  if (removeWhite) {
    const image = context.getImageData(0, 0, canvas.width, canvas.height)
    for (let i = 0; i < image.data.length; i += 4) {
      const light = Math.min(image.data[i], image.data[i + 1], image.data[i + 2])
      // Fade near-white pixels rather than cutting them, to keep edges smooth.
      if (light > 170) image.data[i + 3] = Math.round((image.data[i + 3] * Math.max(0, 215 - light)) / 45)
    }
    context.putImageData(image, 0, 0)
  }
  return trimCanvas(canvas)
}
