## Context

The single Shot table already contains a confirmed UTC session timestamp, physical club identity, and nullable canonical distances.

## Goals / Non-Goals

- Aggregate current data across imports by physical club and rolling period.
- Keep session and import provenance accessible while removing individual-shot presentation.
- Avoid schema and import changes.

## Decisions

- Resolve filters in the dashboard URL and read selected-club observations on the server.
- Use the configured timezone for local-calendar bounds and Monday-start weeks; include the full current local date and clip the edge buckets to the rolling bounds.
- Summaries use the available observations for each metric. Chart buckets use paired carry and total when possible; carry remains visible when a bucket has no paired total. Stack the difference, including a distinct segment if average total is shorter than average carry.
- Send aggregate data only to Recharts. Keep the existing session detail route for import links.

## Risks / Trade-offs

Calendar buckets can be partial at the range boundaries. Include the exact date range above the chart. Signed offline averages represent directional tendency and opposing misses can cancel.
