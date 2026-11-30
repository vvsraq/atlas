const encodedPhoto = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/
const allowed = new Set(['image/jpeg', 'image/png', 'image/webp'])
const maxEncodedLength = 110_000

export function isUserPhoto(value: unknown): value is string {
  return typeof value === 'string' && value.length <= maxEncodedLength && encodedPhoto.test(value)
}

export function validMealPhoto(value: unknown) {
  return value === undefined || isUserPhoto(value) || value === 'breakfast.webp' ||
    value === 'lunch.webp' || value === 'dinner.webp'
}

export async function preparePhoto(file: File): Promise<string> {
  if (!allowed.has(file.type) || file.size > 15 * 1024 * 1024) {
    throw new Error('Choose a JPEG, PNG, or WebP under 15 MB.')
  }
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 448 / Math.max(image.naturalWidth, image.naturalHeight))
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('The photo could not be prepared.')
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    for (const quality of [.78, .58, .36]) {
      const value = canvas.toDataURL('image/jpeg', quality)
      if (isUserPhoto(value)) return value
    }
    throw new Error('Choose a smaller photo.')
  } finally {
    URL.revokeObjectURL(url)
  }
}
