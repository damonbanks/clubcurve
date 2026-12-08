# Performance dashboard delta

## ADDED Requirements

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
