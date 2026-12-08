# Spec Delta

## MODIFIED Requirements

### Requirement: Select a club and rolling period

The dashboard SHALL offer 1 month, 3 months, 6 months, and 1 year in a labeled Date range dropdown beside a labeled physical-club dropdown. The default SHALL be 1 month. These windows SHALL span 30, 90, 180, and 365 local days respectively, including today in the application timezone. Each previous window SHALL span the same number of days immediately before the current window. Both windows SHALL include all imports for the selected club within their dates.

#### Scenario: Switch a period on the dashboard

- **WHEN** the golfer selects any supported period
- **THEN** the dashboard displays the dates of the current and previous windows in the application timezone
- **AND** the selected club remains active

#### Scenario: Choose a club from the dropdown

- **WHEN** the golfer selects a club
- **THEN** the dashboard displays that club's measurements for the currently selected period

#### Scenario: Include the full preceding span

- **WHEN** the golfer selects 3 months
- **THEN** the current window includes days 1–90 and the previous window includes days 91–180, counting today as day 1
- **AND** a shot at the first local midnight of either window belongs to that window only

### Requirement: Chart carry and total over time

The dashboard SHALL plot current average carry and total distance in yards as stacked bars on a date axis. It SHALL group one month by day, three or six months by Monday-start week, and one year by calendar month. Where both distances are available, the bars SHALL use paired measurements to show the interval between their means without counting carry twice.

#### Scenario: Browse a period spanning multiple dates

- **WHEN** the golfer changes the date range
- **THEN** the chart uses the selected bucket size, labels the axis by current date, leaves dates without current measurements empty, and exposes the exact current averages in its tooltip

### Requirement: Inspect a selected chart date

The dashboard SHALL highlight the most recent bucket with current distance measurements by default, or the most recent bucket with previous distance measurements if the current window has none. The golfer SHALL be able to select any bucket with distance measurements in either window from the chart or a keyboard-accessible date control. The chart detail SHALL display the dates and carry and total for both positions, with missing values shown as unavailable.

#### Scenario: Select another measured date

- **WHEN** the golfer chooses an earlier bucket with distance measurements in either window
- **THEN** that position is highlighted and the dates and exact distance measures for both windows update below the chart

#### Scenario: Inspect available data when the other window is empty

- **WHEN** only one window has distance measurements
- **THEN** the chart shows the available series, its measured positions remain inspectable, and the chart identifies which window has no measurements

## ADDED Requirements

### Requirement: Overlay carry and total from the previous period

The distance chart SHALL overlay previous average carry and total on the same axes as the current series and distinguish them in the chart and legend. Each previous bucket SHALL use the current bucket's in-window local dates shifted back by the selected day count. The overlay SHALL apply the same distance averaging rules as the current chart. The tooltip SHALL show the dates and available averages for both positions.

#### Scenario: Align a partial bucket

- **WHEN** a week or month at an edge of the current window has only part of its dates in the window
- **THEN** the previous overlay at that position uses the same number of dates shifted back by the selected day count
- **AND** shots outside either bucket's in-window dates are excluded from that bucket's averages

#### Scenario: Show a sparse previous period

- **WHEN** the previous window has only one measured bucket
- **THEN** the chart shows a visible mark at its aligned position and leaves the other previous positions empty

### Requirement: Compare performance metrics with the previous period

For each displayed distance, accuracy, consistency, and club delivery metric, the dashboard SHALL show the previous value alongside the current value and display change as current minus previous when both values are available. Each period SHALL use its own observation counts and shot total. Comparable values SHALL use the metric's existing calculation, unit, and display precision.

#### Scenario: Compare available shot summaries

- **WHEN** the selected club's current shots average 150.0 yd of carry and its previous shots average 140.0 yd
- **THEN** the carry summary shows both values and a change of +10.0 yd
- **AND** changing clubs or ranges refreshes both values and both periods' measured coverage

#### Scenario: Compare a metric with insufficient observations

- **WHEN** the previous window has only one valid carry reading and the current window has at least two
- **THEN** the previous carry average is available and the previous carry standard deviation is unavailable with one measured shot
- **AND** the carry standard deviation change is unavailable and the current standard deviation remains visible
