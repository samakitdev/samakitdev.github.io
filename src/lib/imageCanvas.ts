/** Canvas work shared by the image tools. Browser only. */
import { IMAGE_TYPES, type ImageType } from '@/utils/image'

export function newCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

/** `quality` is 0 to 1 and is ignored for PNG. */
export function encodeCanvas(canvas: HTMLCanvasElement, type: ImageType, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('Could not create the image. It may be too large for this browser.'))
        // A browser that cannot write a format quietly returns a PNG instead.
        else if (blob.type !== type) reject(new Error(`This browser cannot save ${IMAGE_TYPES[type].label} images.`))
        else resolve(blob)
      },
      type,
      quality,
    ),
  )
}

export function thumbnail(source: HTMLCanvasElement): string {
  const scale = Math.min(1, 240 / Math.max(source.width, source.height))
  const canvas = newCanvas(Math.max(1, Math.round(source.width * scale)), Math.max(1, Math.round(source.height * scale)))
  canvas.getContext('2d')!.drawImage(source, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL()
}
