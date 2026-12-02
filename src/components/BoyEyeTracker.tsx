import { useEffect, useRef, useState } from 'react'
import type { BoyAssetMeta, InputMode } from '../types'

interface BoyEyeTrackerProps {
  boy: BoyAssetMeta
  mode: InputMode
  clientX: number
  clientY: number
  nx: number
  ny: number
  showBlankSockets?: boolean
  className?: string
}

interface EyeOffset {
  lx: number
  ly: number
  rx: number
  ry: number
}

export function BoyEyeTracker({
  boy,
  mode,
  clientX,
  clientY,
  nx,
  ny,
  showBlankSockets = false,
  className = '',
}: BoyEyeTrackerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const targetRef = useRef<EyeOffset>({ lx: 0, ly: 0, rx: 0, ry: 0 })
  const currentRef = useRef<EyeOffset>({ lx: 0, ly: 0, rx: 0, ry: 0 })
  const [offset, setOffset] = useState<EyeOffset>({ lx: 0, ly: 0, rx: 0, ry: 0 })
  const [blinking, setBlinking] = useState(false)
  const [excited, setExcited] = useState(false)

  // Compute exact vector from each eye socket to pointer (or gravity tilt)
  useEffect(() => {
    const maxTravelX = 16.5
    const maxTravelY = 14.5

    if (mode === 'gravity') {
      targetRef.current = {
        lx: nx * maxTravelX,
        ly: ny * maxTravelY,
        rx: nx * maxTravelX,
        ry: ny * maxTravelY,
      }
      return
    }

    const el = containerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return

    const calcEye = (cx: number, cy: number) => {
      const eyeScreenX = rect.left + (cx / boy.viewBox) * rect.width
      const eyeScreenY = rect.top + (cy / boy.viewBox) * rect.height
      const dx = clientX - eyeScreenX
      const dy = clientY - eyeScreenY
      const dist = Math.hypot(dx, dy)
      // Smooth non-linear falloff so nearby cursor feels ultra-responsive
      const strength = Math.min(1, dist / 260)
      const angle = Math.atan2(dy, dx)
      return {
        x: Math.cos(angle) * maxTravelX * strength,
        y: Math.sin(angle) * maxTravelY * strength,
      }
    }

    const left = calcEye(boy.leftEye.cx, boy.leftEye.cy)
    const right = calcEye(boy.rightEye.cx, boy.rightEye.cy)
    targetRef.current = { lx: left.x, ly: left.y, rx: right.x, ry: right.y }
  }, [boy, mode, clientX, clientY, nx, ny])

  // Smooth spring-damped 60fps eye interpolation
  useEffect(() => {
    let rafId = 0
    const tick = () => {
      const cur = currentRef.current
      const tgt = targetRef.current
      const ease = 0.18
      cur.lx += (tgt.lx - cur.lx) * ease
      cur.ly += (tgt.ly - cur.ly) * ease
      cur.rx += (tgt.rx - cur.rx) * ease
      cur.ry += (tgt.ry - cur.ry) * ease

      setOffset({ lx: cur.lx, ly: cur.ly, rx: cur.rx, ry: cur.ry })
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [])

  // Natural periodic blinking
  useEffect(() => {
    let timeoutId = 0
    const scheduleBlink = () => {
      const delay = 2800 + Math.random() * 2800
      timeoutId = window.setTimeout(() => {
        setBlinking(true)
        window.setTimeout(() => {
          setBlinking(false)
          scheduleBlink()
        }, 145)
      }, delay)
    }
    scheduleBlink()
    return () => clearTimeout(timeoutId)
  }, [])

  const triggerManualBlink = () => {
    setBlinking(true)
    setExcited(true)
    window.setTimeout(() => setBlinking(false), 150)
    window.setTimeout(() => setExcited(false), 420)
  }

  const pupilRadius = excited ? 21.5 : 19.5
  const coreRadius = excited ? 12.5 : 11

  return (
    <div
      ref={containerRef}
      onClick={triggerManualBlink}
      title="点击眨眼 · 移动鼠标观察眼球实时追踪"
      className={`relative aspect-square select-none cursor-pointer ${className}`}
    >
      <img
        src={boy.url}
        alt="3D 潮玩骑行男孩（留白眼眶透明底人像）"
        draggable={false}
        className="w-full h-full object-contain drop-shadow-[0_24px_36px_rgba(21,22,25,0.16)] pointer-events-none"
      />

      {!showBlankSockets && (
        <svg
          viewBox={`0 0 ${boy.viewBox} ${boy.viewBox}`}
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <clipPath id="boy-left-eye-clip">
              <ellipse
                cx={boy.leftEye.cx}
                cy={boy.leftEye.cy}
                rx={boy.leftEye.rx - 1.5}
                ry={boy.leftEye.ry - 1.5}
              />
            </clipPath>
            <clipPath id="boy-right-eye-clip">
              <ellipse
                cx={boy.rightEye.cx}
                cy={boy.rightEye.cy}
                rx={boy.rightEye.rx - 1.5}
                ry={boy.rightEye.ry - 1.5}
              />
            </clipPath>
            <radialGradient id="vinyl-iris-grad" cx="42%" cy="36%" r="65%">
              <stop offset="0%" stopColor="#4A3228" />
              <stop offset="55%" stopColor="#231612" />
              <stop offset="100%" stopColor="#120B09" />
            </radialGradient>
            <linearGradient id="eyelid-shade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(35,20,14,0.18)" />
              <stop offset="32%" stopColor="rgba(35,20,14,0)" />
            </linearGradient>
          </defs>

          {/* Left Eye */}
          <g clipPath="url(#boy-left-eye-clip)">
            <ellipse
              cx={boy.leftEye.cx}
              cy={boy.leftEye.cy}
              rx={boy.leftEye.rx}
              ry={boy.leftEye.ry}
              fill="url(#eyelid-shade)"
            />
            <g transform={`translate(${boy.leftEye.cx + offset.lx}, ${boy.leftEye.cy + offset.ly})`}>
              <circle r={pupilRadius} fill="url(#vinyl-iris-grad)" />
              <circle r={coreRadius} fill="#0D0807" />
              <circle cx={-6.5} cy={-6.5} r={5.4} fill="#FFFFFF" opacity={0.95} />
              <circle cx={6.2} cy={5.8} r={2.2} fill="#FFFFFF" opacity={0.65} />
            </g>
            {/* Blink eyelid curtain */}
            <rect
              x={boy.leftEye.cx - boy.leftEye.rx - 4}
              y={boy.leftEye.cy - boy.leftEye.ry - 4}
              width={(boy.leftEye.rx + 4) * 2}
              height={blinking ? (boy.leftEye.ry + 4) * 2 : 0}
              fill="#B97B5C"
              style={{ transition: 'height 95ms ease-in-out' }}
            />
          </g>

          {/* Right Eye */}
          <g clipPath="url(#boy-right-eye-clip)">
            <ellipse
              cx={boy.rightEye.cx}
              cy={boy.rightEye.cy}
              rx={boy.rightEye.rx}
              ry={boy.rightEye.ry}
              fill="url(#eyelid-shade)"
            />
            <g transform={`translate(${boy.rightEye.cx + offset.rx}, ${boy.rightEye.cy + offset.ry})`}>
              <circle r={pupilRadius} fill="url(#vinyl-iris-grad)" />
              <circle r={coreRadius} fill="#0D0807" />
              <circle cx={-6.5} cy={-6.5} r={5.4} fill="#FFFFFF" opacity={0.95} />
              <circle cx={6.2} cy={5.8} r={2.2} fill="#FFFFFF" opacity={0.65} />
            </g>
            <rect
              x={boy.rightEye.cx - boy.rightEye.rx - 4}
              y={boy.rightEye.cy - boy.rightEye.ry - 4}
              width={(boy.rightEye.rx + 4) * 2}
              height={blinking ? (boy.rightEye.ry + 4) * 2 : 0}
              fill="#B97B5C"
              style={{ transition: 'height 95ms ease-in-out' }}
            />
          </g>
        </svg>
      )}
    </div>
  )
}
