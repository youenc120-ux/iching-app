---
name: 觀象
description: Phone-first divination and almanac app in a "mysterious cosmos" style, with cyan light on a navy-black starry sky.
colors:
  space: "#040a14"
  space-solid: "#0b1626"
  glass: "rgba(255, 255, 255, 0.04)"
  glass-2: "rgba(255, 255, 255, 0.06)"
  hairline: "rgba(160, 220, 240, 0.13)"
  ink: "#e6f2f7"
  muted: "#92b2bf"
  cyan: "#7ce8ff"
  cyan-gradient: "linear-gradient(135deg, #b4f3ff, #55cce8)"
  cyan-wash: "rgba(124, 232, 255, 0.14)"
  on-cyan: "#03202a"
  periwinkle: "#a9c2ff"
  coral: "#ff8a7a"
  light-bg: "#eef4f7"
  light-ink: "#0f2230"
  light-accent: "#0b7285"
typography:
  display-numeral:
    fontFamily: "Noto Serif TC, serif"
    fontSize: "4.4rem"
    fontWeight: 700
    lineHeight: 0.9
  headline:
    fontFamily: "Noto Serif TC, serif"
    fontSize: "1.55rem"
    fontWeight: 700
  classical:
    fontFamily: "LXGW WenKai TC, Kaiti TC, serif"
    fontSize: "1.16rem"
    lineHeight: 1.7
  body:
    fontFamily: "Noto Sans TC, PingFang TC, Microsoft JhengHei, sans-serif"
    fontSize: "16px"
    lineHeight: 1.8
rounded:
  control: "14px"
  card: "22px"
  pill: "999px"
components:
  button-primary:
    backgroundColor: "{colors.cyan-gradient}"
    textColor: "{colors.on-cyan}"
    rounded: "{rounded.control}"
    shadow: "0 0 18px rgba(124, 232, 255, 0.45)"
  card:
    backgroundColor: "{colors.glass}"
    rounded: "{rounded.card}"
    padding: "22px"
  tone-good:
    backgroundColor: "{colors.cyan-gradient}"
    textColor: "{colors.on-cyan}"
    rounded: "{rounded.pill}"
  tone-bad:
    backgroundColor: "{colors.cyan-wash}"
    textColor: "{colors.coral}"
    rounded: "{rounded.pill}"
---

# Design System: 觀象

The user picked 「2 神秘宇宙」 (December 2026) out of three mockups: 廟宇傳統, 神秘宇宙 and 極簡科技. It replaced the earlier 「星夜金」 look.

What the user disliked about the old look:
- the purple, dark and gold colours;
- too crowded and complicated;
- the long scrolling menu;
- not distinctive enough.

## Overview

**Creative North Star: "Cyan light in deep space"**

- **Ground:** a navy-black sky (#040a14) with soft teal and blue glows that stay fixed while the page scrolls. A few stars twinkle; the twinkle is turned off for reduced motion and in light mode.
- **Cards:** near-transparent glass with a pale cyan 1px border and 22px corners.
- **Cyan #7ce8ff** marks what matters: 吉 and 宜, the selected item, the primary button (which glows), the moving line, and the current page in the menu.
- **Coral #ff8a7a** marks bad things: 凶, 忌, a clash.
- **No purple, no gold.**
- **Images:** the ink paintings are inverted into pale line drawings on the dark ground. The filter is on `.cover img` and on the hexagram images, dark mode only.

**Light mode** (設定 → 主題 → 淺色) uses cool tones:
- background #eef4f7;
- ink #0f2230;
- accent deep teal #0b7285.

## Colors
- **Text:** #e6f2f7; secondary text #92b2bf.
- **Filled cyan elements:** gradient #b4f3ff → #55cce8, with dark text #03202a.
- **Page badges:** each method colours only its page-header badge, using `--hue`:

  | Page | Badge colour |
  |---|---|
  | 求籤 | coral |
  | 塔羅 | periwinkle |
  | 八字 | mint |
  | 紫微 | pale blue |
  | 星盤 | sky blue |
  | 生命靈數 | teal |
  | 姓名學 | apricot |
  | 合盤 | pink |
  | 太歲 | orange |
  | 年度 | apricot |
  | 奇門 | jade |

- **Five elements:** keep their own colours: 木 green, 火 red-orange, 土 ochre, 金 grey, 水 blue.
- **Physical props keep realistic colours:** the coins, the red 筊杯, the 籤筒 and the paper oracle slip.
- **Tarot card back:** the default is 「星軌」 (navy with a cyan lattice). Other backs are options in the tarot settings.

## Typography
- Headings and numerals: Noto Serif TC.
- Prose: Noto Sans TC.
- Quoted classical text: LXGW WenKai TC (楷書).

## Layout
- **Content column:** 760px.
- **Top bar:** the 觀象 wordmark with a small glowing ring on the left, and one 「✦ 全部功能」 pill on the right.
  - The pill opens a full-screen menu grouped as 問一件事 / 看自己的命 / 挑日子 / 其他. Each item has a round one-character icon, and the current page is highlighted.
  - The menu lives right after `</header>`. It can't live inside it, because the header's backdrop-filter would trap the fixed menu.
  - Esc, choosing a link, or pressing 關閉 closes the menu.
  - There is no bottom tab bar: the user rejected it.
- **Home:** kept simple, in this order:
  1. A 3D armillary sphere (js/cosmos3d.js, plain canvas, no libraries): about 700 star points, three orbit rings, and the eight trigrams circling on the ecliptic ring. Drag to rotate; the stars scatter as you scroll; cards rise in with depth. The date sits in the middle, with a greeting below. It is drawn still in 長輩模式 and under reduced motion, and it pauses when off screen.
  2. A pill-shaped 「想問什麼？」 box.
  3. The today card: 干支, round 宜/忌 badges with 4 items each, one line of facts, and a link to the almanac.
  4. Two 2×2 tile groups (問一件事, 看命・挑日子), with a hint that the rest are in 「全部功能」.
  5. 家人今日.
  6. 今日一卦／今日塔羅.
- **One step per screen:** `[data-flow]` containers (卜卦, 求籤, 奇門) show one `.flow-step` at a time, with a progress bar (js/flow.js).
- **Conclusion first:** in a result, only the first card and the 解讀 card stay open. Other cards fold behind their heading.
- **命盤 pages:** saved people appear as chips at the top. Once a chart is drawn, the form folds away.
- **Saved images (js/poster.js):** a navy gradient, a cyan glow at the top, scattered stars, and cyan headings.
- **App icon:** a glowing cyan ring around a pale 太極 on a starry navy background (icons/icon-*.png).

## Do's and Don'ts
- Do keep cyan for good, selected and primary states.
- Do use coral for bad states, never pure red.
- Don't bring back purple or gold, or long scrolling menus.
- Don't crowd the home page. New features go into the 「全部功能」 menu, not onto the home page.
- Don't use emoji as icons.
