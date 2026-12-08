# Spec-driven development

| Location | Responsibility |
| --- | --- |
| `openspec/specs/` | Canonical behavior and acceptance scenarios, organized by capability. |
| `openspec/changes/<id>/` | Active proposal, requirement deltas, design, and tasks for one bounded change. |
| `openspec/changes/archive/` | Completed changes for historical reference. |
| `docs/architecture/` | Current technical boundaries and architectural decisions. |
| [Roadmap](roadmap.md) | Earlier product requirements awaiting a verified implementation. |

1. Read only the relevant canonical specs, accepted architectural constraints, and implementation. Use the OpenSpec propose workflow to write the proposal and deltas before coding.
2. Write the design and incremental tasks. Map the scenarios to verification. Present the artifacts and obtain explicit approval before applying the change.
3. Use the OpenSpec apply workflow for the assigned change. Revise and obtain approval if scope, behavior, or architecture materially changes.
4. Use the verify workflow and run the affected tests. Resolve conflicts against the latest canonical specs. Leave incomplete work active.
5. Synchronize and archive the verified change with OpenSpec. Land the implementation, tests, specs, archive, and architecture updates in one logical pull request.

The project pins the official OpenSpec CLI and installs Codex skills under `.agents/skills`, including apply, verify, sync, and archive. Run `pnpm specs:validate` for strict native validation. Use `pnpm exec openspec status --change <id>` to inspect an active change. Internal edits that preserve documented behavior and architectural constraints can use the regular code and test workflow.

For concurrent changes, use isolated Git branches or worktrees. Assign a change ID per contributor, flag overlapping requirements before applying, and revalidate before synchronization. A canonical discrepancy or unresolved conflict should be reported with the affected requirements and consequences. Obtain clarification before changing disputed behavior.
