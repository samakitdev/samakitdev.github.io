// Decoding takes seconds for a large photo, so it runs off the main thread.
import createLibheif from 'libheif-js/libheif/libheif.js'
import { decodeHeic, type HeifLibrary, type Pixels } from './heic'

export type HeicResponse = { pixels: Pixels } | { error: string }

let libheif: HeifLibrary | undefined

self.onmessage = async (e: MessageEvent<ArrayBuffer>) => {
  try {
    libheif ??= (createLibheif as unknown as () => HeifLibrary)()
    const pixels = await decodeHeic(libheif, new Uint8Array(e.data))
    self.postMessage({ pixels } satisfies HeicResponse, { transfer: [pixels.data.buffer] })
  } catch (error) {
    self.postMessage({ error: (error as Error).message } satisfies HeicResponse)
  }
}
