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
    aarch64-darwin = "sha256-w2x3D4uAoOcP/uTkWVK8LP3bcxp6c+4lb0HQlVbcdkE=";
    x86_64-linux = "sha256-sjEqsWhZD2xu2wCq57d0n2yDHxbaRFqgEl0TfPZFi8g=";
    aarch64-linux = "sha256-KN8ph3dv7gAZUTnrShaOsa0HdEivCFvi2JzMZ5yHrqc=";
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
