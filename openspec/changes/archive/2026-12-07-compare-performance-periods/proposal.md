# Proposal

## Why

The dashboard shows how a club performed in one date range. An overlay and metric changes will show how that club performed against its previous period while the golfer browses the existing ranges.

## What Changes

- Interpret the 1 month, 3 months, 6 months, and 1 year filters as the last 30, 90, 180, and 365 local days, including today. This changes the start date for selections whose current calendar-month span differs from the proposed day count.
- Compare each range with the immediately preceding range of the same length. For the 3-month selection, the proposed comparison uses days 91–180, counting today as day 1.
- Overlay previous carry and total on the existing distance chart and show the actual source dates when inspecting an aligned chart position.
- Show previous values, shot coverage, and signed changes alongside the current metric summaries. Keep either period readable when the other has limited data.
- Verify the comparison with fixed-clock unit cases and synthetic practice sessions in the test database.

## Capabilities

### New Capabilities

### Modified Capabilities

- `performance-dashboard` covers rolling-period selection, the distance chart, date inspection, and comparisons for distance, accuracy, consistency, and club delivery metrics. Comparisons use the normalized observations and availability rules defined by `shot-measurements`.

## Impact

The dashboard domain aggregation, server read, chart, summary components, and responsive styles will gain comparison support. The selected club and range continue to come from the existing dashboard URL. Both periods use the existing shot history and import provenance.
