# Design

## Context

ADR 0001 (Single shot table for the initial product) defines the single-table model. Session history groups shots by `sessionId`. Dashboard performance and the available club list also derive from shot rows. Import receipts live on shots in their associated session. Original CSV bytes live in an immutable hash-addressed archive.

The dashboard currently takes its date range and club from query parameters. Its club list is ordered by name and ID, and its first club is the default.

## Goals / Non-Goals

Reuse the existing shot model, session routes, filters, and import flow. File retention management and cross-browser preference sync are outside this change.

## Decisions

- **Delete from session detail.** Show an accessible confirmation that identifies the session and explains the effect on its shots. Submit through a Next.js Server Action, bind the target session ID, disable repeat submission while pending, and show a retryable error if the database write fails. This keeps the action and its feedback on the session detail page.
- **Use one scoped delete and share SQLite write ordering.** Delete all rows matching the exact session ID in one database operation. Serialize deletion with import commits through the existing in-process write queue. A retry for an absent ID succeeds with zero rows removed. Refresh the session detail, history, and dashboard paths before redirecting to history so prefetched views reflect the deletion.
- **Keep archive and replay behavior tied to their existing storage.** Deleting the rows drops their embedded receipts. Overlap imports reject matches across multiple sessions, so receipts anchored in the deleted session belong to that session. Keep archive files untouched and let a later upload use the existing import flow. This avoids a second database and filesystem operation and preserves the original bytes.
- **Persist the club ID in a browser cookie.** Read a durable first-party cookie during dashboard rendering so a return visit can use the saved selection on the first render. Set it from a Server Action invoked only when the club dropdown changes, validate the club against saved shots, and navigate with the selected club and current range. Resolve the explicit URL club, saved club, and default against the same available club list. Date-range updates and direct links leave the preference intact.

## Risks / Trade-offs

- A club with no remaining shots disappears from the club list because clubs are derived from shots. Check saved and URL IDs against the current list before displaying a club.
- Re-import uses current club mappings and review choices. A previously used club ID with no remaining shots may be recreated under a new ID.

## Migration Plan

Deploy with the current SQLite schema. Browsers without a preference start with the existing default club.
