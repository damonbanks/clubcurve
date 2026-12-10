# performance-dashboard Specification

## Purpose

Help the golfer compare measured distance and directional tendency for each physical club across imported practice sessions.

## Requirements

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

### Requirement: Show shot-weighted distance metrics
The dashboard SHALL show average carry, average total, and signed average offline distance using all available measurements for each metric in the selected club and period. It SHALL show the total shot count and each metric's observation count, display distances to one decimal place, and prefix non-centered offline results with L or R.

#### Scenario: Compare sessions with different shot counts
- **WHEN** the selected period contains sessions with different shot counts and measurements missing from some records
- **THEN** each available shot measurement contributes equally to its metric, unavailable measurements do not count as zero, and a metric with no observations is unavailable

### Requirement: Chart carry and total over time
The dashboard SHALL plot current average carry and total distance in yards as stacked bars on a date axis. It SHALL group one month by day, three or six months by Monday-start week, and one year by calendar month. Where both distances are available, the bars SHALL use paired measurements to show the interval between their means without counting carry twice.

#### Scenario: Browse a period spanning multiple dates
- **WHEN** the golfer changes the date range
- **THEN** the chart uses the selected bucket size, labels the axis by current date, leaves dates without current measurements empty, and exposes the exact current averages in its tooltip

### Requirement: Present a responsive performance workspace
The dashboard SHALL display desktop navigation in a sidebar and place the distance chart beside a single club averages panel. On narrow screens, the application SHALL use a hamburger drawer for navigation and place the full-width averages panel above the chart.

#### Scenario: Open the dashboard at desktop and phone widths
- **WHEN** the golfer opens the dashboard on a desktop
- **THEN** the title and dropdowns share a compact header above the chart and averages, with navigation in a separate sidebar
- **WHEN** the golfer opens it on a phone
- **THEN** the date and club dropdowns sit side by side below the title, and averages appear above the chart without horizontal page overflow

### Requirement: Inspect a selected chart date
The dashboard SHALL highlight the most recent bucket with current distance measurements by default, or the most recent bucket with previous distance measurements if the current window has none. The golfer SHALL be able to select any bucket with distance measurements in either window from the chart or a keyboard-accessible date control. The chart detail SHALL display the dates and carry and total for both positions, with missing values shown as unavailable.

#### Scenario: Select another measured date
- **WHEN** the golfer chooses an earlier bucket with distance measurements in either window
- **THEN** that position is highlighted and the dates and exact distance measures for both windows update below the chart

#### Scenario: Inspect available data when the other window is empty
- **WHEN** only one window has distance measurements
- **THEN** the chart shows the available series, its measured positions remain inspectable, and the chart identifies which window has no measurements

### Requirement: Summarize accuracy and consistency for the selected period

The dashboard SHALL show average absolute offline distance, roll, and ball speed, plus sample standard deviations for carry, ball speed, and signed offline distance. Each summary SHALL use available observations from the selected physical club and period, with equal weight per shot.

#### Scenario: Distinguish directional bias from miss size

- **WHEN** two selected shots finish 8 yd left and 8 yd right and carry 100 yd and 120 yd, respectively
- **THEN** signed average offline is 0.0 yd, average absolute offline is 8.0 yd, and carry sample standard deviation is 14.1 yd

#### Scenario: Change clubs or rolling periods

- **WHEN** the golfer changes either filter
- **THEN** the new summaries and their observation counts reflect only the selected club and period

### Requirement: Summarize available club delivery

The dashboard SHALL show shot-weighted means for club path, face angle, attack angle, dynamic loft, face-to-path, and smash factor, plus sample standard deviations for club path and face-to-path. Smash factor coverage SHALL distinguish reported and calculated ratios when available.

#### Scenario: Summarize mixed club measurement coverage

- **WHEN** the selected club and period contain 18 valid face-to-path pairs across 88 shots and zero usable smash factors
- **THEN** average face-to-path and its sample standard deviation use 18 observations and smash factor displays as unavailable with zero observations

### Requirement: Show how many shots support each new summary

The dashboard SHALL show the valid observation count and total selected shot count for each accuracy, consistency, or club metric. A mean SHALL require at least one valid observation and a sample standard deviation SHALL require at least two. The dashboard SHALL display unavailable for metrics with insufficient observations.

#### Scenario: One valid club reading

- **WHEN** a selection contains 17 shots and only one valid face-to-path reading
- **THEN** the mean shows that reading with 1 of 17 shots and the standard deviation displays as unavailable with 1 of 17 shots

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

### Requirement: Remember the dashboard club selection
The dashboard SHALL save the physical club chosen from the club dropdown in the current browser. It SHALL display the first available club in this order: the club requested by the URL, the saved club, and the existing default club. If there are no available clubs, the dashboard SHALL show its empty state.

#### Scenario: Return to the dashboard
- **WHEN** the golfer chooses a club and later opens the plain dashboard URL in the same browser
- **THEN** the dashboard displays that physical club with the default date range

#### Scenario: Open a link to another club
- **WHEN** the golfer opens a dashboard URL containing a valid club other than the saved selection
- **THEN** the linked club is active for that visit
- **AND** opening the plain dashboard URL again restores the most recent dropdown selection

#### Scenario: The saved club becomes unavailable
- **WHEN** the golfer returns to the dashboard without a valid club in the URL after the saved club's last session is removed
- **THEN** the dashboard displays the existing default club if shots remain
- **AND** the dashboard displays its empty state if no shots remain
