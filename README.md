# Glossa

Read the Poetic and Prose Eddas in Old Norse alongside English.

```sh
nix store add --name glossa-edda-sources /path/to/edda
nix build
nix run
```

The source archive contains `eae/`, `bugge/`, `bellows/`, `snorra/`, `brodeur/`, and `lex/`. Use `nix develop` for Bun.
