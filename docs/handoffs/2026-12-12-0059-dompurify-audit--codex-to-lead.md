# Handoff 0059 · DOMPurify audit fix

- Date: 2026-12-12
- Type: return
- Ledger: 0059 (quick)
- Outcome: done
- Branch: `orch/0059-dompurify-audit`
- Worktree: `/home/shaun/.t3/worktrees/chordl/t3-9db4058b-827823545e2cde18`
- PR: [Draft for this branch](https://github.com/pepperhorn/chordl/pulls?q=is%3Apr+head%3Aorch%2F0059-dompurify-audit)
- Dispatch: [Lead to Codex](2026-12-12-0059-dompurify-audit--lead-to-codex.md)
- Pinned base: `7179a224d944393cb794f91c489ecd63d6796c75`
- Baseline and acknowledgement: `e1798da5af679532423f4d982773e3360381d138`
- Candidate: `60523a7d915ce8af1b0d57313778304f2d1641d0`

## Goal and scope

Clear CI's production dependency audit by updating the DOMPurify resolution under jsPDF 4.2.1. The task owns `pnpm-lock.yaml`, the receiver acknowledgement and this return handoff.

## Proof of done

Local checks ran on Ubuntu 24.04.5 LTS (Linux x86_64), Node 26.12.0 and pnpm 10.32.1. The baseline shares the pinned base's lockfile, workspace configuration and package manifests. After the diff review, I reran the candidate checks against the same SHA.

| Acceptance criterion | Tested SHA | Check | Result | Evidence |
| --- | --- | --- | --- | --- |
| Reproduce the audit failure | `e1798da` | `pnpm audit --prod --audit-level=high` | fail (expected) | Exit 1. One high and one moderate finding. Full output below. |
| Clear the production audit | `60523a7` | `pnpm audit --prod --audit-level=high` | pass | Exit 0. No known vulnerabilities found. |
| Resolve DOMPurify ≥3.5.0 within the existing range | `60523a7` | `pnpm install --frozen-lockfile` and inspect the installed jsPDF dependency | pass | jsPDF 4.2.1 declares optional `dompurify: ^3.3.1` and resolves DOMPurify 3.5.1. |
| Limit dependency changes to DOMPurify | `60523a7` | `git diff --stat e1798da..60523a7` and `git diff --check origin/main...60523a7` | pass | The lockfile diff below contains every changed dependency entry. |
| Full workspace verification | `60523a7` | `pnpm build`, `pnpm lint`, `pnpm lint:test`, `pnpm test:run`, `pnpm --filter @pepperhorn/chordl-react build:site` | pass | All exited 0. 3,027 tests across 163 files passed. |
| Packed board consumer | `60523a7` | `node scripts/verify-board-package.mjs` | pass | Packed editor and player SSR, exports, stylesheet scoping, consumer type-check and Vite build passed. |
| Board PDF export | `60523a7` | `pnpm --filter @pepperhorn/chordl-board test:run test/pdf-size.test.ts test/lazy-export.test.tsx test/export-chrome.test.tsx` | pass | 11 tests across 3 files passed. The tests cover real jsPDF bitmap compression, lazy loading and saving under the board filename, and capture styling. |
| Baseline board PDF export | `e1798da` | Focused PDF/export tests | not run | The dispatch asks for PDF proof on the candidate. The baseline run reproduces the audit failure. |

## Lockfile evidence

```text
$ git diff --stat e1798da..60523a7
 pnpm-lock.yaml | 8 ++++----
 1 file changed, 4 insertions(+), 4 deletions(-)
```

- `packages.dompurify@3.4.17` becomes `packages.dompurify@3.5.1` with the published tarball integrity.
- `snapshots.dompurify@3.4.17` becomes `snapshots.dompurify@3.5.1`.
- `snapshots.jspdf@4.2.1.optionalDependencies.dompurify` changes from `3.4.17` to `3.5.1`.

## Production audit before (exit 1)

```text
$ pnpm audit --prod --audit-level=high
┌─────────────────────┬────────────────────────────────────────────────────────┐
│ high                │ DOMPurify SAFE_FOR_TEMPLATES bypass: nested <form>     │
│                     │ makes a template expression reassemble when sanitized  │
│                     │ output is reparsed                                     │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Package             │ dompurify                                              │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Vulnerable versions │ <3.5.0                                                 │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Patched versions    │ >=3.5.0                                                │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Paths               │ packages__chordl-board>jspdf>dompurify                 │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ More info           │ https://github.com/advisories/GHSA-hrxw-jjj6-2g2j      │
└─────────────────────┴────────────────────────────────────────────────────────┘
2 vulnerabilities found
Severity: 1 moderate | 1 high
```

## Production audit after (exit 0)

```text
$ pnpm audit --prod --audit-level=high
No known vulnerabilities found
```

## Decisions made

`pnpm update dompurify --recursive --depth Infinity --lockfile-only` selected 3.5.1 and refreshed several unrelated Babel entries. I reverted the Babel edits and confirmed the resulting lockfile with a frozen install. The pre-push diff review found no further edits to make.

## Known gotchas and follow-up

Build the workspace before running checks that resolve sibling packages from `dist`. The 0042 precedent identifies the packed-board command. [0042 return handoff](2026-11-09-0042-audit-transitives--sol-to-lead.md) · GBrain page `conversations/claude-code/2026-11-09/claude-code-2a15a4f3`.

GitHub CI and cross-model review remain for the lead. The implementation has no open questions.
