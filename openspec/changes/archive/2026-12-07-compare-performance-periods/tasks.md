# Tasks

## 1. Date windows and aggregation

- [x] 1.1 Implement the fixed local-day windows in `src/domain/performance.ts`. Update the unit fixtures in `tests/unit/performance.test.ts` to verify all four spans, both inclusive starts, exclusive ends, daylight-saving transitions, and a leap day for **Select a club and rolling period**.
- [x] 1.2 Read the two windows for the selected club through `src/server/performance.ts` and summarize each with the existing calculations. Verify club isolation, boundary assignment, independent shot and observation counts, missing inputs, and paired distances with synthetic observations. Run the existing Square legacy-read integration test for source interpretation.
- [x] 1.3 Produce the aligned distance buckets and actual date labels in `src/domain/performance.ts`. Verify day alignment, partial weekly and monthly buckets, and gaps with fixed-clock unit fixtures for **Overlay carry and total from the previous period**. Update the dashboard data flow in `docs/architecture/overview.md` and the chart and comparison rules in `docs/metrics.md`.

## 2. Dashboard comparisons

- [x] 2.1 Display both date windows and add the labeled previous values, coverage, and signed changes to the existing summaries. Use synthetic sessions through the Playwright test database to verify the +10.0 yd carry example, mixed measurement coverage, and updates on a club or range change for **Compare performance metrics with the previous period**.
- [x] 2.2 Render the overlay, legend, tooltip, and selectable date details in `src/components/performance-chart.tsx`. Use synthetic sessions to verify **Chart carry and total over time**, **Overlay carry and total from the previous period**, and **Inspect a selected chart date**, including gaps, isolated points, current-only and previous-only selections, both periods' real dates, and keyboard and pointer selection.

## 3. Integrated verification

- [x] 3.1 Run `pnpm check`, `pnpm test:e2e`, and `pnpm specs:validate`. Confirm both date windows refresh for all four filters, the selected club remains active, and the comparison fits desktop and phone widths without horizontal page overflow. Use synthetic shot history for the new comparison scenarios.

## Workflow follow-up

- Synchronize the verified delta into the canonical performance dashboard spec and archive the change through OpenSpec.
- Re-run `pnpm specs:validate` after synchronization and archive.
