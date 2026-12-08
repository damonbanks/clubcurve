# Proposal

## Why

The dashboard shows distance averages, while the original brief also calls for measuring accuracy, consistency, and club delivery. Two recent 7-iron exports contain club delivery data, and one mixes populated readings with all-zero rows that currently distort coverage and would distort the new statistics.

## What Changes

- Show average absolute offline distance, average roll, average ball speed, and the sample standard deviations of carry, ball speed, and signed offline distance.
- Show average club path, face angle, attack angle, dynamic loft, face-to-path, and smash factor, plus the sample standard deviations of club path and face-to-path. Show the valid shot count for each metric.
- Calculate face-to-path, roll, and absolute offline from the same shot. Use reported smash factor where valid and use paired positive speeds as a fallback.
- Treat unconfirmed all-zero Square club-delivery rows as unavailable for club-delivery analysis, including in existing imports. Keep genuine zero readings alongside other populated club-delivery values.
- Use the existing club and period filters for the new summaries. Metric trend charts, two-dimensional dispersion, and target-based scoring remain follow-up work.

## Capabilities

### Modified Capabilities

- `shot-measurements` adds derived metric definitions and specifies the Square row-level availability rule.
- `performance-dashboard` adds selected-period accuracy, consistency, and club-delivery summaries with coverage.

The existing `shot-import` requirements cover preview and provenance. The new measurement rule supplies an additional preview warning through that workflow.

## Impact

The Square adapter, dashboard data query and summaries, metric documentation, and focused tests. Calculations use the existing shot table and archived source provenance.
