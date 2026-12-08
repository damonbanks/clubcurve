## Context

The reviewed visual concept uses neutral panels, a slim icon sidebar, one chart beside a single averages panel, and a full-width mobile summary.

## Goals / Non-Goals

- Implement the reviewed layout using actual selected club data and the existing date ranges.
- Preserve date bucket boundaries, empty buckets, signed offline values, observation counts, and dark mode.
- Keep the existing routes and import workflow.

## Decisions

- Use desktop shell CSS for the sidebar and retain the existing mobile dialog.
- Use the existing dashboard query and Recharts series. Default the selected chart date to the most recent bucket with measurements. Support bar selection and a labeled native date picker when multiple dates are selectable.
- Show exact selected values beside the date beneath the chart. Use existing hover tooltips for exploration. Reorder the same summary panel above the chart on mobile and show per-metric coverage if it differs from the shared total.

## Risks / Trade-offs

The desktop sidebar consumes horizontal space. Collapse to the approved mobile layout below the desktop breakpoint and verify no page-level horizontal overflow.
