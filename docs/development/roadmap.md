# Original product scope and verification status

This inventory retains the original delivery scope. Accepted current behavior and scenarios live in [canonical specifications](../../openspec/specs). The later items below are carried forward as product intent for future OpenSpec changes.

| Area | Accepted and implemented | Carried forward |
| --- | --- | --- |
| CSV ingestion and clubs | Square Golf adapter, multi-file preview, dynamic physical clubs, date and timezone confirmation, recoverable row issues, provenance and raw archives, idempotent replay, overlap review, and session deletion with CSV retention. | Import reprocessing. |
| Shot measurements | Canonical nullable names and units, directional normalization, raw values, Square club-delivery availability, face-to-path, absolute offline distance, roll, and reported or calculated smash factor. | Verify the remaining Square CSV units and sign conventions as source evidence becomes available. |
| Performance dashboard | Club and rolling-period filters, remembered club selection, distance trends, previous-period comparisons, shot-weighted accuracy and club delivery summaries, and sample standard deviations with observation counts. | Session and club comparisons, practice frequency, consistency trends, further statistics, session-weighted alternatives, moving averages, and additional or custom periods. |
| Advanced analysis | Covered by future capability changes. | Carry-versus-reported-offline dispersion, distributions, club gapping and percentile overlap, historical targets, shot quality thresholds, manual overrides, inclusion controls, and display preferences. |
| Operations | Local Docker/SQLite, health, structured logs, deployment instructions, and persistent source files. | Transactionally consistent backup and restore scripts, restore rehearsal on another host, and additional overlap and operational hardening. |

Shelved ideas from the original brief include additional launch monitors, Bluetooth or automated ingestion, multiple users or authentication, equipment comparison, recommendations, AI or video analysis, wedge matrices, on-course tracking, and a PostgreSQL migration.
