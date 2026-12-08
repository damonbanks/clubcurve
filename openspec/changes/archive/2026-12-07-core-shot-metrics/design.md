# Design

## Context

See [the proposal](proposal.md) for scope. The dashboard reads normalized rows for a selected physical club and period. Square's current zero check runs per column. Once a column contains a nonzero reading, the adapter accepts zero readings elsewhere in that column.

The five saved sessions contain 132 shots across five physical clubs. The 7-iron selection has 88 shots. The Dec 5 sessions at 10:57 a.m. and 11:29 a.m. each contain 17 shots. The first has one populated club-delivery row and 16 all-zero tuples. The second has 17 populated tuples, including a shot with a zero path and other populated club readings. The proposed rule yields 18 usable face-to-path pairs across the 88 shots. The saved imports have no positive club speed or usable reported smash factor.

## Goals / Non-Goals

- Derive metrics from SQLite rows at query time under ADR 0001, Single shot table for the initial product.
- Apply the same Square club-data availability rule to new and existing data. Keep the current import replay and overlap semantics.
- Limit the dashboard addition to selected-period summaries. Keep the distance chart and its bucket calculation as the existing view of paired carry and total.

## Decisions

1. **Recognize the Square placeholder pattern at the source boundary.** Put the row predicate beside the Square metric rules and share it with the read-time compatibility path. Require all four source cells to be present and parse as zero. This includes L/R-prefixed zero in the target-relative fields. Preserve each explicitly confirmed zero. A nonzero club reading anywhere in the tuple leaves isolated zeros to the existing field rules. A per-field zero filter would discard valid centered readings, and a per-file check misses the intermittent case.

2. **Apply the rule on new imports and on analytics reads.** New imports save unavailable club measurements as null, keep raw cells, and include an aggregated row count in the preview. For already saved rows, use the effective readings' raw values and file hash from the latest source when a conflict overwrite supplied the readings. Otherwise use original provenance. Only candidate Square rows need the compatibility check. Look up the candidate files' existing receipt confirmations as a batch or cache the result per file within the request. Use a read-time interpretation to preserve shot identities and avoid a migration or reimport.

3. **Calculate summaries from shot-level observations.** Calculate absolute offline, face-to-path, and roll from finite same-shot values. Require nonnegative carry and total for roll, and keep the signed difference, including zero. Prefer a finite positive reported smash factor, then a finite ratio of positive normalized speeds from that shot. Count the source of each usable ratio. Compute sample standard deviation with the n−1 denominator from the unrounded eligible values. Use the same signed offline sample for the existing directional mean and the lateral standard deviation. Keep the chart stack separate from the signed average roll.

4. **Keep definitions together and present coverage in the dashboard.** Define derived labels, input requirements, units, precision, and result origin in the analytics layer while retaining the measured-field registry as the import contract. Reuse its units and display precision for measured metrics. Add grouped accuracy, consistency, and club statistics below the current workspace using the existing filters. Show coverage as valid shots out of selected shots. For an available smash summary show the reported and calculated counts. Document the formulas, zero handling, and sample size in the metric reference.

## Risks / Trade-offs

- An actual all-zero club-delivery tuple remains ambiguous. The existing per-metric confirmation provides an explicit way to count a credible zero, and the raw cells remain available.
- One import has only one usable club-delivery row. Show its mean and coverage and display its sample standard deviation as unavailable for a selection containing that row alone.
- An export can report total below carry. Keep the signed arithmetic result visible in average roll and leave the paired distance chart's treatment of shorter total intact.
- The recent exports also contain raw values in some fields whose CSV units or signs are unverified. Their availability follows the existing adapter policy.

## Migration Plan

Deploy the adapter and dashboard together. Existing SQLite rows and receipts stay in place. The query applies the compatibility rule immediately. The change can be reverted without a schema rollback.
