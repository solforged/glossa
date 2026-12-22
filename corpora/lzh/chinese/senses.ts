// 破讀 settled place by place. A character's reading and meaning follow its sense. Where the word class and the
// treebank's tag decide it (packs/lzh/build/morph.ts), nothing is listed; this table has the places where they decide
// wrongly, each read in context. It also gives the meaning where the treebank's gloss is that of another sense, and the
// word class of the common words that Stanza tags as names.
//
// A place is a stretch of the work's text without punctuation, the word meant in brackets: "謂之[朝]三". Every listed
// stretch must be there (all its occurrences are meant), or the build fails.
import type { MorphToken } from "../../../packs/lzh/build/morph";
import type { StanzaToken } from "../../../packs/lzh/build/stanza";

interface Sense {
  /** The reading here, if the tag gives another. */
  reading?: string;
  /** What the word means here, shown "In context" instead of the treebank's gloss. */
  gloss?: string;
  /** The tag the word carries here, "UPOS xpos": it picks the headline sense of the word's treebank entry. */
  tag?: string;
  feats?: Readonly<Record<string, string>>;
}

const TIME = "NOUN n,名詞,時,*";
const TO_COURT = "VERB v,動詞,行為,役割";
const GIVEN_NAME = "PROPN n,名詞,人,名";
const JOY = "NOUN n,名詞,描写,態度";
const ENJOY = "VERB v,動詞,行為,態度";
const MUSIC = "NOUN n,名詞,制度,儀礼";
const WEAR = "VERB v,動詞,行為,動作";
const CLOTHES = "NOUN n,名詞,可搬,道具";
const HOW = "ADV v,副詞,疑問,所在";
const OH = "INTJ p,感嘆詞,*,*";
const HATE = "VERB v,動詞,行為,動作";
const BAD = "NOUN n,名詞,描写,態度";
const KING = "VERB v,動詞,行為,役割";
const OFTEN = "ADV v,動詞,描写,量";
const COUNT = "VERB v,動詞,行為,動作";
const TOGETHER = "ADV v,副詞,範囲,共同";
const CENTRE = "NOUN n,名詞,固定物,関係";
const PARTNER = "NOUN n,名詞,人,関係";
const MINISTER = "NOUN n,名詞,人,役割";
const PARTY = "NOUN n,名詞,主体,集団";
const YOU: Sense = { reading: "rǔ", tag: "PRON n,代名詞,人称,起格", feats: { Person: "2", PronType: "Prs" } };
/** 與 as the preposition "with": the treebank files it with an unsaid object (可與言) as an adverb of taking part. */
const WITH: Sense = { reading: "yǔ", tag: "ADP v,前置詞,関係,*" };

