# Shot import

## Purpose
Feed an extensible practice history from launch-monitor CSV exports.

## Requirements

### Requirement: Review and normalize Square Golf exports
The application SHALL preview supported Square Golf CSV files one at a time in a multi-file queue, with editable session metadata, club mappings, measurement availability, and validation issues. It SHALL skip blank and summary rows while preserving source row numbers and original values.

#### Scenario: Import a multi-club Square export
- **WHEN** the golfer previews a supported CSV containing restarted shot indexes and Average and Deviation rows
- **THEN** the preview counts the shot records by club and excludes the summary rows
- **AND** valid rows with source issues elsewhere in the file require the golfer to confirm skipping invalid rows

### Requirement: Resolve physical clubs and preserve provenance
The importer SHALL reuse saved club mappings, normalize known aliases, and create clubs for previously unseen labels at commit. The golfer SHALL be able to choose a different physical club, including two physical clubs of the same type. The original bytes and normalized rows SHALL remain available on successful import.

#### Scenario: Discover and reuse clubs
- **WHEN** the golfer imports a new club label, then imports another session with the same label
- **THEN** the first import creates a stable club identity and the second can reuse it
- **AND** a known alias such as P-Wedge is presented as Pitching Wedge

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
