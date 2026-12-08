# Architecture overview

One Next.js App Router process serves the dashboard, practice history, and import workflow. Prisma handles server-side SQLite access. The Docker image runs migrations before starting the standalone server.

| Area | Responsibility |
| --- | --- |
| Import UI and endpoints | Queue CSVs, validate multipart requests, preview metadata and measurements, and collect confirmations. |
| Vendor adapters | Detect exports and normalize measurements, units, directions, and missing values. |
| Import service | Resolve clubs and session metadata, compare shot identities, archive source files, and commit SQLite transactions. |
| Dashboard | Read normalized shots for one physical club across the current and previous local-day windows. Render separate server-side metric summaries and send aligned distance buckets to Recharts. |
| Practice history | Group shots into session summaries for provenance and import follow-up. |
| Metric definitions and analytics | Define canonical measurements and derive shot-level metrics and consistency from the available observations. |

Imports write to the same shot history that analytics reads. The original file is archived by SHA-256. The dashboard uses the confirmed UTC session timestamp for date filtering, converted through the configured application timezone. Session data and chart data are read on the server. Chart rendering and import review are interactive client components.

For older Square imports, the dashboard checks the effective raw club-delivery cells and the corresponding receipt when interpreting ambiguous zeros. This read-time check makes the availability rule apply to existing practice history while retaining the saved shot rows and original archives.

See the [single-table decision](decisions/0001-single-shot-table.md), [data model](../data-model.md), [metric definitions](../metrics.md), and [deployment guide](../deployment.md). Current functional requirements live in [OpenSpec](../../openspec/specs).
