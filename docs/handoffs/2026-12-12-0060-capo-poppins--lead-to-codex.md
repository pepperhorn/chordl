# Handoff: 0060 — Capo on guitar frames, Poppins frame text (lead → codex)

- **Date:** 2026-12-12
- **Type:** dispatch
- **Ledger:** 0060 · **Spec:** docs/specs/0060-capo-and-poppins-frames.md · **Plan:** docs/plans/0060-capo-and-poppins-frames.md (T1)
- **Branch:** orch/0060-capo-poppins · **Worktree:** created by T3
- **PR:** —
- **Base commit:** 9e457c6
- **Port (if running a server):** 5800
- **Status:** open

## Goal
Add a `capo` option that draws the capo in guitar frames and moves the played shape up behind it, through GuitarChord, GuitarChordPanel, GuitarChordStrip and the board; and make all guitar frame text Poppins. Done = spec AC1–AC9 with proof, draft PR open.

## Context you need
- Spec (behaviour, decisions, ACs): docs/specs/0060-capo-and-poppins-frames.md
- Plan (approach, file pointers): docs/plans/0060-capo-and-poppins-frames.md
- Prior work this builds on: docs/specs/0058-mini-guitar-frames.md, PR #126 (mini frames, shared grid geometry, reserved X/O row).

## Scope
- **In:** capo prop + rendering + sound offset; panel control; strip prop; board `frameCapo`; Poppins frame text; CHANGELOG lines (keep versions react 0.6.0 / board 0.3.0); dev demo.
- **Out:** "sounds as" captions, transposed names, piano fonts, bundled font files, chords-db `capo` flag.
- **Files you own:** as listed in plan T1 "Owns", plus your own handoff files for key 0060.
- **Do not touch:** package.json dependencies, other packages, CI.

## Acceptance criteria
- [ ] AC1–AC9 from the spec.

## Verify with
- AC1: geometry-equality test for no-capo frames vs main's output (attribute-level diff limited to font-family); update 0058 fixtures with that proof.
- AC2/AC3/AC5: unit tests on the capo helper + SVG assertions (window position, bar element with `bc-guitar-capo`, no open markers, X kept, grids aligned in a strip).
- AC4: test the panel's played note list with capo 0 vs 3 (+3 semitones each).
- AC6: board io round-trip test incl. a board JSON without `frameCapo`.
- AC7: tests on font-family of title and diagram text, override via settings, piano heading unchanged.
- AC8: dev server on 5800 (`--host 0.0.0.0`): capo section, 390px and 1280px, light and dark; record measurements and screenshots in Proof of done.
```bash
pnpm build && pnpm lint && pnpm test:run && pnpm --filter @pepperhorn/chordl-react build:site
pnpm lint:test
```

## Known gotchas / decisions already made
- svguitar: rectangular barres get a hard-coded black fill; GuitarChordImpl recolours them after render (GuitarChordImpl.tsx:213-217). The capo bar needs its own colour there.
- Mini frames reserve the X/O row and share grid geometry across a strip (0058 r2); a capo frame has no O markers but must keep the reserved row.
- Mini settings merge before caller `settings`; caller wins.
- vite serves stale bundles after branch switches; restart the dev server. Packages resolve from dist: build before lint/test.
- GBrain: searched "chordl capo guitar frame svguitar"; nothing specific to capo.

## Open questions
None.

---
## Receiver ack

---
## Return (implementer → lead)
Write it in docs/handoffs/2026-12-12-0060-capo-poppins--codex-to-lead.md.
