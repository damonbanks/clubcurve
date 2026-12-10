# Shot data model

Phase 1 stores one row per shot in the `Shot` application table. Session and club views group these rows by stable IDs. Multiple shots can share a name, start time, or original index.

| Identity | Purpose |
| --- | --- |
| Row ID | Stable database identity for a shot. |
| `(sessionStartedAtUtc, clubId, sourceShotIndex)` | Unique shot key used for overlap checks and upserts. |
| `(fileHash, sourceRowNumber)` | Location of the source record within an archived file. |
| SHA-256 file hash | Identity of the uploaded bytes, independent of the filename. |

The source index restarts for each club. The compound shot key handles that reuse, including index zero. It uses the confirmed UTC session start. Square's CSV has a session date and time and leaves individual shot timestamps and the session end unspecified.

The row also stores the session's source timezone, source type and mode, location and notes when available, club display name, original club label, and normalized source club key. The metric fields are nullable typed columns. Provenance includes the original filename, adapter version, import time, physical line number, and raw source values. The report and confirmed choices live in `importReceipts` JSON on one shot row. An import that only overlaps saved rows appends its receipt to an existing row.

On a repeat upload with the same bytes, the importer returns the original receipt's session and unchanged row count, including after a later file changed some of those rows. A different file can overlap by shot key. Its preview displays any differing measurements and requires approval to overwrite them. An approved overwrite retains the stable shot ID and original provenance and records the updated reading's source alongside it.

The original files are immutable and stored as `<sha256>.csv` under `data/imports/`. The database transaction commits the linked rows together. An archive write that succeeds before a failed transaction can be reused by a later upload of the same bytes.

Deleting a session removes its shot rows and their import receipts in one SQLite operation. The archived CSVs stay available. Uploading the same CSV again goes through import review and resolves club mappings against the current shot history.