/** Each sense with the works that have it and their places, spaces between. */
const SENSES: readonly (readonly [Sense, Readonly<Record<string, string>>])[] = [
  // 朝
  [{ reading: "zhāo", tag: TIME }, {
    daojing: "終[朝]",
    dazongshi: "能[朝]徹 [朝]徹而",
    qiwulun: "[朝]三 [朝]四",
    renjianshi: "[朝]受命",
    xiaoyaoyou: "[朝]菌",
    youdu: "端[朝]夕",
    zouji: "麗[朝]服衣冠",
    "mencius-2b": "[朝]將視朝",
  }],
  [{ reading: "cháo", tag: GIVEN_NAME }, { shuonan: "繞[朝]" }],
  [{ reading: "cháo", tag: TO_COURT }, { xianxue: "人[朝]力寡" }],

  // 說
  [{ reading: "yuè", gloss: "please", tag: ENJOY }, {
    "analects-13": "難[說]也 也[說]之不以道 道不[說]也 而易[說]也 也[說]之雖 道[說]也",
  }],
  [{ reading: "yuè", tag: ENJOY }, {
    erbing: "非不[說]於大功 覺寢而[說]",
    wudu: "民[說]之 海内[說]其仁 人主[說]賢能 [說]其辯",
    xianxue: "雖[說]吾義",
    yangquan: "[說]情而捐精",
    "mencius-1a": "王[說]曰",
    "mencius-1b": "景公[說] 相[說]之樂",
    zhongyong: "莫不[說]",
  }],
  [{ tag: GIVEN_NAME }, { dazongshi: "傅[說]得之" }],
  [{ reading: "shuì", gloss: "persuade, urge" }, {
    dechongfu: "脤[說]衞 癭[說]齊",
    gufen: "獨[說]於前",
    "jianjie-shichen": "商君[說]秦 學者[說]人主 能[說]人主",
    shuonan: "凡[說]之難 以[說]之 所[說] [說]之以 [說]行而有功 [說]不行而 凡[說]之務 資[說]於我 諫[說] 後[說]焉",
    xiaoyaoyou: "以[說]吳王",
    wudu: "子貢[說]之 學者之[說]人主 游[說]之士",
    xianxue: "爲[說]人 壽[說]也 儒者之[說]人主",
    "fansui-qin": "已一[說]而立",
    "jikou-niuhou": "[說]韓王",
    "suqin-qin": "橫[說]秦 [說]秦王 有[說]人主 以[說]當世 [說]趙王 廷[說]諸侯 [說]楚王",
    "mencius-5a": "就湯而[說]之",
    "mencius-6b": "楚王[說]而罷 秦王[說]而罷 [說]之將何如 利[說]秦楚 義[說]秦楚",
    "mencius-7b": "[說]大人",
  }],
  [{ reading: "shuì", gloss: "persuader; the one persuading" }, {
    shuonan: "[說]者不徒 而[說]者明言 [說]者与 [說]者因 [說]者爲之 [說]者能無",
    xianxue: "[說]者之巫祝",
  }],
  [{ reading: "shuì", gloss: "persuasion" }, { shuonan: "此[說]之難 此[說]之成" }],

  // 樂
  [{ reading: "yào", gloss: "delight in, love" }, {
    "analects-16": "益者三[樂] 損者三[樂] [樂]節禮 [樂]道人 [樂]多賢 [樂]驕樂 [樂]佚遊 [樂]宴樂",
    "analects-6": "知者[樂]水 仁者[樂]山",
    daxue: "好[樂]則不得",
  }],
  [{ reading: "lè", tag: JOY }, {
    "analects-16": "宴[樂]損",
    "mencius-1b": "同[樂]",
    beinei: "男女之[樂]",
    dazongshi: "爲[樂]可勝 哀[樂]不能入",
    qiwulun: "喜怒哀[樂]",
    renjianshi: "哀[樂]不易 奇[樂]",
    yangshengzhu: "哀[樂]不能入",
  }],
  [{ reading: "lè", tag: ENJOY }, {
    daojing: "道亦[樂]得之 是[樂]殺人 夫[樂]殺人",
    dazongshi: "故[樂]通物",
    dechongfu: "與[樂]是國",
  }],
  [{ reading: "lè", gloss: "in the name Bo Le, the judge of horses" }, { xianxue: "伯[樂]" }],
  [{ reading: "yuè", tag: MUSIC }, {
    "analects-15": "冕[樂]則",
    "analects-16": "無道則禮[樂]",
    "mencius-2a": "聞其[樂]而知",
    "mencius-4a": "[樂]之實",
  }],

  // 辟
  [{ reading: "pì", gloss: "open up" }, { "fansui-qin": "再[辟]千里", "mencius-2a": "改[辟]矣" }],
  [{ reading: "pì", gloss: "clear the way of" }, { "mencius-4b": "行[辟]人" }],
  [{ gloss: "be like" }, { "mencius-7a": "[辟]若掘井" }],
  [{ gloss: "crooked, partial" }, { gufen: "阿[辟]" }],
  [{ reading: "bì", tag: ENJOY, gloss: "avoid, escape" }, { wudu: "如[辟]危窮" }],
  [{ reading: "bì", gloss: "snare, trap" }, { xiaoyaoyou: "機[辟]" }],
  [{ gloss: "twist (hemp)" }, { "mencius-3b": "妻[辟]纑" }],
  [{ gloss: "withdraw (to)" }, { "wangyang-bulao": "請[辟]於趙" }],
  [{ gloss: "avoid" }, { zhongyong: "知[辟]也" }],

  // 賈
  [{ reading: "jià", gloss: "price" }, { "mencius-3a": "市[賈] 則[賈]相若 同[賈]" }],

  // 惡
  [{ reading: "wū", tag: HOW }, {
    qiwulun: "[惡]乎 [惡]識",
    xiaoyaoyou: "[惡]乎",
    renjianshi: "[惡]乎 [惡]用而求 惡[惡]可 又[惡]知",
    dazongshi: "惡[惡]可子 子獨[惡]乎 是[惡]知 又[惡]知 化[惡]知",
    dechongfu: "[惡]用 [惡]得不謂",
    yangshengzhu: "[惡]乎介",
  }],
  [{ reading: "wū", tag: OH }, { renjianshi: "曰[惡]惡可", dazongshi: "曰[惡]惡可" }],
  [{ reading: "è", tag: BAD }, {
    dechongfu: "有[惡]人 以[惡]駭",
    daojing: "斯[惡]已 與[惡]相去",
    youdu: "作[惡]",
    yangquan: "善[惡]必及",
    wudu: "腥臊[惡]臭 内稱[惡]",
    renjianshi: "溢[惡]之言 [惡]成不及 人[惡]有其美",
    yangshengzhu: "爲[惡]无近",
    "analects-8": "[惡]衣服",
    "analects-4": "矣無[惡]也",
    daxue: "如惡[惡]臭",
    "mencius-4a": "夷則[惡]矣",
    "mencius-5b": "視[惡]色 聽[惡]聲",
    "simacuo-shu": "天子[惡]名",
  }],
  [{ reading: "wù", tag: HATE }, { zhongyong: "無[惡]於志" }],

  // 重
  [{ reading: "chóng", gloss: "again and again" }, { dejing: "[重]積德" }],
  [{ reading: "chóng", gloss: "add a second" }, { "huashe-tianzu": "非可[重]也" }],

  // 長
  [{ reading: "zhǎng", gloss: "be older" }, { "analects-11": "一日[長]乎", "mencius-6a": "[長]於伯兄" }],
  [{ reading: "zhǎng", gloss: "grow up" }, {
    "analects-14": "[長]而無述",
    "jianjie-shichen": "幼孤得[長] 雖[長]年",
    "mencius-7a": "及其[長]也",
  }],
  [{ reading: "zhǎng", gloss: "grow" }, {
    "mencius-2a": "勿助[長]也 苗之不[長] 助苗[長] 助之[長]者",
    "mencius-5b": "茁壯[長]",
    "mencius-6a": "無物不[長]",
  }],
  [{ reading: "zhǎng", gloss: "elder, senior" }, {
    "analects-18": "[長]幼之節",
    jingke: "[長]者之行 傷[長]者",
    tangju: "君為[長]者",
    "jianjie-shichen": "弑賢[長]",
    "mencius-1a": "[長]子死 其[長]上 為[長]者折",
    "mencius-1b": "[長]上之死",
    "mencius-2b": "為[長]者慮 絕[長]者乎 [長]者絕子",
    "mencius-3a": "[長]幼有敘",
    "mencius-3b": "[長]幼卑尊",
    "mencius-4a": "見[長]者",
    "mencius-6a": "彼[長]而 非有[長]於 識[長]馬 於[長]人 謂[長]者 所[長]在",
    "mencius-6b": "後[長]者 先[長]者",
  }],
  [{ reading: "zhǎng", gloss: "treat as an elder" }, {
    daxue: "上[長]長",
    "mencius-4a": "親[長]其長",
    "mencius-6a": "我[長]之 [長]楚人之 亦[長]吾之 乎[長]之者",
  }],
  [{ reading: "zhǎng", gloss: "preside over, be chief of" }, { daxue: "[長]國家", "hujia-huwei": "使我[長]百獸" }],
  [{ reading: "zhǎng", gloss: "encourage, foster" }, { "mencius-6b": "[長]君之惡" }],
  [{ reading: "zhǎng", gloss: "rear, let grow" }, { daojing: "[長]而不宰", dejing: "[長]之育之 [長]而不宰" }],
  [{ reading: "zhǎng", gloss: "head, chief" }, { daojing: "官[長]", dejing: "成器[長]" }],
  [{ reading: "zhǎng", gloss: "be older than" }, { dazongshi: "[長]於上古" }],
  [{ reading: "zhǎng", gloss: "be old" }, { dazongshi: "年[長]矣" }],
  [{ reading: "zhǎng", gloss: "teacher, elder" }, { wudu: "師[長]教之" }],
  [{ reading: "cháng" }, {
    "analects-7": "[長]戚戚",
    daojing: "能[長]且久 故能[長]生 矜故[長] 矜者不[長]",
    dechongfu: "有所[長]",
    dejing: "[長]生久視",
    yangquan: "有所[長]",
  }],
  [{ reading: "cháng", gloss: "Long (the name of a treasury)" }, { "analects-11": "為[長]府" }],

  // 好
  [{ reading: "hǎo", gloss: "beauty" }, { dazongshi: "顏色之[好]" }],
  [{ reading: "hǎo", gloss: "beautiful" }, { luzhonglian: "子而[好]" }],
  [{ reading: "hǎo", gloss: "fine, beautiful" }, { daxue: "好[好]色" }],
  [{ reading: "hǎo", gloss: "beauty, the fine things" }, { "analects-19": "室家之[好]" }],
  [{ reading: "hǎo", gloss: "friendship" }, { "analects-3": "兩君之[好]", "mencius-6b": "歸于[好]" }],
  [{ reading: "hǎo", gloss: "harmonious" }, { zhongyong: "子[好]合" }],

  // 與
  [{ reading: "yù", gloss: "take part in" }, {
    "analects-3": "不[與]祭",
    "analects-8": "不[與]焉",
    "analects-9": "得[與]於斯",
    "mencius-3a": "不[與]焉",
    "mencius-4b": "未有[與]焉",
    "mencius-7a": "不[與]存焉",
    "mencius-5b": "不[與]被",
    zhongyong: "以[與]知焉",
    dazongshi: "以[與]乎眉目 以[與]乎青黃",
    xiaoyaoyou: "以[與]乎文章 以[與]乎鍾鼓",
    yangquan: "不[與]其寧",
  }],
  [{ reading: "yǔ", gloss: "give" }, {
    "analects-1": "抑[與]之與",
    "analects-5": "而[與]之",
    "analects-6": "[與]之釜 [與]之庾 冉子[與]之粟 為之宰[與]之粟 以[與]爾鄰里",
    "analects-20": "猶之[與]人",
    "jikou-niuhou": "割地[與]之 不[與]則棄",
    jiuding: "猶無[與]耳 計[與]秦",
    luzhonglian: "而[與]其所愛",
    daojing: "固[與]之",
    renjianshi: "全物[與]之 生物[與]之",
    xiaoyaoyou: "請[與]之",
    "simacuo-shu": "鼎[與]楚 地[與]魏",
    "mencius-1a": "能[與]之 莫不[與]也",
    "mencius-2b": "不得[與]人燕 私[與]之吾子",
    "mencius-3a": "公[與]之處 以天下[與]人",
    "mencius-3b": "也[與]之食",
    "mencius-4a": "請所[與]",
    "mencius-4b": "以[與]可以無 以無[與]與傷惠 無與[與]傷惠",
    "mencius-5a": "天下[與]舜 天下[與]人 孰[與]之 天[與]之 天子[與]之諸 諸侯[與]之大 使天[與]之天下 人[與]之故曰 非天[與]也 天[與]賢 則[與]賢 天[與]子 則[與]子 以[與]人一介",
    "mencius-6a": "爾而[與]之 所[與]我者",
    "mencius-6b": "以[與]此 [與]之天下",
    "mencius-7a": "弗[與]者 義[與]之齊",
    "mencius-7b": "能[與]人規",
  }],
  [{ reading: "yǔ", gloss: "wait for" }, { "analects-17": "歲不我[與]" }],
  [{ reading: "yǔ", gloss: "be with, side with" }, {
    "analects-7": "誰[與] 吾不[與]也",
    "analects-11": "吾[與]點",
    "analects-13": "[與]人忠",
    "analects-14": "[與]之坐",
    zhudao: "莫不[與]",
  }],
  [{ reading: "yǔ", gloss: "associate with" }, {
    "analects-13": "而[與]之必也",
    "analects-18": "人之徒[與] 誰[與]天下",
    "analects-19": "者[與]之",
    dazongshi: "能相[與]於",
    "mencius-1b": "若[與]人 若[與]眾",
    "mencius-3b": "[與]鑽穴",
    "mencius-7b": "中道而[與]之 之士而[與]之",
    "jianjie-shichen": "相[與]也",
  }],
  [{ reading: "yǔ", gloss: "share with" }, { "analects-7": "不[與]二三子" }],
  [{ reading: "yǔ", gloss: "commend" }, { "analects-9": "巽[與]之言" }],
  [{ reading: "yǔ", gloss: "approve" }, { "analects-11": "論篤是[與]" }],
  [{ reading: "yǔ", gloss: "aid" }, { "mencius-6a": "又[與]於不仁" }],
  [{ reading: "yǔ", gloss: "ally" }, { "fansui-qin": "[與]國", "simacuo-shu": "之[與]國", "mencius-6b": "[與]國" }],
  [{ reading: "yú", gloss: "composed, at ease" }, { "analects-10": "[與]與如 與[與]如" }],
  [{ reading: "yǔ", tag: PARTNER, gloss: "a companion, a partner" }, { yangshengzhu: "有[與]也" }],
  [{ reading: "yǔ", tag: PARTY, gloss: "associates, faction" }, { youdu: "進其[與]" }],
  [WITH, {
    gufen: "羞[與]姦臣 下[與]之收利",
    qiwulun: "心[與]之然 我[與]若 其[與]是",
    renjianshi: "知天子之[與]己 [與]之爲无 [與]之爲有 [與]之爲嬰 虎之[與]人 若[與]予也 謂[與]古爲徒",
    yingdiwang: "吾[與]之虛",
    jingke: "之[與]齊桓公",
    tangju: "天[與]臣而",
  }],

  // 王
  [{ reading: "wàng", tag: KING }, {
    "jianjie-shichen": "湯以[王]",
    wudu: "使[王]天下 之[王]天下 而[王]天下偃 大可以[王]",
    "mencius-1a": "則[王]乎",
    "simacuo-shu": "而[王]隨之",
  }],
  [{ reading: "wàng", tag: KING, gloss: "surpass" }, { dechongfu: "而[王]先生" }],

  // 食
  [{ reading: "sì", gloss: "feed" }, {
    "analects-18": "而[食]之",
    dazongshi: "往[食]之",
    dechongfu: "天[食]也",
    fengxuan: "[食]以草具 [食]之比門下",
    renjianshi: "[食]十人",
    wudu: "客必[食]",
    yingdiwang: "[食]豕 如[食]人",
    "mencius-3a": "於人者[食]人 治人者[食]於人",
    "mencius-3b": "得[食]於子 可[食]而食之 而[食]之矣 子[食]志 [食]功乎 曰[食]志 子[食]之乎 非[食]志 [食]功也",
    "mencius-5a": "[食]牛",
    "mencius-5b": "[食]九人 [食]八人 [食]七人 [食]六人 [食]五人 以[食]於上",
    "mencius-7a": "[食]而弗愛",
  }],
  [{ reading: "sì", gloss: "rice, cooked food" }, {
    "analects-2": "酒[食]",
    "analects-6": "簞[食]",
    "analects-7": "疏[食]",
    "analects-10": "蔬[食] [食]不厭 [食]饐 勝[食]氣",
    "analects-14": "疏[食]",
    wudu: "粢之[食]",
    "mencius-1b": "簞[食]",
    "mencius-3b": "簞[食] 酒[食]黍 饋[食]",
    "mencius-4b": "簞[食]",
    "mencius-5b": "蔬[食]",
    "mencius-6a": "簞[食]",
    "mencius-7a": "簞[食]",
    "mencius-7b": "簞[食]",
  }],

  // 見
  [{ reading: "xiàn", gloss: "show, display" }, {
    daojing: "[見]素抱樸 不[見]可欲 不自[見]故明 自[見]者不明",
    dejing: "不自[見]自愛 欲[見]賢",
    erbing: "君[見]惡 君[見]好 人主欲[見] 羣臣[見]素",
    shuonan: "微[見]其合",
    yangquan: "權不欲[見] 不[見]其采",
    zhudao: "無[見]其所欲 君[見]其所欲 無[見]其意 君[見]其意 乃[見]素",
  }],
  [{ reading: "xiàn", gloss: "appear, become visible" }, {
    renjianshi: "櫟社[見]夢",
    jingke: "匕首[見]",
    "analects-8": "道則[見]",
    "mencius-3a": "道不[見]",
    "mencius-2b": "[見]於其面",
    "mencius-7a": "[見]於世 [見]於面",
    "mencius-7b": "[見]於色",
    zhongyong: "[見]乎隱 [見]乎蓍龜 不[見]而章 [見]而民",
  }],
  [{ reading: "xiàn", gloss: "present, introduce" }, {
    luzhonglian: "而[見]之於",
    "analects-3": "者[見]之",
    "analects-18": "[見]其二子",
  }],
  [{ reading: "xiàn", gloss: "have an audience, call on" }, {
    "analects-3": "請[見]",
    "analects-7": "童子[見]",
    "analects-15": "慍[見] 冕[見]",
    "analects-16": "路[見]於",
    "mencius-1b": "暴[見]於王 日[見]於王 子入[見]",
    "mencius-2b": "日[見]於王 朝暮[見] 請[見]而解",
    "mencius-5b": "[見]於諸侯 亟[見]於子思",
    "mencius-6b": "得[見]於鄒",
  }],

  // 相
  [{ reading: "xiāng", tag: TOGETHER }, {
    daojing: "無[相]生",
    "jianjie-shichen": "則[相]是",
    beinei: "陰[相]善",
    dazongshi: "[相]呴",
    gufen: "[相]與一口",
    qiwulun: "物[相]刃",
    renjianshi: "其[相]物",
    wangzheng: "不能[相]王",
  }],
  [{ tag: MINISTER }, { wangzheng: "信其[相]" }],

  // 中
  [{ reading: "zhòng", gloss: "hit" }, { youdu: "意[中]繩 舉[中]事" }],
  [{ reading: "zhòng", gloss: "hit the due measure" }, { zhongyong: "皆[中]節" }],
  [{ reading: "zhōng", tag: CENTRE }, {
    dazongshi: "不[中]道",
    "mencius-7a": "[中]天下",
    "mencius-7b": "二之[中]",
  }],
  [{ reading: "zhōng", gloss: "in the middle of" }, { "analects-10": "不[中]門" }],
  [{ reading: "zhōng", gloss: "hold to the mean" }, { zhongyong: "而時[中] 莊[中]正" }],

  // 勝
  [{ reading: "shēng", gloss: "bear, be able to" }, {
    "analects-10": "不[勝]上如",
    "analects-13": "[勝]殘",
    dazongshi: "可[勝]計",
    renjianshi: "不[勝]任",
    yangquan: "不[勝]春風",
    "mencius-1b": "能[勝]其任 不[勝]其任",
    "mencius-6b": "能[勝]一匹 不[勝]為患",
    "mencius-7a": "可[勝]用",
    "mencius-7b": "可[勝]用",
  }],

  // 行
  [{ reading: "háng", gloss: "ranks" }, { dejing: "行無[行]" }],
  [{ reading: "hàng", gloss: "bold, unbending" }, { "analects-11": "[行]行如 行[行]如" }],

  // 亡
  [{ reading: "wú", gloss: "not have, not be there" }, {
    "analects-3": "之[亡]也",
    "analects-6": "則[亡]",
    "analects-7": "[亡]而為有",
    "analects-11": "則[亡]",
    "analects-12": "獨[亡]",
    "analects-15": "今[亡]矣",
    "analects-17": "時其[亡] 是之[亡]",
    "analects-19": "為[亡] 所[亡]",
    "mencius-3b": "之[亡]也 其[亡]也",
    "mencius-4a": "曰[亡]矣",
    "mencius-4b": "則[亡]矣",
    "mencius-7a": "焉[亡]親",
    dazongshi: "曰[亡]予何惡",
  }],

  // 度
  [{ reading: "duó", gloss: "measure, weigh" }, {
    "mencius-1a": "忖[度] 請[度]之 重[度]然",
    zhongyong: "可[度]思",
    youdu: "自[度]",
  }],

  // 屬
  [{ reading: "zhǔ", gloss: "entrust" }, { fengxuan: "人[屬]孟嘗", "hujia-huwei": "專[屬]之" }],
  [{ reading: "zhǔ", gloss: "assemble" }, { "mencius-1b": "[屬]其耆老" }],

  // 衣
  [{ reading: "yì", gloss: "clothe", tag: WEAR }, { daojing: "[衣]養" }],
  [{ reading: "yì", tag: WEAR }, { wudu: "足[衣]" }],
  [{ reading: "yī", tag: CLOTHES }, { "analects-10": "[衣]前後", jingke: "白[衣]冠" }],

  // 數
  [{ reading: "shuò", tag: OFTEN }, { wangzheng: "令[數]下 主[數]即 [數]割地", "nanyuan-beizhe": "愈[數]" }],
  [{ reading: "shǔ", tag: COUNT, gloss: "count" }, {
    dejing: "致[數]輿",
    wudu: "百[數]",
    xianxue: "什[數]",
    yingdiwang: "旬[數]",
    dechongfu: "月[數]",
    gufen: "歲[數]",
  }],
  [{ reading: "cù", gloss: "close-meshed" }, { "mencius-1a": "[數]罟" }],

  // 曾
  [{ gloss: "actually, even" }, {
    "analects-11": "[曾]由與",
    "analects-2": "[曾]是以",
    "analects-3": "[曾]謂",
    chulong: "足[曾]不",
    "mencius-2a": "何[曾]比",
    "mencius-5a": "[曾]不知",
    yanchu: "頭[曾]不",
    yingdiwang: "而[曾]二",
  }],
  [{ gloss: "add to" }, { "mencius-6b": "[曾]益" }],

  // 弟, 女
  [{ reading: "tì", gloss: "be a good younger brother" }, { "analects-13": "稱[弟]焉", "analects-14": "孫[弟]", daxue: "[弟]者所以事長" }],
  [{ reading: "tuí", gloss: "bend, yield (in 弟靡)" }, { yingdiwang: "爲[弟]靡" }],
  [YOU, { "analects-17": "於[女]安", xiaoyaoyou: "時[女]也" }],
];

