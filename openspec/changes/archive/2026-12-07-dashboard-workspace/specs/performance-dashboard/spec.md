## ADDED Requirements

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
