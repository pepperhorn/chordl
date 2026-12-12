# 0060 — Capo on guitar frames, Poppins frame text

- **Status:** approved
- **Ledger:** 0060 · **Plan:** ../plans/0060-capo-and-poppins-frames.md
- **Author:** lead · **Date:** 2026-12-12

## Problem
1. Song sheets often say "capo 3, play G C D Em". chordl frames can't show a capo: a host has to hand-build a shifted shape, and nothing draws the capo itself. svguitar has no capo concept; chordl-guitar's chords-db `capo` flag is unrelated (it marks a barre).
2. Frame text uses three fonts: mini chord names `system-ui` (GuitarChordImpl.tsx:94), full chord names `system-ui` via CardHeading (CardHeading.tsx:48), diagram text DM Sans (GuitarChordImpl.tsx:190). The human chose Poppins (house font) for guitar frames after seeing a mock (2026-12-12).

## Decisions (human, 2026-12-12)
- Capo is **drawn in the frame** (mock "B"), not a strip badge.
- Guitar frame text is **Poppins**.

## Goals
1. `capo?: number` on `GuitarChord`, `GuitarChordPanel` (with `onCapoChange` and a capo control when `showControls`), and `GuitarChordStrip` (applies to every frame). Works at both sizes and orientations.
2. A chordl-board card setting `frameCapo` (next to `frameSize`), saved and loaded.
3. All text in guitar frames (chord name, finger numbers, fret label, X/O, tuning letters) defaults to `Poppins, system-ui, sans-serif`, mini and full. Caller `settings.fontFamily` still wins.

## Non-goals
- No "sounds as B♭" caption or transposed chord name (follow-up if wanted).
- No change to piano cards or to CardHeading's font for non-guitar cards.
- No bundled font file (no new dependency): hosts load Poppins; without it the stack falls back to system-ui.
- chords-db `capo` flag handling unchanged.

## User-visible behaviour
`capo={n}` (integer 1–12; 0/undefined = no capo; other values ignored). The `chord` passed is **the shape as played**, frets counted from the capo (the chord name shown is the shape name, e.g. "G").
- **Shape starting at the nut** (position 1): the window starts at fret `n`; a capo bar spans all strings in the first row, drawn in a neutral grey that follows the UI theme (light and dark), class `bc-guitar-capo`; every fretted note moves down one row (shape fret f → window row f+1); open strings get **no O marker** (they ring from the capo); muted strings keep X; the fret label shows `n` the same way other non-nut windows do ("3fr"). The window grows by one fret if the shifted shape needs it.
- **Shape not at the nut** (position p > 1): the window starts at `p + n` and no capo bar is drawn (the capo is outside the window).
- Barres in the shape shift with the fingers. Playback highlighting (`activeString(s)`) still marks the right strings.
- **Sound:** any audio or MIDI the frame or panel produces is `n` semitones higher than without a capo.
- `data-capo="n"` on the frame root when a capo is set.
- Mini frames in a strip with a capo still share one grid geometry (0058 rule).

Reference mock: the lead's preview (grey bar in the first row, "3fr" right of the grid, no O markers), rendered with `GuitarChord` from main @ 9e457c6 by shifting fingers +1 row and adding a `{fromString:6,toString:1,fret:1,color:"#9ca3af"}` barre with `position: n`.

## Constraints
- Contextual class names (`bc-guitar-capo`), lazy svguitar boundary and `data-chordl-state` readiness unchanged.
- Public API change → CHANGELOG lines; chordl-react 0.6.0 and chordl-board 0.3.0 are unpublished, so add to those versions rather than bumping again. The merge needs the human.

## Acceptance criteria
- [ ] AC1 — No `capo`: frame geometry is unchanged from main; the only SVG difference is the font family (update the 0058 full-size fixtures for the font and show the diff is font-only).
- [ ] AC2 — Capo 3 on open G, C, D, Em (vertical and horizontal, mini and full): window starts at 3, grey bar across the first row, fingers one row down, no O markers, X kept, label "3fr".
- [ ] AC3 — Capo 2 on a shape starting at fret 5 (e.g. A-shape barre): window starts at 7, no bar.
- [ ] AC4 — Panel: `capo`/`onCapoChange`, a capo control in the controls; playback/audio pitches are +capo semitones (test on the note list the panel plays).
- [ ] AC5 — Strip: `capo` applies to every frame; grids still line up across the strip.
- [ ] AC6 — Board: `frameCapo` round-trips (save/load), renders, and old boards load unchanged.
- [ ] AC7 — Guitar frame text renders in `Poppins, system-ui, sans-serif` (mini title, full-size guitar chord name, diagram text); caller `settings.fontFamily` overrides; piano CardHeading unchanged.
- [ ] AC8 — Dev site demo: a capo section (G C D Em, capo 3, both orientations); browser check at 390px and 1280px in light and dark.
- [ ] AC9 — Full verify passes.

## Open questions
None.
