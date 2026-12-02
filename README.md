# DAHON P10 × Oil Motion — AI 首尾帧网页交互动画

> 基于抖音视频《[如何用 AI 视频做有趣的交互动画？](https://v.douyin.com/KfTawjv7ZyY/)》（Oil Motion Skill 思路）完整落地：以 **3D 潮玩手办风骑行男孩 + 大行 P10 折叠自行车** 为主题，零 3D 建模，通过 **AI 生图 → AI 首尾帧绿幕视频 → 光流补帧 → RGB 绿差抠图去溢色 → 雪碧图压缩** 全链路，打造跟随鼠标、苹果官网式滚动折叠、以及重力感应的丝滑网页交互体验。

## 核心功能与音频要点对照

| 模块 | 对应抖音音频要点 | 实现说明 |
| --- | --- | --- |
| **男孩眼球实时追踪** | 静态人物留白眼眶 + 前端绘制跟随鼠标的眼珠 + 手搭在标题上 | `Seedream 5.5` 生成原生透明底 3D 潮玩骑行男生（纯白留空眼眶），前端 `<svg viewBox="0 0 1024 1024">` 精准裁剪双瞳孔，支持鼠标/触控/重力感应追随、自然眨眼与「查看留白原图」开关 |
| **大行 P10 360° 伪 3D 旋转** | AI 绿幕视频切帧 + 抠图 + 光流补帧 + 雪碧图，流畅度媲美 3D 建模 | `MiniMax H3 Fast (768p)` 生成 360° 绿幕旋转视频，经 `minterpolate` 48fps 光流补帧与绿差抠图打包为单张 `8×8 = 64` 帧透明 WebP 雪碧图，随鼠标/拖拽/重力丝滑转动 |
| **苹果官网风滚动折叠** | 首帧（展开）+ 尾帧（折叠/爆炸图）生视频，页面滚动逐帧驱动 | 同款 3D 潮玩大行 P10 展开态 → 折叠态首尾帧动画，Sticky 280vh 滚动舞台 1:1 绑定折叠进度，同步浮现 4 阶段机械结构解说 |
| **Oil Motion 雪碧图透视台** | 左半屏完整雪碧图高亮当前帧 + 右半屏实时结果 + 原始绿幕对比 | 交互式左右对照工作台：支持直接悬停/点击雪碧图任意格子选帧、一键切换「64 帧光流补帧 vs 7 帧卡顿对比」「透明抠图 vs 原始绿幕」「鼠标 / 自动 / 重力倾斜模拟」 |
| **本地自动化处理流水线** | 切帧、绿幕抠图、光流补帧、压缩打雪碧图脚本化 | 内置 [`scripts/oil_motion_pipeline.py`](./scripts/oil_motion_pipeline.py)，一键复现全部视频处理与 `manifest.json` 导出 |

## 本地运行

```bash
npm install
npm run dev
```

生产构建：

```bash
npm run build
npm run preview
```

## 复现素材处理流水线

如果你有自己的绿幕首尾帧 AI 视频，可直接运行内置脚本生成透明 WebP 雪碧图与清单：

```bash
python3 scripts/oil_motion_pipeline.py \
  --boy /path/to/boy-transparent.png \
  --spin /path/to/spin-greenscreen.mp4 \
  --fold /path/to/fold-greenscreen.mp4 \
  --out public/assets
```

依赖：`python3`、`numpy`、`ffmpeg`、`ffprobe`、`cwebp`。

## 文档

- 完整音频要点拆解与工程映射：[docs/audio-analysis.md](./docs/audio-analysis.md)
