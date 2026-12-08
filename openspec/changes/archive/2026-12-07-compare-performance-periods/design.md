# Design

## Context

The dashboard reads one club's shot history on the server, calculates summary metrics and distance buckets, and passes bucket values to the Recharts client component. `rollingWindow` currently subtracts calendar months from the local date. `readPerformanceShots` applies the existing interpretation of ambiguous zeros from older Square imports. The [accepted storage decision](../../../../docs/architecture/decisions/0001-single-shot-table.md) supplies the data model for both periods.

## Goals / Non-Goals

Keep comparison arithmetic and date alignment in the dashboard's server-side aggregation. Use the App Router page to render summary values and pass serializable chart values and date labels to the interactive component. The design uses the existing import and shot storage contracts.

## Decisions

### Count local days from tomorrow's midnight

Use the configured application timezone and one evaluation of the current time. Set the current window's exclusive end to the first local midnight after today. Subtract the selected day count to get the current start, use that instant as the previous exclusive end, and subtract the same day count again to get the previous start. Inclusive starts and exclusive ends assign a shot at the shared midnight to exactly one period. Local date arithmetic keeps the intended dates across daylight-saving transitions, when a day can span 23 or 25 hours.

### Read the two periods together and summarize each independently

Query the selected club once across the combined interval through `readPerformanceShots`. Attribute shots to their actual window and reuse the current mean, sample standard deviation, paired-distance, and coverage calculations. Apply the legacy Square correction through the shared read path for both windows. This gives both periods one consistent shot read and keeps source interpretation in the same place as existing analytics.

### Align by elapsed position within each window

Use the existing day, Monday-start week, or calendar-month boundaries on the current axis. Clip the first and last buckets to the current window. Shift the clipped boundaries back by the selected number of local days to get the previous bucket dates. This compares the same number of days at every position, including across a partial month or week. Aggregate each previous shot into the corresponding current-axis bucket and keep its actual source dates available for the tooltip and detail panel. Monthly chart buckets for the year view are display groupings within the fixed 365-day window.

### Overlay previous distances and show summary changes in place

Use a Recharts composed chart with the current stacks and two previous-period lines. Different line patterns and labeled legend entries identify previous carry and total. Draw a marker for isolated values and leave gaps where a previous metric has no observations. Use the existing date control for both series. Current measured buckets take precedence for the initial selection, with a previous measured bucket as the fallback.

Keep current values prominent in the existing summary layout, with a labeled previous value, coverage, and change alongside. Subtract unrounded values before applying the metric's display precision and suppress signed zero. Display signed offline values with the existing L/R formatter and express the delta as a directional shift in yards. The numeric changes communicate the direction and size of differences for metrics such as club path and loft, where the best direction depends on the golfer's goal.

## Risks / Trade-offs

- Different session counts can make comparisons noisy. Display the measured coverage and shot totals for both periods so the golfer can assess the sample sizes.
- An older selection can contain sparse or incomplete records. Keep observed values visible and mark unavailable values and deltas explicitly.
- Two overlaid series add visual density on narrow screens. Let the legend and comparison text wrap and check the existing mobile layout with measurements in both periods.

## Migration Plan

Deploy through the existing application release process. The range change takes effect when the dashboard next loads and uses the saved shot history. A rollback uses the previous application version and the same database.