const N = {
  person: "NOUN n,名詞,人,人",
  role: "NOUN n,名詞,人,役割",
  kin: "NOUN n,名詞,人,関係",
  group: "NOUN n,名詞,主体,集団",
  animal: "NOUN n,名詞,主体,動物",
  body: "NOUN n,名詞,不可譲,身体",
  illness: "NOUN n,名詞,不可譲,疾病",
  quality: "NOUN n,名詞,描写,態度",
  form: "NOUN n,名詞,描写,形質",
  thing: "NOUN n,名詞,可搬,道具",
  made: "NOUN n,名詞,可搬,成果物",
  food: "NOUN n,名詞,可搬,糧食",
  tree: "NOUN n,名詞,固定物,樹木",
  land: "NOUN n,名詞,固定物,地形",
  time: "NOUN n,名詞,時,*",
  deed: "NOUN n,名詞,行為,*",
} as const;
const V = {
  act: "VERB v,動詞,行為,動作",
  speech: "VERB v,動詞,行為,伝達",
  likeness: "VERB v,動詞,行為,分類",
  manner: "VERB v,動詞,描写,態度",
  quality: "VERB v,動詞,描写,形質",
} as const;
const ADVERB = "ADV v,副詞,範囲,総括";
const DEGREE = "ADV v,副詞,程度,極度";
const NEGATIVE = "ADV v,副詞,否定,禁止";
const ADVERBIAL = "ADV v,動詞,描写,態度";
const WILL = "ADV v,副詞,時相,将来";
const JUST_NOW = "ADV v,副詞,時相,過去";

