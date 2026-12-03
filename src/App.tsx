import { useEffect, useState } from 'react'
import { Github } from 'lucide-react'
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
    bytes: 69556,
    viewBoxWidth: 864,
    viewBoxHeight: 1152,
    leftEye: { cx: 515.0, cy: 116.0, rx: 9.2, ry: 9.8 },
    rightEye: { cx: 564.0, cy: 112.0, rx: 9.2, ry: 9.8 },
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
        if (data?.boy?.viewBoxWidth && data?.clips?.spin && data?.clips?.fold) {
          setManifest(data)
        }
      })
      .catch(() => {
        // Keep embedded fallback
      })
  }, [])

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#111111]">
      {/* Ultra-minimal floating top bar matching oiloil.org */}
      <header className="fixed top-0 left-0 right-0 z-50 h-14 bg-white/75 backdrop-blur-md">
        <div className="max-w-[1140px] mx-auto h-full px-6 sm:px-10 flex items-center justify-between text-[12px]">
          <a
            href="#hero"
            className="inline-flex items-center gap-2 font-mono-tech tracking-[0.12em] text-[#555555] hover:text-[#111111] transition-colors"
          >
            <span className="w-1.5 h-1.5 rounded-full border border-[#888888]" />
            <span>DAHON P10®</span>
          </a>

          <nav className="flex items-center gap-6 text-[#777777]">
            <a href="#fold-stage" className="hidden sm:inline hover:text-[#111111] transition-colors">
              滚动折叠
            </a>
            <a href="#inspector" className="hidden sm:inline hover:text-[#111111] transition-colors">
              透视台
            </a>
            <a href="#pipeline" className="hidden sm:inline hover:text-[#111111] transition-colors">
              流水线
            </a>
            <a
              href="https://github.com/sup-lh/douyin-dahon-p10-motion"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-[#555555] hover:text-[#111111] transition-colors"
            >
              <Github className="w-3.5 h-3.5" />
              <span>sup-lh/douyin-dahon-p10-motion</span>
            </a>
          </nav>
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

      <footer className="bg-white border-t border-[#111111]/8 py-8 px-6 sm:px-10">
        <div className="max-w-[1140px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono-tech text-[#9A9A9A]">
          <span>DAHON P10 × OIL MOTION</span>
          <span>Seedream 5.5 · MiniMax H3 Fast · Optical Flow · Canvas Sprite</span>
        </div>
      </footer>
    </div>
  )
}

export default App
