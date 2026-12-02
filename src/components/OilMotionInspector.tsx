import { useEffect, useState } from 'react'
import { Grid3X3, Play, Pause, Sparkles, SlidersHorizontal, Film, Layers } from 'lucide-react'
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

  // Quantize to 7 frames when comparing "Codex-pet style 7-frame choppiness" vs 64-frame optical flow
  const displayFrame = lowFrameMode
    ? Math.round((Math.round((rawFrame / (clip.frames - 1)) * 6) / 6) * (clip.frames - 1))
    : rawFrame

  // Auto-play driver (loops cleanly for spin, ping-pongs for fold)
  useEffect(() => {
    if (driver !== 'auto') return
    let rafId = 0
    let pos = rawFrame
    let dir = 1
    let lastTs = performance.now()

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000)
      lastTs = now
      const speed = 15 // ~15 frames/sec smooth preview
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

  // Tilt slider driver
  useEffect(() => {
    if (driver !== 'tilt') return
    const norm = (tiltValue + 45) / 90
    setRawFrame(Math.round(norm * (clip.frames - 1)))
  }, [driver, tiltValue, clip.frames])

  const activeCol = displayFrame % clip.cols
  const activeRow = Math.floor(displayFrame / clip.cols)

  return (
    <section id="inspector" className="scroll-mt-16 py-20 px-4 sm:px-8 bg-[#F6F4EF]">
      <div className="max-w-6xl mx-auto">
        {/* Section Title */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#FF6B1A] font-semibold mb-2">
              <Grid3X3 className="w-3.5 h-3.5" />
              OIL MOTION SPRITE SHEET INSPECTOR
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#151619]">
              雪碧图原理透视台
            </h2>
            <p className="mt-2 text-sm text-[#585D69] max-w-2xl">
              复刻视频中的左右实时对照预览器：左侧展示单张打包压缩的 <span className="font-mono-tech font-semibold text-[#151619]">8×8 = 64 帧</span> 雪碧图与实时定位框，右侧同步裁剪显示对应帧。悬停或点击左侧任意格子可直接跳帧。
            </p>
          </div>

          {/* Clip switcher */}
          <div className="inline-flex p-1 rounded-full bg-white border border-[#151619]/10 shadow-xs self-start md:self-auto">
            <button
              type="button"
              onClick={() => setClipKey('spin')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                clipKey === 'spin'
                  ? 'bg-[#151619] text-white'
                  : 'text-[#6B707C] hover:text-[#151619]'
              }`}
            >
              360° 旋转素材
            </button>
            <button
              type="button"
              onClick={() => setClipKey('fold')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                clipKey === 'fold'
                  ? 'bg-[#151619] text-white'
                  : 'text-[#6B707C] hover:text-[#151619]'
              }`}
            >
              展开 ⇄ 折叠素材
            </button>
          </div>
        </div>

        {/* Control Toolbar */}
        <div className="mb-6 p-3 sm:p-4 rounded-2xl bg-white border border-[#151619]/10 shadow-xs flex flex-wrap items-center justify-between gap-3">
          {/* Smoothness toggle: 64f optical flow vs 7f choppy */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLowFrameMode(false)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                !lowFrameMode
                  ? 'bg-[#FF6B1A] text-white border-[#FF6B1A]'
                  : 'bg-[#F6F4EF] text-[#585D69] border-transparent hover:text-[#151619]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              64 帧光流补帧（丝滑）
            </button>
            <button
              type="button"
              onClick={() => setLowFrameMode(true)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                lowFrameMode
                  ? 'bg-[#151619] text-white border-[#151619]'
                  : 'bg-[#F6F4EF] text-[#585D69] border-transparent hover:text-[#151619]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              7 帧低帧率（模拟卡顿对比）
            </button>

            <span className="hidden sm:inline-block h-5 w-px bg-[#151619]/10 mx-1" />

            <button
              type="button"
              onClick={() => setShowGreenScreen((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                showGreenScreen
                  ? 'bg-[#16A34A] text-white border-[#16A34A]'
                  : 'bg-[#F6F4EF] text-[#585D69] border-transparent hover:text-[#151619]'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              {showGreenScreen ? '当前：原始绿幕 AI 视频帧' : '切到原始绿幕对比'}
            </button>
          </div>

          {/* Driver mode buttons */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F6F4EF]">
            <button
              type="button"
              onClick={() => setDriver(driver === 'auto' ? 'mouse' : 'auto')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                driver === 'auto' ? 'bg-white text-[#151619] shadow-xs' : 'text-[#6B707C]'
              }`}
            >
              {driver === 'auto' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              自动播放
            </button>
            <button
              type="button"
              onClick={() => setDriver('mouse')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                driver === 'mouse' ? 'bg-white text-[#151619] shadow-xs' : 'text-[#6B707C]'
              }`}
            >
              鼠标滑动
            </button>
            <button
              type="button"
              onClick={() => setDriver('tilt')}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                driver === 'tilt' ? 'bg-white text-[#151619] shadow-xs' : 'text-[#6B707C]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              重力模拟
            </button>
          </div>
        </div>

        {/* Split-Screen Inspector Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT: Full 8x8 Sprite Sheet with Active Cell Crosshair */}
          <div className="lg:col-span-6 rounded-3xl bg-[#121418] p-5 border border-[#151619]/15 shadow-xl flex flex-col">
            <div className="flex items-center justify-between text-xs text-white/75 mb-3">
              <span className="font-semibold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#FF6B1A] animate-pulse" />
                整张雪碧图 · {clip.cols}×{clip.rows} 网格
              </span>
              <span className="font-mono-tech text-[11px] text-white/60">
                ROW {activeRow + 1} · COL {activeCol + 1} ·{' '}
                {((showGreenScreen ? clip.greenBytes : clip.spriteBytes) / 1024).toFixed(0)} KB
              </span>
            </div>

            <div className="relative aspect-square w-full rounded-2xl overflow-hidden checker-alpha border border-white/10">
              <img
                src={showGreenScreen ? clip.greenUrl : clip.spriteUrl}
                alt="大行 P10 完整 8x8 雪碧图"
                draggable={false}
                className="w-full h-full object-cover select-none pointer-events-none"
              />

              {/* Subtle 8x8 interactive cell overlay */}
              <div className="absolute inset-0 grid grid-cols-8 grid-rows-8">
                {Array.from({ length: clip.frames }).map((_, idx) => {
                  const isActive = idx === displayFrame
                  return (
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
                      className={`relative border border-white/[0.06] transition-colors cursor-crosshair ${
                        isActive ? 'bg-[#FF6B1A]/15' : 'hover:bg-white/10'
                      }`}
                    />
                  )
                })}
              </div>

              {/* Active Highlight Target Box */}
              <div
                className="pointer-events-none absolute border-2 border-[#FF6B1A] shadow-[0_0_0_1px_rgba(0,0,0,0.6),0_0_18px_rgba(255,107,26,0.75)] rounded-sm transition-all duration-75"
                style={{
                  width: `${100 / clip.cols}%`,
                  height: `${100 / clip.rows}%`,
                  left: `${(activeCol / clip.cols) * 100}%`,
                  top: `${(activeRow / clip.rows) * 100}%`,
                }}
              >
                <span className="absolute -top-5 left-0 font-mono-tech text-[9px] font-bold bg-[#FF6B1A] text-white px-1.5 py-0.5 rounded-sm whitespace-nowrap">
                  #{String(displayFrame + 1).padStart(2, '0')}
                </span>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between font-mono-tech text-[11px] text-white/50">
              <span>SINGLE HTTP REQUEST · ZERO FLICKER</span>
              <span>
                {showGreenScreen
                  ? `${clip.greenFrameWidth * clip.cols}×${clip.greenFrameHeight * clip.rows}px`
                  : `${clip.frameWidth * clip.cols}×${clip.frameHeight * clip.rows}px`}
              </span>
            </div>
          </div>

          {/* RIGHT: Synchronized Cropped Output Preview */}
          <div className="lg:col-span-6 rounded-3xl bg-white p-5 border border-[#151619]/10 shadow-xl flex flex-col">
            <div className="flex items-center justify-between text-xs text-[#585D69] mb-3">
              <span className="font-semibold text-[#151619]">
                实时裁剪输出 · {lowFrameMode ? '7 帧卡顿对照' : '64 帧光流补帧'}
              </span>
              <span className="font-mono-tech text-[11px]">
                FRAME {String(displayFrame + 1).padStart(2, '0')} / {clip.frames}
              </span>
            </div>

            <div
              onPointerMove={(e) => {
                if (driver !== 'mouse') return
                const rect = e.currentTarget.getBoundingClientRect()
                const norm = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
                setRawFrame(Math.round(norm * (clip.frames - 1)))
              }}
              className={`relative aspect-square w-full rounded-2xl flex items-center justify-center overflow-hidden border transition-colors ${
                showGreenScreen
                  ? 'bg-[#4FC545] border-[#16A34A]/30'
                  : 'bg-gradient-to-b from-[#FAF8F4] to-[#EDE9E0] border-[#151619]/8'
              } ${driver === 'mouse' ? 'cursor-ew-resize' : ''}`}
            >
              {!showGreenScreen && (
                <div className="pointer-events-none absolute bottom-10 w-[68%] h-12 rounded-[100%] bg-[radial-gradient(ellipse_at_center,rgba(21,22,25,0.14)_0%,rgba(21,22,25,0)_72%)]" />
              )}

              <SpriteCanvas
                clip={clip}
                frameIndex={displayFrame}
                useGreenScreen={showGreenScreen}
                ariaLabel="雪碧图当前激活帧实时预览"
                className="relative z-10 w-[86%] h-[86%] object-contain"
              />

              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between font-mono-tech text-[10px]">
                <span className="px-2.5 py-1 rounded-full bg-black/70 text-white">
                  {driver === 'mouse'
                    ? '在画布上左右移动鼠标控制帧'
                    : driver === 'tilt'
                      ? `重力模拟倾角：${tiltValue}°`
                      : '正在自动循环演示'}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-black/70 text-[#FF8A47]">
                  CHROMA {clip.chromaKeyHex}
                </span>
              </div>
            </div>

            {/* Bottom scrubber / tilt slider */}
            <div className="mt-4">
              {driver === 'tilt' ? (
                <div className="flex items-center gap-3">
                  <span className="font-mono-tech text-[11px] text-[#6B707C] shrink-0">-45°</span>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    value={tiltValue}
                    onChange={(e) => setTiltValue(Number(e.target.value))}
                    className="w-full accent-[#FF6B1A] cursor-pointer"
                  />
                  <span className="font-mono-tech text-[11px] text-[#6B707C] shrink-0">+45°</span>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <span className="font-mono-tech text-[11px] text-[#6B707C] shrink-0">F01</span>
                  <input
                    type="range"
                    min={0}
                    max={clip.frames - 1}
                    value={rawFrame}
                    onChange={(e) => {
                      setDriver('mouse')
                      setRawFrame(Number(e.target.value))
                    }}
                    className="w-full accent-[#FF6B1A] cursor-pointer"
                  />
                  <span className="font-mono-tech text-[11px] text-[#6B707C] shrink-0">
                    F{clip.frames}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
