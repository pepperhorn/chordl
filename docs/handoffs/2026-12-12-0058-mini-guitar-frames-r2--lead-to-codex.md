# Handoff: 0058 r2 — Mini frames fix round (lead → codex)

- **Date:** 2026-12-12
- **Type:** dispatch (fix round on PR #126)
- **Ledger:** 0058 · **Spec:** docs/specs/0058-mini-guitar-frames.md · **Plan:** docs/plans/0058-mini-guitar-frames.md (T1)
- **Branch:** orch/0058-mini-guitar-frames · **PR:** https://github.com/pepperhorn/chordl/pull/126 (reviewed r1 approve @d2dec7c)
- **Base commit:** main has moved (0059 dompurify fix merged @0e4cc86); merge or rebase main into your branch so CI's audit step passes
- **Port:** 5780
- **Status:** closed

## Goal
Fix what the lead's browser check found on the mini frames, and match the full-size frames' chord-name font. Full-size output stays unchanged (AC1 still holds).

## Changes
1. **Chord-name font (human decision):** mini frames use the same font as the full-size frame's chord name. Full frames draw the name via `CardHeading` in `system-ui, sans-serif` (CardHeading.tsx:48); the diagram text (fingers, tuning, fret label) stays DM Sans. So the mini title must render in `system-ui, sans-serif` while the rest of the mini diagram stays DM Sans. If svguitar can't set the title font separately, post-process the title text element (as you already do for title placement). Not Poppins.
2. **Tuning letters too small:** with `showTuning`, letters render ~9px tall at scale 1 and touch the grid bottom in vertical. Make them legible (aim ≥ the finger-numeral size, ~11px at scale 1) with clear space below the grid. Horizontal: same size rule.
3. **Horizontal frames scale unevenly:** in a strip, each horizontal SVG scales to the same width, so B (barre) renders larger than G and Cm smaller. Frames in one strip (and a lone mini frame of the same orientation) must share one scale: same grid cell size, string spacing and text size regardless of shape, tuning on or off.
4. **Missing X/O row shifts the grid:** a shape with no open/muted markers (B) sits higher than G/C/Cm. Always reserve the marker row in mini frames, vertical and horizontal, so grids line up across a strip.
5. (Optional, horizontal) If cheap, put the tuning letters and X/O markers so they don't need two separate columns; otherwise leave as is and note it.
6. Non-blocking r1 notes, fold in: restore the dropped `fretWindowFor` comment about the four-fret minimum; split the playback-highlight CSS so an unsupported mini selector can't drop full-size highlighting.

## Acceptance criteria
- [ ] AC1 still passes (full-size SVG fixtures unchanged).
- [ ] Mini chord name font is `system-ui, sans-serif`; other mini text DM Sans (test asserts both).
- [ ] With `showTuning`, tuning letters are at least the finger-numeral size and don't touch the grid (test + browser measurement).
- [ ] In a G/B/C/Cm strip, vertical and horizontal, every frame has the same grid size and the top of every grid is at the same y (test on SVG geometry + browser measurement), tuning on and off.
- [ ] Full verify passes; CI green on the new head.

## Verify with
- Dev site on 5780: Mini frames section, both orientations, tuning on and off, at 390px and 1280px. Record measured grid tops/widths per frame and tuning letter height; attach screenshots. Add a tuning-on variant to the demo.
```bash
pnpm build && pnpm lint && pnpm test:run && pnpm --filter @pepperhorn/chordl-react build:site
pnpm lint:test
```

## Return
Update your return handoff (`…--codex-to-lead.md`) with an r2 section: proof per criterion above, tested SHA. Reply on PR #126 with what changed.
