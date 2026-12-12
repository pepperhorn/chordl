# 0060 — Capo label on guitar frames, Poppins frame text

- **Status:** approved
- **Ledger:** 0060 · **Plan:** ../plans/0060-capo-and-poppins-frames.md
- **Author:** lead · **Date:** 2026-12-12

## Problem
1. Song sheets often say "capo 3, play G C D Em". chordl has no capo option: hosts add their own label, and the panel's playback sounds the uncapoed pitches. svguitar has no capo concept; chordl-guitar's chords-db `capo` flag is unrelated (it marks a barre).
2. Frame text uses three fonts: mini chord names `system-ui` (GuitarChordImpl.tsx:94), full chord names `system-ui` via CardHeading (CardHeading.tsx:48), diagram text DM Sans (GuitarChordImpl.tsx:190). The human chose Poppins (house font) for guitar frames after seeing a mock (2026-12-12).

## Decisions (human, 2026-12-12)
- Capo follows the common song-sheet convention (mock "A", as Ultimate Guitar does it): a "Capo N" label, frames show the shape as played, unchanged. The human first picked the in-frame bar, then chose A as the more common convention.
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
`capo={n}` (integer 1–12; 0/undefined = no capo; other values ignored). The `chord` passed is **the shape as played**; the frame itself is drawn exactly as without a capo (same fingers, O/X markers, fret label, chord name = shape name).
- **Label:** a small "Capo n" pill (class `bc-guitar-capo-label`, Poppins, theme-aware border/text for light and dark).
  - `GuitarChordStrip`: one pill above the row (left-aligned), not one per frame.
  - `GuitarChord` / `GuitarChordPanel` on their own: the pill above the frame, centred, outside the SVG so frame geometry is untouched.
  - Board card with `frameCapo`: one pill in the card above the frame.
- **Sound:** any audio or MIDI the frame or panel produces is `n` semitones higher than without a capo.
- `data-capo="n"` on the frame/strip root when a capo is set.
- Strip grids still line up (0058 rule): the pill must not shift one frame relative to another.

Reference mock: the lead's preview, option A (pill "Capo 3" above a G C D Em strip, frames unchanged).

## Constraints
- Contextual class names (`bc-guitar-capo-label`), lazy svguitar boundary and `data-chordl-state` readiness unchanged.
- Public API change → CHANGELOG lines; chordl-react 0.6.0 and chordl-board 0.3.0 are unpublished, so add to those versions rather than bumping again. The merge needs the human.

## Acceptance criteria
- [ ] AC1 — No `capo`: frame geometry is unchanged from main; the only SVG difference is the font family (update the 0058 full-size fixtures for the font and show the diff is font-only).
- [ ] AC2 — Capo 3 on G, C, D, Em (vertical and horizontal, mini and full): frame SVG byte-equal to the same frame with no capo, a "Capo 3" pill rendered as specified, `data-capo="3"`.
- [ ] AC3 — Invalid capo values (0, -1, 13, 2.5, NaN) render no pill and no offset.
- [ ] AC4 — Panel: `capo`/`onCapoChange`, a capo control in the controls; playback/audio pitches are +capo semitones (test on the note list the panel plays).
- [ ] AC5 — Strip: one pill above the row; playback for every frame offset; grids still line up across the strip.
- [ ] AC6 — Board: `frameCapo` round-trips (save/load), shows the pill, and old boards load unchanged.
- [ ] AC7 — Guitar frame text renders in `Poppins, system-ui, sans-serif` (mini title, full-size guitar chord name, diagram text); caller `settings.fontFamily` overrides; piano CardHeading unchanged.
- [ ] AC8 — Dev site demo: a capo section (G C D Em strip with capo 3, both orientations, plus a single panel with the capo control); browser check at 390px and 1280px in light and dark.
- [ ] AC9 — Full verify passes.

## Open questions
None.
