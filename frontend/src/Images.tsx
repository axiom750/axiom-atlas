import { ImagePlus, Replace } from 'lucide-react'
import { useRef, useState, useEffect } from 'react'
import { toast } from 'sonner'
import { Button } from './components/ui'

export const safeImage = (src: string) =>
  /^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(src)
export type Picture = { src: string; alt: string }
export const pictureMarkdown = ({ src, alt }: Picture) => '![' + alt + '](' + src + ')'

// Keep compact, self-contained raster images inside the existing TEXT field.
export async function encode(file: File) {
  if (
    !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
    file.size > 12 * 1024 * 1024
  )
    throw Error('Choose a PNG, JPEG or WebP up to 12 MB.')
  const bitmap = await createImageBitmap(file)
  try {
    if (bitmap.width * bitmap.height > 40000000) throw Error('Choose an image under 40 megapixels.')
    const canvas = document.createElement('canvas')
    for (const width of [1600, 1280, 960, 720, 480]) {
      const ratio = Math.min(1, width / Math.max(bitmap.width, bitmap.height))
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio))
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio))
      canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const src = canvas.toDataURL('image/webp', 0.85)
      if (src.length < 90000 && safeImage(src)) return src
    }
    throw Error('Choose a smaller image.')
  } finally {
    bitmap.close()
  }
}

export function PicturePicker({
  onPick,
  replace = false,
}: {
  onPick: (pic: Picture) => void
  replace?: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  const [picture, set] = useState<Picture | null>(null)
  const [busy, load] = useState(false)
  async function pick(file?: File) {
    if (!file) return
    load(true)
    try {
      const src = await encode(file)
      set({
        src,
        alt: file.name
          .replace(/\.[^.]+$/, '')
          .replace(/[\[\]\\]/g, ' ')
          .slice(0, 120),
      })
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      load(false)
    }
  }
  useEffect(() => {
    const area = input.current?.closest('.rich')
    if (!area) return
    const paste = (event: Event) => {
      const file = (event as ClipboardEvent).clipboardData?.files[0]
      if (file?.type.startsWith('image/')) {
        event.preventDefault()
        event.stopPropagation()
        void pick(file)
      }
    }
    const over = (e: Event) => {
      if ((e as DragEvent).dataTransfer?.types.includes('Files')) e.preventDefault()
    }
    const drop = (e: Event) => {
      const file = (e as DragEvent).dataTransfer?.files[0]
      if (file) {
        e.preventDefault()
        e.stopPropagation()
        void pick(file)
      }
    }
    area.addEventListener('paste', paste, true)
    area.addEventListener('dragover', over, true)
    area.addEventListener('drop', drop, true)
    return () => {
      area.removeEventListener('paste', paste, true)
      area.removeEventListener('drop', drop, true)
      area.removeEventListener('dragover', over, true)
    }
  }, [])
  return (
    <>
      <input
        hidden
        type="file"
        accept="image/png,image/jpeg,image/webp"
        ref={input}
        onChange={(e) => {
          void pick(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <Button
        className="image-btn"
        variant="ghost"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        {replace ? <Replace /> : <ImagePlus />}
        {busy ? 'Preparing' : replace ? 'Replace image' : 'Image'}
      </Button>
      {picture && (
        <div className="picture inline-picture">
          <img src={picture.src} alt={picture.alt} />
          <label>
            Image description
            <input
              maxLength={160}
              value={picture.alt}
              onChange={(e) => set({ ...picture, alt: e.target.value.replace(/[\[\]\\]/g, '') })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.preventDefault()
              }}
            />
          </label>
          <div className="picture-actions">
            <Button variant="ghost" onClick={() => set(null)}>
              Cancel
            </Button>
            <Button
              disabled={!picture.alt.trim()}
              onClick={() => {
                onPick(picture)
                set(null)
              }}
            >
              Insert image
            </Button>
          </div>
        </div>
      )}
    </>
  )
}
