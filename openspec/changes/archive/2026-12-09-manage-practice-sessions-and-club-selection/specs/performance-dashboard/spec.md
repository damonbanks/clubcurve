## ADDED Requirements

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
