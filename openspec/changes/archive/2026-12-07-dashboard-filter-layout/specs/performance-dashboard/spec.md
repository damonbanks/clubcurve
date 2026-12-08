## MODIFIED Requirements

### Requirement: Select a club and rolling period
The home dashboard SHALL offer rolling periods of 1 month, 3 months, 6 months, and 1 year, followed by a labeled physical-club dropdown. The default SHALL be 1 month. Filters SHALL combine data across all imports for the selected club and period.

#### Scenario: Switch a period on the dashboard
- **WHEN** the golfer selects any supported period
- **THEN** the dashboard includes its rolling calendar range through today in the application timezone
- **AND** the selected club remains active

#### Scenario: Choose a club from the dropdown
- **WHEN** the golfer selects a club
- **THEN** the dashboard displays that club's measurements for the currently selected period

### Requirement: Present a responsive performance workspace
The dashboard SHALL display desktop navigation in a sidebar and place the distance chart beside a single club averages panel. On narrow screens, the application SHALL use a hamburger drawer for navigation and place the full-width averages panel above the chart.

#### Scenario: Open the dashboard at desktop and phone widths
- **WHEN** the golfer opens the dashboard on a desktop
- **THEN** the chart and averages appear side by side, with navigation in a separate sidebar
- **WHEN** the golfer opens it on a phone
- **THEN** the date presets sit above the dropdown, and averages appear above the chart without horizontal page overflow
