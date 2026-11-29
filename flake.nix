{
  description = "Glossa — the Poetic and Prose Eddas in Old Norse and English";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs =
    { self, nixpkgs }:
    let
      systems = [
        "aarch64-darwin"
        "x86_64-linux"
        "aarch64-linux"
      ];
      forAllSystems = f: nixpkgs.lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system});
    in
    {
      devShells = forAllSystems (pkgs: {
        default = pkgs.mkShellNoCC {
          packages = [
            pkgs.bun
            pkgs.nodejs_26
            pkgs.oxlint
          ];
          shellHook = ''
            export BUN_INSTALL_CACHE_DIR="$PWD/.cache/bun"
            export PATH="$PWD/node_modules/.bin:$PATH"
          '';
        };
      });

      packages = forAllSystems (pkgs: {
        default = pkgs.callPackage ./nix/edda.nix { };
      });

      apps = forAllSystems (pkgs: {
        default = {
          type = "app";
          program = toString (pkgs.writeShellScript "glossa" ''
            exec ${pkgs.python3}/bin/python3 -I -m http.server --bind 127.0.0.1 \
              --directory ${self.packages.${pkgs.stdenv.hostPlatform.system}.default} "''${PORT:-4323}"
          '');
          meta.description = "Serve Glossa on localhost";
        };
      });
    };
}