type Place = readonly [pattern: string, tag: string, gloss?: string, reading?: string];

/** The words Stanza takes for names: the tag of each and, where the dictionaries would mislead, meaning and reading. */
const NOT_NAMES: Readonly<Record<string, readonly Place[]>> = {
  daojing: [
    ["子[象]帝", V.likeness, "seem"],
    ["與[阿]相", "INTJ p,感嘆詞,*,*", "a fawning ‘yes’", "ē"],
    ["[孔德]之容", N.quality, "great virtue"],
    ["[希言]自然", V.speech, "speak seldom"],
    ["名[樸]雖", N.thing, "uncarved wood"],
    ["害[安平]太", N.quality, "safety and calm"],
    ["改[周]行", ADVERB, "everywhere"],
    ["處[荊]棘", N.tree, "thorn"],
    ["無[疵]乎", N.form, "flaw"],
    ["善[淵]與", N.land, "a deep pool"],
    ["如[嬰]兒", N.person, "infant"],
    ["眾[甫]", N.time, "beginning", "fǔ"],
    ["有[榮]觀", V.quality, "splendid"],
    ["觀[燕]處", V.manner, "at ease", "yàn"],
  ],
  dejing: [
    ["退[夷]道", V.quality, "level"],
    ["若[纇]上", V.quality, "rough, knotted", "lèi"],
    ["纇[上德]", N.quality, "the highest virtue"],
    ["德[若谷]", V.manner, "be like a valley"],
    ["出[彌遠]", V.quality, "go farther"],
    ["脫[子孫]", N.kin, "descendants"],
    ["乃[普]故", V.quality, "reach everywhere"],
    ["[知]和曰", V.act],
    ["知[和]曰", N.quality, "harmony"],
    ["民[淳淳]", V.manner, "simple and honest"],
    ["烹[小鮮]", N.food, "small fish"],
    ["張[弓]與", N.thing],
    ["猶[張]弓", V.act, "draw (a bow)"],
    ["強[梁]者", V.quality, "violent"],
    ["下[歙]歙", V.manner, "be drawn in, humble", "xī"],
    ["歙[歙]為", V.manner, "be drawn in, humble", "xī"],
    ["[百谷]王", N.land, "the hundred valleys"],
    ["司[契]", N.thing, "tally, contract", "qì"],
    ["其[兌]", N.body, "openings of the senses", "duì"],
  ],
  dazongshi: [
    ["其[卓]乎", V.quality, "stand above"],
    ["乎[崔]乎", V.manner, "be pressed, urged", "cuī"],
    ["五[管]", N.body, "vessel, organ"],
    ["[頤]隱於", N.body, "chin", "yí"],
    ["隱於[齊]", N.body, "navel", "qí"],
    ["於[淵]不", N.land, "deep water"],
    ["[澤]及萬世", N.made, "bounty"],
    ["恣[睢]轉", V.manner, "be unrestrained", "suī"],
    ["爲[軹]", "PART p,助詞,句末,*", "a closing particle, as 只"],
    ["而[奚來]", V.act, "why come"],
  ],
  dechongfu: [
    ["冬[夏]青青", N.time, "summer", "xià"],
    ["子[齊]執政", V.quality, "be the equal of"],
    ["[子]无乃稱", N.kin, "you, sir"],
    ["子[无]乃稱", NEGATIVE, "do not"],
    ["乎[四域]", N.land, "the four frontiers"],
    ["[靈]府", V.quality, "numinous"],
    ["於[兌]使", N.quality, "openness, cheer"],
    ["爲[商]聖人", N.deed, "trade", "shāng"],
    ["用[商]四者", N.deed, "trade", "shāng"],
    ["且[蘄]以", V.act, "seek", "qí"],
  ],
  qiwulun: [
    ["言[炎炎]", V.manner, "blazing"],
    ["言[詹詹]", V.manner, "chattering", "zhān"],
    ["慹[姚]佚", V.manner, "frivolous", "yáo"],
    ["姚[佚]啓", V.manner, "dissolute", "yì"],
    ["楹[厲]與", N.person, "a leper, a hideous person"],
    ["舉[莛]與", N.tree, "stalk", "tíng"],
    ["施[恢]恑", V.manner, "vast"],
    ["恢[恑]憰", V.manner, "strange", "guǐ"],
    ["恑[憰]怪", V.manner, "deceptive", "jué"],
    ["曰[狙]公", N.animal, "monkey", "jū"],
    ["名[實]未", N.made, "substance"],
    ["[滑]疑之", V.manner, "confusing", "gǔ"],
    ["蓬[艾]之", N.tree, "mugwort", "ài"],
    ["慄[恂]懼", V.manner, "be afraid", "xún"],
    ["塗[樊]然", ADVERBIAL, "in confusion", "fán"],
    ["爲[孟浪]之", V.manner, "be wild, groundless"],
    ["月[挾]宇宙", V.act, "carry under the arm", "xié"],
    ["挾[宇宙]", N.land, "space and time"],
    ["謂[汝夢]", V.act, "you dream"],
    ["其[滑]涽", V.manner, "be muddled", "gǔ"],
    ["以[曼]衍", V.manner, "let spread freely", "màn"],
    ["曼[衍]", V.manner, "let spread freely", "yǎn"],
    ["問[景]曰", N.form, "shadow", "yǐng"],
    ["與[景]曰", N.form, "shadow", "yǐng"],
    ["[曩子]行", JUST_NOW, "just now you"],
    ["[曩子]坐", JUST_NOW, "just now you"],
    ["[胡]蝶", N.animal, "butterfly", "hú"],
    ["胡[蝶]", N.animal, "butterfly", "dié"],
  ],
  renjianshi: [
    ["而[彊]以", V.act, "force upon", "qiǎng"],
    ["无[疵]焉", N.form, "flaw"],
    ["於[无]疵", V.act, "be without"],
    ["无[疵]汝", N.form, "flaw"],
    ["言[蘄]乎", V.act, "seek", "qí"],
    ["白[吉祥]", N.quality, "good fortune"],
    ["乎[陽]常", N.form, "the yang, the open and forceful"],
    ["乎[陰]泰", N.form, "the yin, the dark and hidden"],
    ["[泰]至則", DEGREE, "to excess"],
    ["乎[諒]常", N.quality, "good faith", "liàng"],
    ["爲棟[梁]", N.thing, "beam"],
    ["貴人富[商]", N.role, "merchant", "shāng"],
    ["徵[武]士", V.manner, "martial"],
    ["[頤]隱於", N.body, "chin", "yí"],
    ["隱於[齊]", N.body, "navel", "qí"],
    ["[迷陽]迷陽", N.tree, "brambles"],
    ["乎[羽]莫", N.body, "feather", "yǔ"],
  ],
  xiaoyaoyou: [
    ["里[摶]扶", V.act, "wheel upward", "tuán"],
    ["[蜩]與鷽", N.animal, "cicada", "tiáo"],
    ["與[鷽]鳩", N.animal, "a small dove", "xué"],
    ["鷽[鳩]笑", N.animal, "dove", "jiū"],
    ["槍[榆枋]", N.tree, "elm and sapan trees"],
    ["適[莽]蒼", N.land, "the green countryside", "mǎng"],
    ["斥[鴳]笑", N.animal, "quail", "yàn"],
    ["雪[淖]約", V.manner, "gentle", "chuò"],
    ["淖[約]若", V.manner, "graceful", "yuē"],
    ["垢[秕]穅", N.food, "chaff", "bǐ"],
    ["資[章]甫", N.thing, "a ceremonial cap (with 甫)", "zhāng"],
    ["章[甫]而", N.thing, "cap", "fǔ"],
    ["跳[梁]不", N.thing, "beam"],
  ],
  yangshengzhu: [
    ["郤[導]大", V.act, "guide"],
    ["乎[樊]中", N.thing, "cage", "fán"],
  ],
  yingdiwang: [
    ["猶[臧仁]", V.act, "store up benevolence"],
    ["[確]乎能", V.manner, "be firm", "què"],
    ["鳥[高]飛", "ADV v,動詞,描写,量", "high"],
    ["乎[神丘]", N.land, "a sacred mound"],
    ["[狂]接輿", V.manner, "mad", "kuáng"],
    ["夫[莽]眇", V.quality, "vast and hazy", "mǎng"],
    ["彊[梁]物", V.quality, "vigorous"],
    ["與世[亢]", V.act, "contend"],
    ["其[杜]權", V.act, "block"],
    ["杜[權]矣", N.made, "the balance of life"],
    ["曰[子之]先生不", "PRON n,代名詞,人称,起格", "your"],
    ["[鯢]桓", N.animal, "a great fish", "ní"],
    ["鯢[桓]", V.act, "swirl"],
    ["爲[淵]", N.land, "deep water"],
    ["淵[淵]有", N.land, "deep water"],
    ["試[齊]且", V.act, "compose himself by fasting", "zhāi"],
    ["[无]爲名", NEGATIVE, "do not"],
    ["[无]爲謀", NEGATIVE, "do not"],
    ["[无]爲知", NEGATIVE, "do not"],
  ],
  beinei: [
    ["無[須臾]", N.time, "a moment"],
    ["責[陳]言", V.speech, "state"],
    ["比[周]蔽", V.act, "form cliques", "zhōu"],
  ],
  erbing: [
    ["得[越]官", V.act, "overstep", "yuè"],
    ["當[越]官", V.act, "overstep", "yuè"],
  ],
  gufen: [
    ["士[程]行", V.act, "measure, test"],
    ["黨比[周]", V.act, "form cliques", "zhōu"],
  ],
  heshi: [
    ["獨[周]乎", V.manner, "keep wholly to"],
  ],
  "jianjie-shichen": [
    ["比[周]", V.act, "form cliques", "zhōu"],
    ["上[高陵]", N.land, "a high hill"],
    ["明法[陳]", V.act, "set out"],
    ["陳[嚴]刑", V.quality, "severe"],
    ["力[田]疾", N.land, "field"],
    ["田[疾]作", ADVERBIAL, "hard"],
    ["名[譽]以", N.quality, "fame"],
    ["愛[惠]", N.quality, "kindness"],
    ["[近]之所見", N.time, "recent times"],
  ],
  shuonan: [
    ["[周]澤", V.manner, "be close, intimate"],
    ["周[澤]", N.made, "favor"],
    ["事[陳]意", V.speech, "set out"],
  ],
  wangzheng: [
    ["[嬰]兒", N.person, "infant"],
    ["[商]賈", N.role, "merchant", "shāng"],
    ["於[文麗]", N.form, "ornament"],
    ["外[援]以", N.deed, "support"],
    ["壻[公孫]", N.kin, "the ruler’s grandsons"],
    ["功[章]服", N.thing, "insignia"],
  ],
  wudu: [
    ["株[冀]復", V.act, "hope"],
    ["於[道德]中", N.quality, "virtue"],
    ["齊[将]攻", WILL, "be about to", "jiāng"],
    ["人[譙]之", V.speech, "scold", "qiào"],
    ["吏[操]官", V.act, "wield", "cāo"],
    ["令[尹]", N.role, "chief minister (令尹)", "yǐn"],
    ["行[武]非", N.deed, "arms"],
    ["以[武]犯", N.deed, "force"],
    ["者[貞信]", N.quality, "integrity"],
    ["[超]五帝", V.act, "surpass"],
    ["弱[乱]難", V.act, "be in disorder", "luàn"],
    ["謀[希失]", V.act, "seldom err"],
    ["於[衡]也", N.group, "the horizontal alliance", "héng"],
    ["[耿]介", V.manner, "upright"],
    ["耿[介]", V.manner, "upright"],
    ["貨[賈]", N.role, "merchant", "gǔ"],
    ["商[賈]", N.role, "merchant", "gǔ"],
    ["則[商]工", N.role, "merchant", "shāng"],
    ["[商]人不", N.role, "merchant", "shāng"],
    ["[商]賈之民", N.role, "merchant", "shāng"],
    ["節[操]", N.quality, "conduct", "cāo"],
  ],
  xianxue: [
    ["於[臧獲]", N.role, "slaves"],
    ["執[操]不", N.quality, "integrity", "cāo"],
    ["儒[俠]", N.role, "knight-errant"],
    ["今[商]官", N.role, "merchant", "shāng"],
    ["禍[商]官", N.role, "merchant", "shāng"],
    ["以[陳]良", V.act, "set out"],
    ["使[齊]爲", V.quality, "be kept in order"],
    ["[嬰]兒", N.person, "infant"],
    ["㨽[痤]", N.illness, "boil, abscess", "cuó"],
    ["揊[痤]", N.illness, "boil, abscess", "cuó"],
    ["江[濬]河", V.act, "dredge", "jùn"],
  ],
  yangquan: [
    ["而[普]至", ADVERB, "everywhere"],
    ["根[幹]", N.tree, "trunk", "gàn"],
    ["得[周]合", ADVERB, "completely"],
    ["比[周]", V.act, "form cliques", "zhōu"],
    ["塞[公閭]", N.land, "the ruler’s gate"],
    ["庭將[虚]", V.quality, "be empty"],
    ["使[枝]茂", N.tree, "branch"],
    ["枝[茂]木", V.quality, "flourish"],
  ],
  youdu: [
    ["比[周]", V.act, "form cliques", "zhōu"],
    ["湊[單微]", N.form, "the finest point"],
    ["踰[越]", V.act, "overstep", "yuè"],
    ["立[司南]", N.thing, "a south-pointing instrument"],
    ["[齊]非", V.act, "even out"],
  ],
  zhudao: [
    ["名[參]同", V.act, "compare", "cān"],
    ["臣[竦]懼", V.manner, "tremble", "sǒng"],
    ["見[疵]", N.form, "flaw"],
    ["符[契]", N.thing, "tally", "qì"],
  ],
};

