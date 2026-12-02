import { useEffect, useRef, useState } from 'react'
import { Layers, ArrowDown } from 'lucide-react'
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
    desc: '首帧由 Seedream 5.5 生成纯绿幕 3D 潮玩整车：20 寸城市粗胎、橙色花鼓、10 速后拨与标志性中央折叠扣清晰还原。',
  },
  {
    id: 'seatpost',
    range: [0.28, 0.56] as const,
    step: '02',
    title: '座管快拆下沉',
    subtitle: '首尾帧 AI 推演真实机械顺序',
    desc: 'MiniMax H3 首尾帧模型自动理解折叠车结构，随页面向下滚动先将黑色座管顺滑压入橙色快拆夹，大幅收窄纵向高度。',
  },
  {
    id: 'hinge',
    range: [0.56, 0.8] as const,
    step: '03',
    title: '立管收折 · 主梁对折',
    subtitle: '48fps 光流补帧消除动作断层',
    desc: '高立管向下折合、钛银弧形主梁沿中置铰链平滑对折，经双向光流补帧后每个中间角度都清晰连贯，无卡顿跳跃。',
  },
  {
    id: 'folded',
    range: [0.8, 1.01] as const,
    step: '04',
    title: '紧凑折叠态',
    subtitle: '双轮平行并拢 · 苹果官网式收尾',
    desc: '尾帧以展开图为参考锁定外观一致性，最终精确收拢为双轮并排的紧凑手办形态。同理可继续串联下一段首尾帧做一镜到底。',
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
      className="scroll-mt-16 relative h-[260vh] bg-[#121418] text-white border-y border-white/10"
    >
      <div className="sticky top-0 h-screen flex flex-col justify-center px-4 sm:px-8 py-8 overflow-hidden">
        {/* Background subtle spotlight */}
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              'radial-gradient(circle at 38% 52%, rgba(255,107,26,0.16) 0%, rgba(18,20,24,0) 56%)',
          }}
        />

        <div className="relative max-w-6xl mx-auto w-full">
          {/* Header strip */}
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#FF8A47] mb-1.5">
                <Layers className="w-3.5 h-3.5" />
                SCROLL-DRIVEN KEYFRAME MORPH · APPLE STYLE
              </div>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">
                滚动页面，亲手折叠大行 P10
              </h2>
            </div>

            <div className="flex items-center gap-3 font-mono-tech text-xs text-white/65">
              <span className="px-3 py-1 rounded-full bg-white/8 border border-white/10">
                FOLD {Math.round(progress * 100)}%
              </span>
              <span className="px-3 py-1 rounded-full bg-white/8 border border-white/10">
                FRAME {String(frameIndex + 1).padStart(2, '0')} / {foldClip.frames}
              </span>
            </div>
          </div>

          {/* 2-Column Sticky Stage */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
            {/* Left: Large Scrubbed Bike Canvas */}
            <div className="lg:col-span-7 flex flex-col items-center">
              <div className="relative w-full max-w-[460px] aspect-square rounded-[2rem] bg-gradient-to-b from-white/[0.06] to-white/[0.02] border border-white/10 flex items-center justify-center shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
                <div className="pointer-events-none absolute bottom-10 w-[68%] h-12 rounded-[100%] bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.55)_0%,rgba(0,0,0,0)_74%)]" />
                <SpriteCanvas
                  clip={foldClip}
                  frameIndex={frameIndex}
                  ariaLabel="大行 P10 随页面滚动从展开态变形为折叠态"
                  className="relative z-10 w-[88%] h-[88%] object-contain drop-shadow-[0_24px_34px_rgba(0,0,0,0.55)]"
                />
                <div className="absolute top-4 left-4 font-mono-tech text-[10px] tracking-widest uppercase px-2.5 py-1 rounded-full bg-black/50 border border-white/10 text-white/75">
                  FIRST FRAME (UNFOLDED) → LAST FRAME (FOLDED)
                </div>
              </div>

              {/* Manual scrub bar for instant exploration */}
              <div className="mt-4 w-full max-w-[460px] flex items-center gap-3">
                <span className="font-mono-tech text-[11px] text-white/55 shrink-0">展开</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(progress * 100)}
                  onChange={(e) => jumpToProgress(Number(e.target.value) / 100)}
                  aria-label="手动拖动大行 P10 折叠进度"
                  className="w-full accent-[#FF6B1A] cursor-pointer"
                />
                <span className="font-mono-tech text-[11px] text-white/55 shrink-0">折叠</span>
              </div>
            </div>

            {/* Right: 4 Mechanical Story Beats */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              {FOLD_BEATS.map((beat, idx) => {
                const isActive = beat.id === activeBeat.id
                const midpoint = (beat.range[0] + Math.min(1, beat.range[1])) / 2
                return (
                  <button
                    key={beat.id}
                    type="button"
                    onClick={() => jumpToProgress(idx === 0 ? 0 : idx === 3 ? 1 : midpoint)}
                    className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white/10 border-[#FF6B1A]/70 shadow-[0_12px_30px_rgba(255,107,26,0.14)]'
                        : 'bg-white/[0.03] border-white/8 opacity-55 hover:opacity-90'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono-tech text-xs font-bold text-[#FF8A47]">
                        STEP {beat.step}
                      </span>
                      <span className="font-mono-tech text-[10px] text-white/50">
                        {Math.round(beat.range[0] * 100)}% – {Math.round(Math.min(1, beat.range[1]) * 100)}%
                      </span>
                    </div>
                    <div className="text-base font-bold text-white">{beat.title}</div>
                    <div className="text-xs text-[#FF8A47]/90 font-medium mt-0.5">
                      {beat.subtitle}
                    </div>
                    {isActive && (
                      <p className="mt-2 text-xs text-white/75 leading-relaxed">{beat.desc}</p>
                    )}
                  </button>
                )
              })}

              <div className="pt-1 flex items-center gap-2 text-[11px] text-white/45 font-mono-tech">
                <ArrowDown className="w-3.5 h-3.5 text-[#FF6B1A]" />
                继续向下滚动，进入 Oil Motion 雪碧图原理透视台
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
