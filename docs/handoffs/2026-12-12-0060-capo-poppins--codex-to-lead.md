# Handoff 0060 — Capo labels and Poppins guitar frames

- **Date** 2026-12-12
- **Type** Return from Codex to lead
- **Outcome** Done. AC1–AC9 passed locally.
- **Scope and ownership** [Spec](../specs/0060-capo-and-poppins-frames.md) · [Plan T1](../plans/0060-capo-and-poppins-frames.md) · [Dispatch and acknowledgement](2026-12-12-0060-capo-poppins--lead-to-codex.md)
- **Branch** `orch/0060-capo-poppins`
- **Worktree** `/home/shaun/.t3/worktrees/chordl/t3-bd11dd77-b4a7ca5ed5c56d45`
- **Base** `9e457c6`
- **Draft PR** [Branch against main](https://github.com/pepperhorn/chordl/compare/main...orch/0060-capo-poppins)
- **Preview** Port 5800 · [Tailnet URL](http://100.68.253.126:5800/)

Guitar frames show a capo pill above the played shape. The panel uses the selected fret for playback and ZIP audio and MIDI exports. Strips show one pill and can audition each shape. The board editor stores the fret and the sounded pitches. Poppins is the default for guitar frame text and the guitar heading.

## Proof of done

Automated checks ran on final code commit `111f96fe000176054cbf2fdcbd9559b6d0862099` (tree `1189061d414a7ae8662f1ebe64ab46c284ed0b92`) in Linux WSL2 with Node 26.12.0, pnpm 10.32.1, and Vitest 4.1.1. Component tests used jsdom. Browser checks ran on `502ad4c692e9ca7a5693641e3c6e48bf31f99195` in T3 Chromium 158 at device pixel ratio 2. The final code cleanup kept the same component output for the measured cases.

| Criterion | Result | Check and evidence |
| --- | --- | --- |
| AC1 | Pass, final code and browser | Compared open G, B barre with tuning, and horizontal hand-drawn Am ukulele to the pinned base `9e457c6`. After normalizing SVG.js numeric IDs, restoring the old DM Sans font attributes produced the exact base hashes. A Chromium fixture rendered the base and candidate side by side with both fonts loaded. All three matched after changing only `font-family`. Changing a grid stroke width to 99 made each comparison fail. [Equality test](../../packages/chordl-react/test/GuitarChord.full-size.test.tsx) · [Updated 0058 snapshots](../../packages/chordl-react/test/__snapshots__/GuitarChord.full-size.test.tsx.snap) |
| AC2 | Pass, final code and browser | G, C, D, and Em had byte-identical SVGs at capo 0 and 3 for both sizes and orientations. The frame root had `data-capo="3"` and the pill preceded the SVG. In the browser the panel pill was centered to within 0.01 CSS px, with 7 px of clearance above the SVG. [Frame tests](../../packages/chordl-react/test/GuitarChord.capo.test.tsx) |
| AC3 | Pass, final code | Capo values 0, −1, 13, 2.5, and NaN produced no pill or `data-capo`. The panel played the open-C pitches `48, 52, 55, 60, 64` for every case. [Frame tests](../../packages/chordl-react/test/GuitarChord.capo.test.tsx) · [Playback tests](../../packages/chordl-react/test/GuitarChordPanel.playback.test.tsx) |
| AC4 | Pass, final code and browser | Start at capo 0, choose 3, and play C. Both play modes and the host callback used `51, 55, 58, 63, 67`. This and All ZIPs shifted every MIDI note-on and WAV input by 3. In the demo, choosing None removed the G pill. Choosing 5 displayed Capo 5 and kept the same ready SVG. Clicking Chord scheduled six Web Audio sources and highlighted all six strings. [Playback tests](../../packages/chordl-react/test/GuitarChordPanel.playback.test.tsx) · [ZIP tests](../../packages/chordl-react/test/GuitarChordPanel.export.test.tsx) |
| AC5 | Pass, final code and browser | Both strip orientations rendered one pill before the frames and preserved the tested grid origins and spacing. Tests clicked every G/C/D/Em frame and found each sounded note shifted by 3. Clicking the demo's first G scheduled six Web Audio sources. Browser grid spacing was 11.52/11.52 px for vertical string/fret spacing and 12.80/22.40 px for horizontal. [Strip tests](../../packages/chordl-react/test/GuitarChordStrip.test.tsx) |
| AC6 | Pass, final code and browser | JSON carried `frameCapo` through export and import, used a separate render cache key, and still loaded a card with the field absent. The editor test changed a saved capo from 3 to 5 and saved `53, 57, 60, 65, 69`. In the preview, enter `guitar C established`, choose capo 3, and click Add to board. Reloading restored the same ready card, Capo 3 pill, and `51, 55, 58, 63, 67` from local storage. Clicking the card and Edit reopened the selector at 3. [Board tests](../../packages/chordl-board/test/frame-capo.test.tsx) |
| AC7 | Pass, final code and browser | Mini titles, full-size guitar headings, and SVG diagram text used `Poppins, system-ui, sans-serif`. Tests verified the Georgia override and the piano heading's `system-ui, sans-serif` default. Chromium loaded Poppins weights 400 and 600. [Font tests](../../packages/chordl-react/test/GuitarChord.capo.test.tsx) · [Mini typography tests](../../packages/chordl-react/test/GuitarChord.mini.test.tsx) |
| AC8 | Pass, browser | Open port 5800, click Show examples, scroll to Capo frames, and toggle Light and Dark. At 390px the vertical strip wrapped 3+1 and the horizontal strip 2+2. At 1280px both had four frames on one row. Frames measured 90px vertical and 125px horizontal. Each strip pill measured 58.5 × 20 CSS px and sat 9px above the first row. All eight chord names fit inside the SVGs in each theme. [390 light](/home/shaun/.t3/userdata/browser-artifacts/browser-screenshot-localhost-mxk3loft-b13891bb.png) · [390 dark](/home/shaun/.t3/userdata/browser-artifacts/browser-screenshot-localhost-mxk3lkcg-928760a9.png) · [1280 light](/home/shaun/.t3/userdata/browser-artifacts/browser-screenshot-localhost-mxk3lfrf-253f94a4.png) · [1280 dark](/home/shaun/.t3/userdata/browser-artifacts/browser-screenshot-localhost-mxk3lisz-5faff548.png) |
| AC9 | Pass, final code | Workspace build, lint, all 3,076 tests, React site build, and test type-checks passed after orch-deslop. [Final verification log](/tmp/chordl-0060-verify-final.log) |

## Verify with

```bash
pnpm build && pnpm lint && pnpm test:run && pnpm --filter @pepperhorn/chordl-react build:site
pnpm lint:test
pnpm dev --host 0.0.0.0 --port 5800 --strictPort
```

## Decisions made

- Strip auditioning uses `showPlayback` as an opt-in. Clicking a shape or activating it from the keyboard plays its stored voicing with the strip's capo offset.
- Apply the font family after SVG layout. svguitar measures glyphs while positioning grids and labels, so the default font change affects the rendered text and preserves the tested coordinates.
- Board playback snapshots already include the capo offset. The reader applies the offset only on the fallback path for cards with no snapshot. The render cache key includes a capo fret when it changes a guitar card's label.
- Orch-deslop removed a redundant strip guard and test cast and consolidated validation across the board's read and playback paths. The full verification passed on the resulting tree.

## Known gotchas

- GBrain fact `5761` under `chordl` records the need for shared grid scaling and reserved marker space. The [0058 return handoff](2026-12-12-0058-mini-guitar-frames--codex-to-lead.md) has the source proof.
- Full-size finger numerals have inherited low contrast against the dots in the dark preview. The capo labels and mini-frame numerals remain legible.

## Open questions

The draft PR awaits CI and cross-model review. The public API change requires the human's merge approval.

## R2 — Fit labels in the final font

Addressed the [review on PR #128](https://github.com/pepperhorn/chordl/pull/128#pullrequestreview-6311738790). Frame titles and fret labels now fit against the SVG bounds after the final font is applied. The mini title keeps its inset, and labels are measured again when an in-flight font load finishes.

### Proof of done

- **Regression** · Four checks on the reviewed renderer `c922236be43731d83707d5ad86f599eeb72283d8` failed as expected in Vitest/jsdom. The full and mini title began at SVG x = −88. The full and mini fret labels extended to 436.36 and 429.57 on 400-unit SVGs. All four checks passed on the R2 code. [Regression test](../../packages/chordl-react/test/GuitarChord.label-fit.test.tsx) · [Baseline result](/tmp/chordl-0060-r2-baseline.log)
- **Chromium geometry** · Compared `c922236be43731d83707d5ad86f599eeb72283d8` with `514f7693aa738ca7e498410ed45c43906d9455fb` in Chromium 158 at 1280 × 800 and device pixel ratio 2. Loaded the dev site's DM Sans and Poppins faces, rendered `Cmaj7#11(add13)/G` at fret 12, and measured the edges of each label. The full and mini SVGs were identical at the attribute level after excluding the title and fret label font sizes and generated IDs. [Before and after screenshot](/home/shaun/.t3/userdata/browser-artifacts/browser-screenshot-localhost-mxk44hhv-5a1a44fb.png)

| Label | Frame | Clearance on reviewed head | Clearance on R2 |
| --- | --- | --- | --- |
| `Cmaj7#11(add13)/G` | Full vertical, 260 CSS px | −25.50 px at each edge | +6.00 px at each edge |
| `Cmaj7#11(add13)/G` | Mini vertical, 90 CSS px | +5.25 px at each edge | +2.50 px at each edge |
| `12fr` | Full vertical | −0.39 px at right edge | +1.11 px at right edge |
| `12fr` | Mini vertical | −0.80 px at right edge | +0.20 px at right edge |

- **Full verification** · Orch-deslop simplified the width and anchor calculations in the test fixture. Workspace build, lint, all 3,080 tests, React site build, and test type-checks passed on `fd63b84c2d407f578b19d4f43d5b7d3f434a4837`. The 0058 full-size SVG fixtures still match the pinned base when the font attributes are restored. [Final verification log](/tmp/chordl-0060-r2-verify-final.log)
