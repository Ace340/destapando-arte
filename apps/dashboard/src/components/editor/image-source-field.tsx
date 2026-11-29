'use client'

import { useEffect, useState } from 'react'

import { NativeSelect } from '@/components/native-select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { isPropiaSource } from '@/lib/media-shape'
import type { ImageOrigen } from '@/lib/types'

const caption = 'text-xs font-medium uppercase tracking-wide text-muted-foreground'

const MAX_BYTES = 5 * 1024 * 1024 // mirrors the bucket + upload route
const ACCEPT = 'image/jpeg,image/png,image/webp'

// ADR-0027: the one field that carries an image's Origen. `commons` keeps the
// stage-1 form (a Commons file-page URL, validated by the save action);
// `propia` becomes an upload: the file goes client → /api/media/upload → the
// media bucket, and the returned storage path lands in source_url — the save
// form never ships the file itself (Server Actions' body cap stays far away).
// The attestation is the propia lane's door (checkbox `is_ours`, validated
// again server-side): uploads hold only our own artifacts.
export function ImageSourceField({
  target,
  targetId,
  savedSource,
  savedOrigen,
  commonsPlaceholder,
}: {
  target: 'obras' | 'ciudades'
  targetId: string
  savedSource: string
  savedOrigen: ImageOrigen
  commonsPlaceholder: string
}) {
  const savedIsPropia = isPropiaSource(savedSource)
  const [origen, setOrigen] = useState<ImageOrigen>(savedIsPropia ? 'propia' : savedOrigen)
  const [mediaPath, setMediaPath] = useState(savedIsPropia ? savedSource : '')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [localPreview, setLocalPreview] = useState('')

  // Each upload mints a fresh blob URL; the previous one must be revoked or
  // the browser keeps the bytes alive for the whole editor visit (the
  // review's object-URL leak finding).
  useEffect(() => {
    if (!localPreview) return undefined
    return () => URL.revokeObjectURL(localPreview)
  }, [localPreview])

  async function handleUpload(file: File): Promise<void> {
    setUploadError('')
    if (!ACCEPT.split(',').includes(file.type)) {
      setUploadError('Subida: solo JPG, PNG o WebP.')
      return
    }
    if (file.size > MAX_BYTES) {
      setUploadError('Subida: la imagen supera los 5 MB.')
      return
    }
    setUploading(true)
    try {
      const body = new FormData()
      body.append('file', file)
      body.append('target', target)
      body.append('id', targetId)
      const response = await fetch('/api/media/upload', { method: 'POST', body })
      const data: { path?: string; error?: string } = await response
        .json()
        .catch(() => ({ error: 'La subida falló — inténtalo de nuevo.' }))
      if (!response.ok || !data.path) {
        throw new Error(data.error ?? 'La subida falló — inténtalo de nuevo.')
      }
      setMediaPath(data.path)
      setLocalPreview(URL.createObjectURL(file))
    } catch (uploadError) {
      setUploadError(uploadError instanceof Error ? uploadError.message : 'La subida falló.')
    } finally {
      setUploading(false)
    }
  }

  function switchOrigen(next: string): void {
    setOrigen(next === 'propia' ? 'propia' : 'commons')
    setUploadError('')
  }

  return (
    <div className="space-y-3">
      <input type="hidden" name="origen" value={origen} />
      <div className="space-y-1.5">
        <Label className={caption} htmlFor={`origen-${target}`}>
          Origen de la imagen
        </Label>
        <NativeSelect
          id={`origen-${target}`}
          value={origen}
          onChange={(event) => switchOrigen(event.target.value)}
        >
          <option value="commons">Está en Commons (dominio público)</option>
          <option value="propia">Es nuestra — foto o diagrama propio (ADR-0027)</option>
        </NativeSelect>
      </div>

      {origen === 'commons' ? (
        <div className="space-y-1.5">
          <Label className={caption} htmlFor={`source-${target}`}>
            Página de archivo de Commons
          </Label>
          <Input
            id={`source-${target}`}
            name="source_url"
            type="url"
            defaultValue={savedIsPropia ? '' : savedSource}
            placeholder={commonsPlaceholder}
            required
          />
          <p className="text-xs text-muted-foreground">
            Special:FilePath la renderiza; ?width= sirve miniaturas gratis.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <input type="hidden" name="source_url" value={mediaPath} />
          <Input
            type="file"
            accept={ACCEPT}
            disabled={uploading}
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void handleUpload(file)
            }}
          />
          {uploading ? <p className="text-xs text-muted-foreground">Subiendo…</p> : null}
          {localPreview ? (
            // eslint-disable-next-line @next/next/no-img-element -- local blob preview; the optimizer has nothing to proxy
            <img src={localPreview} alt="Vista previa de la subida" className="max-h-48 rounded-md" />
          ) : null}
          {mediaPath && !uploading ? (
            <p className="text-xs text-primary">Subido: {mediaPath}</p>
          ) : null}
          <label className="flex items-center gap-2 text-sm leading-snug">
            <input type="checkbox" name="is_ours" value="si" disabled={uploading} required />
            Es nuestra: la tomamos o la dibujamos nosotros — nunca material con
            derechos (un escaneo de dominio público va a Commons, ADR-0027)
          </label>
          {uploadError ? <p className="text-xs text-destructive">{uploadError}</p> : null}
        </div>
      )}
    </div>
  )
}
