# Plan 0060 — Capo label on guitar frames, Poppins frame text

- **Spec:** ../specs/0060-capo-and-poppins-frames.md
- **Base:** main @ 9e457c6
- **Verification (whole item):** `pnpm build && pnpm lint && pnpm test:run && pnpm --filter @pepperhorn/chordl-react build:site`

## Approach
One task (board reads react's dist; no parallelism to gain).
- A small shared helper: `normalizeCapo(n)` (integer 1–12 or undefined) and a `CapoLabel` element (`bc-guitar-capo-label`) rendered in HTML outside the svguitar SVG, so frame geometry is untouched (the 0058 fixtures change only for the font, AC1).
- Sound: find where the panel derives pitches (GuitarChordPanelImpl playback order, ~line 70) and add the capo offset there.
- Font: change the frame font defaults (GuitarChordImpl.tsx:94, :190) and give CardHeading a font prop that only the guitar panel sets to Poppins.
- Panel control: a small capo stepper/select (0–12) beside the size toggle.
- Board: `frameCapo` in types.ts, io.ts (validate integer 0–12), BoardEditor.tsx, ChordBoard.tsx, mirroring `frameSize`.

## Verification risks
- The pill sits outside the SVG; check the strip's shared-geometry alignment and the lazy loading veil still cover the frame correctly.

## Tasks

### T1 — Capo label + Poppins frames
- **Depends on:** —
- **Route:** implement (default)
- **Owns:** `packages/chordl-react/src/components/GuitarChord*.tsx`, `packages/chordl-react/src/components/CardHeading.tsx`, new helper file(s) under `packages/chordl-react/src/`, `packages/chordl-react/src/index.ts`, `packages/chordl-react/test/**`, `packages/chordl-react/dev/**`, `packages/chordl-board/src/**` (frameCapo wiring only), `packages/chordl-board/test/**`, both packages' `CHANGELOG.md`
- **May read:** anything
- **Acceptance:** AC1–AC9
- **Verify:** whole-item command + `pnpm lint:test` + browser check (AC8)

## Merge order
T1
