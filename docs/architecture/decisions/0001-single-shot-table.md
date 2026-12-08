# 0001 · Single shot table for the initial product

**Status:** Accepted

## Context

The application imports multi-club launch-monitor sessions and needs stable physical-club references and repeatable imports. The first release targets one golfer and a local SQLite database.

## Decision

Store one row per shot in one application table. Use the confirmed UTC session timestamp, physical club ID, and source shot index as the unique shot key. Archive source bytes by hash and keep import provenance with the shot history.

## Alternatives considered

Separate session, club, shot, and import tables would give those concepts independent lifecycles and constraints. A single table is sufficient for the current data lifecycle and analytics.

## Consequences

Session metadata is repeated per shot and summary views group it at read time. Features requiring independent club or import lifecycles may warrant a new architectural decision and migration.

## Related decisions

See the [current data model](../../data-model.md).
