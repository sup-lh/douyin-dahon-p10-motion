import { useEffect, useState, useCallback } from 'react'
import type { InputMode } from '../types'

export interface MotionInputState {
  mode: InputMode
  setMode: (mode: InputMode) => void
  /** Normalized -1..1 horizontal pointer/tilt */
  nx: number
  /** Normalized -1..1 vertical pointer/tilt */
  ny: number
  /** Screen client X/Y for exact eye look-at vectors */
  clientX: number
  clientY: number
  /** Simulated or real gyroscope tilt in degrees (-45..45) */
  simTiltX: number
  simTiltY: number
  setSimTilt: (x: number, y: number) => void
  gyroSupported: boolean
  gyroActive: boolean
  requestGyroPermission: () => Promise<void>
}

export function useMotionInput(): MotionInputState {
  const [mode, setMode] = useState<InputMode>('pointer')
  const [pointer, setPointer] = useState({ nx: 0.12, ny: 0, clientX: 640, clientY: 360 })
  const [simTilt, setSimTiltState] = useState({ x: 0, y: 0 })
  const [gyroActive, setGyroActive] = useState(false)
  const [gyroSupported, setGyroSupported] = useState(false)

  useEffect(() => {
    setGyroSupported(typeof window !== 'undefined' && 'DeviceOrientationEvent' in window)
  }, [])

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const w = window.innerWidth || 1
      const h = window.innerHeight || 1
      const nx = Math.max(-1, Math.min(1, (e.clientX / w) * 2 - 1))
      const ny = Math.max(-1, Math.min(1, (e.clientY / h) * 2 - 1))
      setPointer({ nx, ny, clientX: e.clientX, clientY: e.clientY })
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [])

  useEffect(() => {
    if (mode !== 'gravity') return
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma == null && e.beta == null) return
      setGyroActive(true)
      const gamma = Math.max(-45, Math.min(45, e.gamma ?? 0))
      const beta = Math.max(-45, Math.min(45, (e.beta ?? 45) - 45))
      setSimTiltState({ x: gamma, y: beta })
    }
    window.addEventListener('deviceorientation', onOrientation, true)
    return () => window.removeEventListener('deviceorientation', onOrientation, true)
  }, [mode])

  const requestGyroPermission = useCallback(async () => {
    setMode('gravity')
    const devOri = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>
    }
    if (typeof devOri?.requestPermission === 'function') {
      try {
        const res = await devOri.requestPermission()
        if (res === 'granted') {
          setGyroActive(true)
        }
      } catch {
        // Fallback smoothly to desktop tilt simulator
      }
    }
  }, [])

  const setSimTilt = useCallback((x: number, y: number) => {
    setSimTiltState({
      x: Math.max(-45, Math.min(45, x)),
      y: Math.max(-45, Math.min(45, y)),
    })
  }, [])

  const activeNx = mode === 'gravity' ? simTilt.x / 45 : pointer.nx
  const activeNy = mode === 'gravity' ? simTilt.y / 45 : pointer.ny

  return {
    mode,
    setMode,
    nx: activeNx,
    ny: activeNy,
    clientX: pointer.clientX,
    clientY: pointer.clientY,
    simTiltX: simTilt.x,
    simTiltY: simTilt.y,
    setSimTilt,
    gyroSupported,
    gyroActive,
    requestGyroPermission,
  }
}
