# Handoff: 0058 — Mini guitar frames (codex → lead)

- **Date:** 2026-12-12
- **Type:** return
- **Ledger:** 0058 · [Spec](../specs/0058-mini-guitar-frames.md) · [Plan, T1](../plans/0058-mini-guitar-frames.md) · [Dispatch](2026-12-12-0058-mini-guitar-frames--lead-to-codex.md)
- **Branch:** `orch/0058-mini-guitar-frames`
- **Worktree:** `/home/shaun/.t3/worktrees/chordl/t3-4305489a-28c51a291870fea1`
- **PR:** [Draft #126](https://github.com/pepperhorn/chordl/pull/126)
- **Base commit:** `7879a91cacb05a801748aa883d7df77c7b0978ad`
- **Port:** 5780
- **Status:** closed

## Goal and scope

Add mini guitar frames, optional tuning, a wrapping chord strip, and a saved board frame size. T1 owns the React guitar components, exports, guitar tests and dev demo, the board frame-size wiring and tests, both packages' version and changelog entries, and the two handoffs. ChordSheet, ProgressionView, and strip playback are outside T1.

## Return

**Outcome** · Done. AC1–AC9 passed locally. The React package moves to 0.6.0 and the board package to 0.3.0.

**Tested revisions and environments** · The final code is `d9a87ff16a5306d35bebf709a3a66e0362a1bf39` with tree `d20bc6ba4be50fce9284a5ef4f475a54ca07ae63`. The full rerun used that tree before the cleanup commit. Orch-deslop shortened comments and simplified the readiness update. The panel and board preview actions also ran on implementation commit `5f67755298f853b6350d54f7222344acaeb4605f`. Both runs used Linux WSL2, Node 26.12.0, pnpm 10.32.1, and Vitest 4.1.1 with jsdom for the component suites. The dev journey used T3 Chromium 158 at device pixel ratio 2.

### Proof of done

| Criterion | Result | Check and evidence |
| --- | --- | --- |
| AC1 | Pass | Rendered the public `GuitarChord` with no `size` on the dispatch base renderer and lockfile, verified by `git diff --exit-code 7879a91 -- packages/chordl-react/src packages/chordl-guitar pnpm-lock.yaml` before implementation. The [equality test](../../packages/chordl-react/test/GuitarChord.full-size.test.tsx) hashed SVG markup after removing SVG.js generated numeric ID suffixes. Open G without settings, B with tuning, and horizontal hand-drawn ukulele each matched the [base snapshots](../../packages/chordl-react/test/__snapshots__/GuitarChord.full-size.test.tsx.snap) on the final tree. A temporary fixture that forced mini in those same calls produced three snapshot mismatches as expected. |
| AC2 | Pass | [Mini SVG tests](../../packages/chordl-react/test/GuitarChord.mini.test.tsx) covered G's title, open markers and digits, the B barre shifted to a fret-2 window, the stored Cm barre at fret 3, and a plain-dot shape with muted X strokes. Both barre labels sat to the right of all strings. In Chromium on the implementation commit, the Cm label began 3.9 CSS px past the last string. |
| AC3 | Pass | The mini SVG tests toggled supplied tuning in both sizes and checked standard six-string tuning on an explicit opt-in. The full-size base comparison covered the legacy behavior with and without supplied tuning. |
| AC4 | Pass | The mini SVG tests covered horizontal hand-drawn strings, dark fills, a settings override, and active string targets. In Chromium on the implementation commit, choosing Horizontal, Hand drawn and Dark gave six sketch strings, a light barre, dark finger text, and the native `3fr` label above the horizontal grid. On the final tree, clicking Play chord for mini C lit the open ring and fretted dot in `#f59e0b` and kept its finger numeral white. |
| AC5 | Pass | The [panel test](../../packages/chordl-react/test/GuitarChordPanel.test.tsx) checked the callback, pressed state, prop changes, tuning, and control visibility. In the dev editor on the implementation commit, entering `guitar Cm established` and selecting Mini then B fret 3 produced a ready mini frame. |
| AC6 | Pass | [Strip tests](../../packages/chordl-react/test/GuitarChordStrip.test.tsx) covered the lazy fallback, G/B/C/Cm in first-seen order, deduplication, an unknown-symbol tile, ukulele tuning, and a ready strip returning to loading until both added frames finished painting. The build emitted separate strip and renderer chunks. |
| AC7 | Pass | [Board render and editor tests](../../packages/chordl-board/test/frame-size.test.tsx) and [JSON tests](../../packages/chordl-board/test/io.test.ts) covered mini and full round-trips, absent size on legacy cards, malformed values, distinct cache keys, saved editor toggles, and one chord heading. In the dev editor on the implementation commit, Add to board then reload restored the same ready Cm card with mini, horizontal and hand-drawn settings and one Cm heading. |
| AC8 | Pass | Opened the dev site on port 5780 at each width, clicked Show examples, scrolled to Mini frames, and waited for both G/B/C/Cm strips to report ready. At 390px, vertical wrapped 3+1 and horizontal 2+2. At 1280px, both were single rows of four. The vertical frames measured 90px wide and the horizontal frames 125px wide. All names and finger numerals fit inside their SVGs and were legible in the captures. The smallest measured numeral box was 10.5 CSS px. [390px screenshot](/home/shaun/.t3/userdata/browser-artifacts/browser-screenshot-localhost-mxjrqtsz-792f8831.png) · [1280px screenshot](/home/shaun/.t3/userdata/browser-artifacts/browser-screenshot-localhost-mxjrr6eh-4e40f7ff.png) |
| AC9 | Pass | The full build, lint, 3,043 tests and site build passed before and after orch-deslop. Test type-checks passed with `pnpm lint:test`. [Final verification log](/tmp/chordl-0058-verify-final.log) |

### Verify with

```bash
pnpm build && pnpm lint && pnpm test:run && pnpm --filter @pepperhorn/chordl-react build:site
pnpm lint:test
pnpm dev --port 5780 --strictPort
```

### Decisions made

- The strip uses the first stored shape in lookup order. When the host supplies a level, it takes the first shape from the existing experience selector. Error tiles resolve immediately, and the strip waits for every SVG frame.
- Vertical mini fret labels sit on the right. Horizontal mini uses svguitar's native fret placement above the grid and moves the chord title into a row above the diagram.
- The mini preset precedes caller settings. `showTuning` controls row visibility. Explicit opt-in supplies standard tuning for six strings when the caller supplies no tuning. The existing finger tuples and barre data provide the labels.
- svguitar 2.5 hard-codes a black fill on rectangular barres. Mini frames apply the caller or theme color and preserve numeral contrast during playback.

### GBrain context

`conversations/claude-code/2026-11-10/claude-code-22251953` records downstream reliance on the 0045 loading and ready markers. The strip uses the same DOM contract.

### Open items

GitHub CI, cross-model review, and human merge approval remain with the lead.

## Round 2

Implemented the typography, tuning, geometry, and playback fixes from the [round 2 dispatch](2026-12-12-0058-mini-guitar-frames-r2--lead-to-codex.md). The local branch is `orch/0058-mini-guitar-frames-r2` in `/home/shaun/.t3/worktrees/chordl/t3-00eff1a6-3acf04490ade5b73`. The tested code commit is `b2c82e0dd53f29a40723a75fd7dbd3040f21cf6e`, tree `adbb6593b20ee8a556c801daceff0c6f585e7ebf`. The return commit adds this section only. PR #126 uses the existing remote branch.

### Proof of done

Tests ran on Linux WSL2 6.6.87.2, Node 26.12.0, pnpm 10.32.1, Vitest 4.1.1, and jsdom. The browser check used Chromium 158 at DPR 2 on the Vite dev site at port 5780. I clicked Show examples, opened the Mini frames section, and measured all 16 frames after the four strips reached `ready` and fonts finished loading.

| Round 2 criterion | Result | Evidence |
| --- | --- | --- |
| Full-size SVG equality (AC1) | Pass | Open G, B with tuning, and horizontal hand-drawn ukulele match all three snapshots from `7879a91`. The r1 review independently replayed the fixtures on that base and showed all three fail when the base renderer's stroke width changes. [Equality test](../../packages/chordl-react/test/GuitarChord.full-size.test.tsx) · [R1 review](https://github.com/pepperhorn/chordl/pull/126#pullrequestreview-6309674038) |
| Mini typography | Pass | Vertical and horizontal tests assert `system-ui, sans-serif` for the title and DM Sans for finger and tuning text. The barre-position tests also assert DM Sans for fret labels. Chromium computed those title and finger fonts at both widths. [Mini tests](../../packages/chordl-react/test/GuitarChord.mini.test.tsx) |
| Tuning size and gap | Pass | Tests check that tuning font size is at least the finger font size and the labels clear the grid or markers. At both widths, tuning text boxes measured 13 CSS px in vertical frames versus 11 px for the numerals, with a 2.54 px gap below the grid. Horizontal boxes measured 14.5 px versus 12 px, with a 13.17–13.18 px gap to the nut edge. |
| Grid scale and marker reservation | Pass | The geometry tests compare G/B/C/Cm in each orientation with tuning on and off, including marker-free B and a standalone five-fret G. Before the fix, B's vertical grid started at 22.22 px versus 31.43 px for G, C and Cm. Untuned horizontal widths were 98.58, 109.26, 98.96 and 90.43 px, respectively. The candidate measurements are below. [Strip tests](../../packages/chordl-react/test/GuitarChordStrip.test.tsx) |
| Local verification and GitHub CI | Local pass | Build, lint, all 3,047 tests, site build and test type-checks passed again after orch-deslop. The production audit and packed board consumer check passed too. The branch includes the merge of `origin/main` at `805ded5`, including the DOMPurify lockfile fix. GitHub CI on the pushed head remains a lead gate. [Verification log](/tmp/chordl-0058-r2-verify-final.log) |

Each list below is ordered G, B, C, Cm. Grid tops are measured from the top of each frame, so wrapped rows can be compared. Values are in CSS px.

| Viewport | Orientation and tuning | Grid top | Grid width |
| --- | --- | --- | --- |
| 390 px | Vertical, off and on | 28.06 / 28.06 / 28.06 / 28.06 | 57.60 / 57.60 / 57.59 / 57.60 |
| 390 px | Horizontal, off and on | 35.50 / 35.50 / 35.50 / 35.50 | 90.04 / 90.04 / 90.04 / 90.04 |
| 1280 px | Vertical, off and on | 28.06 / 28.06 / 28.06 / 28.06 | 57.59 / 57.59 / 57.59 / 57.59 |
| 1280 px | Horizontal, off and on | 35.50 / 35.50 / 35.50 / 35.50 | 90.04 / 90.04 / 90.04 / 90.04 |

At 390 px, the vertical demo wraps 3+1 and the horizontal demo wraps 2+2. At 1280 px, each strip fits on one row. Fret and string spacing are 11.52 and 11.52 px vertically and 22.40 and 12.80 px horizontally. A standalone horizontal G with the default five frets used a 141.41 px SVG and matched the strip's cell spacing and grid top with tuning on and off. With active strings set in the same browser fixture, full-size targets used `#f59e0b`. Mini open rings and dots also used `#f59e0b`, with white finger numerals.

[390 px screenshot](/home/shaun/.t3/userdata/browser-artifacts/browser-screenshot-localhost-mxjwyia6-5a6f6aff.png) · [1280 px screenshot](/home/shaun/.t3/userdata/browser-artifacts/browser-screenshot-localhost-mxjwys9t-3e7167d1.png) · [Per-frame measurements and playback readback](/tmp/chordl-0058-r2-browser.json)

### Decisions made

- A wider horizontal fret window grows the SVG at the same scale. The tuning and X/O columns stay separate so both labels fit on strings with an open or muted marker.
- Titles use the CardHeading family and weight. A fixed title row keeps grid position independent of the chord name. Mini frames reserve marker space through svguitar's `fixedDiagramPosition` setting.
- Restored the four-fret rationale and split the full-size and mini highlight rules. Orch-deslop flattened the title layout and tied custom background positioning to the final viewBox.
- GBrain context for readiness remains `conversations/claude-code/2026-11-10/claude-code-22251953`. Downstream consumers wait for the render-ready marker.

### Verify with

```bash
pnpm install --frozen-lockfile
pnpm build && pnpm lint && pnpm test:run && pnpm --filter @pepperhorn/chordl-react build:site
pnpm lint:test
pnpm audit --prod --audit-level=high
node scripts/verify-board-package.mjs
pnpm dev --port 5780 --strictPort
```