/** Names Stanza cuts in two, which would show the entry of another name. */
const CUT_NAMES: Readonly<Record<string, readonly string[]>> = { dazongshi: ["孟子反"] };

const word = (form: string, upos: string, xpos: string): StanzaToken => ({ form, lemma: form, upos, xpos, feats: {} });
const LIKE = word("似", "VERB", "v,動詞,行為,分類");

/** Words Stanza makes of two, apart. */
const GLUED: Readonly<Record<string, readonly StanzaToken[]>> = {
  "似口": [LIKE, word("口", "NOUN", "n,名詞,不可譲,身体")],
  "似耳": [LIKE, word("耳", "NOUN", "n,名詞,不可譲,身体")],
  "似枅": [LIKE, word("枅", "NOUN", "n,名詞,可搬,道具")],
  "似臼": [LIKE, word("臼", "NOUN", "n,名詞,可搬,道具")],
  "子无": [word("子", "NOUN", "n,名詞,人,関係"), word("无", "VERB", "v,動詞,行為,動作")],
  "世亢": [word("世", "NOUN", "n,名詞,時,*"), word("亢", "VERB", "v,動詞,行為,動作")],
  "夷道": [word("夷", "ADJ", "v,動詞,描写,形質"), word("道", "NOUN", "n,名詞,制度,儀礼")],
  "幾成": [word("幾", "ADV", "v,副詞,判断,推定"), word("成", "VERB", "v,動詞,行為,生産")],
};

