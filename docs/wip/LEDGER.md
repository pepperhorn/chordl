# WIP Ledger

> Single writer: the **lead**, on the main branch only. Implementers report status through their return handoff.
> Status: proposed · specced · planned · dispatched · in-review · changes-requested · ready · merged · closed · blocked · parked
> Waiting on: `child <taskId>` · `review <taskId>` · `ci` · `human: <why>` · `lead: <next action>`. Set it on every status change. A row needs the lead when it starts with `lead`, or when it's empty and Status is dispatched, in-review, changes-requested, ready, or merged. The lead's Stop hook won't let the lead end its turn while any row needs it.
> Type: normal items have a spec and plan. Quick items have the title prefix `[quick]` (no spec or plan, a short handoff). PRs adopted by `orch-sweep` have the prefix `[pr]`.

Next ID: 0061  (0001–0024 were used before the ledger existed; see orch/0024-* branches; 0027–0031, 0033–0037 also come from the crf-transcribe lead's ledger (/home/shaun/trans); 0037 merged as #105)

## Active

| K | Title | Status | Waiting on | Owner (provider/model) | Branch | PR | Worktree | T3 task/thread | Spec | Plan | Latest handoff | Updated |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0057 | Voicing editor package r2: KeyboardSpeller (text speller, no boards) + FrettedEditor (frames port + tappable diagram) + requestForVoicing / alternativesFor / levelOf (crf-staff 0030 t1; replaces 0056) | dispatched | child thread mcp:launch:804272e2… (crf-staff lead) | codex/gpt-6.1-sol | orch/0057-voicing-editor | — | — | — | crf-staff spec 0030 r2 | crf-staff plan 0030 r2 t1 | [dispatch](../handoffs/2026-11-19-0057-voicing-editor--lead-to-codex.md) | 2026-11-19 |
| 0053 | [external] crf-chords: upgrade to chordl core 0.6.3 / react 0.5.3 and adapt (SSR guitar placeholder, readiness waits, parser strictness) | proposed | human: hand the handoff to the crf-chords lead (core 0.6.3 + react 0.5.3 published 2026-11-10) | — | | | | | | | [chordl→chords](../handoffs/2026-11-10-adhoc-chordl-upgrade--chordl-lead-to-chords-lead.md) | 2026-11-10 |
| 0047 | [external] becreative: PDF readiness must wait for `data-chordl-state="ready"` (needed before publishing chordl-board with 0045-t2) | proposed | human: becreative's lead to schedule (rule in 0045-t2 return handoff, "Downstream becreative readiness"); hold chordl-board publish until it lands | — | | | | | [0045 spec](../specs/0045-load-on-demand.md) | | | 2026-11-10 |
| 0039 | Notation view: annotations to the right of the stave; scales/runs as beamed eighths | proposed | human: needs spec (3 defects: StaffNotationProps has no annotation props; scale/run branches of PianoChord skip display; mei-builder.ts:115,117 hard-code dur="1") | — | | | | | | | | 2026-11-09 |

## Done / closed

| K | Title | PR | Merged | Notes |
|---|---|---|---|---|
| 0060 | Capo label on guitar frames ("Capo N" pill, sound offset; `capo` on GuitarChord/Panel/Strip, board `frameCapo`) + Poppins guitar frame text | [#128](https://github.com/pepperhorn/chordl/pull/128) | 2026-12-12 @ 2a4ede3 | Codex impl (gpt-6.2-sol) r1+r2; Opus r1 changes-requested @c922236 (Poppins title clip), r2 approve @910483f. Human chose capo label (A) over in-frame bar, Poppins frame text; approved merge when green. Strip `showPlayback` opt-in audition. Unpublished in react 0.6.0 / board 0.3.0. Verify + lint:test on main: 3080 |
| 0058 | Mini guitar frames (`size="mini"`, `showTuning`, GuitarChordStrip, board `frameSize`) | [#126](https://github.com/pepperhorn/chordl/pull/126) | 2026-12-12 @ 11c2dee | Codex impl (gpt-6.2-sol) r1+r2; Opus r1 approve @d2dec7c, r2 approve @732a1a8 after lead browser check (font, tuning size, shared grid geometry, reserved X/O row). Human approved merge. Mini title = CardHeading system-ui (human). react 0.6.0, board 0.3.0 (unpublished). Verify on main: 3047 tests |
| 0059 | [quick] CI audit: bump dompurify ≥3.5.0 | [#127](https://github.com/pepperhorn/chordl/pull/127) | 2026-12-12 @ 0e4cc86 | Codex impl (gpt-6.2-sol); Opus r1 approve @46062df. Lockfile only, dompurify 3.4.17→3.5.1 via jspdf. Verify on main passes; audit clean |
| 0056 | Voicing editor package (r1) — superseded by 0057 | [#124](https://github.com/pepperhorn/chordl/pull/124) (docs only) | 2026-11-17 | Returned blocked (chordl-cards/package.json out of scope); nothing built. Closed 2026-11-19, replaced by 0057. |
| 0055 | [quick] Close remaining test-budget gaps | [#123](https://github.com/pepperhorn/chordl/pull/123) | 2026-11-10 @ c7f491c | cards asyncUtilTimeout 5000, guitar 30s, five vi.waitFor 1s gaps → 5s (vi.waitFor ignores RTL's setting). Legacy-level 1s theory disproved (5s wait under heavy load). Opus r1 approve; auto-merged (17 lines). Verify on main 2966 |
| 0052 | Release: chordl-core 0.6.3 + chordl-react 0.5.3 | [#122](https://github.com/pepperhorn/chordl/pull/122) | 2026-11-10 @ b99978d | Published via release tags (runs 42714448779, 42714942893; both PUT 202). core 0.6.3 visible on npm; react 0.5.3 registry read lagging at close. Board 0.2.4 held (0047) |
| 0054 | [quick] cards and core tests: timeouts under load (S12) | [#121](https://github.com/pepperhorn/chordl/pull/121) | 2026-11-10 @ 4438c76 | Test-work reuse + 30s budgets in cards/core (new core vitest.config.ts; same 16 files / 712 tests). Opus r1 approve (mutations fail). Auto-merged (48 lines). Verify on main 2966 at load ~37. Follow-up 0055 |
| 0050 | [quick] StaffNotation reports its own loading/ready/error state (S19) | [#119](https://github.com/pepperhorn/chordl/pull/119) | 2026-11-10 @ 67f95a1 | Each .bc-staff carries data-chordl-state; board card aggregates. Opus r1 changes-requested (stale error during retry; tautological test), r2 approve; human approved merge. Verify + packed-board on main: 2966 |
| 0051 | [quick] Make the slowest board and react tests cheaper (S14) | [#120](https://github.com/pepperhorn/chordl/pull/120) | 2026-11-10 @ 80ec59c | Loaded max board 23.4s→≤6.1s, react 15.4s→≤8.0s; Verovio stub in two control suites, lazy-test import settlement. Opus r1 approve (break tests confirmed). Auto-merged (43 test lines). Verify on main 2961. Follow-up 0054 (cards/core) |
| 0048 | [quick] Resolver: accept Δ7 / mΔ7 spellings (S17) | [#118](https://github.com/pepperhorn/chordl/pull/118) | 2026-11-10 @ 2b6f000 | CΔ7/CmΔ7/C∆7 resolve; CMΔ7 still throws; parser Δ7 exception removed; resolver sweep generates the new spellings. Opus r1 changes-requested (CMΔ7 → mMaj7), r2 approve; human approved merge. Verify + sweep on main: 2961 |
| 0049 | [quick] CI: fail on high-severity production advisories (S15) | [#117](https://github.com/pepperhorn/chordl/pull/117) | 2026-11-10 @ 231e5c0 | One CI step after Install. Opus r1 approve, no findings (high fails, moderate passes, workspace-wide). Human approved merge. Outage escape hatch → S22 |
| 0043-t2 | Type-check tests: react, cards, board | [#116](https://github.com/pepperhorn/chordl/pull/116) | 2026-11-10 @ 4911f61 | 59 test type errors fixed (react 1, cards 22, board 36), @types/node dev. Opus r1 approve; human approved merge. All 8 packages type-check tests in CI. Verify + lint:test on main: 2943. 0043 complete |
| 0045-t2 | Load on demand: board — no idle Verovio prefetch, lazy guitar (inside react), loading/ready markers | [#114](https://github.com/pepperhorn/chordl/pull/114) | 2026-11-10 @ 745bd30 | No-interaction JS 3.18 MB→147 KB gzip (−95.4%), entry −47.1%. r0 blocked (cards test) → lead answers; Opus r1 changes-requested (notice-card marker, JSDoc) + lead adds (capture waits ≤15s, static panel import); r2 approve; human approved merge. Verify + lint:test + packed-board on main: 2943. Not published: 0047 holds |
| 0043-t1 | Type-check tests: plumbing + voicings/core/listen/guitar/voicing | [#115](https://github.com/pepperhorn/chordl/pull/115) | 2026-11-10 @ fb1e85e | tsconfig.test.json (Bundler resolution, strict inherited), root + CI `lint:test`, @types/node (guitar). 8 type errors fixed. Opus r1 approve (planted errors fail in all 5); human approved merge. Verify + lint:test on main pass, 2929 |
| 0046 | [quick] Parser: Ah/Eh interjections; trailing slash before a bass | [#113](https://github.com/pepperhorn/chordl/pull/113) | 2026-11-09 @ 382678d | r0 blocked on lead's wrong LH expectation (corrected); Opus r1 approve (sweep classification can't hide regressions). Auto-merged (32 code lines). Verify on main 2929 pass |
| 0045-t1 | Load on demand: react smplr | [#112](https://github.com/pepperhorn/chordl/pull/112) | 2026-11-09 @ 024825e | wav-export imports smplr dynamically; entry gzip −7.19%; chordl-react 0.5.2. Opus r1 approve (browser WAV check); human approved merge. Verify + packed-board on main: 2920 pass |
| 0038 | Chord parser: only read a root from a standalone chord token (+S11, S13) | [#110](https://github.com/pepperhorn/chordl/pull/110) | 2026-11-09 @ 9da3066 | Codex; r0 blocked → lead answers; Opus r1 changes-requested @12c80e5 (21 resolver spellings, article, alt); r2 approve @1eb82f8; human approved merge. New test/parser-compat-sweep.mjs (61,196 inputs, 0 unexpected). Verify on main 2916. Follow-up 0046 |
| 0044 | chordl.app: ship less JavaScript on first load (site layer) | [#111](https://github.com/pepperhorn/chordl/pull/111) | 2026-11-09 @ dc6f8d2 | Examples/ChordSheet lazy (−1.07% entry gzip); AC2 met by justification: idle Verovio prefetch is 91% of first-visit JS → 0045. Opus r1 approve; human approved merge. Verify on main 2819 pass |
| 0042 | [quick] Patch vulnerable transitive dependencies | [#109](https://github.com/pepperhorn/chordl/pull/109) | 2026-11-09 @ e86c52f | Lockfile only: dompurify 3.4.17, fast-uri 3.1.9, image-size 2.1.0; audit 28→0. Opus r1 approve; human approved merge. Verify + packed-board on main pass, 2819 tests |
| 0041 | [quick] chordl-react tests: same timeout budget as board | [#108](https://github.com/pepperhorn/chordl/pull/108) | 2026-11-09 @ 1487fa7 | Codex impl; Opus r1 approve @cb3b9ee (9/9 three-way loaded runs, slowest 15.4s annotation-disabled). Auto-merged per §5a. Verify on main: 2819 pass |
| 0040 | [quick] chordl-board tests: raise vitest timeout | [#107](https://github.com/pepperhorn/chordl/pull/107) | 2026-11-09 @ 6b13fc1 | Codex impl; Opus r1 changes-requested @bc4ff4c (15s too low, waitFor 1s flake), r2 approve @e9355c8 (9/9 three-way loaded runs, slowest 23.4s). Auto-merged per §5a (10 code lines). Verify on main: 2819 pass. Follow-up 0041 (react) |
| 0032 | [quick] "C7alt" parses as "C7" in parseChordDescription | [#106](https://github.com/pepperhorn/chordl/pull/106) | 2026-11-09 @ ff0dc34 | Codex impl; Opus r1 changes-requested @5dd3b21 (C7ALT case, self-compare test), r2 approve @dfa0a4b. Verify on main: 2819 pass. Follow-ups S11, S13 |
| 0037 | Packed-board CI check uses workspace chordl-core | [#105](https://github.com/pepperhorn/chordl/pull/105) | 2026-11-09 @ b09d17d | Backfilled by sweep 2026-11-09 (merged outside this ledger) |
| 0031 | Resolver: slash + bracketed-alteration fallback | [#104](https://github.com/pepperhorn/chordl/pull/104) | 2026-11-08 @ fce7b1a | Backfilled by sweep 2026-11-09 (merged outside ledger). Handoffs: 2026-11-09-0031-* |
| 0030-t1 | m7b5(b9) + dim7(b9) chord types; bracketed extensions in resolveChord | [#103](https://github.com/pepperhorn/chordl/pull/103) | 2026-11-08 @ fe5c056 | Backfilled by sweep 2026-11-09; no spec/plan in this repo |
| adhoc | describeShape: plain-English how-to-play text (chordl-cards 0.2.0) | [#102](https://github.com/pepperhorn/chordl/pull/102) | 2026-11-07 @ dffc72d | Backfilled; handoff 2026-11-06-adhoc-how-to-play-descriptions (docs PR #99) |
| 0028-t3 | chordl-board card error marker (0.2.3) | [#101](https://github.com/pepperhorn/chordl/pull/101) | 2026-11-06 @ f60811a | Backfilled by sweep 2026-11-09; no spec/plan in this repo |
| 0025 | Instrument and level words in chord input | [#98](https://github.com/pepperhorn/chordl/pull/98) | 2026-11-06 @ 5b49972 | Opus r1 changes-requested @51cbe34 (card clobber, bare bass, keys phrases); r2 approve @3600436. Bare `bass` stays clef (human). Low notes: display flips mid-typing on "keys" phrases; two new board tests on default 5s timeout |
| 0026 | Export buttons on the string view | [#100](https://github.com/pepperhorn/chordl/pull/100) | 2026-11-06 @ 5d8ac29 | Codex r1 approve @4b78ecb. bass/violin have no shapes so no button. Follow-ups: header export animation (needs BoardEditor), CHANGELOG line after 0025, WAV timbre |

## Suggestions

> Lead-curated ideas: next steps, improvements, code efficiencies, stack changes, risks. Each needs evidence (file:line, a measurement, or a link). Status: `new` · `accepted → NNNN` · `declined: <why>` · `done`. Keep declined rows so they aren't suggested again. A PR mentioned here isn't tracked: only the PR column of Active or Done rows counts.

| S | Kind | Suggestion | Evidence | Effort (S/M/L) | Value | Source | Status |
|---|---|---|---|---|---|---|---|
| S1 | risk | Type-check chordl-board tests: tsconfig include is ["src"] only, so test/ is never checked | packages/chordl-board/tsconfig.json:23; 27 errors measured 2026-09 (16 need @types/node → a devDependency, so not quick lane) | S | M — a stale call already slipped through review | memory 2026-09 | accepted → 0043 |
| S2 | efficiency | Dockerfile + nginx gzip_static/brotli deploy (Coolify static mode ignores repo nginx.conf; Traefik compresses on the fly) | no Dockerfile on main; repo nginx.conf unused; cold load 13.0s vs warm 2.3s measured 2026-09 | M | H — first-load time | memory 2026-09 | accepted → 0044 |
| S3 | risk | Six library voicings unreachable (first-entry-per-(quality,style) wins; inferStyle never returns Rootless Type B) | findVoicing/generateVariants/inferStyle in chordl-voicings; measured 2026-09-08 | S | M | memory 2026-09 | new (not re-verified) |
| S4 | risk | Vulnerable transitives: dompurify 3.4.5 (critical GHSA-cg2g-xh64-v4q7, via board>jspdf), fast-uri (8 high, via voicing>ajv), image-size (via guitar>svguitar>svgdom). Lockfile refresh within existing ranges | `pnpm audit --prod`: 28 vulns (1 critical, 11 high) | S | H | scan 2026-11-09 | accepted → 0042 |
| S5 | risk | Extends S1 to every package: test/ is type-checked nowhere. tsconfig.test.json per package + `lint:test` in CI | 50 errors in board, 55 in core, 22 in cards, 0 in react (scratch tsc over src+test); ci.yml runs only `pnpm lint` | M | H | scan 2026-11-09 | accepted → 0043 |
| S6 | efficiency | Delete the stale tracked package-lock.json (old better-chord-react-monorepo); untrack the root screenshots and ScaleFormulas.jpg | `package-lock.json:2`; `git ls-files` | S | M | scan 2026-11-09 | new |
| S7 | efficiency | Deduplicate note→MIDI/pitch-class helpers onto tonal `Note.midi`/`Note.chroma` | 5 sharp tables (cards/faces.ts:81, cards/hands.ts:41, core/theory/chord-identify.ts:76, voicings/spellings.ts:27, react/follow/sequenceFromChords.ts:22); 4 noteToMidi copies (core mei-builder.ts:76, staff-layout.ts:70, react audio/playback.ts:193) | M | M | scan 2026-11-09 | new |
| S8 | risk | Tests for chordl-listen (detect/follow/resolve) and render-cli | listen: 597 src lines, 1 test file; render-cli has no test script | M | M | scan 2026-11-09 | new |
| S9 | stack | Major bumps one at a time: vitest 5, vite 8, plugin-react 6, jsdom 31, TS 7, smplr 1.x; minors (tonal, verovio, react 19.3, ajv) in one batch. Untangle core test → cards/src import first | `pnpm outdated -r`; core/test/chord-resolver.test.ts:2 | L | M | scan 2026-11-09 | new |
| S10 | efficiency | Root CLAUDE.md Commands said npm / `--grep` | CLAUDE.md:23-28 | S | M | scan 2026-11-09 | done (lead, 2026-11-09) |
| S11 | risk | Remaining `alt` spellings drop silently: `C7 alt`, `C7(alt)`, `C7alt9`, `Calt7`; and `Calt7` resolves to C E Bb Db vs `C7alt` C E G# Bb D# | PR #106 review r1 (5821147423) | S | M | review 0032 r1 | accepted → 0038 |
| S12 | risk | A core catalogue regression test also exceeds its default timeout under concurrent load | 0040 return handoff (orch/0040 @bc4ff4c) | S | M | 0040 follow-up | accepted → 0054 |
| S13 | risk | CHORD_RE has no word boundary before the root letter: "play Bb7 over D" parses as chord A (from "play") | PR #106 review r2 (5821202395); natural-language.ts:417 | S | M | review 0032 r2 | accepted → 0038 |
| S14 | efficiency | Make the slowest board and react tests cheaper (react InteractiveInput.annotation-disabled 15.4s under load, PR #108 review 5821469568) instead of raising budgets again (slowest 23.4s of 30s under load) | PR #107 review r2 (5821405987) | M | M | review 0040 r2 | accepted → 0051 |
| S15 | risk | Add `pnpm audit --prod --audit-level=high` to CI so new advisories surface on publish, not at the next sweep | PR #109 review r1 (5821891495); ci.yml has no audit step | S | M | review 0042 r1 | accepted → 0049 |
| S16 | efficiency | Library-level first-load cut (r1 review confirms: Verovio 3 chunks requested within 1.5 s idle; guitar data/rendering ≈51% of entry; wav-export static smplr import): the idle Verovio prefetch downloads ~2.9 MB gzip (91% of no-interaction JS) on every visit, even piano-only; guitar data/SVGuitar and smplr are static imports in the entry. Product trade-off: instant notation vs lighter visits | packages/chordl-board/src/BoardEditor.tsx:757 `prefetchVerovioWhenIdle()`; 0044 return handoff @51f5523 | M | H | 0044 implementer | accepted → 0045 |
| S17 | risk | Resolver accepts `CΔ` but rejects `CΔ7` (and `B♭`-style input relied on parser normalisation) — add Δ7 alias in resolveChord | 0038 r2 implementer question 2026-11-09; resolveChord("CΔ7") throws on main | S | M | 0038 r2 | accepted → 0048 |
| S18 | efficiency | guitar and voicing `lint:test` don't run their data-generation step first (unlike `lint`), so it fails on a clean clone before a build; CI unaffected | PR #115 review r1 (5824799412) | S | L | review 0043-t1 r1 | new |
| S19 | risk | StaffNotation should mark its own failure (`data-chordl-state="error"`) so consumers needn't infer failure from a missing SVG | PR #114 review r1 (5824873163) | S | M | review 0045-t2 r1 | accepted → 0050 |
| S20 | efficiency | Drop the no-op `exact: true` option and its cast in a board test (getByRole ignores it) | packages/chordl-board/test/board-editor-instrument-words.test.tsx:54; PR #116 review r1 (5831960114) | S | L | review 0043-t2 r1 | new |
| S21 | stack | Export `BoardCardSize` from chordl-board's public index (tests currently reach into src/types) — public API, human's call | PR #116 review r1 (5831960114) | S | L | review 0043-t2 r1 | new |
| S22 | risk | Audit escape hatches + cadence: move the audit to its own CI job (an advisory shouldn't block build/test of unrelated PRs), add a weekly scheduled run, and document `--ignore-registry-errors` (endpoint outage) and `auditConfig.ignoreGhsas` (unfixable advisory) | PR #117 review r1 (5832209507) | S | M | review 0049 r1 | new |
| S23 | risk | Resolver: case-insensitive `/mmaj/i` reads `CMmaj7` as minor/major (wrong); bare `Δ` returns empty notes instead of throwing; "Unknown chord" errors show the rewritten name, not the user's input | chord-resolver.ts:143; PR #118 review r1 (5832235935) | S | M | review 0048 r1 | new |
| S24 | risk | Note in each test/setup.ts that RTL's asyncUtilTimeout doesn't cover `vi.waitFor`; if legacy-level flakes again, give its lazy-panel wait (~line 49) its own longer timeout | PR #123 review r1 (5833997255) | S | L | review 0055 r1 | new |

Last health scan: 2026-11-09
| S25 | risk | Mini title shrink-to-fit for long chord names has no test | 0058 r2 review 6310658849 | S | L | review 0058 r2 | new |
| S26 | risk | Horizontal mini frame drawn while hidden falls back to a fixed tuning-column width; long tuning labels could overlap X/O markers | 0058 r2 review 6310658849 | S | L | review 0058 r2 | new |
| S27 | improvement | Mini strip shows first stored shape: B = full 6-string barre, Cm = open x31013, unlike UG's common barre shapes. Option: prefer barre/standard shapes in GuitarChordStrip | lookupGuitarChord('B'/'Cm').shapes[0]; lead browser check 2026-12-12 | S | M | lead 2026-12-12 | new |
| S28 | improvement | Unify chord-name fonts: full/mini names use system-ui (CardHeading.tsx:48), diagram text DM Sans (GuitarChordImpl.tsx), house font is Poppins | grep fontFamily in chordl-react components | S | M | lead 2026-12-12 | accepted → 0060 |
| S29 | improvement | Full-size finger numerals hard to read in dark mode: svguitar default white text on `#eeeeee` dots (pre-exists on main) | GuitarChordImpl.tsx finger colours; PR #128 review r1 (6311738790) | S | M | review 0060 r1 | new |
| S30 | improvement | Title fit only shrinks: if Poppins loads after first draw, titles stay smaller than needed (mini horizontal 41.48 vs 45.84) | GuitarChordImpl.tsx:120-122; PR #128 review r2 (6311815258) | S | L | review 0060 r2 | new |

## Log
<!-- One line per status change, newest first: YYYY-MM-DD NNNN old→new — note -->
- 2026-12-12 0058 ready→merged→closed — #126 @11c2dee (human approved), pinned to 732a1a8; verify on main passes (3047 tests, site build). npm publish of react 0.6.0 / board 0.3.0 not done
- 2026-12-12 0058 in-review→ready — r2 (claude-opus-5-5) approve @732a1a8 (review 6310658849), CI green, CLEAN; public API → human. Non-blocking: title shrink-to-fit untested; hidden horizontal frame uses fixed tuning-column width
- 2026-12-12 0058 changes-requested→in-review — r2 @732a1a8: system-ui title, tuning 13px vs 11px numerals, shared grid geometry (tops/widths equal across G/B/C/Cm), reserved X/O row, r1 nits; 3047 tests; main merged in. Review r2 → claude-opus-5-5
- 2026-12-12 0058 r2 delegated — codex gpt-6.2-sol high, task 0058-impl-r2 (original worktree gone; replacement from origin branch + main merge)
- 2026-12-12 0058 ready→changes-requested — human: mini chord name uses the full-size frame's font (CardHeading system-ui), not Poppins. r2: font, tuning size, shared horizontal scale, reserved X/O row, r1 nits
- 2026-12-12 0059 merged→closed — verify on main passes (build, lint, tests, site build)
- 2026-12-12 0059 in-review→merged — #127 @0e4cc86, r1 (claude-opus-5-5) approve @46062df (review 6310179423), CI green; human approved fix-first; audit on main: no known vulnerabilities
- 2026-12-12 0059 dispatched→in-review — PR #127 @46062df, lockfile only (dompurify 3.5.1), audit high 1→0; review r1 → claude-opus-5-5
- 2026-12-12 0058 lead browser check (tuning on, Poppins via settings): tuning letters ~9px, horizontal frames scale per-frame (B larger, Cm smaller), B frame sits higher (no X/O row reserved). Proposed r2 fix round to human
- 2026-12-12 0059 delegated — codex gpt-6.2-sol high, task 0059-impl-r1
- 2026-12-12 0059 proposed→dispatched — human: fix audit first, then merge 0058 on green CI; lockfile-only bump
- 2026-12-12 0059 →proposed — CI audit fails on main: dompurify <3.5.0 (high) via chordl-board>jspdf; blocks green checks for every PR
- 2026-12-12 0058 in-review→ready — r1 (claude-opus-5-5) approve @d2dec7c, review 6309674038; AC1 snapshot proven on base + broken fixture; CI red only on audit step (same on main) → human
- 2026-12-12 0058 dispatched→in-review — PR #126 @d2dec7c, AC1–AC9 pass (3043 tests, 3 full-size SVG fixtures match base); react 0.6.0, board 0.3.0; horizontal mini keeps svguitar's fret label above grid; review r1 → claude-opus-5-5 (latest:opus)
- 2026-12-12 0058 delegated — codex gpt-6.2-sol high (latest:sol), task 0058-impl-r1
- 2026-12-12 0058 →specced→planned→dispatched — human asked for UG-style mini frames (prop + panel + board + strip; UG layout, our style options, tuning row optional). Kit upgraded v3→v10 same day (c2d24a5)
- 2026-11-19 0056 blocked→closed, 0057 →dispatched — crf-staff spec 0030 r2 (owner approved): KeyboardSpeller + FrettedEditor; chordl-cards/package.json now in scope. Dispatched by the crf-staff lead.
- 2026-11-10 0055 in-review→merged→closed — #123 @c7f491c, auto-merged (§5a); verify on main passes, 2966 tests. react 0.5.3 now visible on npm
- 2026-11-10 0052 merged→closed — chordl-core@0.6.3 and chordl-react@0.5.3 published; 0053 ready for the crf-chords lead
- 2026-11-10 0052 — chordl-core@0.6.3 published (run 42714448779, PUT 202; registry read lagging); tag chordl-react@0.5.3 pushed, run 42714942893
- 2026-11-10 0055 dispatched→in-review — PR #123 @24bb6a0; legacy-level 1s hypothesis disproved; review r1 → opus
- 2026-11-10 0052 ready→merged — #122 @b99978d (human approved merge + publish); tag chordl-core@0.6.3 pushed, Release run 42714448779
- 2026-11-10 0055 →dispatched (quick) — cards asyncUtilTimeout, guitar budget, react legacy-level 1s waitFor
- 2026-11-10 0054 in-review→merged→closed — #121 @4438c76, auto-merged (§5a); verify on main passes, 2966 tests
- 2026-11-10 0052 in-review→changes-requested — r1 (opus) approve @caa1a8c with minor: react 0.5.3 notes miss #112/#114 (0.5.2 never published); lead sent back for the notes before release
- 2026-11-10 0052 dispatched→in-review — PR #122 @caa1a8c (version + changelogs only); local test:run hit two pre-existing timing failures under load ~40 (core catalogue 5s → 0054; cards ChordCardPlayer waitFor 1s → add to 0054); review r1 → opus
- 2026-11-10 0054 dispatched→in-review — PR #121 @658f873: test reuse + 30s budgets in cards/core (optimisation alone still >5s); 3 loaded rounds pass; review r1 → opus
- 2026-11-10 0052 proposed→dispatched — version bump + changelogs (no publish)
- 2026-11-10 0050 in-review→merged→closed — #119 @67f95a1 (human approved); verify on main passes, 2966 tests
- 2026-11-10 0050 changes-requested→in-review — r1 fixes @14efdf1, 2948 tests; review r2 → opus
- 2026-11-10 0054 →dispatched (quick) — cards positions.test.ts fails at 5.2–5.8s under load (reproduced twice); core catalogue (S12)
- 2026-11-10 0051 in-review→merged→closed — #120 @80ec59c, auto-merged (§5a); verify on main passes, 2961 tests
- 2026-11-10 0048 in-review→merged→closed — #118 @2b6f000 (human approved); verify on main passes, 2961 tests
- 2026-11-10 0050 in-review→changes-requested — r1 (opus) @49f6946: stale failure shows `error` during a same-request retry; ready-after-injection test is tautological
- 2026-11-10 0048 changes-requested→in-review — r1 fixes @d015511 (M guard, sweep covers Δ7 spellings), 2961 tests; review r2 → opus
- 2026-11-10 0051 dispatched→in-review — PR #120 @b5b29e9: loaded maxima board 5.94s / react 6.57s (was 23.4s / 15.4s), ~40 test lines, Verovio stubbed in two control suites; review r1 → opus
- 2026-11-10 0052, 0053 →proposed — crf-chords pins core 0.6.1/react 0.5.1; chordl main has unpublished core parser changes under 0.6.2 and react 0.5.3. openchords current (chordl-voicing 0.2.0 unchanged). Handoff to chords lead written
- 2026-11-10 0048 in-review→changes-requested — r1 (opus) @200e264: CMΔ7 now resolves as mMaj7 (Δ7 rewrite feeds /mmaj/i); sweeps didn't cover new spellings. Lead: guard after M, add spellings to resolver sweep; pre-existing resolver issues → S23
- 2026-11-10 0049 ready→merged→closed — #117 (human approved); audit clean on main
- 2026-11-10 0049 in-review→ready — r1 (opus) approve @997fef7: high fails, moderate passes, workspace-wide, --prod needed; CI change → human
- 2026-11-10 0050 dispatched→in-review — PR #119 @49f6946, 2947 tests + packed-board; review r1 → opus
- 2026-11-10 0048 dispatched→in-review — PR #118 @200e264, 2959 tests, both sweeps 0 diff; review r1 → opus
- 2026-11-10 0049 dispatched→in-review — PR #117 @997fef7 (4-line CI step); vulnerable scratch fixture exits 1; review r1 → opus
- 2026-11-10 human accepted S14, S15, S17, S19 → 0051, 0049, 0048, 0050 dispatched in parallel (disjoint files)
- 2026-11-10 0043-t2 ready→merged→closed — #116 @4911f61 (human approved); verify on main passes, 2943 tests
- 2026-11-10 0043-t2 in-review→ready — r1 (opus) approve @5107153; strict inherited, all tests covered, planted errors fail; dependency → human
- 2026-11-10 0043-t2 dispatched→in-review — PR #116 @5107153; errors react 1→0, cards 22→0, board 36→0; 2943 tests; review r1 → opus
- 2026-11-10 0043-t2 planned→dispatched
- 2026-11-10 0045-t2 ready→merged→closed — #114 @745bd30 (human approved); verify on main passes, 2943 tests. 0045 complete (t1 #112, t2 #114)
- 2026-11-10 0045-t2 in-review→ready — r2 (opus) approve @8970c14; AC1 holds after static import; capture wait bounded at 15s → human for merge
- 2026-11-10 0045-t2 changes-requested→in-review — r1 fixes @8970c14, 2934 tests + packed-board; review r2 → opus
- 2026-11-10 0045-t2 in-review→changes-requested — r1 (opus) @a20d98c: notice cards never reach a terminal marker; public JSDoc lost. Lead adds: captureBoard waits for no loading markers; static GuitarChordPanel import. AC1 re-derived: entry −47.1%, no-interaction JS 4.6% of baseline
- 2026-11-10 0047 →proposed — human: track becreative's readiness change before publishing chordl-board with 0045-t2
- 2026-11-10 0043-t1 ready→merged→closed — #115 @fb1e85e (human approved); verify + lint:test on main pass, 2929 tests
- 2026-11-09 0043-t1 in-review→ready — r1 (opus) approve @7d88030: NodeNext 55 = 53 config artefacts + 2 real; planted errors fail in all 5 packages; CI change → human
- 2026-11-09 0045-t2 blocked→in-review — PR #114 @a20d98c; AC3 browser flows pass (each lazy part on first use), ChordCardPlayer needed no fix, 2927 tests; review r1 → opus (incl. possible duplicate chordl-react chunk on first guitar use)
- 2026-11-09 0043-t1 dispatched→in-review — PR #115 @7d88030; core 2 errors (not 55: test configs use Bundler resolution like vitest); review r1 → opus to check the configs aren't lax
- 2026-11-09 0043 split: t1 (plumbing + 5 packages) →dispatched; t2 (react/cards/board) waits for 0045-t2
- 2026-11-09 0046 in-review→merged→closed — #113 @382678d, auto-merged (§5a); verify on main passes, 2929 tests
- 2026-11-09 0045-t2 blocked (PR #114 @1cf3f84) — no-interaction JS −95.4% (3.18 MB→147 KB gzip), entry −47%; blocked on sync guitar assertion in cards test. Lead: test ownership granted, check ChordCardPlayer playback marking, finish AC3 smoke
- 2026-11-09 0046 dispatched→in-review — PR #113 @1d31388, 2925 tests, sweep exit 0; review r1 → opus (focus: sweep expectations don't hide regressions)
- 2026-11-09 0046 blocked (PR #113 @42076ff) — lead's left-hand expectation was wrong (Cm7/E in LH → Cm7 + E note group); amended; sweep expectations granted
- 2026-11-09 0045-t2 planned→dispatched
- 2026-11-09 0045-t1 in-review→merged→closed — #112 @024825e (human approved); verify on main passes, 2920 tests
- 2026-11-09 0046 →dispatched (quick) — 0038 r2 minors m1 (Ah/Eh) and m2 (Cmi7/E trailing slash)
- 2026-11-09 0038 in-review→merged→closed — #110 @9da3066 (human approved); verify on main passes, 2916 tests
- 2026-11-09 0045-t1 dispatched→in-review — PR #112 @7cf12a3: smplr dynamic in wav-export, entry gzip −7.19%; guitar split must live inside react (plan T2 ownership widened); review r1 → opus
- 2026-11-09 0038 changes-requested→in-review — r1 fixes @1eb82f8, 2916 tests, compat sweep 0 unexpected; review r2 → opus
- 2026-11-09 0045 specced+planned (S16, human: load on demand); t1 →dispatched, t2 waits on t1
- 2026-11-09 0044 ready→merged→closed — #111 @dc6f8d2 (human approved); verify on main passes
- 2026-11-09 0044 in-review→ready — r1 (opus) approve @51f5523: numbers re-derived, move behaviour-preserving, browser smoke OK; over line limit → human
- 2026-11-09 0038 in-review→changes-requested — r1 (opus) @12c80e5: 21 resolver-accepted spellings (Cmi7, CΔ7, Co7…) now error; article before quality word; alt after space. Lead: guarded resolver fallback, ♭/♯ normalisation, keep compat sweep script
- 2026-11-09 0044 dispatched→in-review — PR #111 @51f5523: site-layer split only −1.07% entry gzip (AC2 justification route); 91% of no-interaction JS is the idle Verovio prefetch → S16; review r1 → opus
- 2026-11-09 0038 dispatched→in-review — PR #110 @12c80e5 after lead answers; 2864 tests pass; review r1 → opus with a broad old-vs-new parse probe
- 2026-11-09 0044 proposed→dispatched — human chose code-splitting; spec/plan written (dev/ + vite.site.config.ts only, parallel with 0043)
- 2026-11-09 0042 ready→merged→closed — #109 @e86c52f (human approved); verify + packed-board + audit clean on main
- 2026-11-09 0042 in-review→ready — r1 (opus) approve @cb9f54d; dompurify 3.4.17, fast-uri 3.1.9, image-size 2.1.0; audit 0; dependency change → human
- 2026-11-09 0038 blocked (r0, PR #110 @3255fb6) — lead answered: leftover-word removals accepted (AC2 amended); add omit/no and attached major/minor grammar; banana test authorised
- 2026-11-09 0042 dispatched→in-review — PR #109 @cb9f54d, lockfile only (+13 -13), audit 28→0, no overrides; review r1 → opus
- 2026-11-09 0043 proposed→planned — spec + plan written; dispatch waits for 0042 and 0038 to merge
- 2026-11-09 human accepted S2, S4, S5, S11+S13; 0038 decided (unreadable input = error) → specced+planned+dispatched with S11/S13 folded in; 0042 (S4) →dispatched; 0043 (S1+S5) proposed, sequenced after 0042/0038; 0044 (S2) needs re-scope after re-measuring
- 2026-11-09 0041 in-review→merged→closed — #108 @1487fa7, r1 approve, CI green, auto-merged (§5a); verify on main passes, 2819 tests
- 2026-11-09 0041 dispatched→in-review — PR #108 @cb3b9ee; 6 three-way loaded react runs green, slowest 12.96s; pre-existing 10s override (play-mode-hotkey.test.tsx:63) and a 4s waitFor left alone; review r1 → opus
- 2026-11-09 0041 →dispatched (quick) — react InteractiveInput tests time out at 5s under load (0040 r2)
- 2026-11-09 0040 in-review→merged→closed — #107 @6b13fc1, r2 approve, CI green, auto-merged (§5a); verify on main passes, 2819 tests
- 2026-11-09 0040 changes-requested→in-review — r1 fixes @e9355c8 (30s, asyncUtilTimeout 5000, override removed); 9 three-way loaded runs green; review r2 → opus
- 2026-11-09 0032 ready→merged→closed — #106 @ff0dc34 (human approved); verify on main passes, 2819 tests. Human: handoff-doc lines don't count toward the auto-merge line limit
- 2026-11-09 0032 in-review→ready — r2 (opus) approve @dfa0a4b; CI green; over the 50-line auto-merge limit only because of handoff docs → human
- 2026-11-09 0032 changes-requested→in-review — r1 fixes @dfa0a4b (alt lowercased, real pitch-class test), 2819 tests pass; review r2 → opus
- 2026-11-09 0040 in-review→changes-requested — r1 (opus) @bc4ff4c: 15s still times out (16.3s/16.0s with 3 concurrent suites); waitFor 1s default is a confirmed flake. Lead: 30s, asyncUtilTimeout 5000 in test/setup.ts, drop the per-test 15000 override (scope widened). r1b cancelled (r1 had posted)
- 2026-11-09 0040 in-review — r1 reviewer ended before verify finished, posted nothing; re-dispatched as 0040-review-r1b
- 2026-11-09 0032 in-review→changes-requested — r1 (opus) @5dd3b21: C7ALT/C7Alt match the i-flag regex but keep case → Unknown chord; self-comparing notes test. Other alt spellings → S11
- 2026-11-09 0040 dispatched→in-review — PR #107 @bc4ff4c; 15s test/hook timeout, slowest loaded board test 9.71s, 5 loaded runs green; review r1 → claude-opus. Follow-up: a core catalogue test also times out under load
- 2026-11-09 0032 dispatched→in-review — PR #106 @5dd3b21, 2816 tests pass, 104 legacy parses unchanged; review r1 → claude-opus
- 2026-11-09 0040 →dispatched (quick, from scan); health scan → S4–S10; 0037/#105 backfilled; proposed rows renumbered 0038/0039 to avoid IDs used elsewhere
- 2026-11-09 sweep — backfilled 0028-t3/#101, #102, 0030-t1/#103, 0031/#104; 0032 →dispatched (quick); 0038, 0039 →proposed
- 2026-11-06 0025 in-review→merged — #98 @5b49972, r2 approve; CHANGELOG line for 0026 added
- 2026-11-06 0025 changes-requested→in-review — r1 fixes @3600436 (user-edit-only apply, bare bass = clef, keys phrases protected; 353 legacy inputs identical); review r2 → opus
- 2026-11-06 0026 in-review→merged — #100 @5d8ac29; verify on main passes (board tests flaky under load avg 17, clean on rerun)
- 2026-11-06 0025 in-review→changes-requested — r1 (opus) @51cbe34: card open clobbers stored values; bare bass broke clef hand; keys padding/format broken. Human: bare bass stays clef; spec amended
- 2026-11-06 0026 dispatched→in-review — PR #100 @ 4b78ecb; bass/violin have no shapes so no button (accepted); review r1 → codex
- 2026-11-06 0025 dispatched→in-review — PR #98 @ 51cbe34, 2704 tests pass; review r1 → claude-opus
- 2026-11-06 0026 →dispatched — string view has no zip export (human report); parallel with 0025, disjoint files
- 2026-11-06 0025 →dispatched — "ukulele am beginner" parsed as E; spec approved by human (switch view + level, aliases)
