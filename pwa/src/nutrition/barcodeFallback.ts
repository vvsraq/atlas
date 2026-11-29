import BinaryBitmap from '@zxing/library/esm/core/BinaryBitmap'
import RGBLuminanceSource from '@zxing/library/esm/core/RGBLuminanceSource'
import HybridBinarizer from '@zxing/library/esm/core/common/HybridBinarizer'
import EAN13Reader from '@zxing/library/esm/core/oned/EAN13Reader'

export function createFallbackDetector() {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Frame decoding is unavailable')
  // UPC-A uses the same bars as EAN-13 with a leading zero.
  const reader = new EAN13Reader()

  return (video: HTMLVideoElement) => {
    const scale = Math.min(1, 960 / Math.max(video.videoWidth, video.videoHeight))
    const width = Math.max(1, Math.round(video.videoWidth * scale))
    const height = Math.max(1, Math.round(video.videoHeight * scale))
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
    context.drawImage(video, 0, 0, width, height)
    const { data } = context.getImageData(0, 0, width, height)
    const gray = new Uint8ClampedArray(width * height)
    for (let index = 0; index < gray.length; index++) {
      const pixel = index * 4
      gray[index] = (data[pixel] + 2 * data[pixel + 1] + data[pixel + 2]) / 4
    }
    const frame = new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(gray, width, height)))
    try {
      return reader.decode(frame).getText()
    } catch {
      // A frame without a readable UPC-A or EAN-13 is normal while aiming the camera.
      return
    }
  }
}
