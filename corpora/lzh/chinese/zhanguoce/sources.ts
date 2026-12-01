// Pinned sources for Stratagems of the Warring States (戰國策): twenty landmark stratagems across Zhou, Qin, Qi,
// Chu, Zhao, Wei, Han, and Yan from the Kyoto University Treebank (UD_Classical_Chinese-Kyoto, KR2e0003), with
// Kyoto's hand-annotated lemmas, parts of speech, semantic classes and glosses, beside a new AI-assisted English
// translation. Structured so any of the remaining 481 stratagems in KR2e0003 can be appended directly.

export interface StratagemSource {
  /** Reader work number (1–20 in this selection). */
  number: number;
  /** Document ID in UD_Classical_Chinese-Kyoto (KR2e0003_NNN). */
  kyotoDoc: string;
  /** URL slug and filename stem. */
  slug: string;
  /** Traditional Chinese opening/title from Kanripo. */
  zh: string;
  /** Pinyin romanization of the state/book section. */
  stateSection: string;
  /** English title. */
  english: string;
  /** Catalog group. */
  group: StratagemGroup;
  /** Short catalog summary. */
  summary: string;
}

export const GROUPS = [
  "Zhou & Qin · 周·秦",
  "Qi & Chu · 齊·楚",
  "Zhao, Wei & Han · 趙·魏·韓",
  "Yan · 燕",
] as const;

export type StratagemGroup = (typeof GROUPS)[number];