/** Cuts apart the words of GLUED, in a sentence's words. */
export function cutWords(tokens: StanzaToken[]): void {
  for (let i = tokens.length - 1; i >= 0; i--) {
    const parts = GLUED[tokens[i]!.form];
    if (parts) tokens.splice(i, 1, ...parts.map((part) => ({ ...part, feats: { ...part.feats } })));
  }
}

/** Joins the parts of the names that were cut apart, in a sentence's words. */
export function joinNames(work: string, tokens: StanzaToken[]): void {
  for (const name of CUT_NAMES[work] ?? []) {
    for (let i = 0; i + 1 < tokens.length; i++) {
      if (tokens[i]!.form + tokens[i + 1]!.form !== name) continue;
      tokens.splice(i, 2, { form: name, lemma: name, upos: "PROPN", xpos: "n,名詞,人,複合的人名", feats: { NameType: "Prs" } });
    }
  }
}

const PLACES = new Map<string, [pattern: string, sense: Sense][]>();
for (const [work, places] of Object.entries(NOT_NAMES)) {
  PLACES.set(work, places.map(([pattern, tag, gloss, reading]) => [pattern, { tag, gloss, reading }]));
}
for (const [sense, works] of SENSES) {
  for (const [work, patterns] of Object.entries(works)) {
    let places = PLACES.get(work);
    if (!places) PLACES.set(work, places = []);
    for (const pattern of patterns.split(" ")) places.push([pattern, sense]);
  }
}

