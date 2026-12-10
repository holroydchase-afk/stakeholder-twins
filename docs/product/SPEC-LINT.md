# SPEC-LINT: ESLint config and CI lint step (intake #19)

Goal fit: closes the last open "Done when" item of the Nov 27 engineering standard (HANDOFF: "Lint not added yet"). Skip bigger work: no Prettier, no style rules.
Call: reuse (typescript-eslint recommended preset); build nothing custom.
Lane: config. Touches: non-live (CLI and CI only; the page is unchanged, no republish).

## Scope
Lint `cli/*.ts` and `cli/test/*.ts`. Ignore `node_modules`, `test/fixtures`. No rule fixes beyond making current code pass. Real violations get fixed, not disabled; any disable needs a one-line reason comment.

## Acceptance criteria
- LINT-1 (auto): Given a fresh checkout, then `cli/eslint.config.js` exists, is ESM flat config, and uses `typescript-eslint` `recommended` on `**/*.ts`.
- LINT-2 (auto): Given `cd cli && npm ci`, when `npm run lint` runs, then it exits 0 with 0 errors and 0 warnings (script is `eslint . --max-warnings 0`).
- LINT-3 (auto, red first): Given a temp file `cli/test/fixtures/` copy containing `const x: any = 1; var y = 2;` linted explicitly, then eslint exits 1 (proves the config bites, not just passes).
- LINT-4 (auto): Given `.github/workflows/ci.yml`, then the step `npm run lint` sits directly after `npm run typecheck` and before `npm test`, in the same job, and action SHA pins are untouched.
- LINT-5 (auto): Given `package-lock.json`, then it is updated in the same PR and `npm ci` succeeds on node 22.
- LINT-6 (manual): Given the PR body, then each new devDependency has one line of justification: `eslint` (the linter), `typescript-eslint` (TS parser plus recommended rules; one package, no separate plugin/parser), `@eslint/js` (base recommended preset required by flat config). Nothing else is added; `globals` only if a no-undef error forces it.
- LINT-7 (manual): Given the PR, then `HANDOFF.md` drops "Lint not added yet" and the PR lists every violation found on first run with fix or disable-with-reason.
- LINT-8 (auto): Given the existing suite, then `npm test` and `npm run typecheck` still pass 3x, and `cli/twin.ts` behavior is unchanged.

## Edge cases
- Zero files matched: eslint exits non-zero on an empty pattern, so keep `.` as the target.
- Test files use `node:test` and `tsx`; type-aware rules are off (no `parserOptions.project`), so tests need no tsconfig change.
- Node floor: eslint 9 needs node 18.18+; package engines says >=20, CI uses 22. OK.
- Known risk: `twin.ts` log-hygiene findings (lines 50, 106) are a separate `check-logs.mjs` issue; do not mix into this PR.

## Not doing
Type-aware lint, Prettier, lint of the HTML page, a pre-commit hook, `check-logs.mjs` in CI (each separate, later).

## Next step
qa-tdd: failing tests LINT-1..5 (a node:test reading the files plus spawning eslint), then engineer builds. Owner: qa-tdd, next session.
