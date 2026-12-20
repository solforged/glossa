{
  description = "Glossa — a multilingual offline reader";
  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs = { self, nixpkgs, ... }:
    let
      systems = [ "aarch64-darwin" "x86_64-linux" "aarch64-linux" ];
      forAllSystems = f: nixpkgs.lib.genAttrs systems (system: f (import nixpkgs {
        inherit system;
        # Only this local source witness contains nonredistributable commentary.
        config.allowUnfreePredicate = pkg: pkg.name == "tektologiya-2.fb2.zip";
      }));
      python = pkgs: pkgs.python3.withPackages (ps: [ ps.pillow ]);
    in {
      devShells = forAllSystems (pkgs: {
        default = pkgs.mkShellNoCC {
          packages = [ pkgs.bun pkgs.nodejs_26 pkgs.wrangler pkgs.fnox (python pkgs) ];
          shellHook = ''export PATH="$PWD/node_modules/.bin:$PATH"'';
        };
      });

      packages = forAllSystems (pkgs:
        let
          inherit (pkgs) lib runCommand bun nodejs_26;
          deps = import ./nix/dependencies.nix { inherit pkgs; };
          inputs = import ./nix/inputs.nix { inherit pkgs; };
          source = files: lib.fileset.toSource { root = ./.; fileset = lib.fileset.unions files; };
          scans = import ./nix/scans.nix { inherit pkgs; };
          dirs = path: builtins.attrNames (lib.filterAttrs (_: kind: kind == "directory") (builtins.readDir path));
          # Discover builders, not the shared bilingual helpers under corpora/.
          readers = lib.concatMap (lang: builtins.filter
            (id: builtins.pathExists (./corpora + "/${lang}/${id}/build.ts"))
            (dirs (./corpora + "/${lang}"))) (dirs ./corpora);
          workspace = ''
            export HOME=$TMPDIR
            cp -r ${source [ ./corpora ./packs ./scripts/core ./scripts/run.ts ./scripts/pack.ts ./src ./package.json ./tsconfig.json ]}/. .
            chmod -R u+w corpora packs
            cp -r ${deps} node_modules
            cp -rs ${inputs}/. .
            chmod u+w .cache .cache/sources
          '';
          edition = id: runCommand "glossa-${id}" { nativeBuildInputs = [ bun ]; } ''
            ${workspace}
            ${lib.optionalString (id == "altertum") ''
              mkdir -p .cache/sources/altertum/meyer
              ln -s ${scans} .cache/sources/altertum/meyer/illustrations
            ''}
            READER=${id} bun --no-install scripts/run.ts build
            mkdir "$out"
            mv generated/${id} "$out/data"
            ${lib.optionalString (id == "altertum") ''mv app/public/assets "$out/"''}
          '';
          editions = lib.genAttrs readers edition;
          library = runCommand "glossa-library" { nativeBuildInputs = [ bun ]; } ''
            ${workspace}
            mkdir generated
            ${lib.concatMapStringsSep "\n" (id: "ln -s ${editions.${id}}/data generated/${id}") readers}
            # A missing registered reader must fail, not silently shrink the catalog.
            ids=$(bun --no-install -e 'import { READERS } from "./src/sites/registry"; console.log(Object.keys(READERS).join(" "))')
            bun --no-install scripts/pack.ts $ids
            mkdir "$out"
            mv dist/packs "$out/"
            cp -r ${editions.altertum}/assets "$out/"
          '';
          site = runCommand "glossa" { nativeBuildInputs = [ bun nodejs_26 ]; } ''
            export HOME=$TMPDIR VITE_STATIC=1
            cp -r ${source [ ./app ./src ./packs ./scripts ./vite.app.config.ts ./tsconfig.json ./tsconfig.app.json ./package.json ]}/. .
            chmod -R u+w .
            cp -r ${library}/assets app/public/
            cp -r ${deps} node_modules
            chmod u+w node_modules
            node node_modules/.bin/vite build --config vite.app.config.ts
            mv dist/app "$out"
            cp -r ${library}/packs "$out/"
          '';
          serve = pkgs.writeShellApplication {
            name = "glossa";
            text = ''exec ${pkgs.python3}/bin/python3 -m http.server "''${1:-4322}" --bind 127.0.0.1 --directory ${site}'';
          };
        in {
          default = site;
          inherit site library inputs scans deps serve;
          inherit (editions) edda;
        });
      apps = forAllSystems (pkgs: {
        default = {
          type = "app";
          program = "${self.packages.${pkgs.stdenv.hostPlatform.system}.serve}/bin/glossa";
        };
      });
    };
}
