{ pkgs }:
let
  witness = item: file: name: hash: pkgs.fetchurl {
    inherit name hash;
    url = "https://archive.org/download/${item}/${file}";
  };
  munich = "11623000bsb";
  michigan = "bub_gb_U6TNAAAAMAAJ";
  supplement = "17051560078888bsb-11623048";
  files = [
    (witness munich "11623000bsb_djvu.xml" "bsb.xml" "sha256-wPB6F0N2eJYPGcjkyOVpygNn/Hc4PXUaVFcjRGoA11g=")
    (witness munich "11623000bsb_jp2.zip" "11623000bsb_jp2.zip" "sha256-9Qup/bgquvjUDYOxAVf2ka5uWJTvtGG7fKuaxabwbkU=")
    (witness michigan "bub_gb_U6TNAAAAMAAJ_djvu.xml" "bub_gb_U6TNAAAAMAAJ_djvu.xml" "sha256-D6O72NpRL35lVSh6oJl/fUwGRYUfohkHHIZ6b+G7QM8=")
    (witness supplement "17051560078888bsb11623048_djvu.xml" "17051560078888bsb11623048_djvu.xml" "sha256-n4iGwUcQqQNVs3g9lV4ZnuAQpRSFtDoH+5Z2qR8BvGM=")
    (witness supplement "17051560078888bsb11623048_jp2.zip" "17051560078888bsb11623048_jp2.zip" "sha256-wLydds/LZ5yZWvKypeDK91nkFiu10FIpJsDWyjvOgbU=")
  ];
  edition = ../corpora/deu/altertum/meyer;
in pkgs.runCommand "glossa-meyer" {
  nativeBuildInputs = [ (pkgs.python3.withPackages (ps: [ ps.pillow ])) ];
} ''
  dir=corpora/deu/altertum/meyer
  cache=.cache/sources/altertum/meyer
  mkdir -p "$dir" "$cache"
  cp ${edition}/scans.py ${edition}/de.tsv ${edition}/pages.tsv "$dir/"
  ${pkgs.lib.concatMapStringsSep "\n" (file: ''ln -s ${file} "$cache/${file.name}"'') files}
  python3 "$dir/scans.py"
  python3 "$dir/scans.py" --check
  mv "$cache/illustrations" "$out"
''
