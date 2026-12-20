{ pkgs }:
let
  inherit (pkgs.stdenv.hostPlatform) system isDarwin isAarch64;
  hashes = {
    aarch64-darwin = "sha256-cwZya8r3mlWv1KVLI3rty2oxyXieKzLWZHkyNsK+5QA=";
    aarch64-linux = "sha256-FxrrRMKdWTgdPEh4vsPXwLqo+Tm05diBx2s/uBv/50I=";
    x86_64-linux = "sha256-CnfA0VFC0v5fp6z5R+qTaBTWGBjxS+7MZ+9SfMJpZqk=";
  };
in pkgs.runCommand "glossa-node-modules" {
  nativeBuildInputs = [ pkgs.bun pkgs.cacert ];
  outputHashMode = "recursive";
  outputHash = hashes.${system};
} ''
  export HOME=$TMPDIR
  cp ${../package.json} package.json
  cp ${../bun.lock} bun.lock
  bun install --frozen-lockfile --ignore-scripts --backend=copyfile \
    --os=${if isDarwin then "darwin" else "linux"} --cpu=${if isAarch64 then "arm64" else "x64"} --libc=glibc
  mv node_modules "$out"
''
