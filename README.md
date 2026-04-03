# Typeset

A real-time text layout playground that measures and renders multiline text **without triggering a single DOM reflow**.

Built with [pretext](https://github.com/chenglou/pretext) by Cheng Lou.

## What it does

Normally, measuring text height in the browser requires touching the DOM — calling `getBoundingClientRect()` or reading `offsetHeight` — which triggers expensive layout reflows. Typeset skips this entirely.

**How it works:**
1. `prepare()` — measures character widths once using the canvas font engine
2. `layout()` — calculates exact line count and height using pure arithmetic on cached widths

The result is pixel-accurate text measurement in **microseconds**, with **0 DOM reflows**.

## Features

- Add, drag, and resize text blocks on a freeform canvas
- Control font family, size, line height, container width, and color per block
- Live per-block metrics: height (px), line count, prepare time, layout time
- Global stats: total lines, total prepare time, reflow count (always 0)

## Tech

- [Next.js 16](https://nextjs.org/) + React 19
- [pretext](https://github.com/chenglou/pretext) — zero-reflow text measurement
- TypeScript + Tailwind CSS

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).
