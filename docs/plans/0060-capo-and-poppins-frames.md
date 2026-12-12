# Plan 0060 — Capo on guitar frames, Poppins frame text

- **Spec:** ../specs/0060-capo-and-poppins-frames.md
- **Base:** main @ 9e457c6
- **Verification (whole item):** `pnpm build && pnpm lint && pnpm test:run && pnpm --filter @pepperhorn/chordl-react build:site`

## Approach
One task (board reads react's dist; no parallelism to gain).
- A pure helper (e.g. `applyCapo(chord, capo)` in chordl-react next to GuitarChordImpl, unit-tested) that turns the played shape into the drawn svguitar Chord: shift fingers/barres, drop open markers, add the capo barre with class `bc-guitar-capo`, set position. GuitarChordImpl already recolours rect barres (GuitarChordImpl.tsx:213-217): give the capo bar its own theme-aware grey there rather than the finger colour.
- Window size: reuse `fretWindowFor` with the shifted frets.
- Sound: find where the panel derives pitches (GuitarChordPanelImpl playback order, ~line 70) and add the capo offset there.
- Font: change the frame font defaults (GuitarChordImpl.tsx:94, :190) and give CardHeading a font prop that only the guitar panel sets to Poppins.
- Panel control: a small capo stepper/select (0–12) beside the size toggle.
- Board: `frameCapo` in types.ts, io.ts (validate integer 0–12), BoardEditor.tsx, ChordBoard.tsx, mirroring `frameSize`.

## Verification risks
- svguitar may draw the capo barre with finger-style rounded ends or fill override; check first on one frame and post-process the element if needed.

## Tasks

### T1 — Capo + Poppins frames
- **Depends on:** —
- **Route:** implement (default)
- **Owns:** `packages/chordl-react/src/components/GuitarChord*.tsx`, `packages/chordl-react/src/components/CardHeading.tsx`, new helper file(s) under `packages/chordl-react/src/`, `packages/chordl-react/src/index.ts`, `packages/chordl-react/test/**`, `packages/chordl-react/dev/**`, `packages/chordl-board/src/**` (frameCapo wiring only), `packages/chordl-board/test/**`, both packages' `CHANGELOG.md`
- **May read:** anything
- **Acceptance:** AC1–AC9
- **Verify:** whole-item command + `pnpm lint:test` + browser check (AC8)

## Merge order
T1