/** The works the table has places in. */
export const SENSE_WORKS: readonly string[] = [...PLACES.keys()];

function settle(token: MorphToken, { reading, gloss, tag, feats }: Sense): void {
  if (tag) {
    const [upos = "", xpos = ""] = tag.split(" ");
    if (upos !== token.upos) token.feats = { ...feats };
    token.upos = upos;
    token.xpos = xpos;
  }
  if (tag || gloss) token.gloss = "";
  if (gloss) token.contextGloss = gloss;
  if (reading) token.pinyin = reading;
}

/** Gives the words of a work, all of them in order, the senses of its places. Call before their analyses are made. */
export function markSenses(work: string, tokens: readonly MorphToken[]): void {
  const at = new Map<number, MorphToken>();
  let text = "";
  for (const token of tokens) {
    at.set(text.length, token);
    text += token.form;
  }
  const settled = new Map<MorphToken, Sense>();
  for (const [pattern, sense] of PLACES.get(work) ?? []) {
    const open = pattern.indexOf("[");
    const target = pattern.slice(open + 1, pattern.indexOf("]"));
    const plain = pattern.replace(/[[\]]/gu, "");
    let start = text.indexOf(plain);
    if (start < 0) throw new Error(`${work}: nothing reads ${pattern}`);
    for (; start >= 0; start = text.indexOf(plain, start + 1)) {
      const token = at.get(start + open);
      if (token?.form !== target) throw new Error(`${work}: ${target} is not a word of its own in ${pattern}`);
      const other = settled.get(token);
      if (other && other !== sense) throw new Error(`${work}: ${pattern} gives ${target} a second sense`);
      if (!other) {
        settled.set(token, sense);
        settle(token, sense);
      }
    }
  }
  for (const token of tokens) {
    if (settled.has(token)) continue;
    if (token.form === "與" && token.upos === "ADV") settle(token, WITH);
    // The treebank glosses every 食 "feed"; where it is not read sì, it means "eat".
    else if (token.form === "食" && token.gloss === "feed") token.gloss = "eat";
  }
}
