---
name: relay-axi
description: Agent-ergonomic Wyolet Relay CLI — seed provider keys from BWS, manage pools and policies, test connectivity, and create relay keys via TOON output. Use whenever the task involves a running Wyolet Relay instance: seeding API keys, checking provider health, managing routing policies, or wiring agents to relay endpoints. Also use when the user mentions "relay-axi", "wyolet relay", "relay key seeding", "relay pools", "relay policies".
---

# relay-axi — Wyolet Relay for agents

Manage a running Wyolet Relay instance: seed provider keys from BWS, list providers/pools/policies, test inference connectivity, and create relay keys. TOON output, secrets never printed.

## Requirements

- A running Wyolet Relay instance (inference + admin API)
- `RELAY_ADMIN_TOKEN` env var (admin bearer token for control API), or pass `--token`
- `RELAY_KEY` env var (relay key for inference tests), or pass `--key`
- For BWS sync: `load-keys.sh` available at `~/.agents/keys/load-keys.sh`

## Quick Reference

```bash
relay-axi providers                      # list catalog providers
relay-axi keys list                      # list host keys (values never shown)
relay-axi keys sync --from-bws           # harvest BWS keys, seed into relay (stored, encrypted)
relay-axi keys sync --from-bws --dry-run # preview what would be synced
relay-axi pools                          # list key pools
relay-axi policy apply -f manifests/     # apply declarative YAML manifests
relay-axi test --all                     # test all providers with seeded keys
relay-axi test --model claude-haiku-5-5  # test a specific model
relay-axi init --bws-project <id>        # init container: harvest BWS, seed relay, verify health
relay-axi key create --principal <uid>   # create a relay key for a user
```

### Global options

| Option | Env var | Default |
|---|---|---|
| `--admin-url <url>` | `RELAY_ADMIN_URL` | `http://localhost:8081` |
| `--inference-url <url>` | `RELAY_INFERENCE_URL` | `http://localhost:8082` |
| `--token <token>` | `RELAY_ADMIN_TOKEN` | (required) |
| `--json` | — | TOON output (default) |

## Commands

### providers

Lists the relay catalog providers (seeded on first boot). Read-only.

### keys list / keys sync

- **list**: Shows host keys with their provider, account, and status. Values never printed.
- **sync --from-bws**: Harvests provider API keys from BWS via `load-keys.sh`, creates accounts and host keys in relay with `valueFrom: {kind: stored}` (encrypted in Postgres under `RELAY_MASTER_KEY`). Supports `--dry-run`.

### pools

Lists key pools and their linked credential IDs.

### policy apply

Applies declarative YAML manifests (`hosts`, `pools`, `policies`) to relay via `relay apply -f`. Keeps relay state in sync with Git.

### test --all / --model

Tests inference connectivity through relay's `/opencode/v1` endpoint. `--all` iterates every provider with a seeded key; `--model` tests one model. Requires `RELAY_KEY` or `--key`.

### init

Init container mode: harvests BWS keys, seeds relay via admin API, verifies health (`/livez`, `/healthz`), exits. Designed for Docker Compose `depends_on` or systemd `ExecStartPre`.

### key create

Creates a relay key (`sk-wr-...`) for a given principal. Plaintext is returned once.

## Safety rules

- Secret **values are never printed** — only key names, IDs, and status
- BWS sync uses `load-keys.sh` (memory-only harvest, values never touch disk)
- Stored keys are encrypted in Postgres under `RELAY_MASTER_KEY`
- `--dry-run` is available for sync and init commands

## Errors

Errors go to stdout in TOON shape with a `code:` and actionable `help[n]:` hints.
Exit codes: 0 = success, 1 = error, 2 = usage error.
