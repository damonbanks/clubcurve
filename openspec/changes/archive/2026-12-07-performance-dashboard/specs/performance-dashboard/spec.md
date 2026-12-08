## ADDED Requirements

### Requirement: Select a club and rolling period
The home dashboard SHALL provide a horizontally swipeable physical-club selector above the rest of the dashboard and offer rolling periods of 1 month, 3 months, 6 months, and 1 year. The default SHALL be 1 month. Filters SHALL combine data across all imports for the selected club and period.

#### Scenario: Switch a period on the dashboard
- **WHEN** the golfer selects any supported period
- **THEN** the dashboard includes its rolling calendar range through today in the application timezone
- **AND** the selected club remains active

### Requirement: Show shot-weighted distance metrics
The dashboard SHALL show average carry, average total, and signed average offline distance using all available measurements for each metric in the selected club and period. It SHALL show the total shot count and each metric's observation count, display distances to one decimal place, and prefix non-centered offline results with L or R.

#### Scenario: Compare sessions with different shot counts
- **WHEN** the selected period contains sessions with different shot counts and measurements missing from some records
- **THEN** each available shot measurement contributes equally to its metric, unavailable measurements do not count as zero, and a metric with no observations is unavailable

### Requirement: Chart carry and total over time
The dashboard SHALL plot average carry and total distance in yards as stacked bars on a date axis. It SHALL group one month by day, three or six months by Monday-start week, and one year by calendar month. Where both distances are available, the chart SHALL use paired measurements to show the interval between their means without counting carry twice.

#### Scenario: Browse a period spanning multiple dates
- **WHEN** the golfer changes the date range
- **THEN** the chart changes its bucket size, labels buckets by date, leaves dates without measurements empty, and exposes the exact averages in its tooltip
