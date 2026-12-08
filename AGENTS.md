<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## OpenSpec development

Use `openspec/specs/` as the canonical baseline. Load the assigned change from `openspec/changes/`, the relevant capability specs, and applicable accepted ADRs from `docs/architecture/decisions/`. Expand context only for dependencies and documented cross-capability effects. Read archives and superseded ADRs for historical questions.

Prepare proposal, delta specifications, design, and tasks for review before implementing behavioral or architectural changes. Obtain explicit approval of the change artifacts before applying. Apply only the assigned approved delta and preserve the remaining baseline. Flag conflicts with the affected requirements and consequences, then get clarification before changing disputed behavior. Use separate branches or worktrees for concurrent changes and coordinate overlapping requirements.

Verify scenarios and test results before synchronizing or archiving. Run `pnpm specs:validate`. Synchronize the verified delta and archive the change with OpenSpec, and include the updated architecture where applicable. See `docs/development/spec-driven-development.md` for the workflow.
