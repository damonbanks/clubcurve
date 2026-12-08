# Deploy to a UGREEN NAS

Use the NAS Docker engine and a current Docker Compose plugin. The image builds on Linux for the host CPU and uses a Node.js 24 Debian base. Tailscale runs on the host or through its existing subnet router.

## Prepare the host

Place the working tree on the NAS and copy `.env.example` to `.env`. Pick a data directory on native NAS storage. For a NAS with a typical Linux Docker setup, create the directory and give UID and GID 1000 access. The image runs under that user.

```sh
cp .env.example .env
sudo install -d -o 1000 -g 1000 -m 0750 ./data ./data/db ./data/imports
```

Set `GOLF_DATA_DIR` in `.env` if you use a different host path. The mount must exist before startup. Use a dedicated local directory for this application. SQLite's WAL files share the database directory, so the container needs write permission on the directory as well as the database. Use native storage for the live database rather than mounting its directory over SMB or NFS.

## Publish the app

The base configuration publishes port 3000 at `127.0.0.1`. Set `GOLF_BIND_IP` to the NAS LAN IPv4 address for trusted LAN access. If your tailnet reaches that LAN over an existing subnet route, use the same LAN address remotely. For direct access over a Tailscale interface on the NAS, set `GOLF_TAILSCALE_IP` in `.env` to the NAS Tailscale IPv4 address and include the NAS overlay. Set `GOLF_PORT` to use a different published port.

```sh
docker compose config
docker compose up -d --build --wait
```

For a NAS with its own Tailscale address, use the two files together.

```sh
docker compose -f compose.yaml -f compose.nas.yaml config
docker compose -f compose.yaml -f compose.nas.yaml up -d --build --wait
```

Check the rendered port bindings before starting. This is a single-user app with network-based access controls. Keep the published addresses specific, restrict access through the NAS firewall and Tailscale policy, and keep the application port out of router port forwarding. Verify that an approved device reaches the published URL and a device outside the allowed networks cannot connect.

## Check and maintain

Open `http://<configured-address>:<published-port>` and check `/api/health`. A healthy response requires database access. Review startup, migration, and application messages with `docker compose logs golf-analytics`, including the same `-f` options used to start the service.

To upgrade, keep `GOLF_DATA_DIR` pointed at the same storage directory and run the same `up -d --build --wait` command from the updated working tree. The container applies pending migrations before serving requests. Stop and investigate a failed migration using the logs before retrying. Keep a single running application instance per data directory.

The data directory holds `db/golf.db` and the hashed originals under `imports/`. Preserve both when moving the instance. For an online snapshot of a live SQLite database, use the [SQLite backup API](https://www.sqlite.org/backup.html). Automated backup and restore commands are planned for the operational hardening phase.

## Build an image for the UGOS Docker app

With Docker and Buildx installed, run `./build.sh` from the repository root. It builds the checked-in commit (`HEAD`) for a Linux x86-64 NAS, tags the image `clubcurve:<commit>`, and saves `dist/clubcurve-<commit>-amd64.tar`.

For a project using an imported image, upload the archive in UGOS Files, then import it under **Docker → Image → Local → New Image → From NAS**. Update the project's `image:` tag and redeploy with the same data volume and port bindings.
