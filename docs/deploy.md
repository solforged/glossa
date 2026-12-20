# Deploy Glossa

## Source inputs

Use `nix develop` on Apple Silicon or Linux (x86-64 or ARM64). With the verified private source archive:

```sh
python3 nix/inputs.py --archive /path/to/inputs
nix build
```

The archive contains `tree/` and `archives/sha256/`, not generated packs. Without it, the [source lock](../nix/sources.json) needs the upstream files and all required `sources/raw/` snapshots online. Add the separately obtained second *Tektology* volume with `nix-store --add-fixed sha256 /path/to/tektologiya-2.fb2.zip`. Its commentary is not cleared for redistribution. Never mirror the whole archive.

## Stage locally

Install the locked Bun dependencies. Use the Nix-built packs and facsimiles together, from the same revision, in a clean checkout:

```sh
bun install --frozen-lockfile
mkdir -p dist app/public/assets
cp -R result/packs dist/
cp -R result/assets/facsimiles app/public/assets/
PACKS_URL=/packs/ bun run deploy:cloudflare --stage-only --no-pack
cp -R dist/packs dist/cloudflare/
wrangler d1 migrations apply glossa-sync --local
wrangler pages dev
```

Use <http://localhost:8788/> for passkeys. `nix run` serves the static reader without account controls. For a single edition, set `READER` (default `edda`), then run `bun run fetch`, `bun run data`, `bun run pack`, and `bun run dev`.

## Publish

Keep `reader.solforged.io` on the existing `classics-reader` Pages project. Configure `CLOUDFLARE_API_TOKEN` (Pages and D1 edit), `CLOUDFLARE_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, and `R2_SECRET_ACCESS_KEY` in the ignored `fnox.local.toml`.

1. Create a new database with `fnox exec --only 'CLOUDFLARE_*' -- wrangler d1 create glossa-sync`. Replace `local-only` in [wrangler.toml](../wrangler.toml) with its ID. Never bind the previous reader’s database.
2. Run `bun run publish:inputs --check` for existing compressed `sources/sha256/` blobs. Only publish approved snapshots to `sources/raw/`. Verify a clean build before cutover.
3. Run `bun run deploy:cloudflare --stage-only --no-pack` for a production staging check. `bun run deploy --preview --no-pack` deploys Pages only; it needs packs already available at the configured URL. `bun run deploy --no-pack` publishes packs under `glossa/`, applies migrations, and deploys Pages. Never prune `sources/`.
4. Verify downloads, offline reading, and sync before retiring any former packs or database. Each device starts fresh. To remove old local data, close other reader tabs and confirm on [the cleanup page](https://reader.solforged.io/cleanup.html). It leaves the new library and online accounts alone.
