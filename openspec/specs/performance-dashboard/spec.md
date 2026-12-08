# performance-dashboard Specification

## Purpose

Help the golfer compare measured distance and directional tendency for each physical club across imported practice sessions.

## Requirements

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

### Requirement: Present a responsive performance workspace
The dashboard SHALL display desktop navigation in a sidebar and place the distance chart beside a single club averages panel. On narrow screens, the application SHALL use a hamburger drawer for navigation and place the full-width averages panel above the chart.

#### Scenario: Open the dashboard at desktop and phone widths
- **WHEN** the golfer opens the dashboard on a desktop
- **THEN** the chart and averages appear side by side, with navigation in a separate sidebar
- **WHEN** the golfer opens it on a phone
- **THEN** the club picker remains swipeable and averages appear above the chart without horizontal page overflow

### Requirement: Inspect a selected chart date
The dashboard SHALL highlight the most recent bucket with distance measurements by default. The golfer SHALL be able to select another measured bucket from the chart or a keyboard-accessible date control. The selected carry and total SHALL appear below the chart.

#### Scenario: Select another measured date
- **WHEN** the golfer chooses an earlier bucket with distance measurements
- **THEN** that bucket is highlighted and the date and exact distance measures update below the chart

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
