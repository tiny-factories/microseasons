/**
 * Seed script: generates schema/ko/catalog.json and schema/sekki/catalog.json.
 * kō dates are computed astronomically at runtime (products/core/src/solar-terms.ts).
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");

const SEKKI = [
  { id: 1, kanji: "立春", romaji: "Risshun", english: "Beginning of Spring", majorSeason: "spring" },
  { id: 2, kanji: "雨水", romaji: "Usui", english: "Rainwater", majorSeason: "spring" },
  { id: 3, kanji: "啓蟄", romaji: "Keichitsu", english: "Insects Awaken", majorSeason: "spring" },
  { id: 4, kanji: "春分", romaji: "Shunbun", english: "Spring Equinox", majorSeason: "spring" },
  { id: 5, kanji: "清明", romaji: "Seimei", english: "Clear and Bright", majorSeason: "spring" },
  { id: 6, kanji: "穀雨", romaji: "Kokuu", english: "Grain Rains", majorSeason: "spring" },
  { id: 7, kanji: "立夏", romaji: "Rikka", english: "Beginning of Summer", majorSeason: "summer" },
  { id: 8, kanji: "小満", romaji: "Shōman", english: "Lesser Fullness", majorSeason: "summer" },
  { id: 9, kanji: "芒種", romaji: "Bōshu", english: "Grain in Ear", majorSeason: "summer" },
  { id: 10, kanji: "夏至", romaji: "Geshi", english: "Summer Solstice", majorSeason: "summer" },
  { id: 11, kanji: "小暑", romaji: "Shōsho", english: "Lesser Heat", majorSeason: "summer" },
  { id: 12, kanji: "大暑", romaji: "Taisho", english: "Greater Heat", majorSeason: "summer" },
  { id: 13, kanji: "立秋", romaji: "Risshū", english: "Beginning of Autumn", majorSeason: "autumn" },
  { id: 14, kanji: "処暑", romaji: "Shosho", english: "End of Heat", majorSeason: "autumn" },
  { id: 15, kanji: "白露", romaji: "Hakuro", english: "White Dew", majorSeason: "autumn" },
  { id: 16, kanji: "秋分", romaji: "Shūbun", english: "Autumn Equinox", majorSeason: "autumn" },
  { id: 17, kanji: "寒露", romaji: "Kanro", english: "Cold Dew", majorSeason: "autumn" },
  { id: 18, kanji: "霜降", romaji: "Sōkō", english: "Frost Descent", majorSeason: "autumn" },
  { id: 19, kanji: "立冬", romaji: "Rittō", english: "Beginning of Winter", majorSeason: "winter" },
  { id: 20, kanji: "小雪", romaji: "Shōsetsu", english: "Lesser Snow", majorSeason: "winter" },
  { id: 21, kanji: "大雪", romaji: "Taisetsu", english: "Greater Snow", majorSeason: "winter" },
  { id: 22, kanji: "冬至", romaji: "Tōji", english: "Winter Solstice", majorSeason: "winter" },
  { id: 23, kanji: "小寒", romaji: "Shōkan", english: "Lesser Cold", majorSeason: "winter" },
  { id: 24, kanji: "大寒", romaji: "Daikan", english: "Greater Cold", majorSeason: "winter" },
];

const KO_ENTRIES = [
  ["東風解凍", "Harukaze kōri wo toku", "East wind melts the ice", ["east wind", "ice melt"], "turn"],
  ["黄鶯睍睆", "Uguisu naku", "Bush warblers start singing", ["warbler song"], "build"],
  ["魚上氷", "Uo kōri wo izuru", "Fish emerge from under ice", ["fish", "ice"], "turn"],
  ["土脉潤起", "Tsuchi no shō uruoi okoru", "Rain moistens the soil", ["rain", "soil"], "build"],
  ["霞始靆", "Kasumi hajimete tanabiku", "Spring haze lingers in the mountains", ["haze", "mist"], "wait"],
  ["草木萌動", "Sōmoku mebae izuru", "Grass and trees begin to sprout", ["sprouting", "buds"], "build"],
  ["蟄虫啓戸", "Mushi kisu o izuru", "Hibernating insects emerge", ["insects", "awakening"], "turn"],
  ["桃始開", "U no hana saku", "Peach blossoms begin to bloom", ["peach blossom"], "build"],
  ["雷乃発声", "Kaminari sunawachi koe o hassu", "First thunder rumbles", ["thunder"], "turn"],
  ["玄鳥至", "Tsubame kitaru", "Swallows return", ["swallows", "migration"], "build"],
  ["鴻雁北", "Kōgan kitaru", "Wild geese fly north", ["geese", "migration"], "build"],
  ["虹始見", "Niji hajimete arawaru", "First rainbows appear", ["rainbow"], "wait"],
  ["葭始生", "Ashi hajimete shōzu", "Reeds begin to sprout", ["reeds"], "build"],
  ["霜止出苗", "Shimo yamite nae izuru", "Last frost; rice seedlings appear", ["frost", "seedlings"], "turn"],
  ["牡丹華", "Botan hana saku", "Peonies bloom", ["peony"], "build"],
  ["萍始生", "Uki ha hajimete shōzu", "Duckweed sprouts on ponds", ["duckweed"], "build"],
  ["鳴鸠伏其羽", "Hototogisu naku", "Cuckoos call from the hills", ["cuckoo"], "build"],
  ["戴勝降于桑", "Kiji naku", "Lesser coucal arrives in mulberry trees", ["coucal"], "build"],
  ["蝼蛄鸣", "Rōkai naku", "Mole crickets chirp", ["cricket"], "build"],
  ["蚯蚓出", "Mimizu ideru", "Earthworms emerge", ["earthworm"], "build"],
  ["王瓜生", "Urī shōzu", "Snakesgourd vines sprout", ["vines"], "build"],
  ["苦菜秀", "Nigana hajimete saku", "Bitter greens flourish", ["greens"], "build"],
  ["靡草死", "Hōkiboshi shōzu", "False hemp withers", ["withering"], "turn"],
  ["麦秋至", "Mugi no toki itaru", "Wheat ripens", ["wheat", "harvest"], "harvest"],
  ["螳螂生", "Kamakiri shōzu", "Praying mantises hatch", ["mantis"], "build"],
  ["腐草為螢", "Kusaretaru kusa hotaru to naru", "Rotten grass becomes fireflies", ["fireflies"], "wait"],
  ["反舌無", "Mozu naku", "Japanese robin sings", ["robin"], "build"],
  ["蝉始鸣", "Semi hajimete naku", "Cicadas begin to sing", ["cicada"], "build"],
  ["半夏生", "Hangeshō shōzu", "Crow-dipper sprouts", ["crow-dipper"], "build"],
  ["温風至", "Natsukaze itaru", "Warm winds blow", ["warm wind"], "wait"],
  ["小暑至", "Shōsho itaru", "Lesser heat arrives", ["heat"], "wait"],
  ["蓮始開", "Hasu hajimete hiraku", "Lotus flowers begin to open", ["lotus"], "build"],
  ["鷹乃学習", "Taka wa sunawachi waza o narau", "Hawks learn to fly", ["hawks"], "build"],
  ["桐始結花", "Kiri hajimete hana o musubu", "Paulownia trees bloom", ["paulownia"], "build"],
  ["土潤溽暑", "Tsuchi utō mushi atsushi", "Earth is damp; air is humid", ["humidity"], "wait"],
  ["大雨時行", "Taiu tokidoki furu", "Heavy rains fall", ["heavy rain"], "wait"],
  ["涼風至", "Suzukaze itaru", "Cool winds arrive", ["cool wind"], "turn"],
  ["寒蝉鳴", "Higurashi naku", "Evening cicadas sing", ["cicada"], "wait"],
  ["蒙霧升降", "Fukai kiri matō", "Thick fog descends", ["fog"], "wait"],
  ["綿柎開", "Wata no hana shibe hiraku", "Cotton flowers bloom", ["cotton"], "build"],
  ["天地始粛", "Tenchi hajimete samushi", "Heat begins to subside", ["cooling"], "turn"],
  ["禾乃登", "Kokumotsu sunawachi minoru", "Grains ripen", ["grain", "harvest"], "harvest"],
  ["草露白", "Kusa no tsuyu shiroshi", "White dew on grass", ["dew"], "wait"],
  ["鶺鴒鳴", "Sekirei naku", "Wagtails sing", ["wagtail"], "build"],
  ["玄鳥去", "Tsubame saru", "Swallows depart", ["swallows", "departure"], "turn"],
  ["雷乃収声", "Kaminari sunawachi koe o osamu", "Thunder ceases", ["thunder ends"], "wait"],
  ["蟄虫坏戸", "Mushi kisu o tojiru", "Insects close their doors", ["insects", "hibernation"], "rest"],
  ["水始涸", "Mizu hajimete karuru", "Water in fields begins to dry", ["drying"], "turn"],
  ["鴻雁来", "Kōgan kitaru", "Wild geese return", ["geese"], "turn"],
  ["菊花開", "Kiku no hana hiraku", "Chrysanthemums bloom", ["chrysanthemum"], "build"],
  ["蟋蟀在戸", "Kirigirisu to ni ari", "Crickets chirp at the door", ["cricket"], "wait"],
  ["霜始降", "Shimo hajimete furu", "First frost falls", ["frost"], "turn"],
  ["霎時施", "Kosame tokidoki furu", "Light rains fall briefly", ["drizzle"], "wait"],
  ["楓蔦黄", "Momiji tsuta kibamu", "Maple and ivy turn yellow and red", ["maple", "foliage"], "turn"],
  ["山茶始開", "Tsubaki hajimete hiraku", "Camellias bloom", ["camellia"], "build"],
  ["地始凍", "Chi hajimete kōru", "Ground begins to freeze", ["freeze"], "rest"],
  ["金盞香", "Kin senka saku", "Daphne flowers bloom", ["daphne"], "build"],
  ["虹蔵不見", "Niji kakurete mizaru", "Rainbows hide away", ["rainbow"], "rest"],
  ["朔風払葉", "Kitakaze konoha o harau", "North wind strips the leaves", ["north wind", "leaves"], "turn"],
  ["橘始黄", "Tachibana hajimete kibomu", "Oranges turn yellow", ["citrus"], "harvest"],
  ["閉塞成冬", "Sora samuku fuyu to naru", "Sky cold; winter sets in", ["winter onset"], "rest"],
  ["熊蟄穴", "Kuma ana ni komoru", "Bears retreat to their dens", ["bears", "hibernation"], "rest"],
  ["鱖魚群", "Sake no uo muragaru", "Salmon gather", ["salmon"], "harvest"],
  ["乃東生", "Natsukarekusa shōzu", "Self-heal sprouts", ["self-heal"], "build"],
  ["麋角解", "Oōshika no tsuno otsuru", "Deer shed their antlers", ["deer"], "turn"],
  ["雪下出麦", "Yuki watarite mugi nobiru", "Wheat sprouts under snow", ["wheat", "snow"], "wait"],
  ["芹乃栄", "Seri sunawachi sakau", "Parsley flourishes", ["parsley"], "build"],
  ["水泉動", "Shimizu atataka wo fukumu", "Springs grow warm", ["springs"], "turn"],
  ["雉始雊", "Kiji hajimete naku", "Pheasants begin to call", ["pheasant"], "build"],
  ["款冬華", "Fuki no hana saku", "Butterbur flowers bloom", ["butterbur"], "build"],
  ["水沢腹堅", "Sawamizu kōri tsumeru", "Streams freeze solid", ["ice", "streams"], "rest"],
  ["鶏始乳", "Niwatori hajimete toya ni tsuku", "Hens begin laying again", ["hens"], "build"],
];

if (KO_ENTRIES.length !== 72) {
  console.error(`Expected 72 kō entries, got ${KO_ENTRIES.length}`);
  process.exit(1);
}
const catalog = KO_ENTRIES.map(([kanji, romaji, english, phenomena, energyDefault], i) => {
  const sekkiId = Math.floor(i / 3) + 1;
  const sekki = SEKKI[sekkiId - 1];
  return {
    id: i + 1,
    kanji,
    romaji,
    english,
    sekkiId,
    sekkiKanji: sekki.kanji,
    sekkiRomaji: sekki.romaji,
    majorSeason: sekki.majorSeason,
    phenomena,
    energyDefault,
  };
});

const koDir = path.join(root, "schema", "ko");
const sekkiDir = path.join(root, "schema", "sekki");
fs.mkdirSync(koDir, { recursive: true });
fs.mkdirSync(sekkiDir, { recursive: true });

fs.writeFileSync(path.join(koDir, "catalog.json"), JSON.stringify(catalog, null, 2));
fs.writeFileSync(path.join(sekkiDir, "catalog.json"), JSON.stringify(SEKKI, null, 2));

console.log("Generated schema/ko/catalog.json (72 entries)");
console.log("Generated schema/sekki/catalog.json (24 entries)");
