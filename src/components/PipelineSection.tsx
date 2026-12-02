import { Image, Video, Scissors, Gauge, Package } from 'lucide-react'
import type { OilMotionManifest } from '../types'

interface PipelineSectionProps {
  manifest: OilMotionManifest
}

export function PipelineSection({ manifest }: PipelineSectionProps) {
  const spin = manifest.clips.spin
  const fold = manifest.clips.fold

  const steps = [
    {
      num: '01',
      icon: Image,
      title: 'AI 生图（透明底 + 绿幕首尾帧）',
      tag: 'Seedream 5.5 · 1K',
      detail:
        '男孩生成纯白留空眼眶的原生透明底 PNG；大行 P10 生成纯绿幕展开图，并以展开图为参考生成同外观折叠尾帧。',
    },
    {
      num: '02',
      icon: Video,
      title: 'AI 首尾帧绿幕视频',
      tag: `MiniMax H3 Fast · ${spin.sourceResolution}`,
      detail:
        '完全复刻视频作者同款模型思路：生成 360° 水平旋转与展开→折叠两段 5 秒绿幕视频，保持极高视觉一致性。',
    },
    {
      num: '03',
      icon: Gauge,
      title: '光流补帧（MCI 双向运动估计）',
      tag: `${spin.sourceFps}fps → ${spin.interpolatedFps}fps`,
      detail:
        '使用 ffmpeg minterpolate 光流法在原始帧之间平滑插值，再按等距 linspace 采样精准 64 帧，彻底告别 7 帧卡顿。',
    },
    {
      num: '04',
      icon: Scissors,
      title: 'RGB 绿差抠图 + 去绿边',
      tag: `${spin.chromaKeyHex} / ${fold.chromaKeyHex}`,
      detail:
        '基于 G - max(R, B) 绿差算法保留钛银金属、黑色车胎与橙色花鼓 100% 不透明，连车轮细辐条缝隙都无绿边残留。',
    },
    {
      num: '05',
      icon: Package,
      title: '雪碧图打包与 WebP 压缩',
      tag: `${(spin.spriteBytes / 1024).toFixed(0)} KB / ${(fold.spriteBytes / 1024).toFixed(0)} KB`,
      detail:
        '64 帧打包为单张 8×8 透明 WebP 大图，前端 <canvas> 零闪烁按帧裁剪渲染，支持鼠标、滚动与重力感应三大交互。',
    },
  ]

  return (
    <section id="pipeline" className="scroll-mt-16 py-20 px-4 sm:px-8 bg-white border-t border-[#151619]/10">
      <div className="max-w-6xl mx-auto">
        <div className="mb-10 max-w-2xl">
          <div className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#FF6B1A] font-semibold mb-2">
            END-TO-END WORKFLOW · OIL MOTION ARCHITECTURE
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight text-[#151619]">
            从抖音视频思路到完整落地流水线
          </h2>
          <p className="mt-2 text-sm text-[#585D69] leading-relaxed">
            项目中包含完整的本地自动化处理脚本{' '}
            <code className="font-mono-tech text-xs px-1.5 py-0.5 rounded bg-[#F6F4EF] text-[#151619]">
              scripts/oil_motion_pipeline.py
            </code>
            ，可对任意绿幕 AI 视频一键完成补帧、抠图、去绿边与雪碧图导出。
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {steps.map((s) => {
            const Icon = s.icon
            return (
              <div
                key={s.num}
                className="rounded-2xl bg-[#F6F4EF]/85 border border-[#151619]/8 p-5 flex flex-col justify-between hover:border-[#FF6B1A]/40 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="w-9 h-9 rounded-xl bg-white border border-[#151619]/10 flex items-center justify-center text-[#FF6B1A]">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="font-mono-tech text-xs font-bold text-[#6B707C]">
                      {s.num}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[#151619] leading-snug">{s.title}</h3>
                  <p className="mt-2 text-xs text-[#585D69] leading-relaxed">{s.detail}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#151619]/8 font-mono-tech text-[10px] text-[#151619]/75 font-semibold">
                  {s.tag}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
