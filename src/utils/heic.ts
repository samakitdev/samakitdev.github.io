/** Reading HEIC photos with libheif. The decoder is passed in, so only the worker loads it. */
export interface HeifImage {
  get_width: () => number
  get_height: () => number
  is_primary?: () => unknown
  display: (target: Pixels, done: (result: Pixels | null) => void) => void
  free?: () => void
}

export interface Pixels {
  data: Uint8ClampedArray<ArrayBuffer>
  width: number
  height: number
}

export interface HeifLibrary {
  HeifDecoder: new () => { decode: (bytes: Uint8Array) => HeifImage[] }
}

/** The main picture of the file as RGBA pixels, already turned the right way up. */
export async function decodeHeic(libheif: HeifLibrary, bytes: Uint8Array): Promise<Pixels> {
  const images = new libheif.HeifDecoder().decode(bytes)
  if (!images.length) throw new Error('This is not a HEIC photo that can be read.')
  try {
    const image = images.find((i) => i.is_primary?.()) ?? images[0]
    const width = image.get_width()
    const height = image.get_height()
    const target = { data: new Uint8ClampedArray(width * height * 4), width, height }
    return await new Promise((resolve, reject) =>
      image.display(target, (result) =>
        result ? resolve(target) : reject(new Error('The photo is damaged or uses an unsupported format.')),
      ),
    )
  } finally {
    for (const image of images) image.free?.()
  }
}