export const STRATAGEMS: readonly StratagemSource[] = [
  {
    number: 1, kyotoDoc: "KR2e0003_001", slug: "jiuding",
    zh: "秦興師臨周而求九鼎", stateSection: "East Zhou · 東周",
    english: "Qin Demands the Nine Tripods of Zhou",
    group: "Zhou & Qin · 周·秦",
    summary: "When Qin marches on Zhou to seize the bronze Nine Tripods, Yan Shu leverages Qi’s ambitions and explains why transporting the sacred vessels would be impossible.",
  },
  {
    number: 2, kyotoDoc: "KR2e0003_047", slug: "suqin-qin",
    zh: "蘇秦始將連橫", stateSection: "Qin I · 秦一",
    english: "Su Qin Fails in Qin and Studies with an Awl",
    group: "Zhou & Qin · 周·秦",
    summary: "Spurned by Qin and snubbed by his own family, Su Qin pierces his thigh to stay awake studying until he returns in glory as chief minister of the six-state Vertical Alliance.",
  },
  {
    number: 3, kyotoDoc: "KR2e0003_052", slug: "simacuo-shu",
    zh: "司馬錯與張儀爭論於秦惠王前", stateSection: "Qin I · 秦一",
    english: "Sima Cuo Debates Zhang Yi on Invading Shu",
    group: "Zhou & Qin · 周·秦",
    summary: "Before King Hui of Qin, Zhang Yi urges a strike on Han and the Zhou heartland, while Sima Cuo wins the king over to conquering rich, remote Shu instead.",
  },
  {
    number: 4, kyotoDoc: "KR2e0003_083", slug: "fansui-qin",
    zh: "范睢至秦", stateSection: "Qin III · 秦三",
    english: "Fan Sui Enters Qin",
    group: "Zhou & Qin · 周·秦",
    summary: "Escaping a near-fatal beating in Wei, Fan Sui gains the ear of King Zhao of Qin and lays out his grand strategy: befriend distant states and attack the near.",
  },
  {
    number: 5, kyotoDoc: "KR2e0003_122", slug: "zouji",
    zh: "鄒忌脩八尺有餘", stateSection: "Qi I · 齊一",
    english: "Zou Ji’s Mirror",
    group: "Qi & Chu · 齊·楚",
    summary: "Realizing his wife, concubine, and guest flatter his looks out of love, fear, and self-interest, Zou Ji persuades King Wei of Qi to open the court to candid criticism.",
  },
  {
    number: 6, kyotoDoc: "KR2e0003_131", slug: "huashe-tianzu",
    zh: "昭陽為楚伐魏", stateSection: "Qi II · 齊二",
    english: "Drawing Legs on a Snake",
    group: "Qi & Chu · 齊·楚",
    summary: "Chen Zhen halts the Chu general Zhao Yang’s advance on Qi with the fable of a contest winner who lost his jug of wine by stopping to add legs to his snake.",
  },
  {
    number: 7, kyotoDoc: "KR2e0003_148", slug: "fengxuan",
    zh: "齊人有馮諼者", stateSection: "Qi IV · 齊四",
    english: "Feng Xuan and Lord Mengchang",
    group: "Qi & Chu · 齊·楚",
    summary: "The seemingly useless retainer who taps his sword asking for fish and a carriage burns Lord Mengchang’s debt bonds in Xue to “buy righteousness” and digs three burrows for his lord’s survival.",
  },
  {
    number: 8, kyotoDoc: "KR2e0003_152", slug: "yanchu",
    zh: "齊宣王見顏斶", stateSection: "Qi IV · 齊四",
    english: "King Xuan of Qi Meets Yan Chu",
    group: "Qi & Chu · 齊·楚",
    summary: "Asked whether kings or scholars are nobler, the proud recluse Yan Chu turns down office and wealth to live simply, walking slowly instead of riding in a chariot.",
  },
  {
    number: 9, kyotoDoc: "KR2e0003_172", slug: "hujia-huwei",
    zh: "荊宣王問群臣", stateSection: "Chu I · 楚一",
    english: "The Fox Borrowing the Tiger’s Terror",
    group: "Qi & Chu · 齊·楚",
    summary: "Jiang Yi explains to King Xuan of Chu why the northern states fear his minister Zhao Xixu: like beasts fleeing a fox striding ahead of a tiger, they really fear the king’s own armies.",
  },
  {
    number: 10, kyotoDoc: "KR2e0003_212", slug: "wangyang-bulao",
    zh: "莊辛謂楚襄王", stateSection: "Chu IV · 楚四",
    english: "Mending the Sheepfold After Losing a Sheep",
    group: "Qi & Chu · 齊·楚",
    summary: "After Qin overruns Chu’s capital, King Xiang recalls the exiled advisor Zhuang Xin, who uses the dragonfly, yellow sparrow, and swan to show it is not yet too late to mend the fold.",
  },
  {
    number: 11, kyotoDoc: "KR2e0003_218", slug: "jinggong-zhiniao",
    zh: "天下合從", stateSection: "Chu IV · 楚四",
    english: "The Bird Startled by a Twanging Bowstring",
    group: "Qi & Chu · 齊·楚",
    summary: "The archer Geng Lei brings down a wounded wild goose with the mere sound of his bowstring, illustrating how Wei’s terrified armies will crumble before the dread name of Qin.",
  },
  {
    number: 12, kyotoDoc: "KR2e0003_258", slug: "luzhonglian",
    zh: "秦圍趙之邯鄲", stateSection: "Zhao III · 趙三",
    english: "Lu Zhonglian Refuses to Recognize Qin as Emperor",
    group: "Zhao, Wei & Han · 趙·魏·韓",
    summary: "With Qin besieging Handan and Wei urging Zhao to honor Qin as emperor, the roving scholar Lu Zhonglian declares he would sooner leap into the Eastern Sea than live under Qin’s tyranny.",
  },
  {
    number: 13, kyotoDoc: "KR2e0003_286", slug: "chulong",
    zh: "趙太后新用事", stateSection: "Zhao IV · 趙四",
    english: "Chu Long Persuades the Queen Dowager of Zhao",
    group: "Zhao, Wei & Han · 趙·魏·韓",
    summary: "Defusing the Queen Dowager’s fury with small talk about her health and his own son, old Minister Chu Long shows that true parental love plans for the long term, winning her consent to send the young prince as hostage to Qi.",
  },
  {
    number: 14, kyotoDoc: "KR2e0003_332", slug: "sanren-chenghu",
    zh: "龐蔥與太子質於邯鄲", stateSection: "Wei II · 魏二",
    english: "Three Men Make a Tiger",
    group: "Zhao, Wei & Han · 趙·魏·韓",
    summary: "Before departing as hostage to Handan, Pang Cong asks the King of Wei how many witnesses it would take to make him believe a tiger prowls the marketplace—warning against court slander.",
  },
  {
    number: 15, kyotoDoc: "KR2e0003_362", slug: "nanyuan-beizhe",
    zh: "魏王欲攻邯鄲", stateSection: "Wei IV · 魏四",
    english: "Driving North to Reach Chu",
    group: "Zhao, Wei & Han · 趙·魏·韓",
    summary: "Ji Liang warns the King of Wei against attacking Handan with the parable of a traveler heading north for southern Chu whose fine horses, full purse, and skilled driver only carry him farther from his goal.",
  },
  {
    number: 16, kyotoDoc: "KR2e0003_371", slug: "tangju",
    zh: "秦王使人謂安陵君", stateSection: "Wei IV · 魏四",
    english: "Tang Ju Defies the King of Qin",
    group: "Zhao, Wei & Han · 趙·魏·韓",
    summary: "When the King of Qin threatens tiny Anling with the “wrath of the Son of Heaven,” the envoy Tang Ju rises with hand on sword and answers with the “wrath of the commoner,” forcing the king to apologize.",
  },
  {
    number: 17, kyotoDoc: "KR2e0003_376", slug: "jikou-niuhou",
    zh: "蘇秦為楚合從說韓王", stateSection: "Han I · 韓一",
    english: "Better a Chicken’s Beak Than an Ox’s Rump",
    group: "Zhao, Wei & Han · 趙·魏·韓",
    summary: "Su Qin shames the King of Han out of submitting to Qin, praising Han’s famed crossbows and swords and quoting the proverb: better to be a chicken’s beak than an ox’s rump.",
  },
  {
    number: 18, kyotoDoc: "KR2e0003_454", slug: "qianjin-shigu",
    zh: "燕昭王收破燕後即位", stateSection: "Yan I · 燕一",
    english: "Buying a Dead Horse’s Bones for Five Hundred Gold",
    group: "Yan · 燕",
    summary: "Seeking talent to avenge Qi’s devastation of Yan, King Zhao hears Guo Wei’s tale of the king who bought a swift steed’s bones—and honors Guo Wei first, drawing Yue Yi and Zou Yan to his court.",
  },
  {
    number: 19, kyotoDoc: "KR2e0003_470", slug: "yubang-xiangzheng",
    zh: "趙且伐燕", stateSection: "Yan II · 燕二",
    english: "The Snipe and the Clam",
    group: "Yan · 燕",
    summary: "Su Dai stops King Huiwen of Zhao from invading Yan with the fable of the snipe and the clam locked in a stalemate until the fisherman bags them both—warning that Qin is the fisherman.",
  },
  {
    number: 20, kyotoDoc: "KR2e0003_476", slug: "jingke",
    zh: "燕太子丹質於秦亡歸", stateSection: "Yan III · 燕三",
    english: "Crown Prince Dan and Jing Ke",
    group: "Yan · 燕",
    summary: "Prince Dan of Yan recruits the assassin Jing Ke, sends him off beside the Yi River singing of the cold wind and the unreturning hero, and dispatches him with Fan Yuqi’s head and a poisoned dagger rolled inside a map of Dukang.",
  },
];

/** The documents of the selected stratagems in the treebank. */
const KYOTO_DOCS: ReadonlySet<string> = new Set(STRATAGEMS.map((s) => s.kyotoDoc));

export const KYOTO = { matchDoc: (id: string) => KYOTO_DOCS.has(id), count: STRATAGEMS.length };
