{ pkgs }:
let
  lock = builtins.fromJSON (builtins.readFile ./sources.json);
  public = pkgs.runCommand "glossa-inputs" {
    nativeBuildInputs = [ pkgs.python3 pkgs.cacert ];
    outputHashMode = "recursive";
    outputHash = lock.hash;
  } ''
    python3 ${./inputs.py} --lock ${./sources.json} --out "$out"
  '';
  manual = pkgs.lib.mapAttrs (path: hash: pkgs.requireFile {
    name = baseNameOf path;
    sha256 = hash;
    message = ''
      Supply the original ${path} (SHA-256 ${hash}).
      It contains commentary not licensed for mirroring. Run:
        nix-store --add-fixed sha256 /path/to/${baseNameOf path}
    '';
  }) lock.manual;
in pkgs.runCommand "glossa-sources" {
  preferLocalBuild = true;
  allowSubstitutes = false;
} ''
  mkdir "$out"
  cp -rs ${public}/. "$out/"
  ${pkgs.lib.concatStringsSep "\n" (pkgs.lib.mapAttrsToList (path: file: ''
    chmod u+w "$out/${dirOf path}"
    ln -s ${file} "$out/${path}"
  '') manual)}
''
