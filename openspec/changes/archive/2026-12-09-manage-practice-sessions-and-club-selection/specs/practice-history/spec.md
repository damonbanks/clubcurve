## ADDED Requirements

### Requirement: Delete a practice session
The session detail SHALL offer a delete action that requires confirmation. A confirmed deletion SHALL atomically remove all shots belonging to that session. Performance results SHALL exclude those shots.

#### Scenario: Confirm session deletion
- **WHEN** the golfer confirms deletion from session detail
- **THEN** the application returns to practice history with the session absent
- **AND** the former detail URL is unavailable
- **AND** dashboard counts, summaries, and charts exclude the deleted shots, while other sessions retain their shots

#### Scenario: Cancel session deletion
- **WHEN** the golfer cancels the confirmation
- **THEN** the session detail and its shots remain available

#### Scenario: Retry a completed deletion
- **WHEN** a confirmed delete request is retried after the session was removed
- **THEN** the golfer returns to practice history and every other session retains its shots

#### Scenario: Deletion fails
- **WHEN** a confirmed deletion fails to commit
- **THEN** the application reports the failure on session detail and the session's shots remain available for retry
