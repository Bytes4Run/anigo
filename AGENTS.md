# ANIGO — Agent Guide

## Stack

- **Framework**: Astro 6 + React 19 (via `@astrojs/react`)
- **Video**: Hyperframes (HTML-native compositions) + GSAP + Three.js
- **Styling**: Tailwind CSS 4 (via `@tailwindcss/vite`)
- **Runtime**: Bun (lockfile: `bun.lock`)
- **Package**: `@bytes4run/anigo`

## Commands

```sh
bunx astro dev             # dev server
bunx astro build           # static/build
bunx astro preview         # preview build
bunx hyperframes render    # render HTML composition to MP4
```

## Key changes in generator refactor

- `src/parser/assign.ts` — speaker position assignment extracted from parse.ts
- Regular dialog speakers distributed round-robin through 7 positions (excludes narrator top-center, note bottom-center)
- Default slide per-position: left→x:-100%, right→x:100%, top→y:-100%, bottom→y:100%, center:no slide
- Typewriter and slide skipped for narrator/note (just fade in)
- `{fast}` command doubles typewriter speed (speedMul=2)
- Dialog boxes: no background fill, width:fit-content, max-width:420px
- `{pause}` / `{pause N}` are inline typewriter pauses — text splits into chunks, each chunk revealed sequentially via `clipPath: inset(0 X% 0 0)` with pause delay between chunks
- `extractInlinePauses()` in `parse.ts` splits dialog text at `{pause}` boundaries, stores chunks + pause durations in `DialogLine.chunks` and `DialogLine.inlinePauseMs`
- `{stop}` remains line-level gap (adds `pauseSec`), `{pause}` is filtered from `computePauseSec` input
- Per-chunk typing computed via `computeChunkTypingSecs()` in `timing.ts`
- Right-inset percentage calculated as `((totalLen - cumulativeChars) / totalLen * 100).toFixed(1)` per chunk
- **Schema-driven generation** — `CompositionSchema` in `src/composition/schema.ts` is the single source of truth for all visual/timing/animation properties
- Script metadata overrides via `ANIGO: key=value key=value` lines at top of script (dot-path access, e.g. `dialogBox.maxWidth=600`)
- `generateComposition(script, w, h, schema?)` accepts optional schema; defaults derived from `parseScriptMeta(script.meta)`
- CSS, GSAP animations, Three.js config, and inline styles all read from schema instead of hard-coded constants
- Background color per speaker via `defaultBackgroundPalette` in `assign.ts`, line-level override via `DialogLine.background`
- `{slow}` command halves typewriter speed (speedMul=0.5), `{fast}` doubles it (speedMul=2)
- `{suddenstop}` command adds 800ms line-level gap (between pause and stop)
- `{yell}` uppercases all text in the dialog
- `{yeld-pause}` uppercases text and adds 500ms pause between each word
- Trailing `{pause}` / `{pause N}` at end of line now correctly adds time to dialog duration
- `computeLineDurationSec()` accepts `speedMul` so `{fast}`/`{slow}` affect clip duration
- **pct bug fix**: last chunk's clipPath pct forced to `"0.0"` in `generate.ts:183` so text fully reveals; whitespace normalized in `parseColors` via `normalizeWhitespace()` to prevent double spaces from stripped tokens inflating `totalLen`<!-- notionvc: bfee8150-0e8a-49d4-8175-7b5e18290dbe -->

## Architecture (very early)

- `src/index.astro` — entrypoint (currently empty)
- `src/styles/global.css` — global styles (currently empty)
- `src/parser/` — script parser (pure TS, parser-agnostic)
- `src/composition/` — Hyperframes HTML composition generator
- `src/pages/api/render.ts` — render endpoint (generates HTML + invokes hyperframes CLI)
- `requirements.md` — source of truth for product spec; keep in sync

## Project purpose

Web app for writing manga-style dialog scripts and exporting as Hyperframes video. Script syntax: `[Speaker]: text{command}<effect>(#color)`. See `requirements.md` for full spec.

## Installed skills (`.agents/skills/`)

Loaded via `skills-lock.json`. Covers: Astro, Bun, Hyperframes, GSAP, Three.js, Tailwind, React/Composition, a11y, SEO, frontend-design. Do not modify lockfile manually.

## Structure

- Single-page app (no pages/ dir yet)
- No tests, no lint, no typecheck config yet
- No `.env` files, no Docker, no CI
