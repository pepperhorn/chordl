# Plan NNNN — <Title>

- **Spec:** ../specs/NNNN-<slug>.md
- **Base:** <main branch> @ <commit>
- **Verification (whole item):** `<cmd>`

## Approach
<!-- A short architecture sketch. Link any ADRs. -->

## Verification risks
<!-- Omit if none. If one unknown could invalidate the plan, name the smallest check to run before wider dispatch and what result would change the plan. For each important boundary between tasks, name the contract, the task that owns the integrated check, and when it can run. Include a failure or recovery case. -->

## Tasks
<!-- Each task goes to one worktree and one implementer. Owned files must not overlap between tasks that run in parallel. -->

### T1 — <name>
- **Depends on:** —
- **Route:** implement (default) | implement (alt)
- **Owns:** `src/foo/**`, `tests/foo/**`
- **May read:** anything
- **Acceptance:** AC1, AC2 (from the spec) + task-specific checks
- **Verify:** `<cmd>`
- **Notes / gotchas:**

### T2 — <name>
- **Depends on:** T1

## Merge order
T1 → T2

## Risks
