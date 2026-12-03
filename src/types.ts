export interface EyeSocket {
  cx: number
  cy: number
  rx: number
  ry: number
}

export interface BoyAssetMeta {
  url: string
  bytes: number
  viewBoxWidth: number
  viewBoxHeight: number
  leftEye: EyeSocket
  rightEye: EyeSocket
}

export interface ClipAssetMeta {
  id: 'spin' | 'fold'
  spriteUrl: string
  greenUrl: string
  cols: number
  rows: number
  frames: number
  frameWidth: number
  frameHeight: number
  greenFrameWidth: number
  greenFrameHeight: number
  spriteBytes: number
  greenBytes: number
  sourceFps: number
  interpolatedFps: number
  sourceResolution: string
  chromaKeyHex: string
  trimWindowSec: [number, number]
}

export interface OilMotionManifest {
  pipeline: string
  boy: BoyAssetMeta
  clips: {
    spin: ClipAssetMeta
    fold: ClipAssetMeta
  }
}

export type InputMode = 'pointer' | 'gravity'
