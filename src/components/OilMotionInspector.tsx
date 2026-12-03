import { useEffect, useState } from 'react'
import type { OilMotionManifest } from '../types'
import { SpriteCanvas } from './SpriteCanvas'

interface OilMotionInspectorProps {
  manifest: OilMotionManifest
}

type ClipKey = 'spin' | 'fold'
type DriverMode = 'mouse' | 'auto' | 'tilt'

export function OilMotionInspector({ manifest }: OilMotionInspectorProps) {
  const [clipKey, setClipKey] = useState<ClipKey>('spin')
  const [driver, setDriver] = useState<DriverMode>('auto')
  const [lowFrameMode, setLowFrameMode] = useState(false)
  const [showGreenScreen, setShowGreenScreen] = useState(false)
  const [rawFrame, setRawFrame] = useState(0)
  const [tiltValue, setTiltValue] = useState(0)

  const clip = manifest.clips[clipKey]

  const displayFrame = lowFrameMode
    ? Math.round((Math.round((rawFrame / (clip.frames - 1)) * 6) / 6) * (clip.frames - 1))
    : rawFrame

  useEffect(() => {
    if (driver !== 'auto') return
    let rafId = 0
    let pos = rawFrame
    let dir = 1
    let lastTs = performance.now()

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000)
      lastTs = now
      const speed = 15
      if (clipKey === 'spin') {
        pos = (pos + dt * speed) % clip.frames
      } else {
        pos += dir * dt * speed
        if (pos >= clip.frames - 1) {
          pos = clip.frames - 1
          dir = -1
        } else if (pos <= 0) {
          pos = 0
          dir = 1
        }
      }
      setRawFrame(Math.round(pos))
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driver, clipKey, clip.frames])

  useEffect(() => {
    if (driver !== 'tilt') return
    const norm = (tiltValue + 45) / 90
    setRawFrame(Math.round(norm * (clip.frames - 1)))
  }, [driver, tiltValue, clip.frames])

  const activeCol = displayFrame % clip.cols
  const activeRow = Math.floor(displayFrame / clip.cols)

  return (
    <section id="inspector" className="scroll-mt-14 py-24 px-6 sm:px-10 bg-white graph-paper">
      <div className="max-w-[1140px] mx-auto">
        {/* Swiss Section Header */}
        <div className="flex flex-col md:flex-row md:items-baseline justify-between gap-4 pb-6 border-b border-[#111111]/10">
          <div className="flex items-baseline gap-4">
            <span className="font-mono-tech text-xs text-[#9A9A9A]">02</span>
            <div>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#111111]">
                雪碧图原理透视台
              </h2>
              <p className="mt-2 text-sm text-[#666666] max-w-xl">
                单张 8×8 透明 WebP 雪碧图驱动全部交互。悬停左侧任意帧格可直达对应画面，也可一键对比 64 帧光流补帧与 7 帧低帧率卡顿差异。
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-medium self-start md:self-end">
            <button
              type="button"
              onClick={() => setClipKey('spin')}
              className={`pb-1 border-b-2 transition-colors cursor-pointer ${
                clipKey === 'spin'
                  ? 'border-[#111111] text-[#111111]'
                  : 'border-transparent text-[#9A9A9A] hover:text-[#111111]'
              }`}
            >
              360° 旋转
            </button>
            <button
              type="button"
              onClick={() => setClipKey('fold')}
              className={`pb-1 border-b-2 transition-colors cursor-pointer ${
                clipKey === 'fold'
                  ? 'border-[#111111] text-[#111111]'
                  : 'border-transparent text-[#9A9A9A] hover:text-[#111111]'
              }`}
            >
              展开 ⇄ 折叠
            </button>
          </div>
        </div>

        {/* Quiet Single-Line Controls */}
        <div className="py-5 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLowFrameMode(false)}
              className={`px-3 py-1.5 rounded-md border transition-colors cursor-pointer ${
                !lowFrameMode
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white text-[#666666] border-[#111111]/12 hover:text-[#111111]'
              }`}
            >
              64 帧光流补帧
            </button>
            <button
              type="button"
              onClick={() => setLowFrameMode(true)}
              className={`px-3 py-1.5 rounded-md border transition-colors cursor-pointer ${
                lowFrameMode
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white text-[#666666] border-[#111111]/12 hover:text-[#111111]'
              }`}
            >
              7 帧低帧率对比
            </button>
            <button
              type="button"
              onClick={() => setShowGreenScreen((v) => !v)}
              className={`px-3 py-1.5 rounded-md border transition-colors cursor-pointer ${
                showGreenScreen
                  ? 'bg-[#15803D] text-white border-[#15803D]'
                  : 'bg-white text-[#666666] border-[#111111]/12 hover:text-[#111111]'
              }`}
            >
              {showGreenScreen ? '原始绿幕帧' : '看原始绿幕'}
            </button>
          </div>

          <div className="flex items-center gap-3 font-mono-tech text-[11px] text-[#888888]">
            {(['auto', 'mouse', 'tilt'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setDriver(m)}
                className={`transition-colors cursor-pointer ${
                  driver === m
                    ? 'text-[#111111] font-semibold underline underline-offset-4'
                    : 'hover:text-[#111111]'
                }`}
              >
                {m === 'auto' ? '自动播放' : m === 'mouse' ? '鼠标极角' : '重力倾角'}
              </button>
            ))}
          </div>
        </div>

        {/* Clean Hairline Split View */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Full 8x8 Sprite Sheet */}
          <div className="lg:col-span-6">
            <div className="flex items-center justify-between font-mono-tech text-[11px] text-[#888888] mb-2.5">
              <span>SPRITE SHEET · 8×8</span>
              <span>
                R{activeRow + 1} C{activeCol + 1} ·{' '}
                {((showGreenScreen ? clip.greenBytes : clip.spriteBytes) / 1024).toFixed(0)} KB
              </span>
            </div>

            <div className="relative aspect-square w-full rounded-xl overflow-hidden checker-alpha border border-[#111111]/12">
              <img
                src={showGreenScreen ? clip.greenUrl : clip.spriteUrl}
                alt="大行 P10 完整 8x8 雪碧图"
                draggable={false}
                className="w-full h-full object-cover select-none pointer-events-none"
              />

              <div className="absolute inset-0 grid grid-cols-8 grid-rows-8">
                {Array.from({ length: clip.frames }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`跳至第 ${idx + 1} 帧`}
                    onMouseEnter={() => {
                      setDriver('mouse')
                      setRawFrame(idx)
                    }}
                    onClick={() => {
                      setDriver('mouse')
                      setRawFrame(idx)
                    }}
                    className="border border-white/[0.05] hover:bg-white/10 transition-colors cursor-crosshair"
                  />
                ))}
              </div>

              <div
                className="pointer-events-none absolute border-2 border-[#FF6B1A] shadow-[0_0_0_1px_rgba(0,0,0,0.55)] transition-all duration-75"
                style={{
                  width: `${100 / clip.cols}%`,
                  height: `${100 / clip.rows}%`,
                  left: `${(activeCol / clip.cols) * 100}%`,
                  top: `${(activeRow / clip.rows) * 100}%`,
                }}
              >
                <span className="absolute -top-5 left-0 font-mono-tech text-[9px] font-bold bg-[#FF6B1A] text-white px-1 py-0.5 leading-none">
                  {String(displayFrame + 1).padStart(2, '0')}
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT: Live Cropped Output */}
          <div className="lg:col-span-6">
            <div className="flex items-center justify-between font-mono-tech text-[11px] text-[#888888] mb-2.5">
              <span>LIVE OUTPUT · {lowFrameMode ? '7 FRAMES' : '64 FRAMES'}</span>
              <span>
                FRAME {String(displayFrame + 1).padStart(2, '0')} / {clip.frames}
              </span>
            </div>

            <div
              onPointerMove={(e) => {
                if (driver !== 'mouse') return
                const rect = e.currentTarget.getBoundingClientRect()
                if (clipKey === 'spin') {
                  const dx = e.clientX - (rect.left + rect.width / 2)
                  const dy = e.clientY - (rect.top + rect.height / 2)
                  const deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360
                  setRawFrame(Math.round((deg / 360) * clip.frames) % clip.frames)
                } else {
                  const norm = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
                  setRawFrame(Math.round(norm * (clip.frames - 1)))
                }
              }}
              className={`relative aspect-square w-full rounded-xl flex items-center justify-center overflow-hidden border transition-colors ${
                showGreenScreen
                  ? 'bg-[#4FC545] border-[#15803D]/30'
                  : 'bg-white border-[#111111]/10'
              }`}
            >
              <SpriteCanvas
                clip={clip}
                frameIndex={displayFrame}
                useGreenScreen={showGreenScreen}
                ariaLabel="雪碧图当前激活帧实时预览"
                className="relative z-10 w-[86%] h-[86%] object-contain"
              />
            </div>

            <div className="mt-4">
              {driver === 'tilt' ? (
                <div className="flex items-center gap-3">
                  <span className="font-mono-tech text-[11px] text-[#888888]">-45°</span>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    value={tiltValue}
                    onChange={(e) => setTiltValue(Number(e.target.value))}
                    className="w-full accent-[#111111] cursor-pointer"
                  />
                  <span className="font-mono-tech text-[11px] text-[#888888]">+45°</span>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <span className="font-mono-tech text-[11px] text-[#888888]">01</span>
                  <input
                    type="range"
                    min={0}
                    max={clip.frames - 1}
                    value={rawFrame}
                    onChange={(e) => {
                      setDriver('mouse')
                      setRawFrame(Number(e.target.value))
                    }}
                    className="w-full accent-[#111111] cursor-pointer"
                  />
                  <span className="font-mono-tech text-[11px] text-[#888888]">{clip.frames}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
