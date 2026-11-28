{
  lib,
  stdenvNoCC,
  callPackage,
  requireFile,
  bun,
  nodejs_26,
}:
let
  bunDeps = callPackage ./bun-deps.nix { };
  # Pin the original responses, not generated data. In particular, Menota and
  # Kaikki change in place, and Wikisource HTML includes variable comments.
  sources = requireFile {
    name = "glossa-edda-sources";
    hashMode = "recursive";
    hash = "sha256-p/BieMFaV3GtuOOMHvDS94K/+S/UfomIg324FPlnS2M=";
    message = ''
      Add the Edda source archive described in README.md to the Nix store:
        nix store add --name glossa-edda-sources /path/to/edda
    '';
    meta.license = with lib.licenses; [ cc-by-sa-40 mit publicDomain ];
  };
in
stdenvNoCC.mkDerivation {
  name = "glossa-edda";
  src = lib.fileset.toSource {
    root = ../.;
    fileset = lib.fileset.unions [
      ../astro.config.mjs
      ../bun.lock
      ../corpora/edda
      ../package.json
      ../packs/non
      ../scripts/core
      ../src
      ../static
      ../tsconfig.json
    ];
  };
  nativeBuildInputs = [ bun nodejs_26 ];
  passthru = { inherit bunDeps sources; };
  dontConfigure = true;
  dontFixup = true;
  ASTRO_TELEMETRY_DISABLED = "1";
  READER = "edda";

  buildPhase = ''
    runHook preBuild
    export HOME="$TMPDIR" BUN_INSTALL_CACHE_DIR="$TMPDIR/bun-cache"
    mkdir .cache
    ln -s ${sources} .cache/sources
    # Vite writes its temporary config in node_modules, outside the immutable store.
    cp -R ${bunDeps} node_modules
    chmod u+w node_modules
    bun --no-install corpora/edda/build.ts
    node node_modules/.bin/astro build
    runHook postBuild
  '';

  installPhase = ''
    runHook preInstall
    mv dist/edda "$out"
    runHook postInstall
  '';
}
