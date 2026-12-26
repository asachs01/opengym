# Attribution

**openGym** was created by Duarte Santos. The upstream project is actively maintained at
[github.com/DuarteSantos8/openGym](https://github.com/DuarteSantos8/openGym) (also mirrored /
historically hosted on GitLab). All original design, feature work, and the exercise
tracking/progression engine are his — see the upstream repo for the canonical version with
CI/CD, official Docker images, Android APK builds, and the broader contributor base.

This repository — **asachs01/opengym** — is a working fork used to run our own instance
(typically on Coolify). It tracks upstream releases and keeps a small set of fork-only
deploy/ops preferences on top.

## Upgrade base

This tree is based on upstream release **v1.4.7**
(`DuarteSantos8/openGym` tag `v1.4.7`, commit `30ae44c570373143a8c774d5ed0b056cc6c71c7b`).

## What this fork still adds on top of upstream

Upstream v1.4.7 already ships the features this fork originally built ahead of upstream.
Where shapes differ, we take upstream's implementation and only keep what is still additive:

| Fork feature (historical) | Status on v1.4.7 |
|---|---|
| **OAuth 2.0 Authorization Code + PKCE** for API/MCP clients | **Upstream.** Full OAuth 2.1 for the MCP connector in `api/oauth.js` (discovery, DCR, PKCE S256, refresh rotation, revoke). Paths are under `/api/oauth/*` (not the fork's older `/oauth/*`). |
| **Write-capable MCP** (remote/OAuth) | **Upstream.** Local stdio MCP + optional HTTPS MCP container (`docs/MCP_REMOTE.md`), with write tools (`log_workout`, routines, bodyweight, …). |
| **`opengym_set_today_plan` day override** | **Fork-kept.** Upstream roadmap still lists `override_day` as next; this fork ships `override_day` in `mcp/src/day-plan-tools.js` so that write is not lost. |
| **Equipment profiles** (Home/Gym/…) | **Upstream.** Persisted `equipProfiles` / gym inventory (equipment, machines, bars, sync stamps). |
| **Nginx OAuth + API upstream re-resolve** | **Upstream.** `web/nginx.conf.template` uses Docker DNS `resolver` + variable `proxy_pass`, and proxies OAuth well-known paths to the API. |
| **Coolify / source builds** | **Fork.** `docker-compose.yml` uses local image tags + `pull_policy: build` so Coolify never silently pulls `ghcr.io/duartesantos8/opengym-*:latest`. Committed `.env` keeps `RP_ID` / `ORIGIN` for the Coolify-assigned host. |

## Exercise data

Exercise images/GIFs and metadata live under `catalogue/` (and historically under
[hasaneyldrm/exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset)), per
[NOTICE.md](NOTICE.md).

If Duarte Santos would rather this repository be archived, credited differently, or not exist at
all, please open an issue — this fork exists to run our own instance and contribute improvements
back, not to compete with or fragment the upstream project.
