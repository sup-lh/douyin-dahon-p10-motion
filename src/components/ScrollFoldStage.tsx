import { useEffect, useRef, useState } from 'react'
import type { ClipAssetMeta } from '../types'
import { SpriteCanvas } from './SpriteCanvas'

interface ScrollFoldStageProps {
  foldClip: ClipAssetMeta
}

const FOLD_BEATS = [
  {
    id: 'unfolded',
    range: [0, 0.28] as const,
    step: '01',
    title: '展开骑行态',
    subtitle: 'DAHON P10 经典海豚弧形主梁',
    desc: '首帧由 Seedream 5.5 生成纯绿幕整车：20 寸城市轮组、橙色花鼓、10 速后拨与中央折叠扣清晰还原。',
  },
  {
    id: 'seatpost',
    range: [0.28, 0.56] as const,
    step: '02',
    title: '座管快拆下沉',
    subtitle: '首尾帧 AI 自动推演机械顺序',
    desc: '随页面向下滚动，黑色座管先顺滑压入橙色座管夹，纵向高度自然收拢。',
  },
  {
    id: 'hinge',
    range: [0.56, 0.8] as const,
    step: '03',
    title: '立管收折 · 主梁对折',
    subtitle: '48fps 光流补帧消除断层',
    desc: '高位立管向下折合，钛银弧形主梁沿中置铰链平滑对折，每个中间角度都清晰连贯。',
  },
  {
    id: 'folded',
    range: [0.8, 1.01] as const,
    step: '04',
    title: '紧凑折叠态',
    subtitle: '双轮平行并拢 · 一提即走',
    desc: '尾帧参考首帧锁定外观一致，精确收拢为双轮并排形态，同理可继续串联首尾帧做一镜到底。',
  },
]

export function ScrollFoldStage({ foldClip }: ScrollFoldStageProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const targetProgressRef = useRef(0)
  const smoothProgressRef = useRef(0)
  const [progress, setProgress] = useState(0)
  const [manualOverride, setManualOverride] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      if (manualOverride) return
      const el = sectionRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight)
      const raw = -rect.top / scrollable
      targetProgressRef.current = Math.max(0, Math.min(1, raw))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [manualOverride])

  useEffect(() => {
    let rafId = 0
    const tick = () => {
      smoothProgressRef.current += (targetProgressRef.current - smoothProgressRef.current) * 0.16
      setProgress(smoothProgressRef.current)
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [])

  const frameIndex = Math.round(progress * (foldClip.frames - 1))
  const activeBeatIndex = Math.max(
    0,
    FOLD_BEATS.findIndex((b) => progress >= b.range[0] && progress < b.range[1]),
  )
  const activeBeat = FOLD_BEATS[activeBeatIndex] ?? FOLD_BEATS[FOLD_BEATS.length - 1]

  const jumpToProgress = (p: number) => {
    setManualOverride(true)
    targetProgressRef.current = p
    window.setTimeout(() => setManualOverride(false), 1800)
  }

  return (
    <section
      id="fold-stage"
      ref={sectionRef}
      className="scroll-mt-14 relative h-[260vh] bg-[#0F1012] text-white"
    >
      <div className="sticky top-0 h-screen flex flex-col justify-center px-6 sm:px-10 py-10 overflow-hidden">
        <div className="relative max-w-[1140px] mx-auto w-full">
          {/* Quiet Header */}
          <div className="flex flex-wrap items-baseline justify-between gap-4 pb-8 border-b border-white/10">
            <div className="flex items-baseline gap-4">
              <span className="font-mono-tech text-xs text-white/35">01</span>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">滚动折叠大行 P10</h2>
            </div>
            <div className="font-mono-tech text-xs text-white/45 flex items-center gap-4">
              <span>{Math.round(progress * 100)}%</span>
              <span>
                FRAME {String(frameIndex + 1).padStart(2, '0')} / {foldClip.frames}
              </span>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left: Borderless Floating Bike on Pure Dark Stage */}
            <div className="lg:col-span-7 flex flex-col items-center">
              <div className="relative w-full max-w-[460px] aspect-square flex items-center justify-center">
                <div
                  className="pointer-events-none absolute bottom-10 w-[64%] h-10 rounded-[100%]"
                  style={{
                    background:
                      'radial-gradient(ellipse at center, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0) 74%)',
                  }}
                />
                <SpriteCanvas
                  clip={foldClip}
                  frameIndex={frameIndex}
                  ariaLabel="大行 P10 随页面滚动从展开态变形为折叠态"
                  className="relative z-10 w-[92%] h-[92%] object-contain"
                />
              </div>

              <div className="mt-2 w-full max-w-[380px] flex items-center gap-3">
                <span className="font-mono-tech text-[11px] text-white/40">展开</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(progress * 100)}
                  onChange={(e) => jumpToProgress(Number(e.target.value) / 100)}
                  aria-label="手动拖动大行 P10 折叠进度"
                  className="w-full accent-white cursor-pointer"
                />
                <span className="font-mono-tech text-[11px] text-white/40">折叠</span>
              </div>
            </div>

            {/* Right: Crisp Swiss Hairline Step List */}
            <div className="lg:col-span-5 divide-y divide-white/10">
              {FOLD_BEATS.map((beat, idx) => {
                const isActive = beat.id === activeBeat.id
                const midpoint = (beat.range[0] + Math.min(1, beat.range[1])) / 2
                return (
                  <button
                    key={beat.id}
                    type="button"
                    onClick={() => jumpToProgress(idx === 0 ? 0 : idx === 3 ? 1 : midpoint)}
                    className={`w-full text-left py-4 transition-opacity cursor-pointer ${
                      isActive ? 'opacity-100' : 'opacity-35 hover:opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isActive ? 'bg-[#FF6B1A]' : 'bg-white/30'
                        }`}
                      />
                      <span className="font-mono-tech text-[11px] text-white/50">{beat.step}</span>
                      <span className="text-base font-semibold text-white">{beat.title}</span>
                    </div>
                    {isActive && (
                      <div className="pl-6 mt-2">
                        <div className="text-xs text-[#FF8A47] font-medium">{beat.subtitle}</div>
                        <p className="mt-1.5 text-xs text-white/65 leading-relaxed">{beat.desc}</p>
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
