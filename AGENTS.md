# relay-axi

## Repo identity (credential guard)

Every GitHub operation on this repo uses the **masculinecache** account only — never global personal credentials.

- `gh`/`gh-axi` calls: export `GH_CONFIG_DIR=$HOME/.config/gh-masculinecache` first; never rely on ambient gh config.
- The committed `.mise.toml` carries this rule for mise-driven shells: `GH_REPO=masculinecache/relay-axi`, `GH_CONFIG_DIR=$HOME/.config/gh-masculinecache`. If mise is not active, export them by hand.
- `git push` already works as masculinecache via the repo-local credential helper — do not alter it.
- On gh auth failure (403/wrong account): stop and report blocked; never retry with different credentials.

The five-layer repo-identity pattern (fleet reference) is documented in `~/.agents/skills/masculinecache-repo-identity/SKILL.md`.

## npm publishing

This package publishes as `@masculinecache/relay-axi` via npm Trusted Publishing with OIDC (no PAT/gh token in the publish path). The publish workflow uses `permissions: id-token: write` and `npm publish --access public`.

## Git commit identity

Committing agents set `GIT_AUTHOR_NAME`/`GIT_COMMITTER_NAME` to `<model>@<hostname -s>` at commit time.

## Secrets

Secrets live in Bitwarden Secrets Manager; never commit them. Source env files carry config only.

## Maintaining this file

Keep entries to knowledge useful to almost every future session. Prefer pointers to authoritative files over copying details. Update this section only when durable, project-intrinsic facts change.
