---
name: 觀象
description: 電影感東方：會動的雲海與山、大字、留白，沒有方框。
colors:
  ground: "#0d1314"
  ink: "#edf1ee"
  muted: "#a3b0ad"
  accent: "#bfeed6"
  bad: "#f0937a"
  caution: "#e9b872"
  light-ground: "#eceeeb"
  light-ink: "#142021"
  light-accent: "#1c6249"
typography:
  display: "Noto Serif TC 900"
  heading: "Noto Serif TC 600"
  body: "Noto Sans TC 400"
rounded: "0"
---

# Design System: 觀象

## Overview
Cinematic East Asia. Photoreal mountains and a sea of clouds move behind large serif type; everything below melts into an ink-dark ground.
The user's words: 「電影感東方」, 「方框不要 不夠優雅」, 「更多更流暢的動畫」.

## No boxes (hard rule)
- No frames, filled panels, cards, pills or rounded corners around content. Separate with space first, then a single horizontal hairline.
- **Inputs:** one bottom line. **Buttons:** serif text; a 1px line draws in from the left on hover and when selected (`--u`). **Primary:** larger, pale jade, line always visible.
- **Status (吉／凶):** coloured text only. **奇門 board:** nine groups of text spaced apart, no grid lines.
- **Details:** full-screen, not a floating box.
- Exceptions are real objects: tarot cards, coins, 筊杯, 籤, QR codes, photos.

## Colors
Pale jade #bfeed6 marks 吉, 宜, selected and primary. Vermilion-orange #f0937a marks 凶 and 忌. Amber marks caution. Five elements keep their own colours. No purple, no gold.
Light mode: mist #eceeeb ground, ink text, deep jade #1c6249; inner pages always use a daytime scene.

## Scenes (js/cinema.js)
- Four photos in images/cinema: dawn 3–9, noon 9–17, dusk 17–21, night. `html[data-scene]` sets the text colour over the photo (`--t`, `--halo`).
- Home uses the current hour. Each inner page has a fixed time and framing in `PAGES`, or follows the hour.
- WebGL moves the clouds inside the photo; scene changes bleed like ink. Without WebGL the photo shows as a still.

## Motion
- Springs for anything a finger controls; `--ease` for entrances; `--spring` for presses.
- Home: turn the bronze dial, tap a direction, walk through the gate. A bad direction's gate stays shut.
- Page change: the scene shrinks from full screen to the page header (view transitions).
- Reduced motion and 長輩模式 (`data-elder`) turn all of it off and leave a complete still page.

## Sound (js/sound.js)
Synthesised on the device, no audio files. One switch for the whole site: top bar and 設定 (`guanxiang-sound`).

## Typography and layout
Page title clamp(2.6rem, 12.5vw, 4.6rem) weight 900; section 1.7–2rem; body 1rem / 1.8. Column 760px, 22px side padding.
One step per screen (js/flow.js), conclusion first, secondary results folded behind their headings.
