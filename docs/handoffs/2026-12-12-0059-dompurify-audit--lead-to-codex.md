# Handoff: 0059 — CI audit: bump dompurify ≥3.5.0 (lead → codex)

- **Date:** 2026-12-12
- **Type:** quick
- **Ledger:** 0059
- **Branch:** orch/0059-dompurify-audit · **Worktree:** created by T3
- **Base commit:** 7179a22
- **Status:** closed

## Goal
CI's `pnpm audit --prod --audit-level=high` fails on main: dompurify 3.4.17 (path `packages__chordl-board>jspdf>dompurify`) has a high advisory, patched in >=3.5.0. jspdf 4.2.1 declares `dompurify: ^3.3.1` (optional), so a lockfile-only update should resolve it (same approach as 0042, PR #109). No `overrides`, no package.json changes unless the lockfile route is impossible — if so, stop and report.

## Files you own
- `pnpm-lock.yaml` only (plus your ack and return handoff `docs/handoffs/2026-12-12-0059-dompurify-audit--codex-to-lead.md`).

## Acceptance criteria
- [ ] `pnpm audit --prod --audit-level=high` exits 0 (record the before/after output).
- [ ] dompurify resolves to >=3.5.0; no other package versions change beyond what that requires (show `git diff --stat` and the changed lock entries).
- [ ] Full verify passes, and the packed board/PDF tests still pass.

## Verify with
```bash
pnpm update dompurify --recursive --depth Infinity   # or equivalent lockfile-only update
pnpm install --frozen-lockfile
pnpm audit --prod --audit-level=high
pnpm build && pnpm lint && pnpm test:run && pnpm --filter @pepperhorn/chordl-react build:site
```
Must-not-break: chordl-board PDF export (jspdf) tests — record they pass on the candidate.

## Receiver ack

I’ll update the locked DOMPurify version under jsPDF to a patched release within its existing range. I’ll capture the production audit before and after, check the lockfile diff, and run the full workspace, packed-board and PDF export checks before opening the draft PR. If the lockfile-only update cannot satisfy the audit, I’ll report the blocker. The 0042 precedent identifies the packed-board check. [GBrain: conversations/claude-code/2026-11-09/claude-code-2a15a4f3]
