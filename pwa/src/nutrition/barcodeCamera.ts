const formats = ['ean_13', 'upc_a']
type Detector = {
  detect(video: HTMLVideoElement): Promise<{ rawValue: string }[]>
}
type DetectorClass = {
  new(options: { formats: string[] }): Detector
  getSupportedFormats?: () => Promise<string[]>
}

export async function makeFrameDecoder(): Promise<(video: HTMLVideoElement) => Promise<string | undefined>> {
  const Native = (window as Window & { BarcodeDetector?: DetectorClass }).BarcodeDetector
  let detector: Detector | undefined
  if (Native) {
    try {
      const supported = await Native.getSupportedFormats?.()
      if (!supported || formats.every(format => supported.includes(format))) detector = new Native({ formats })
    } catch {
      // Some browsers expose BarcodeDetector even when no detection backend is available.
    }
  }

  let decodeFallback: ReturnType<typeof import('./barcodeFallback').createFallbackDetector> | undefined
  return async video => {
    if (detector) {
      try {
        return (await detector.detect(video))[0]?.rawValue
      } catch {
        detector = undefined
      }
    }
    decodeFallback ??= (await import('./barcodeFallback')).createFallbackDetector()
    if (video.readyState >= 2 && video.videoWidth && video.videoHeight) return decodeFallback(video)
  }
}
