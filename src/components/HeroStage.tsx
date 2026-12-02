import { useEffect, useRef, useState } from 'react'
import { Eye, EyeOff, RotateCw, Pause, Play, Sparkles, Compass, MousePointer2 } from 'lucide-react'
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
  const [showBlankSockets, setShowBlankSockets] = useState(false)
  const [autoSpin, setAutoSpin] = useState(false)
  const [dragOffset, setDragOffset] = useState(0)
  const draggingRef = useRef<{ active: boolean; startX: number; baseOffset: number }>({
    active: false,
    startX: 0,
    baseOffset: 0,
  })
  const currentFrameRef = useRef(0)
  const targetFrameRef = useRef(0)
  const [displayFrame, setDisplayFrame] = useState(0)

  // Map pointer/gravity/autoSpin to continuous 360° frame index
  useEffect(() => {
    if (autoSpin) return
    // Map nx (-1..1) -> full 360° turn across 64 frames + drag offset
    const normalized = (nx + 1) * 0.5
    targetFrameRef.current = normalized * (spinClip.frames - 1) + dragOffset
  }, [nx, dragOffset, autoSpin, spinClip.frames])

  useEffect(() => {
    let rafId = 0
    const tick = () => {
      if (autoSpin) {
        currentFrameRef.current = (currentFrameRef.current + 0.28) % spinClip.frames
        targetFrameRef.current = currentFrameRef.current
      } else {
        const diff = targetFrameRef.current - currentFrameRef.current
        currentFrameRef.current += diff * 0.14
      }
      const wrapped =
        ((Math.round(currentFrameRef.current) % spinClip.frames) + spinClip.frames) %
        spinClip.frames
      setDisplayFrame(wrapped)
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [autoSpin, spinClip.frames])

  const angleDeg = Math.round((displayFrame / spinClip.frames) * 360)

  return (
    <section
      id="hero"
      className="scroll-mt-16 relative min-h-[calc(100vh-4rem)] pt-10 pb-16 px-4 sm:px-8 overflow-hidden studio-dot-grid"
    >
      {/* Subtle warm radial glow behind stage */}
      <div
        className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[920px] h-[520px] rounded-full opacity-50 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(255,107,26,0.14) 0%, rgba(255,255,255,0) 68%)',
        }}
      />

      <div className="relative max-w-6xl mx-auto">
        {/* Top pill badge & quick mode switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/85 border border-[#151619]/10 shadow-xs text-xs font-medium text-[#151619]">
            <Sparkles className="w-3.5 h-3.5 text-[#FF6B1A]" />
            <span>零 3D 建模 · AI 首尾帧视频 → 光流补帧 → WebP 雪碧图</span>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white/90 border border-[#151619]/10 shadow-xs text-xs">
            <button
              type="button"
              onClick={() => onSelectMode('pointer')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-medium transition-colors cursor-pointer ${
                mode === 'pointer'
                  ? 'bg-[#151619] text-white'
                  : 'text-[#6B707C] hover:text-[#151619]'
              }`}
            >
              <MousePointer2 className="w-3.5 h-3.5" />
              鼠标追踪
            </button>
            <button
              type="button"
              onClick={onRequestGyro}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-medium transition-colors cursor-pointer ${
                mode === 'gravity'
                  ? 'bg-[#FF6B1A] text-white'
                  : 'text-[#6B707C] hover:text-[#151619]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              重力感应
            </button>
          </div>
        </div>

        {/* Main 2-column Hero Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
          {/* LEFT: Boy resting gloved hand on the headline banner + real-time eye tracking */}
          <div className="lg:col-span-6 relative flex flex-col">
            <div className="relative flex flex-col sm:flex-row items-center sm:items-end">
              {/* Headline card positioned cleanly underneath the boy's resting left hand */}
              <div className="relative z-10 w-full sm:w-[62%] bg-white/95 backdrop-blur-sm border border-[#151619]/10 rounded-3xl p-6 sm:p-7 shadow-[0_20px_50px_rgba(21,22,25,0.08)]">
                <div className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#FF6B1A] font-semibold mb-2">
                  OIL MOTION · DAHON P10
                </div>
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#151619] leading-[1.12]">
                  骑行男孩与
                  <br />
                  <span className="text-[#FF6B1A]">大行 P10</span> 的
                  <br />
                  伪 3D 交互舞台
                </h1>
                <p className="mt-3.5 text-sm text-[#585D69] leading-relaxed">
                  移动你的鼠标：男孩的<strong>眼珠会实时盯住光标</strong>（点击可眨眼），右侧的 3D 潮玩大行 P10 则用单张 64 帧雪碧图实现丝滑 360° 转动。
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBlankSockets((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                      showBlankSockets
                        ? 'bg-[#FF6B1A] text-white border-[#FF6B1A]'
                        : 'bg-[#F6F4EF] text-[#151619] border-[#151619]/12 hover:border-[#151619]/30'
                    }`}
                  >
                    {showBlankSockets ? (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        恢复眼球追踪
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        看留白眼眶原图
                      </>
                    )}
                  </button>
                  <a
                    href="#fold-stage"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#151619] text-white hover:bg-[#2A2C32] transition-colors"
                  >
                    向下滚动折叠 P10 ↓
                  </a>
                </div>
              </div>

              {/* Boy vinyl toy overlapping slightly from right so his left hand rests onto the card edge */}
              <div className="relative z-20 w-64 sm:w-[54%] sm:-ml-16 -mt-6 sm:mt-0 sm:mb-2 shrink-0">
                <BoyEyeTracker
                  boy={manifest.boy}
                  mode={mode}
                  clientX={clientX}
                  clientY={clientY}
                  nx={nx}
                  ny={ny}
                  showBlankSockets={showBlankSockets}
                />
                <div className="mt-1 text-center">
                  <span className="inline-block font-mono-tech text-[10px] tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-white/80 border border-[#151619]/10 text-[#6B707C]">
                    {showBlankSockets
                      ? 'RAW BLANK SOCKETS · SEEDREAM 5.5'
                      : 'EYE TRACKING · CLICK TO BLINK'}
                  </span>
                </div>
              </div>
            </div>

            {/* Desktop Gravity Simulator Panel when Gravity mode is active */}
            {mode === 'gravity' && (
              <div className="mt-5 p-4 rounded-2xl bg-[#151619] text-white shadow-lg border border-white/10">
                <div className="flex items-center justify-between text-xs mb-3">
                  <span className="font-semibold flex items-center gap-1.5 text-[#FF8A47]">
                    <Compass className="w-3.5 h-3.5" />
                    重力感应 / 桌面陀螺仪模拟器
                  </span>
                  <span className="font-mono-tech text-[11px] text-white/70">
                    ROLL {simTiltX.toFixed(0)}° · PITCH {simTiltY.toFixed(0)}°
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <label className="text-[11px] text-white/75 flex flex-col gap-1">
                    <span>左右倾斜 (Gamma)</span>
                    <input
                      type="range"
                      min={-45}
                      max={45}
                      value={simTiltX}
                      onChange={(e) => setSimTilt(Number(e.target.value), simTiltY)}
                      className="accent-[#FF6B1A] cursor-pointer"
                    />
                  </label>
                  <label className="text-[11px] text-white/75 flex flex-col gap-1">
                    <span>前后俯仰 (Beta)</span>
                    <input
                      type="range"
                      min={-45}
                      max={45}
                      value={simTiltY}
                      onChange={(e) => setSimTilt(simTiltX, Number(e.target.value))}
                      className="accent-[#FF6B1A] cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: 3D-like Dahon P10 360° Sprite Turntable */}
          <div className="lg:col-span-6 flex flex-col items-center">
            <div
              onPointerDown={(e) => {
                setAutoSpin(false)
                draggingRef.current = {
                  active: true,
                  startX: e.clientX,
                  baseOffset: dragOffset,
                }
                ;(e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId)
              }}
              onPointerMove={(e) => {
                if (!draggingRef.current.active) return
                const dx = e.clientX - draggingRef.current.startX
                setDragOffset(draggingRef.current.baseOffset + dx * 0.14)
              }}
              onPointerUp={() => {
                draggingRef.current.active = false
              }}
              className="relative w-full max-w-[460px] aspect-square rounded-[2rem] bg-gradient-to-b from-white/90 to-[#ECE9E1]/80 border border-[#151619]/10 shadow-[0_24px_64px_rgba(21,22,25,0.09)] flex items-center justify-center cursor-grab active:cursor-grabbing select-none overflow-hidden"
            >
              {/* Subtle turntable studio rings */}
              <div className="pointer-events-none absolute bottom-10 w-[72%] h-14 rounded-[100%] border border-[#151619]/10 bg-[radial-gradient(ellipse_at_center,rgba(21,22,25,0.14)_0%,rgba(21,22,25,0)_72%)]" />
              <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-center justify-between font-mono-tech text-[11px] text-[#6B707C]">
                <span className="px-2.5 py-1 rounded-full bg-white/85 border border-[#151619]/8 text-[#151619] font-medium">
                  DAHON P10 · 360°
                </span>
                <span className="px-2.5 py-1 rounded-full bg-white/85 border border-[#151619]/8">
                  {String(displayFrame + 1).padStart(2, '0')} / {spinClip.frames} · {angleDeg}°
                </span>
              </div>

              <SpriteCanvas
                clip={spinClip}
                frameIndex={displayFrame}
                ariaLabel="大行 P10 3D 潮玩 360 度旋转交互动画"
                className="relative z-10 w-[88%] h-[88%] object-contain drop-shadow-[0_18px_28px_rgba(21,22,25,0.18)]"
              />

              {/* Bottom turntable controls */}
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#585D69] bg-white/85 px-3 py-1.5 rounded-full border border-[#151619]/8">
                  <RotateCw className="w-3.5 h-3.5 text-[#FF6B1A]" />
                  {autoSpin ? '自动 360° 巡航中' : '移动鼠标或左右拖拽旋转'}
                </span>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setAutoSpin((v) => !v)
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#151619] text-white hover:bg-[#2A2C32] transition-colors cursor-pointer"
                >
                  {autoSpin ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {autoSpin ? '暂停' : '自动转台'}
                </button>
              </div>
            </div>

            {/* Technical footnote */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono-tech text-[11px] text-[#6B707C]">
              <span>MODEL: MiniMax H3 Fast (768p)</span>
              <span>·</span>
              <span>OPTICAL FLOW: {spinClip.interpolatedFps}fps → 64f</span>
              <span>·</span>
              <span>SPRITE: {(spinClip.spriteBytes / 1024).toFixed(0)} KB WebP</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
