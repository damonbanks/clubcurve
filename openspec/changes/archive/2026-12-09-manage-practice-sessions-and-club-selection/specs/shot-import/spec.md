## MODIFIED Requirements

### Requirement: Commit idempotent imports
Shot identity SHALL be the confirmed session timestamp in UTC, the physical club ID, and the source shot index. While the imported session is saved, a replay of identical bytes SHALL succeed with the saved session and report unchanged shots, with no duplicate rows or changes to the existing IDs and timestamps. After session deletion, its original CSV archives SHALL remain available and an explicit upload SHALL follow the regular review and commit flow.

#### Scenario: Replay a renamed CSV
- **WHEN** the golfer imports identical bytes under a different filename while the original session is saved
- **THEN** the import reports zero added and zero updated and returns the original session

#### Scenario: Review a conflicting overlap
- **WHEN** a different export includes an existing shot identity with changed measurements
- **THEN** the preview displays the differences and the application requires approval before overwriting them
- **AND** a failed commit leaves the database's shot records intact

#### Scenario: Restore imported data after deletion
- **WHEN** the golfer deletes a session and uploads its original CSV again
- **THEN** the archived CSV bytes remain available and the upload goes through regular review
- **AND** a successful commit restores the imported shots under the normal import rules
