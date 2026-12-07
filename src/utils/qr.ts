import QRCode from 'qrcode'

/** Error correction: how much of the code can be damaged and still scan. */
export const QR_LEVELS = [
  { value: 'L', label: 'Low (7%)' },
  { value: 'M', label: 'Medium (15%)' },
  { value: 'Q', label: 'Quartile (25%)' },
  { value: 'H', label: 'High (30%)' },
] as const

export type QrLevel = (typeof QR_LEVELS)[number]['value']

const options = (errorCorrectionLevel: QrLevel) => ({ errorCorrectionLevel, margin: 4 })

function readable(error: unknown): Error {
  const message = (error as Error).message
  return new Error(
    /too big/i.test(message) ? 'Too much text for one QR code. Shorten it or lower the error correction.' : message,
  )
}

export async function qrSvg(text: string, level: QrLevel): Promise<string> {
  try {
    return await QRCode.toString(text, { ...options(level), type: 'svg' })
  } catch (e) {
    throw readable(e)
  }
}

/** Browser only. */
export async function qrPng(text: string, level: QrLevel, width: number): Promise<Blob> {
  const canvas = document.createElement('canvas')
  await QRCode.toCanvas(canvas, text, { ...options(level), width })
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not create the image.'))), 'image/png'),
  )
}
