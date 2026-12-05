# relay-axi

Agent-ergonomic Wyolet Relay CLI — BWS key seeding, provider management, pool/policy sync, connectivity testing via TOON output.

## Install

```bash
npm install -g @masculinecache/relay-axi
```

## Quick start

```bash
# Set relay admin token
export RELAY_ADMIN_TOKEN="your-admin-token"

# List catalog providers
relay-axi providers

# List host keys
relay-axi keys list

# List pools
relay-axi pools

# Sync provider keys from BWS vault
relay-axi keys sync --from-bws

# Test all providers
export RELAY_KEY="your-relay-key"
relay-axi test --all
```

## Commands

| Command | Description |
|---|---|
| `providers` | List catalog providers |
| `keys list` | List host keys |
| `keys sync --from-bws` | Harvest provider keys from BWS, seed into relay (stored, encrypted) |
| `pools` | List key pools |
| `policy list` | List routing policies |
| `test --all` | Test connectivity to all providers with seeded keys |
| `test --model <name>` | Test a specific model |
| `init` | Init container mode: BWS harvest + seed + health check + exit |
| `key create --principal <id>` | Create a relay key for a principal |

## Configuration

| Env var | Default | Description |
|---|---|---|
| `RELAY_ADMIN_URL` | `http://localhost:8081` | Relay admin API URL |
| `RELAY_INFERENCE_URL` | `http://localhost:8082` | Relay inference API URL |
| `RELAY_ADMIN_TOKEN` | (required) | Admin bearer token for control API |
| `RELAY_KEY` | (for test) | Relay key for inference tests |
| `BWS_PROJECT_ID` | (for init) | BWS project ID for key harvest |

## License

MIT
