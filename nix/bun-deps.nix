{
  bun,
  cacert,
  runCommand,
  stdenvNoCC,
}:
let
  # Bun selects native optional dependencies for the host. A lock change must
  # invalidate the store path even before the corresponding hashes are updated.
  lockId = builtins.substring 0 12 (builtins.hashFile "sha256" ../bun.lock);
  hashes = {
    aarch64-darwin = "sha256-/JmAMjzaA5fZhfvacggTXmLDZE4axvfQUg/qC34gchI=";
    x86_64-linux = "sha256-C/tIjkgA33BMY7ChfulgRwkTq9TvKkzli+8SceeUssU=";
    aarch64-linux = "sha256-Xotkd0AuN0CKxs5VwI1Qfn29wO6iKj57okWfQ8dBnrY=";
  };
in
runCommand "glossa-bun-${lockId}"
  {
    nativeBuildInputs = [ bun cacert ];
    outputHashMode = "recursive";
    outputHash = hashes.${stdenvNoCC.hostPlatform.system};
  }
  ''
    export HOME="$TMPDIR" BUN_INSTALL_CACHE_DIR="$TMPDIR/bun-cache"
    cp ${../package.json} package.json
    cp ${../bun.lock} bun.lock
    bun install --frozen-lockfile --ignore-scripts --backend=copyfile --no-progress
    mv node_modules "$out"
  ''
