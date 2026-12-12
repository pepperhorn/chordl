# Handoff: 0058 — Mini guitar frames (lead → codex)

- **Date:** 2026-12-12
- **Type:** dispatch
- **Ledger:** 0058 · **Spec:** docs/specs/0058-mini-guitar-frames.md · **Plan:** docs/plans/0058-mini-guitar-frames.md (task T1)
- **Branch:** orch/0058-mini-guitar-frames · **Worktree:** created by T3
- **PR:** —
- **Base commit:** 7879a91
- **Port (if running a server):** 5780
- **Status:** closed

## Goal
Add a UG-style compact "mini" guitar frame: `size="mini"` on `GuitarChord` and `GuitarChordPanel`, an optional tuning row (`showTuning`), a new exported `GuitarChordStrip` (row of mini frames for a list of symbols), and a `frameSize` card setting in chordl-board. Full-size output must not change.

## Context you need
- Spec (behaviour + AC1–AC9) and plan (approach, svguitar knobs, risk) linked above. Reference image the human supplied: Ultimate Guitar's chord strip — name above, X/O row, finger numbers inside dots, barre bar, small fret number to the **right** of the frame, no tuning letters, ~90px wide.
- Current renderer: `packages/chordl-react/src/components/GuitarChordImpl.tsx` (svguitar configure ~L80, `drawKeyOf`, max-width 260*scale at ~L138). Panel: `GuitarChordPanelImpl.tsx`. Board wiring: `packages/chordl-board/src/ChordBoard.tsx` ~L200 (`frameOrientation`, `frameLineStyle`), `BoardEditor.tsx`.
- Finger data: `packages/chordl-guitar/src/chordLookup.ts` ~L125 and `generatedShapes.ts` ~L44.

## Scope
- **In:** spec goals 1–4, tests, dev-site demo, version bumps + CHANGELOG for chordl-react and chordl-board.
- **Out:** guitar in ChordSheet/ProgressionView; playback controls in the strip; any change to full-size defaults.
- **Files you own:** as listed in plan T1 "Owns", plus this handoff's ack section and your return handoff `docs/handoffs/2026-12-12-0058-mini-guitar-frames--codex-to-lead.md`.
- **Do not touch:** chordl-core, chordl-voicings, chordl-cards, chordl-voicing-editor, chordl-guitar (if finger data needs changing there, stop and note it).

## Acceptance criteria
- [ ] AC1–AC9 from the spec.

## Verify with
- AC1 (must-not-break): a test that renders `GuitarChord` without `size` and compares the SVG to the output of the base commit's settings (record the comparison method). Required before merge.
- AC2–AC4, AC6: component tests in `packages/chordl-react/test/` (G, B barre@2, Cm barre@3, no-finger shape; horizontal; handdrawn; dark; activeStrings; strip dedupe + unknown symbol + readiness).
- AC5, AC7: panel toggle test; board save/load round-trip with and without `frameSize` (old boards load unchanged).
- AC8: run the dev site on port 5780 (`--host 0.0.0.0`), open the "Mini frames" demo at 390px and 1280px wide, record what you saw (labels legible, row wraps, horizontal variant), attach screenshots.
- AC9:
```bash
pnpm build && pnpm lint && pnpm test:run && pnpm --filter @pepperhorn/chordl-react build:site
```

## Known gotchas / decisions already made
- Readiness contract (GBrain fact, 0045): consumers wait for `data-chordl-state="ready"` on `.bc-guitar-chord`; keep it intact and give the strip the same.
- svguitar must stay behind the existing lazy boundary (0045 load-on-demand); the strip lazy-loads too.
- Mini preset is merged **before** caller `settings` so callers can still override.
- If svguitar can't put the fret label on the right in horizontal orientation, leave it where svguitar puts it and record that (plan "Verification risks").
- Contextual class names alongside styles (`bc-guitar-chord--mini`, `bc-guitar-strip`, `bc-guitar-strip__item`).
- Board tests are load-sensitive on this host; see `packages/chordl-board/vitest.config.ts`.

## Open questions
None.

---
## Receiver ack

I will add mini frames and tuning visibility to the guitar renderer, expose mini frames through the panel and strip, and wire the board card setting. I will compare the default SVG against dispatch base `7879a91`, exercise both preview widths, and record AC1–AC9 evidence. I will work within T1 ownership. No open questions.

---
## Return
(write in the separate …--codex-to-lead.md)
