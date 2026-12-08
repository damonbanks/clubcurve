# Local deployment

## Purpose
Run the single-user application and retain the user's data on local infrastructure.

## Requirements

### Requirement: Run a self-hosted application
The application SHALL be operable in one Docker container using its persistent SQLite database and original export archive on local storage. It SHALL run as a non-root process, apply migrations on startup, and support local and explicitly configured trusted LAN and Tailscale access without requiring external cloud services.

#### Scenario: Recreate the container
- **WHEN** a healthy container is replaced with its data directory retained
- **THEN** the shot history and original CSV archives remain available and the health endpoint verifies database access
