# Evidence — procura e correção de bugs

Backend-only changes: no UI/page rendered, so no screenshots (`.vibe-code/evidence/` has no captures).

## Bugs fixed

1. `src/api/server.ts` — a caller-controlled malformed `Host` header threw in `new URL()` before the error boundary. Pre-fix reproduction with `Host: "bad host"`:
   `UNHANDLED Invalid URL` (unhandled rejection). Now the URL is parsed against a constant base and the handler has a rejection guard; regression test in `src/__tests__/api.test.ts`.
2. `src/dev-watch.ts` — `DEV_BRIEF` published a pending row and sent the custom vote card directly, so the next outbox flush sent a second generic Telegram card. It now owns the row through `processNotification`; regression test in `src/__tests__/dev-watch.test.ts`.
3. `src/agent/model-key.ts` — trailing model variants (`Sonnet`, `Haiku`, `Opus`, `Fable`) were not part of the key, so `Claude 3.5 Sonnet` and `Claude 3.5 Haiku` merged as duplicates. Regression test in `src/__tests__/curation.test.ts`.
4. `src/agent/title-grounding.ts` — `lowerFirst` lowercased CamelCase brand names (`GitHub` -> `gitHub`, `OpenAI` -> `openAI`) when joining replacement headlines. Regression test in `src/__tests__/title-grounding.test.ts`.

## Checks run

| Command | Real result |
| --- | --- |
| `npx vitest run src/__tests__/curation.test.ts src/__tests__/title-grounding.test.ts src/__tests__/api.test.ts src/__tests__/dev-watch.test.ts` | `Test Files 4 passed (4)`, `Tests 53 passed (53)` |
| `npm test` | `Test Files 57 passed (57)`, `Tests 546 passed (546)` |
| `npm run lint` | `Checked 165 files`, `Found 8 warnings` (pre-existing unused imports/dead code; no errors) |
| `npm run build` | `tsc` + asset copy completed, exit 0 |
| `semgrep scan --config auto --quiet --error src` | 3 findings: dynamic `RegExp` built from escaped literals (`rank.ts`, `skill-week/artifacts.ts`, `reconcile.ts`); no exploitable interpolation |
| `trivy fs . --scanners vuln --quiet` | npm `package-lock.json` 0, `desktop/package-lock.json` 0; `desktop/src-tauri/Cargo.lock` 2 MEDIUM pre-existing (`cookie` 0.18.2, `glib` 0.18.5), not touched by this change |

## Notes

- No dependency changes and no secret values were read or printed.
- `node_modules/` is untracked in this workspace; it is ignored by `.gitignore`.
