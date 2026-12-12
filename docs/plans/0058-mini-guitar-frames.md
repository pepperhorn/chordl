# Plan 0058 — Mini guitar frames

- **Spec:** ../specs/0058-mini-guitar-frames.md
- **Base:** main @ c2d24a5
- **Verification (whole item):** `pnpm build && pnpm lint && pnpm test:run && pnpm --filter @pepperhorn/chordl-react build:site`

## Approach
One task; board depends on react's dist, so splitting buys no parallelism.
- `GuitarChord.tsx` / `GuitarChordImpl.tsx`: add `size` and `showTuning`; a `MINI_SETTINGS` preset merged **before** caller `settings` (caller still wins). svguitar knobs to use: `fretLabelPosition: right`, smaller `fretLabelFontSize`, `fingerTextColor`/`fingerSize`, `strokeWidth` ~1.25, `titleFontSize`, `noPosition`/padding, and drop `tuning` unless `showTuning`. Include `size`/`showTuning` in `drawKeyOf`. Max-width 90*scale vertical.
- Check that chordl-guitar shapes pass finger text through to svguitar's `fingers` tuples; if not, map them in the panel/strip (not in chordl-guitar unless trivial — note it in the return handoff).
- `GuitarChordPanel*`: `size`/`onSizeChange` + toggle beside line style.
- New `GuitarChordStrip.tsx` (lazy-wrapped like GuitarChord) exported from `index.ts`.
- chordl-board: `frameSize` on the card item next to `frameOrientation`/`frameLineStyle`, wired through `ChordBoard.tsx` / `BoardEditor.tsx` and persistence.
- Dev site demo section.

## Verification risks
- svguitar may not support a right-hand fret label in horizontal orientation; check first (smallest test: render B barre horizontally with `fretLabelPosition` right). If it doesn't, keep the label on svguitar's side for horizontal and record it.

## Tasks

### T1 — Mini frames (react + board + strip)
- **Depends on:** —
- **Route:** implement (default)
- **Owns:** `packages/chordl-react/src/components/GuitarChord*.tsx`, `packages/chordl-react/src/components/GuitarChordStrip.tsx`, `packages/chordl-react/src/index.ts`, `packages/chordl-react/test/**` (new/changed guitar tests), `packages/chordl-react/dev/**` (demo), `packages/chordl-board/src/**` (frameSize wiring only), `packages/chordl-board/test/**`, both packages' `package.json` version + `CHANGELOG.md`
- **May read:** anything
- **Acceptance:** AC1–AC9
- **Verify:** whole-item command + browser check (AC8)

## Merge order
T1

## Risks
- Full-size regression (AC1 guards it).
- Board persistence schema: `frameSize` must be optional so old boards load unchanged.
