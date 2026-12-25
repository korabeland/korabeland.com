# Commit checks review

- **Base:** default branch
- **Passes run:** two independent Gemini reviews of the whole diff, without the baseline pictures: the change, then the fixes from the first pass
- **Outcome:** four findings, three applied and one left as it is; the second pass found nothing

The Codex loop did not run. Codex had reached its usage limit, so a Gemini model reviewed the change instead.

## Findings

1. **Medium, applied.** An install in a copy without its own `.git` wrote the hooks setting into whatever repository surrounded it. The `prepare` script now runs only where `.git` exists, as a folder or as a worktree's file.
2. **Medium, applied.** The tests installed only from the main clone, so an install from a worktree could have broken unseen. They now install from a worktree and commit in both.
3. **Medium, applied.** Only a failing `pnpm knip` was tested. A failing `pnpm verify` and a staged log file are now tested too.
4. **Low, left as it is.** The stale-base hook test is skipped on a computer without a `timeout` program, because the guard itself skips there. CI has `timeout`, so the test runs on every pull request.

## Verification

- `pnpm verify`, `pnpm knip`, `pnpm test` and `pnpm audit --prod --audit-level=high`: passed.
- The screenshot tests of the five pages with refreshed pictures passed.
- With the hook file not executable, the hooks setting missing, or any one of six other breaks, at least one hook test failed. Restored, they passed ten runs in a row.
- In a fresh clone, one install switched the hook on. Commits in the clone and in a worktree ran the checks, and a badly formatted file, a build log and a base 11 commits behind were each refused.
