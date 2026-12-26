# Coolify deployment notes (asachs01/opengym)

This fork is typically deployed with [Coolify](https://coolify.io) via `docker compose`.

## Required: `RP_ID` and `ORIGIN`

Passkeys (WebAuthn) bind to the exact hostname. Set both in `.env` to the Coolify-assigned
public host (HTTPS in production):

```bash
RP_ID=your-app.example.com
ORIGIN=https://your-app.example.com
RP_NAME=openGym
```

A mismatch between the browser URL and these values is the usual cause of "passkey login
fails after redeploy".

This repo may ship a committed `.env` with the current Coolify sslip.io / domain values so a
redeploy does not fall back to `localhost`. Update those values whenever Coolify changes the
FQDN, then redeploy.

## Always build from this tree

`docker-compose.yml` in this fork:

- Names images `opengym-api:local`, `opengym-web:local`, `opengym-mcp:local` (not GHCR).
- Sets `pull_policy: build` so Compose builds from the Dockerfile contexts instead of
  pulling `ghcr.io/duartesantos8/opengym-*:latest`.

Upstream's compose lists both `image: ghcr.io/...` and `build:`. Without `--build`, Coolify
(or a plain `docker compose up -d`) can pull the prebuilt upstream image and **drop fork-only
changes** (for example the MCP `override_day` tool). Do not restore the GHCR image lines
unless you intentionally want pure upstream images.

## Optional MCP over HTTPS

Upstream's remote MCP (OAuth + scoped tokens) is off by default. To enable:

```bash
COMPOSE_PROFILES=mcp
MCP=on
```

See [MCP_REMOTE.md](MCP_REMOTE.md). OAuth discovery and `/api/oauth/*` are proxied by
`web/nginx.conf.template` (resolver + variable `proxy_pass`, same fix this fork originally
carried for Coolify redeploys).

## Data

Back up `./data` (users, passkeys, per-user state, session secret, uploads). After upgrading
from the v1.2.4-era fork, existing `state-*.json` / `db.json` continue to load; equipment
profiles and OAuth client rows from the old shape are compatible with upstream's expanded
fields (unknown keys are ignored; new defaults fill in on first save).
