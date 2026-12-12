# 0058 — Mini guitar frames

- **Status:** approved
- **Ledger:** 0058 · **Plan:** ../plans/0058-mini-guitar-frames.md
- **Author:** lead · **Date:** 2026-12-12

## Problem
Guitar frames render at one size (`GuitarChord`, svguitar, capped at 260*scale px wide). Song-sheet apps (e.g. Ultimate Guitar's chord strip) show a row of small, clean frames above a song: name above, X/O row, finger numbers in dots, barre bar, a small fret number to the right, no tuning letters, roughly 90px wide. chordl has no way to draw that, so hosts shrink full frames with `scale`, which shrinks the labels until they're unreadable and keeps the tuning row and left-hand fret label.

## Goals
1. A `size: "full" | "mini"` option on `GuitarChord` (default `"full"`, unchanged output).
2. The same option on `GuitarChordPanel`, with a toggle next to the existing orientation / line-style controls when `showControls` is on.
3. A chordl-board card setting (`frameSize`, alongside `frameOrientation` / `frameLineStyle`) so a board can show mini frames.
4. A new exported `GuitarChordStrip` component: a wrapping row of mini frames for a list of chord symbols (the UG "chords used in this song" strip).

## Non-goals
- No change to full-size output (pixel-identical SVG for existing callers).
- No new renderer: mini uses svguitar with different settings plus our existing post-processing (`styleFrameLines`, `alignHorizontalFrame`).
- No guitar support inside `ChordSheet` / `ProgressionView` (piano-only today); the strip is a separate component hosts place themselves.
- No playback controls in the strip.

## User-visible behaviour
**Mini frame** (`size="mini"`):
- Chord name above the frame, X/O markers above the nut, finger numbers inside the dots (from the shape's finger data; plain dots when a shape has none), barres drawn as a bar.
- Fret-position label (when the shape doesn't start at the nut) on the **right** of the frame, small.
- Tuning/string-name row **hidden by default**; `showTuning` (boolean) turns it on for both sizes. Full size keeps its current default (shown).
- Thinner lines and tighter padding than full; about 90px wide at `scale=1` vertical (max-width cap 90*scale vertical, proportionate for horizontal).
- Keeps our style options: `orientation` (vertical/horizontal), `lineStyle` (clean/handdrawn), UI theme colours (dark mode), playback highlighting via `activeString(s)`.
- Loading veil and `data-chordl-state` readiness contract unchanged; add `data-size="mini|full"` on the root.

**GuitarChordStrip**:
- Props: `chords: string[]` (symbols), `instrument?` (default guitar; any fretted instrument chordl-guitar supports), `level?`, `orientation?`, `lineStyle?`, `showTuning?`, `scale?`, `className`, `style`.
- Renders the first shape for each symbol (same lookup `GuitarChordPanel` uses) as a mini frame, in a flex-wrap row with even gaps; duplicates collapse to one frame in first-seen order.
- An unresolvable symbol shows a small error tile with the symbol (does not break the row).
- Root carries `data-chordl-state="ready"` only when every frame is ready.

**Board**: the card's frame settings gain a size option; mini cards keep the chord title from the card heading (no duplicate name inside the frame).

## Constraints
- House style: contextual class names on elements (`bc-guitar-chord--mini`, `bc-guitar-strip`, `bc-guitar-strip__item`), Poppins/DM Sans as already used.
- Keep svguitar off the main entry (existing lazy boundary); the strip goes through the same lazy path.
- Public API change to chordl-react and chordl-board → minor version bumps + CHANGELOG lines; the merge needs the human (not auto-merge).

## Acceptance criteria
- [ ] AC1 — `GuitarChord` with no `size` produces the same SVG as before (snapshot/equality test against main's settings).
- [ ] AC2 — `size="mini"`: name above, finger numbers in dots, fret label on the right, no tuning row; verified on G (open), B (barre at 2), Cm (barre at 3), and a shape with no finger data.
- [ ] AC3 — `showTuning` toggles the tuning row in both sizes.
- [ ] AC4 — mini works with `orientation="horizontal"`, `lineStyle="handdrawn"`, dark theme, and playback highlight.
- [ ] AC5 — `GuitarChordPanel` exposes `size`/`onSizeChange` and a size toggle in its controls.
- [ ] AC6 — `GuitarChordStrip` renders `["G","B","C","Cm"]` as four mini frames in one wrapping row; dedupes; an unknown symbol shows an error tile; readiness attribute as specified.
- [ ] AC7 — chordl-board card setting `frameSize` round-trips (save/load) and renders mini frames.
- [ ] AC8 — the dev site shows a "Mini frames" demo (strip of G B C Cm, both orientations) and a browser check at 390px and 1280px wide shows legible labels.
- [ ] AC9 — full verify passes.

## Open questions
None.
