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

  useEffect(() => {
    // Tight calibrated travel radius inside the minimalist glasses eye circles (rx~9.2, ry~9.8)
    const maxTravelX = 4.5
    const maxTravelY = 4.6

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
      const eyeScreenX = rect.left + (cx / boy.viewBoxWidth) * rect.width
      const eyeScreenY = rect.top + (cy / boy.viewBoxHeight) * rect.height
      const dx = clientX - eyeScreenX
      const dy = clientY - eyeScreenY
      const dist = Math.hypot(dx, dy)
      const strength = Math.min(1, dist / 180)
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

  useEffect(() => {
    let rafId = 0
    const tick = () => {
      const cur = currentRef.current
      const tgt = targetRef.current
      const ease = 0.22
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

  // Natural subtle blinking
  useEffect(() => {
    let timeoutId = 0
    const scheduleBlink = () => {
      const delay = 3200 + Math.random() * 3400
      timeoutId = window.setTimeout(() => {
        setBlinking(true)
        window.setTimeout(() => {
          setBlinking(false)
          scheduleBlink()
        }, 125)
      }, delay)
    }
    scheduleBlink()
    return () => clearTimeout(timeoutId)
  }, [])

  const triggerManualBlink = () => {
    setBlinking(true)
    window.setTimeout(() => setBlinking(false), 135)
  }

  return (
    <div
      ref={containerRef}
      onClick={triggerManualBlink}
      title="点击眨眼"
      className={`relative aspect-[3/4] select-none cursor-pointer ${className}`}
    >
      <img
        src={boy.url}
        alt="极简插画风骑行男孩"
        draggable={false}
        className="w-full h-full object-contain pointer-events-none"
      />

      {!showBlankSockets && (
        <svg
          viewBox={`0 0 ${boy.viewBoxWidth} ${boy.viewBoxHeight}`}
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <clipPath id="boy-left-eye-clip">
              <ellipse
                cx={boy.leftEye.cx}
                cy={boy.leftEye.cy}
                rx={boy.leftEye.rx - 0.6}
                ry={boy.leftEye.ry - 0.6}
              />
            </clipPath>
            <clipPath id="boy-right-eye-clip">
              <ellipse
                cx={boy.rightEye.cx}
                cy={boy.rightEye.cy}
                rx={boy.rightEye.rx - 0.6}
                ry={boy.rightEye.ry - 0.6}
              />
            </clipPath>
          </defs>

          {/* Left Eye — clean ink dot pupil matching editorial linework */}
          <g clipPath="url(#boy-left-eye-clip)">
            <g transform={`translate(${boy.leftEye.cx + offset.lx}, ${boy.leftEye.cy + offset.ly})`}>
              <circle r={5.1} fill="#141312" />
              <circle cx={-1.5} cy={-1.5} r={1.35} fill="#FFFFFF" opacity={0.94} />
            </g>
            <rect
              x={boy.leftEye.cx - boy.leftEye.rx - 2}
              y={boy.leftEye.cy - boy.leftEye.ry - 2}
              width={(boy.leftEye.rx + 2) * 2}
              height={blinking ? (boy.leftEye.ry + 2) * 2 : 0}
              fill="#F3CBB2"
              style={{ transition: 'height 85ms ease-in-out' }}
            />
          </g>

          {/* Right Eye */}
          <g clipPath="url(#boy-right-eye-clip)">
            <g transform={`translate(${boy.rightEye.cx + offset.rx}, ${boy.rightEye.cy + offset.ry})`}>
              <circle r={5.1} fill="#141312" />
              <circle cx={-1.5} cy={-1.5} r={1.35} fill="#FFFFFF" opacity={0.94} />
            </g>
            <rect
              x={boy.rightEye.cx - boy.rightEye.rx - 2}
              y={boy.rightEye.cy - boy.rightEye.ry - 2}
              width={(boy.rightEye.rx + 2) * 2}
              height={blinking ? (boy.rightEye.ry + 2) * 2 : 0}
              fill="#F3CBB2"
              style={{ transition: 'height 85ms ease-in-out' }}
            />
          </g>
        </svg>
      )}
    </div>
  )
}
