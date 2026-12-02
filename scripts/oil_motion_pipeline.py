#!/usr/bin/env python3
"""
Oil Motion Pipeline — AI Green-Screen Video -> Optical-Flow Interpolated Alpha Sprite Sheet

Implements the complete workflow described in the Douyin "Oil Motion Skill" video:
1. Optical-flow motion interpolation (ffmpeg minterpolate MCI bidirectional vectors)
   for ultra-smooth pseudo-3D scrubbing.
2. Precision Green-Excess RGB Chroma Keying + Spill Suppression (vectorized NumPy):
   preserves metallic silver, charcoal black, white decals, and orange hubs at 100%
   opacity while cleanly keying out green screen & spoke gaps with soft anti-aliased edges.
3. Exact uniform linspace sampling into an 8x8 (64-frame) Sprite Sheet compressed
   to alpha WebP via cwebp, plus a compact raw green-screen comparison sheet and manifest.json.
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Dict, Any

import numpy as np


def run(cmd: list[str]) -> None:
    subprocess.run(cmd, check=True)


def probe_video(path: Path) -> Dict[str, Any]:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-select_streams",
            "v:0",
            "-show_entries",
            "stream=width,height,r_frame_rate,nb_frames,duration",
            "-of",
            "json",
            str(path),
        ],
        text=True,
    )
    stream = json.loads(out)["streams"][0]
    num, den = stream["r_frame_rate"].split("/")
    fps = float(num) / float(den)
    return {
        "width": int(stream["width"]),
        "height": int(stream["height"]),
        "fps": round(fps, 3),
        "duration": float(stream["duration"]),
        "nb_frames": int(stream.get("nb_frames", round(fps * float(stream["duration"])))),
    }


def green_excess_key_and_despill(
    rgb_frames: np.ndarray,
    low_thresh: float = 22.0,
    high_thresh: float = 64.0,
) -> np.ndarray:
    """
    Convert (N, H, W, 3) uint8 RGB green-screen frames to (N, H, W, 4) uint8 RGBA.
    Uses green excess: g_excess = G - max(R, B).
    - Neutral metallic silver/gray/black/white have g_excess ~ 0 -> alpha = 255
    - Orange/red accents have g_excess < 0 -> alpha = 255
    - Chroma green background (#4fc145) has g_excess ~ 115 -> alpha = 0
    - Anti-aliased edges get smooth alpha ramp + green spill clamping.
    """
    f = rgb_frames.astype(np.float32)
    r = f[..., 0]
    g = f[..., 1]
    b = f[..., 2]
    max_rb = np.maximum(r, b)
    g_excess = g - max_rb

    # Smooth alpha transition between low_thresh (opaque) and high_thresh (transparent)
    alpha = np.clip((high_thresh - g_excess) / (high_thresh - low_thresh), 0.0, 1.0)

    # Also suppress faint dark-green shadow fringes where G is still clearly dominant
    # while keeping genuine black/charcoal tires untouched
    ratio_green = (g + 1.0) / (max_rb + 1.0)
    fringe = (g_excess > 12.0) & (ratio_green > 1.25)
    alpha = np.where(fringe & (alpha < 0.99), alpha * 0.85, alpha)

    # Despill: clamp green channel on pixels with positive green excess
    # so metallic edges & spokes have zero neon-green tint
    spill_mask = g_excess > 6.0
    despilled_g = np.where(spill_mask, np.minimum(g, max_rb + 4.0), g)

    # Premultiply-clean RGB where alpha is zero (avoids green bleed in WebP compression)
    zero_mask = alpha <= 0.01
    out_r = np.where(zero_mask, 0.0, r)
    out_g = np.where(zero_mask, 0.0, despilled_g)
    out_b = np.where(zero_mask, 0.0, b)
    out_a = np.where(zero_mask, 0.0, alpha * 255.0)

    rgba = np.stack([out_r, out_g, out_b, out_a], axis=-1)
    return np.clip(np.rint(rgba), 0, 255).astype(np.uint8)


def write_raw_to_webp(
    arr: np.ndarray,
    pix_fmt: str,
    dst_webp: Path,
    quality: int = 86,
    alpha_q: int = 96,
) -> None:
    h, w = arr.shape[:2]
    cwebp = shutil.which("cwebp")
    if not cwebp:
        raise RuntimeError("cwebp not found in PATH")

    with tempfile.TemporaryDirectory(prefix="oil_motion_enc_") as tmp:
        tmp_png = Path(tmp) / "sheet.png"
        proc = subprocess.Popen(
            [
                "ffmpeg",
                "-v",
                "error",
                "-y",
                "-f",
                "rawvideo",
                "-pix_fmt",
                pix_fmt,
                "-s",
                f"{w}x{h}",
                "-i",
                "-",
                "-frames:v",
                "1",
                str(tmp_png),
            ],
            stdin=subprocess.PIPE,
        )
        assert proc.stdin is not None
        proc.stdin.write(arr.tobytes())
        proc.stdin.close()
        if proc.wait() != 0:
            raise RuntimeError("ffmpeg png encode failed")

        run(
            [
                cwebp,
                "-quiet",
                "-q",
                str(quality),
                "-alpha_q",
                str(alpha_q),
                "-m",
                "4",
                str(tmp_png),
                "-o",
                str(dst_webp),
            ]
        )


def tile_frames(frames: np.ndarray, cols: int, rows: int) -> np.ndarray:
    n, h, w, c = frames.shape
    assert n == cols * rows, f"expected {cols * rows} frames, got {n}"
    grid = frames.reshape((rows, cols, h, w, c)).transpose((0, 2, 1, 3, 4))
    return grid.reshape((rows * h, cols * w, c))


def process_clip(
    name: str,
    input_video: Path,
    out_dir: Path,
    cols: int = 8,
    rows: int = 8,
    frame_size: int = 360,
    green_frame_size: int = 180,
    start_sec: float = 0.0,
    end_sec: float | None = None,
    interpolate_fps: int = 48,
) -> Dict[str, Any]:
    meta = probe_video(input_video)
    total_frames = cols * rows
    effective_end = min(end_sec, meta["duration"]) if end_sec is not None else meta["duration"]
    effective_dur = max(0.5, effective_end - start_sec)

    print(
        f"[{name}] source={meta['width']}x{meta['height']} {meta['fps']}fps "
        f"{meta['duration']:.2f}s | window={start_sec:.2f}..{effective_end:.2f}s "
        f"| optical_flow={interpolate_fps}fps -> exact {total_frames} frames ({cols}x{rows} @ {frame_size}px)"
    )

    trim_args: list[str] = []
    if start_sec > 0:
        trim_args += ["-ss", f"{start_sec:.3f}"]
    if end_sec is not None:
        trim_args += ["-t", f"{effective_dur:.3f}"]

    # Step 1: Optical-flow interpolation + scale to frame_size, stream raw RGB24 into NumPy
    raw_rgb = subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            *trim_args,
            "-i",
            str(input_video),
            "-vf",
            (
                f"minterpolate=fps={interpolate_fps}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,"
                f"scale={frame_size}:{frame_size}:flags=lanczos"
            ),
            "-f",
            "rawvideo",
            "-pix_fmt",
            "rgb24",
            "-",
        ]
    )
    all_frames = np.frombuffer(raw_rgb, dtype=np.uint8).reshape((-1, frame_size, frame_size, 3))
    print(f"  interpolated total frames: {len(all_frames)}")

    # Sample background hex from corners for telemetry
    corners = np.concatenate(
        [
            all_frames[::12, :16, :16].reshape(-1, 3),
            all_frames[::12, :16, -16:].reshape(-1, 3),
            all_frames[::12, -16:, :16].reshape(-1, 3),
            all_frames[::12, -16:, -16:].reshape(-1, 3),
        ],
        axis=0,
    )
    med = np.median(corners, axis=0).astype(int)
    bg_hex = f"#{med[0]:02x}{med[1]:02x}{med[2]:02x}"

    # Step 2: Uniform linspace selection of exact 64 frames (guarantees 0..N-1 full span)
    indices = np.linspace(0, len(all_frames) - 1, total_frames).round().astype(int)
    selected_rgb = all_frames[indices]

    # Step 3: Green-excess chroma key + spill suppression
    selected_rgba = green_excess_key_and_despill(selected_rgb)
    alpha_sheet = tile_frames(selected_rgba, cols, rows)

    # Step 4: Compact raw green-screen reference sprite sheet (2x downscale via slicing/mean)
    scale_factor = frame_size // green_frame_size
    if scale_factor >= 2 and frame_size % green_frame_size == 0:
        small_rgb = (
            selected_rgb.reshape(
                (total_frames, green_frame_size, scale_factor, green_frame_size, scale_factor, 3)
            )
            .mean(axis=(2, 4))
            .astype(np.uint8)
        )
    else:
        small_rgb = selected_rgb
    green_sheet = tile_frames(small_rgb, cols, rows)

    alpha_webp = out_dir / f"dahon-{name}-sprite.webp"
    green_webp = out_dir / f"dahon-{name}-green.webp"
    write_raw_to_webp(alpha_sheet, "rgba", alpha_webp, quality=86, alpha_q=96)
    write_raw_to_webp(green_sheet, "rgb24", green_webp, quality=78, alpha_q=85)

    return {
        "id": name,
        "spriteUrl": f"/assets/dahon-{name}-sprite.webp",
        "greenUrl": f"/assets/dahon-{name}-green.webp",
        "cols": cols,
        "rows": rows,
        "frames": total_frames,
        "frameWidth": frame_size,
        "frameHeight": frame_size,
        "greenFrameWidth": green_frame_size,
        "greenFrameHeight": green_frame_size,
        "spriteBytes": alpha_webp.stat().st_size,
        "greenBytes": green_webp.stat().st_size,
        "sourceFps": meta["fps"],
        "interpolatedFps": interpolate_fps,
        "sourceResolution": f"{meta['width']}x{meta['height']}",
        "chromaKeyHex": bg_hex,
        "trimWindowSec": [round(start_sec, 2), round(effective_end, 2)],
    }


def process_portrait(src_png: Path, out_dir: Path, size: int = 800) -> Dict[str, Any]:
    with tempfile.TemporaryDirectory(prefix="oil_motion_boy_") as tmp:
        resized = Path(tmp) / "boy.png"
        run(
            [
                "ffmpeg",
                "-v",
                "error",
                "-y",
                "-i",
                str(src_png),
                "-vf",
                f"scale={size}:{size}:flags=lanczos",
                str(resized),
            ]
        )
        out_webp = out_dir / "boy-portrait.webp"
        cwebp = shutil.which("cwebp")
        assert cwebp is not None
        run([cwebp, "-quiet", "-q", "90", "-alpha_q", "98", "-m", "4", str(resized), "-o", str(out_webp)])

    return {
        "url": "/assets/boy-portrait.webp",
        "bytes": out_webp.stat().st_size,
        "viewBox": 1024,
        "leftEye": {"cx": 572.5, "cy": 382.0, "rx": 37.5, "ry": 34.0},
        "rightEye": {"cx": 735.5, "cy": 373.5, "rx": 33.5, "ry": 36.5},
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Oil Motion Sprite Sheet Pipeline")
    parser.add_argument("--boy", required=True, type=Path, help="Transparent boy portrait PNG")
    parser.add_argument("--spin", required=True, type=Path, help="360 spin green-screen MP4")
    parser.add_argument("--fold", required=True, type=Path, help="Unfold->fold green-screen MP4")
    parser.add_argument("--out", required=True, type=Path, help="Output assets directory")
    args = parser.parse_args()

    args.out.mkdir(parents=True, exist_ok=True)

    boy_meta = process_portrait(args.boy, args.out)
    spin_meta = process_clip("spin", args.spin, args.out, start_sec=0.0, end_sec=None)
    fold_meta = process_clip("fold", args.fold, args.out, start_sec=0.0, end_sec=4.35)

    manifest = {
        "pipeline": "oil-motion-dahon-p10",
        "boy": boy_meta,
        "clips": {
            "spin": spin_meta,
            "fold": fold_meta,
        },
    }
    manifest_path = args.out / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"\nWrote {manifest_path}")
    print(json.dumps(manifest, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
