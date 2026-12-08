# ClubCurve

**Self-hosted golf practice analytics for Square Golf CSV exports.** Import a session and see how far each club carries, which way you tend to miss, and how consistent your shots are over time. Your shot history and original CSVs stay on the machine running the app.

![ClubCurve dashboard showing carry and total distance across six simulated practice sessions](docs/images/dashboard.png)

*Dashboard preview using synthetic shot data.*

## What you can do

- **Review an import before saving.** Check the session date, time zone, and club mappings. Re-importing an identical file returns the existing session without adding duplicate shots.
- **Compare your clubs.** Filter by club and date range to chart carry and total distance. See the size of a typical miss and whether your shots tend to finish left or right of the target line.
- **Explore consistency and club delivery.** View carry and ball-speed variation, club path, face-to-path, smash factor, and other metrics when the export includes the required readings. Each summary shows how many shots support it.
- **Revisit practice sessions.** Browse your session history, club breakdowns, and import reports.

## Quick start with Docker

With Docker and Compose installed, clone the repository and start ClubCurve.

```sh
git clone https://github.com/damonbanks/clubcurve.git
cd clubcurve
cp .env.example .env
mkdir -p data/db data/imports
docker compose up -d --build --wait
```

Open [http://localhost:3000](http://localhost:3000) and select **Import CSV**. Use a Square Golf export or try the [synthetic sample CSV](tests/fixtures/imports/square/synthetic-round.csv). If the sample falls outside the dashboard’s date range, set a recent session date in the import preview.

The default setup listens on the Docker host’s loopback address. For a Linux host or UGREEN NAS, the [deployment guide](docs/deployment.md) covers storage permissions, private LAN and Tailscale access, health checks, and upgrades. This is a single-user app without a built-in sign-in, so restrict network access to trusted devices.

## Storage and backups

Back up the SQLite database at `data/db/golf.db` and the original CSVs under `data/imports/`. Docker mounts `data/` from the host so those files persist across container replacements. See the [deployment guide](docs/deployment.md#check-and-maintain) for taking a snapshot of a running database.

## Develop locally

Use Node.js 24 or 26 and the pnpm version pinned in `package.json`. From the repository root, create a local environment file and writable storage.

```sh
cp .env.example .env
mkdir -p data/db data/imports
pnpm install --frozen-lockfile
pnpm db:generate
pnpm db:deploy
pnpm dev --hostname 127.0.0.1
```

Before submitting a change, run the checks and browser tests.

```sh
pnpm check
pnpm specs:validate
pnpm format:check
pnpm exec playwright install chromium
pnpm test:e2e
pnpm build
```

Use synthetic fixtures for tests and bug reports. You can also point `SQUARE_SAMPLE_PATH` at a compatible private sample for local testing. Keep personal exports and databases outside commits.

## Design

- [Application architecture](docs/architecture/overview.md)
- [Shot table and import identity](docs/data-model.md)
- [Metric definitions](docs/metrics.md)
- [Import adapters](docs/import-adapters.md)
- [Canonical capabilities](openspec/specs)
- [Spec-driven development](docs/development/spec-driven-development.md)

## License

[MIT](LICENSE).
