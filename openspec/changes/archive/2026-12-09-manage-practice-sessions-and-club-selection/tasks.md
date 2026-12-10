# Tasks

## 1. Practice session deletion

- [x] 1.1 Reuse the existing SQLite write queue for a deletion scoped by session ID. Add an integration case to `tests/integration/import.test.ts` that checks unrelated sessions and their shots, updated performance, repeated deletion, archived CSV retention, and normal re-import. Run the integration suite, including its existing replay and overlap coverage.
- [x] 1.2 Add the confirmation and deletion action to session detail, with pending, failure, and redirect states. Exercise cancel, successful removal from history, the old detail URL, and failed-write feedback. Verify successful deletion also refreshes dashboard data after client navigation.
- [x] 1.3 Document the deletion and re-import lifecycle in `docs/data-model.md` and update the implemented scope in `docs/development/roadmap.md`. Check the descriptions against the verified archive and receipt behavior.

## 2. Dashboard club preference

- [x] 2.1 Persist the dropdown selection in a first-party cookie and resolve available URL, saved, and default clubs in that order. Verify selection survives navigating away and opening the dashboard at its plain URL, and that range changes and direct club URLs preserve their existing behavior.
- [x] 2.2 Add browser coverage in the existing Playwright suites for returning to the dashboard, temporary URL precedence, and fallback after deleting the saved club's last shots. Verify both remaining-club and empty-state outcomes.

## 3. Integrated verification

- [x] 3.1 Run `pnpm check`, the affected Playwright suites, and `pnpm specs:validate`. Map passing tests and direct checks back to all three delta specs.

## Workflow follow-up

- Synchronize the verified delta into the canonical specs and archive this change with OpenSpec.
