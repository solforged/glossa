const base = "https://raw.githubusercontent.com/ganjoor/ganjoor-data/e052a47d5cfcc3a5c1f7b3eb9e4e48782ff901b7/poets/beyhaghi/tarikh/jeld6";

export const sources = {
  "sh26.json": [`${base}/sh26.json`, "1fa4c2b483b62aeeadb04e845752c103ac78e4b86f13ded83900f8036434a58e"],
  "sh27.json": [`${base}/sh27.json`, "2a083b59b4239c312ae0fe6645335c565c20bf94b68404135f2763d31ffbc575"],
  "sh28.json": [`${base}/sh28.json`, "6996d0d8e2e79ee88af6fa3dc9b6ad6f46a6686175627bfb9097bf224ee0360b"],
  "sh29.json": [`${base}/sh29.json`, "1d356b129885344ef4e033cc2609aa82cec649833c7e6c1651ff296f459b1852"],
  "sh30.json": [`${base}/sh30.json`, "d909d1affacbfe0247e1825a9ce8bc7e68b5dbb5f20d88e9979046d8cd3fd65e"],
} as const;

// Local parallel text: Moʿīn–Meškāt, Logic, Hamadan printing (1383 Š.), pp. 1–10.
export const PINS = {
  daneshnama: "ce7775e060862caffffbd5b461a4b760e26a1f0ecc179d01e4c7ce9bcad1371a",
};
