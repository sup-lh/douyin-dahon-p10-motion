import { useEffect, useRef, useState } from 'react'
import type { OilMotionManifest, InputMode } from '../types'
import { BoyEyeTracker } from './BoyEyeTracker'
import { SpriteCanvas } from './SpriteCanvas'

interface HeroStageProps {
  manifest: OilMotionManifest
  mode: InputMode
  nx: number
  ny: number
  clientX: number
  clientY: number
  simTiltX: number
  simTiltY: number
  setSimTilt: (x: number, y: number) => void
  onSelectMode: (mode: InputMode) => void
  onRequestGyro: () => void
}

export function HeroStage({
  manifest,
  mode,
  nx,
  ny,
  clientX,
  clientY,
  simTiltX,
  simTiltY,
  setSimTilt,
  onSelectMode,
  onRequestGyro,
}: HeroStageProps) {
  const spinClip = manifest.clips.spin
  const bikeStageRef = useRef<HTMLDivElement>(null)
  const [showBlankSockets, setShowBlankSockets] = useState(false)

  // Continuous polar angle in degrees [0, 360), initialized at clean right-facing 3/4 (0°)
  const currentDegRef = useRef(0)
  const targetDegRef = useRef(0)
  const dragRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 })
  const [displayFrame, setDisplayFrame] = useState(0)

  // Compute exact 360° polar bearing from the Dahon P10's center to the cursor
  // Frame 0 = bike facing Right (0°), Frame 16 = Front (+90°), Frame 32 = Left (180°), Frame 48 = Rear (270°)
  // -> The bike naturally turns its front wheel toward your mouse all 360° around it!
  useEffect(() => {
    if (dragRef.current.active) return

    if (mode === 'gravity') {
      // Map gravity tilt (-45..45°) smoothly to -180..180°
      targetDegRef.current = ((nx * 180) % 360 + 360) % 360
      return
    }

    const el = bikeStageRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return

    const cx = rect.left + rect.width * 0.5
    const cy = rect.top + rect.height * 0.52
    const dx = clientX - cx
    const dy = clientY - cy
    if (Math.hypot(dx, dy) < 8) return

    const rad = Math.atan2(dy, dx)
    const deg = ((rad * 180) / Math.PI + 360) % 360
    targetDegRef.current = deg
  }, [mode, clientX, clientY, nx])

  // Shortest-arc angular spring interpolation (never snaps backward across 0°/360° seam)
  useEffect(() => {
    let rafId = 0
    const tick = () => {
      const cur = currentDegRef.current
      const tgt = targetDegRef.current
      const delta = (((tgt - cur) % 360) + 540) % 360 - 180
      const next = (cur + delta * 0.14 + 360) % 360
      currentDegRef.current = next

      const frame = Math.round((next / 360) * spinClip.frames) % spinClip.frames
      setDisplayFrame(frame)
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [spinClip.frames])

  return (
    <section
      id="hero"
      className="relative min-h-screen flex flex-col justify-center overflow-hidden graph-paper"
    >
      {/* Whisper-soft warm gallery ambient wash (matching oiloil.org corners) */}
      <div
        className="pointer-events-none absolute -top-40 -left-40 w-[560px] h-[560px] rounded-full opacity-55 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(255,244,214,0.8) 0%, rgba(255,255,255,0) 70%)',
        }}
      />
      <div
        className="pointer-events-none absolute -bottom-44 -right-32 w-[620px] h-[620px] rounded-full opacity-50 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(255,238,205,0.75) 0%, rgba(255,255,255,0) 70%)',
        }}
      />

      {/* Minimal vertical section index on far left edge */}
      <div className="hidden xl:flex flex-col items-center gap-3 fixed left-6 top-1/2 -translate-y-1/2 z-30 pointer-events-none">
        <span className="w-px h-24 bg-[#111111]/12" />
        <span className="font-mono-tech text-[10px] tracking-widest text-[#111111]/35">00</span>
      </div>

      {/* Main Borderless Poster Composition */}
      <div className="relative z-10 w-full max-w-[1140px] mx-auto px-6 sm:px-10 pt-20 pb-14">
        <div className="relative flex flex-col lg:flex-row items-center lg:items-end justify-center">
          {/* LEFT: Giant Swiss Typography Block */}
          <div className="relative z-10 shrink-0 text-left self-start lg:self-end lg:pb-12">
            <h1
              className="font-bold text-[#111111] select-none"
              style={{
                fontSize: 'clamp(64px, 8.6vw, 134px)',
                lineHeight: 0.9,
                letterSpacing: '-0.045em',
              }}
            >
              <span className="inline-flex items-start">
                Ride
                <span className="text-[0.18em] font-medium ml-1 mt-[0.18em] tracking-normal text-[#111111]/80 leading-none">
                  ®
                </span>
              </span>
              <br />
              <span>Dahon</span>
              <br />
              <span>P10.</span>
            </h1>

            <div className="mt-7 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="text-[15px] font-semibold tracking-[0.28em] text-[#111111]">
                大行 P10
              </span>
              <span className="font-mono-tech text-[11px] tracking-[0.16em] uppercase text-[#9A9A9A]">
                FOLDING BIKE / AI SPRITE / INTERACTIVE
              </span>
            </div>

            <div className="mt-10">
              <a
                href="#fold-stage"
                className="inline-flex items-center gap-2 text-[12px] tracking-[0.12em] text-[#9A9A9A] hover:text-[#111111] transition-colors"
              >
                <span>↓</span>
                <span>往下滑</span>
              </a>
            </div>
          </div>

          {/* CENTER + RIGHT: Boy leaning directly on "Dahon" + Dahon P10 standing right beside him on the same ground baseline */}
          <div className="relative flex items-end justify-center mt-8 lg:mt-0 lg:-ml-28">
            {/* Clean Full-Body Minimalist Boy — right palm rests directly on the edge of "Dahon" */}
            <div className="relative z-20 w-[230px] sm:w-[295px] lg:w-[360px] shrink-0 lg:mb-3 lg:translate-y-4">
              <BoyEyeTracker
                boy={manifest.boy}
                mode={mode}
                clientX={clientX}
                clientY={clientY}
                nx={nx}
                ny={ny}
                showBlankSockets={showBlankSockets}
              />
            </div>

            {/* Borderless Dahon P10 standing on the exact same baseline — tracks 360° cursor angle */}
            <div
              ref={bikeStageRef}
              onPointerDown={(e) => {
                dragRef.current = { active: true, lastX: e.clientX }
                ;(e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId)
              }}
              onPointerMove={(e) => {
                if (!dragRef.current.active) return
                const dx = e.clientX - dragRef.current.lastX
                dragRef.current.lastX = e.clientX
                targetDegRef.current = (targetDegRef.current + dx * 0.9 + 360) % 360
              }}
              onPointerUp={() => {
                dragRef.current.active = false
              }}
              className="relative z-10 w-[220px] sm:w-[285px] lg:w-[340px] aspect-square -ml-14 sm:-ml-20 lg:-ml-20 lg:mb-0 shrink-0 flex items-end justify-center cursor-grab active:cursor-grabbing select-none"
              title="环绕移动鼠标或拖拽，360° 转动大行 P10"
            >
              {/* Soft ground contact shadow directly under the tires */}
              <div
                className="pointer-events-none absolute bottom-[12%] left-1/2 -translate-x-1/2 w-[66%] h-[18px] rounded-[100%]"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(17,17,17,0.16) 0%, rgba(17,17,17,0) 74%)',
                }}
              />
              <SpriteCanvas
                clip={spinClip}
                frameIndex={displayFrame}
                ariaLabel="大行 P10 随鼠标 360 度转向交互动画"
                className="relative z-10 w-full h-full object-contain"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Whisper-quiet bottom-right utility controls (unobtrusive, never blocks the poster) */}
      <div className="relative z-20 max-w-[1140px] w-full mx-auto px-6 sm:px-10 pb-6 flex flex-wrap items-center justify-end gap-4 text-[11px] font-mono-tech text-[#9A9A9A]">
        <button
          type="button"
          onClick={() => setShowBlankSockets((v) => !v)}
          className={`transition-colors cursor-pointer ${
            showBlankSockets ? 'text-[#111111] underline underline-offset-4' : 'hover:text-[#111111]'
          }`}
        >
          {showBlankSockets ? '恢复眼球' : '留白眼眶原图'}
        </button>
        <span className="text-[#111111]/15">/</span>
        <button
          type="button"
          onClick={() => onSelectMode('pointer')}
          className={`transition-colors cursor-pointer ${
            mode === 'pointer' ? 'text-[#111111] font-semibold' : 'hover:text-[#111111]'
          }`}
        >
          鼠标极角
        </button>
        <button
          type="button"
          onClick={onRequestGyro}
          className={`transition-colors cursor-pointer ${
            mode === 'gravity' ? 'text-[#111111] font-semibold' : 'hover:text-[#111111]'
          }`}
        >
          重力感应
        </button>

        {mode === 'gravity' && (
          <div className="flex items-center gap-3 pl-2 border-l border-[#111111]/15">
            <label className="flex items-center gap-1.5">
              <span>X</span>
              <input
                type="range"
                min={-45}
                max={45}
                value={simTiltX}
                onChange={(e) => setSimTilt(Number(e.target.value), simTiltY)}
                className="w-20 accent-[#111111] cursor-pointer"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span>Y</span>
              <input
                type="range"
                min={-45}
                max={45}
                value={simTiltY}
                onChange={(e) => setSimTilt(simTiltX, Number(e.target.value))}
                className="w-20 accent-[#111111] cursor-pointer"
              />
            </label>
          </div>
        )}
      </div>
    </section>
  )
}
