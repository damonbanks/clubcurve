# Proposal

## Why

Golfers need to remove unwanted practice sessions and resume reviewing the club they last selected when they return to the dashboard.

## What Changes

- Add a confirmed delete action on practice session detail. Deleting a session removes its shots from history and dashboard calculations and retains the original CSV archives.
- Allow deliberate re-import through the regular import flow after deletion.
- Remember the dashboard club selected from the dropdown in the same browser. A valid club in a dashboard URL takes precedence for that visit.

## Capabilities

### New Capabilities

### Modified Capabilities

- `practice-history` gains session deletion and defines its effects on history and analytics.
- `shot-import` scopes unchanged replay to saved sessions and defines re-import after deletion.
- `performance-dashboard` restores the last club selected from the dropdown when opening the dashboard without a valid club in the URL.

## Impact

Session detail, SQLite shot writes, CSV replay behavior, and dashboard filter navigation are affected. Clubs and import receipts continue to derive from shot rows under ADR 0001. The dashboard preference is stored in the browser.
