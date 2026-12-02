import { useEffect, useRef, useState } from 'react'
import type { ClipAssetMeta } from '../types'

interface SpriteCanvasProps {
  clip: ClipAssetMeta
  frameIndex: number
  useGreenScreen?: boolean
  className?: string
  ariaLabel?: string
}

const imageCache = new Map<string, HTMLImageElement>()

function loadSpriteImage(url: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(url)
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached)
  }
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      imageCache.set(url, img)
      resolve(img)
    }
    img.onerror = reject
    img.src = url
  })
}

export function SpriteCanvas({
  clip,
  frameIndex,
  useGreenScreen = false,
  className = '',
  ariaLabel,
}: SpriteCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null)
  const url = useGreenScreen ? clip.greenUrl : clip.spriteUrl
  const fw = useGreenScreen ? clip.greenFrameWidth : clip.frameWidth
  const fh = useGreenScreen ? clip.greenFrameHeight : clip.frameHeight

  useEffect(() => {
    let active = true
    loadSpriteImage(url)
      .then((img) => {
        if (active) setLoadedImg(img)
      })
      .catch(() => {
        // Ignore transient errors
      })
    return () => {
      active = false
    }
  }, [url])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !loadedImg) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const clamped = ((Math.round(frameIndex) % clip.frames) + clip.frames) % clip.frames
    const col = clamped % clip.cols
    const row = Math.floor(clamped / clip.cols)

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(
      loadedImg,
      col * fw,
      row * fh,
      fw,
      fh,
      0,
      0,
      canvas.width,
      canvas.height,
    )
  }, [loadedImg, frameIndex, clip.frames, clip.cols, fw, fh])

  return (
    <canvas
      ref={canvasRef}
      width={clip.frameWidth * 2}
      height={clip.frameHeight * 2}
      role="img"
      aria-label={ariaLabel}
      className={`block ${className}`}
    />
  )
}
