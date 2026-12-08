## Why

The golfer needs to track a club's performance across practice sessions. The current landing page organizes the experience around imported files and individual shots.

## What Changes

- Make a club-first performance dashboard the home page, with four rolling periods, measured shot averages, and stacked date-bucket charts.
- Keep imports as the ingestion workflow and practice history as a secondary summary. Remove the per-shot display.

## Capabilities

### New Capabilities
- `performance-dashboard`: Over-time distance metrics and date-bucket visualization.

### Modified Capabilities
- `practice-history`: Retain import history summaries and remove individual-shot visualization.

## Impact

Next.js landing page and navigation, server-side analytics over existing shots, Recharts, session detail UI, documentation, and tests. The existing schema and import identities support the change.
