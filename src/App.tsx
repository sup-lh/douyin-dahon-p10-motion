import { useEffect, useState } from 'react'
import { Bike, Github } from 'lucide-react'
import type { OilMotionManifest } from './types'
import { useMotionInput } from './hooks/useMotionInput'
import { HeroStage } from './components/HeroStage'
import { ScrollFoldStage } from './components/ScrollFoldStage'
import { OilMotionInspector } from './components/OilMotionInspector'
import { PipelineSection } from './components/PipelineSection'

const FALLBACK_MANIFEST: OilMotionManifest = {
  pipeline: 'oil-motion-dahon-p10',
  boy: {
    url: '/assets/boy-portrait.webp',
    bytes: 74036,
    viewBox: 1024,
    leftEye: { cx: 572.5, cy: 382.0, rx: 37.5, ry: 34.0 },
    rightEye: { cx: 735.5, cy: 373.5, rx: 33.5, ry: 36.5 },
  },
  clips: {
    spin: {
      id: 'spin',
      spriteUrl: '/assets/dahon-spin-sprite.webp',
      greenUrl: '/assets/dahon-spin-green.webp',
      cols: 8,
      rows: 8,
      frames: 64,
      frameWidth: 360,
      frameHeight: 360,
      greenFrameWidth: 180,
      greenFrameHeight: 180,
      spriteBytes: 710344,
      greenBytes: 179472,
      sourceFps: 24,
      interpolatedFps: 48,
      sourceResolution: '768x768',
      chromaKeyHex: '#4fc545',
      trimWindowSec: [0, 5.17],
    },
    fold: {
      id: 'fold',
      spriteUrl: '/assets/dahon-fold-sprite.webp',
      greenUrl: '/assets/dahon-fold-green.webp',
      cols: 8,
      rows: 8,
      frames: 64,
      frameWidth: 360,
      frameHeight: 360,
      greenFrameWidth: 180,
      greenFrameHeight: 180,
      spriteBytes: 950376,
      greenBytes: 223900,
      sourceFps: 24,
      interpolatedFps: 48,
      sourceResolution: '768x768',
      chromaKeyHex: '#52c446',
      trimWindowSec: [0, 4.35],
    },
  },
}

export function App() {
  const [manifest, setManifest] = useState<OilMotionManifest>(FALLBACK_MANIFEST)
  const motion = useMotionInput()

  useEffect(() => {
    fetch('/assets/manifest.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: OilMotionManifest | null) => {
        if (data?.boy && data?.clips?.spin && data?.clips?.fold) {
          setManifest(data)
        }
      })
      .catch(() => {
        // Keep embedded fallback manifest
      })
  }, [])

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Sticky Minimal Header */}
      <header className="sticky top-0 z-50 h-16 bg-[#F6F4EF]/85 backdrop-blur-md border-b border-[#151619]/8">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-8 flex items-center justify-between gap-4">
          <a href="#hero" className="flex items-center gap-2.5 font-bold text-sm tracking-tight">
            <span className="w-8 h-8 rounded-xl bg-[#151619] text-white flex items-center justify-center">
              <Bike className="w-4 h-4 text-[#FF6B1A]" />
            </span>
            <span>DAHON P10</span>
            <span className="hidden sm:inline font-mono-tech text-[11px] font-medium text-[#6B707C]">
              × OIL MOTION LAB
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-[#585D69]">
            <a href="#hero" className="hover:text-[#151619] transition-colors">
              交互首屏
            </a>
            <a href="#fold-stage" className="hover:text-[#151619] transition-colors">
              滚动折叠
            </a>
            <a href="#inspector" className="hover:text-[#151619] transition-colors">
              雪碧图透视台
            </a>
            <a href="#pipeline" className="hover:text-[#151619] transition-colors">
              实现流水线
            </a>
          </nav>

          <div className="flex items-center gap-2 font-mono-tech text-[11px] text-[#6B707C]">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#151619]/10">
              <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
              X:{motion.nx.toFixed(2)} Y:{motion.ny.toFixed(2)}
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <HeroStage
          manifest={manifest}
          mode={motion.mode}
          nx={motion.nx}
          ny={motion.ny}
          clientX={motion.clientX}
          clientY={motion.clientY}
          simTiltX={motion.simTiltX}
          simTiltY={motion.simTiltY}
          setSimTilt={motion.setSimTilt}
          onSelectMode={motion.setMode}
          onRequestGyro={motion.requestGyroPermission}
        />

        <ScrollFoldStage foldClip={manifest.clips.fold} />

        <OilMotionInspector manifest={manifest} />

        <PipelineSection manifest={manifest} />
      </main>

      <footer className="bg-[#121418] text-white/60 py-8 px-4 sm:px-8 border-t border-white/10">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Github className="w-4 h-4 text-white/75" />
            <span>
              douyin-dahon-p10-motion · 基于 Oil Motion 思路与 Renoise AI 首尾帧生成构建
            </span>
          </div>
          <span className="font-mono-tech text-[11px] text-white/45">
            Seedream 5.5 + MiniMax H3 Fast + ffmpeg Optical Flow + Canvas Sprite Sheet
          </span>
        </div>
      </footer>
    </div>
  )
}

export default App
