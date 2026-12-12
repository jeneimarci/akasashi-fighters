// ==========================================================
// AKASASHI FIGHTERS – KARAKTEREK, SIGMA ALTER, VIP 0-100 & 5 BOSS
// ==========================================================

const HERO_TEMPLATES = [
    // SSR (1-5)
    { id: 1, name: "Kurogane Akari", gender: "F", rarity: "SSR", role: "DPS", skill: "Vörös Sárkány Kaszabolás", hair: "#1f1b24", accent: "#ff2a5f", weapon: "Démoni Katana" },
    { id: 2, name: "Solarius Vael", gender: "M", rarity: "SSR", role: "DPS", skill: "Napkitörés ítélet", hair: "#f5f5f5", accent: "#ffd700", weapon: "Égi Fénypengék" },
    { id: 3, name: "Lunaria Selene", gender: "F", rarity: "SSR", role: "Healer", skill: "Holdfény Áldás", hair: "#c792ea", accent: "#82aaff", weapon: "Holdfény Jogar" },
    { id: 4, name: "Pyralis Kaede", gender: "F", rarity: "SSR", role: "DPS", skill: "Sárkánytűz Apokalipszis", hair: "#ff5370", accent: "#ffcb6b", weapon: "Sárkánytűz Pallos" },
    { id: 5, name: "Aegisvar Shion", gender: "M", rarity: "SSR", role: "Shield", skill: "Viharfal Bástya", hair: "#89ddff", accent: "#3498db", weapon: "Viharpenge" },

    // SS (6-13)
    { id: 6, name: "Hoshino Sakuya", gender: "F", rarity: "SS", role: "Healer", skill: "Cseresznyeszirom Gyógyítás", hair: "#ff9ebb", accent: "#ffe0eb", weapon: "Cseresznyevirág Pálca" },
    { id: 7, name: "Kageyama Jin", gender: "M", rarity: "SS", role: "DPS", skill: "Árnyék Kivégzés", hair: "#2c3e50", accent: "#9b59b6", weapon: "Árnyék Ikerpengék" },
    { id: 8, name: "Shirayuki Mirai", gender: "F", rarity: "SS", role: "DPS", skill: "Abszolút Nulla", hair: "#e0f7fa", accent: "#00bcd4", weapon: "Jégkristály Rapír" },
    { id: 9, name: "Nocturne Lilith", gender: "F", rarity: "SS", role: "DPS", skill: "Éjféli Lélekaratás", hair: "#4a148c", accent: "#ea80fc", weapon: "Éjfél Kasza" },
    { id: 10, name: "Hayabusa Riku", gender: "M", rarity: "SS", role: "DPS", skill: "Sólyom Zuhanás", hair: "#d35400", accent: "#f39c12", weapon: "Sólyom Odachi" },
    { id: 11, name: "Minamoto Aoi", gender: "F", rarity: "SS", role: "Healer", skill: "Szent Forrás Hullám", hair: "#3498db", accent: "#85c1e9", weapon: "Szent Vízkehely" },
    { id: 12, name: "Onizuka Takeru", gender: "M", rarity: "SS", role: "Shield", skill: "Oni Vasbástya", hair: "#7f8c8d", accent: "#3498db", weapon: "Vörös Oni Buzogány" },
    { id: 13, name: "Sakuraba Yume", gender: "F", rarity: "SS", role: "Healer", skill: "Álomvilág Harmónia", hair: "#f48fb1", accent: "#ce93d8", weapon: "Álomhárfa" },

    // S (14-25)
    { id: 14, name: "Tsukishima Reina", gender: "F", rarity: "S", role: "DPS", skill: "Jégcsap Sortűz", hair: "#2980b9", accent: "#aed6f1", weapon: "Fagyos Kard" },
    { id: 15, name: "Fujiwara Haruka", gender: "F", rarity: "S", role: "Healer", skill: "Elixír Eső", hair: "#8d6e63", accent: "#ffcc80", weapon: "Alkimista Főzetek" },
    { id: 16, name: "Tachibana Souma", gender: "M", rarity: "S", role: "DPS", skill: "Lángoló Roham", hair: "#c0392b", accent: "#f1c40f", weapon: "Lángoló Tőr" },
    { id: 17, name: "Kisaragi Nozomi", gender: "F", rarity: "S", role: "DPS", skill: "Csillaghullás", hair: "#9c27b0", accent: "#f3e5f5", weapon: "Csillag Penge" },
    { id: 18, name: "Kazama Hayate", gender: "M", rarity: "S", role: "DPS", skill: "Forgószél Penge", hair: "#27ae60", accent: "#a9dfbf", weapon: "Szélvész Katana" },
    { id: 19, name: "Ayanami Shizuku", gender: "F", rarity: "S", role: "Healer", skill: "Tavaszi Zápor", hair: "#5c6bc0", accent: "#c5cae9", weapon: "Esőcsepp Pálca" },
    { id: 20, name: "Murasaki Kaito", gender: "M", rarity: "S", role: "DPS", skill: "Lila Villámcsapás", hair: "#6a1b9a", accent: "#ce93d8", weapon: "Lila Villám Kard" },
    { id: 21, name: "Himekawa Rina", gender: "F", rarity: "S", role: "Shield", skill: "Valkűr Pajzsfal", hair: "#fdd835", accent: "#3498db", weapon: "Arany Lándzsa" },
    { id: 22, name: "Shinonome Akito", gender: "M", rarity: "S", role: "DPS", skill: "Hajnali Vágás", hair: "#e67e22", accent: "#fad7a0", weapon: "Hajnal Szablya" },
    { id: 23, name: "Nanase Kotori", gender: "F", rarity: "S", role: "Healer", skill: "Erdő Szíve", hair: "#81c784", accent: "#e8f5e9", weapon: "Természet Botja" },
    { id: 24, name: "Kuroki Zen", gender: "M", rarity: "S", role: "Shield", skill: "Acél Páncélzat", hair: "#212121", accent: "#3498db", weapon: "Acél Nodachi" },
    { id: 25, name: "Asakura Mio", gender: "F", rarity: "S", role: "DPS", skill: "Rózsavihar", hair: "#ec407a", accent: "#f8bbd0", weapon: "Rózsaszín Tőrök" },

    // AR (26-37)
    { id: 26, name: "Takeda Kenji", gender: "M", rarity: "AR", role: "Shield", skill: "Szamuráj Védelem", hair: "#3e2723", accent: "#3498db", weapon: "Szamuráj Pallos" },
    { id: 27, name: "Mizuhara Yui", gender: "F", rarity: "AR", role: "Healer", skill: "Erdei Áldás", hair: "#4caf50", accent: "#c8e6c9", weapon: "Erdei Íj" },
    { id: 28, name: "Sasaki Kojiro", gender: "M", rarity: "AR", role: "DPS", skill: "Fecske Vágás", hair: "#455a64", accent: "#cfd8dc", weapon: "Hosszú Katana" },
    { id: 29, name: "Hinata Koharu", gender: "F", rarity: "AR", role: "Healer", skill: "Napsugár", hair: "#ffb74d", accent: "#fff3e0", weapon: "Napfény Medál" },
    { id: 30, name: "Oda Noboru", gender: "M", rarity: "AR", role: "DPS", skill: "Démoni Lándzsa", hair: "#b71c1c", accent: "#ffcdd2", weapon: "Vas Lándzsa" },
    { id: 31, name: "Morioka Natsuki", gender: "F", rarity: "AR", role: "DPS", skill: "Jáde Mérgezés", hair: "#00897b", accent: "#b2dfdb", weapon: "Jáde Tőr" },
    { id: 32, name: "Ishida Uryu", gender: "M", rarity: "AR", role: "DPS", skill: "Ezüst Nyílzápor", hair: "#1565c0", accent: "#bbdefb", weapon: "Ezüst Íj" },
    { id: 33, name: "Kawakami Saki", gender: "F", rarity: "AR", role: "Healer", skill: "Forrásvíz", hair: "#26c6da", accent: "#e0f7fa", weapon: "Forrás Jogar" },
    { id: 34, name: "Date Masamune", gender: "M", rarity: "AR", role: "DPS", skill: "Félhold Villám", hair: "#263238", accent: "#4fc3f7", weapon: "Félhold Kard" },
    { id: 35, name: "Uesugi Kana", gender: "F", rarity: "AR", role: "DPS", skill: "Ikerpengés Tánc", hair: "#7e57c2", accent: "#ede7f6", weapon: "Kettős Szablya" },
    { id: 36, name: "Sanada Yukimura", gender: "M", rarity: "AR", role: "DPS", skill: "Vörös Lángdöfés", hair: "#d84315", accent: "#ffccbc", weapon: "Vörös Lándzsa" },
    { id: 37, name: "Tokugawa Hina", gender: "F", rarity: "AR", role: "Healer", skill: "Arany Szellő", hair: "#fbc02d", accent: "#fff9c4", weapon: "Arany Legyező" },

    // A (38-50)
    { id: 38, name: "Sato Daiki", gender: "M", rarity: "A", role: "DPS", skill: "Gyors Vágás", hair: "#5d4037", accent: "#d7ccc8", weapon: "Acél Rövidkard" },
    { id: 39, name: "Kobayashi Mei", gender: "F", rarity: "A", role: "Healer", skill: "Kezdő Gyógyítás", hair: "#3949ab", accent: "#c5cae9", weapon: "Tanonc Pálca" },
    { id: 40, name: "Suzuki Renji", gender: "M", rarity: "A", role: "Shield", skill: "Vas Pajzs", hair: "#616161", accent: "#3498db", weapon: "Vas Kard" },
    { id: 41, name: "Takahashi Yuna", gender: "F", rarity: "A", role: "DPS", skill: "Árnyékszúrás", hair: "#8e24aa", accent: "#e1bee7", weapon: "Bronz Tőr" },
    { id: 42, name: "Tanaka Haruto", gender: "M", rarity: "A", role: "DPS", skill: "Lándzsa Roham", hair: "#4e342e", accent: "#bcaaa4", weapon: "Fa-Acél Lándzsa" },
    { id: 43, name: "Watanabe Hana", gender: "F", rarity: "A", role: "Healer", skill: "Gyógyfű Főzet", hair: "#43a047", accent: "#c8e6c9", weapon: "Gyógyfű Kosár" },
    { id: 44, name: "Ito Kenta", gender: "M", rarity: "A", role: "DPS", skill: "Dojo Vágás", hair: "#546e7a", accent: "#cfd8dc", weapon: "Gyakorló Katana" },
    { id: 45, name: "Yamamoto Sora", gender: "F", rarity: "A", role: "DPS", skill: "Szélvágás", hair: "#039be5", accent: "#b3e5fc", weapon: "Könnyű Kard" },
    { id: 46, name: "Nakamura Ryo", gender: "M", rarity: "A", role: "DPS", skill: "Nehéz Csapás", hair: "#6d4c41", accent: "#d7ccc8", weapon: "Rozsdás Pallos" },
    { id: 47, name: "Kato Ayaka", gender: "F", rarity: "A", role: "Healer", skill: "Fénycsepp", hair: "#f06292", accent: "#f8bbd0", weapon: "Kezdő Jogar" },
    { id: 48, name: "Yoshida Shin", gender: "M", rarity: "A", role: "DPS", skill: "Dupla Vágás", hair: "#37474f", accent: "#b0bec5", weapon: "Kétélű Tőr" },
    { id: 49, name: "Yamada Emi", gender: "F", rarity: "A", role: "DPS", skill: "Vadász Csapás", hair: "#fb8c00", accent: "#ffe0b2", weapon: "Vadászkés" },
    { id: 50, name: "Saito Makoto", gender: "M", rarity: "A", role: "Healer", skill: "Bambusz Harmónia", hair: "#00838f", accent: "#b2ebf2", weapon: "Bambusz Pálca" },

    // 1 HETES LIMITÁLT SSR HŐS (51)
    { id: 51, name: "Crimson Valkyrie Seraphina", gender: "F", rarity: "SSR", role: "DPS", limited: true, skill: "Karmazsin Megsemmisítés", hair: "#b71c1c", accent: "#38ef7d", weapon: "Karmazsin Istenölő" },

    // ÚJ LIMITÁLT KARAKTER (52) – SIGMA ALTER (FEKETE HAJ, HOSSZÚ FEKETE RUHA, SÖTÉT BEÜTÉS)
    { id: 52, name: "Sigma Alter", gender: "M", rarity: "X", role: "DPS", limited: true, darkTheme: true, skill: "Szigma Sötét Ítélet", hair: "#0a0810", accent: "#9d4edd", weapon: "Szigma Sötét Kard" },

    // ÚJ X KARAKTER (53) – NGUYEN DZSÁNGÓ MAUGLI (KÍNAI KALAP, HÚZOTT SZEM, 150 PITY)
    { id: 53, name: "Nguyen Dzsángó Maugli", gender: "M", rarity: "X", role: "DPS", limited: true, darkTheme: true, isMaugli: true, skill: "Dzsungel Sárkány Csillapítás", hair: "#0a0810", accent: "#f4a261", weapon: "Kínai Penge" }
];

const SIGMA_ALTER_FULL_SET = [
    { slot: "weapon", name: "Szigma Sötét Kard", rarity: "X", limited: true },
    { slot: "helmet", name: "Szigma Éjfél Korona", rarity: "X", limited: true },
    { slot: "armor", name: "Szigma Hosszú Fekete Köpeny & Vértezet", rarity: "X", limited: true },
    { slot: "pants", name: "Szigma Árnyék Lábvért", rarity: "X", limited: true },
    { slot: "boots", name: "Szigma Sötét Léptek Csizma", rarity: "X", limited: true }
];

const NGUYEN_MAUGLI_FULL_SET = [
    { slot: "weapon", name: "Dzsángó Jáde Sárkánykard", rarity: "X", limited: true },
    { slot: "helmet", name: "Dzsángó Arany Kúpkalap", rarity: "X", limited: true },
    { slot: "armor", name: "Dzsángó Császári Selyemvért", rarity: "X", limited: true },
    { slot: "pants", name: "Dzsángó Bambusz Szél-Nadrág", rarity: "X", limited: true },
    { slot: "boots", name: "Dzsángó Felhőjáró Papucs", rarity: "X", limited: true }
];

const FULL_SSR_SET_TEMPLATE = [
    { slot: "weapon", name: "Isteni Karmazsin Kard", rarity: "SSR" },
    { slot: "helmet", name: "Isteni Sárkánykorona", rarity: "SSR" },
    { slot: "armor", name: "Isteni Vértezet", rarity: "SSR" },
    { slot: "pants", name: "Isteni Lábvért", rarity: "SSR" },
    { slot: "boots", name: "Isteni Léptek Csizma", rarity: "SSR" }
];

// BALANSZOLT VIP 0 - 10 (F2P IS) + VIP 11 - 20 PAID SABLON (ISMÉTLŐDIK VIP 100-IG)
const VIP_BASE_0_TO_10 = [
    { level: 0, reqPoints: 0, paidOnly: false, purple: 0, green: 0, equipRarity: null, equipCount: 0, desc: "Alap VIP szint." },
    { level: 1, reqPoints: 220, paidOnly: false, purple: 1, green: 0, equipRarity: "A", equipCount: 1, desc: "Kezdő áldás." },
    { level: 2, reqPoints: 520, paidOnly: false, purple: 2, green: 0, equipRarity: "AR", equipCount: 1, desc: "Kis lila Anver + AR felszerelés." },
    { level: 3, reqPoints: 950, paidOnly: false, purple: 2, green: 1, equipRarity: "AR", equipCount: 2, desc: "Lila Anver + 1 Zöld Anver." },
    { level: 4, reqPoints: 1550, paidOnly: false, purple: 3, green: 1, equipRarity: "S", equipCount: 1, desc: "Növekvő jutalom + S felszerelés." },
    { level: 5, reqPoints: 2350, paidOnly: false, purple: 4, green: 1, equipRarity: "S", equipCount: 2, desc: "Haladó áldás." },
    { level: 6, reqPoints: 3350, paidOnly: false, purple: 4, green: 2, equipRarity: "S", equipCount: 3, desc: "2 Zöld Anver + S szett darabok." },
    { level: 7, reqPoints: 4550, paidOnly: false, purple: 5, green: 2, equipRarity: "SS", equipCount: 1, desc: "SS felszerelés + lila/zöld Anver." },
    { level: 8, reqPoints: 6000, paidOnly: false, purple: 6, green: 2, equipRarity: "SS", equipCount: 2, desc: "Magasabb áldás." },
    { level: 9, reqPoints: 7700, paidOnly: false, purple: 7, green: 3, equipRarity: "SS", equipCount: 3, desc: "VIP 10 előtti ajándékcsomag." },
    { level: 10, reqPoints: 9800, paidOnly: false, purple: 8, green: 4, equipRarity: "SSR_FULL", equipCount: 5, desc: "TELJES FULLOS SSR FELSZERELÉS (Karddal és mindennel együtt)!" }
];

const VIP_PAID_CYCLE_TEMPLATE = [
    { purple: 4, green: 2, equipRarity: "S", equipCount: 2, desc: "Támogatói ciklus 1. lépcső." },
    { purple: 5, green: 2, equipRarity: "S", equipCount: 3, desc: "Támogatói ciklus 2. lépcső." },
    { purple: 6, green: 3, equipRarity: "SS", equipCount: 2, desc: "Támogatói ciklus 3. lépcső." },
    { purple: 6, green: 3, equipRarity: "SS", equipCount: 3, desc: "Támogatói ciklus 4. lépcső." },
    { purple: 7, green: 4, equipRarity: "SS", equipCount: 4, desc: "Támogatói ciklus 5. lépcső." },
    { purple: 8, green: 4, equipRarity: "SSR_PART", equipCount: 1, desc: "1 db SSR felszerelés + Anverek." },
    { purple: 8, green: 5, equipRarity: "SSR_PART", equipCount: 2, desc: "2 db SSR felszerelés + Anverek." },
    { purple: 9, green: 5, equipRarity: "SSR_PART", equipCount: 2, desc: "2 db SSR felszerelés + Anverek." },
    { purple: 10, green: 6, equipRarity: "SSR_PART", equipCount: 3, desc: "3 db SSR felszerelés + 10 Lila Anver." },
    { purple: 10, green: 7, equipRarity: "SSR_FULL", equipCount: 5, desc: "Ciklus Mérföldkő – Teljes fullos SSR felszerelés szett!" }
];

function buildVipLevelsUpTo100() {
    const list = [...VIP_BASE_0_TO_10];
    let lastReq = 9800;
    for (let lvl = 11; lvl <= 100; lvl++) {
        const cycleIdx = (lvl - 11) % VIP_PAID_CYCLE_TEMPLATE.length;
        const cycleNum = Math.floor((lvl - 11) / VIP_PAID_CYCLE_TEMPLATE.length) + 1;
        const tpl = VIP_PAID_CYCLE_TEMPLATE[cycleIdx];
        const stepCost = 2800 + cycleNum * 900 + cycleIdx * 450;
        lastReq += stepCost;

        list.push({
            level: lvl,
            reqPoints: lastReq,
            paidOnly: true,
            purple: tpl.purple,
            green: tpl.green,
            equipRarity: tpl.equipRarity,
            equipCount: tpl.equipCount,
            desc: `[${cycleNum}. Paid Ciklus] ${tpl.desc}`
        });
    }
    return list;
}

const VIP_LEVELS = buildVipLevelsUpTo100();

// 5 KÜLÖNLEGES BOSS — BALANSZOLT JUTALMAKKAL
const SPECIAL_BOSS_MILESTONES = {
    50:  { gold: 12000, soul: 35,  anver: 2, green: 0 },
    100: { gold: 28000, soul: 70,  anver: 4, green: 1 },
    150: { gold: 60000, soul: 120, anver: 6, green: 2 },
    200: { gold: 120000, soul: 200, anver: 10, green: 3 }
};

const SPECIAL_BOSSES = [
    { id: "sb1", name: "1. Ignivoros, a Hamvas Sárkányúr", recPower: 140000, hpMult: 18.0, atkMult: 4.5, rewardAnver: 1, rewardGold: 1400, rewardSoul: 35 },
    { id: "sb2", name: "2. Thalassor, a Mélytengeri Léviatán", recPower: 420000, hpMult: 34.0, atkMult: 7.2, rewardAnver: 1, rewardGold: 2400, rewardSoul: 55 },
    { id: "sb3", name: "3. Malakor, a Hamis Arkangyal", recPower: 1150000, hpMult: 62.0, atkMult: 11.5, rewardAnver: 2, rewardGold: 4000, rewardSoul: 85 },
    { id: "sb4", name: "4. Skollheim, a Végzet Farkasvezére", recPower: 4800000, hpMult: 130.0, atkMult: 21.0, rewardAnver: 2, rewardGold: 6800, rewardSoul: 130 },
    { id: "sb5", name: "5. Chronosar, az Örök Sárkányistenség", recPower: 18500000, hpMult: 260.0, atkMult: 38.0, rewardAnver: 3, rewardGold: 11000, rewardSoul: 190 }
];

// BALANSZOLT VIP PONT A CSOMAGOKBAN
const ANVER_SHOP_PACKS = [
    { amount: 1, usd: "$0.99", vip: 45, goldCost: null },
    { amount: 10, usd: "$6.99", vip: 360, goldCost: null },
    { amount: 20, usd: "$12.99", vip: 700, goldCost: null },
    { amount: 25, usd: "$14.99", vip: 880, goldCost: 150000 },
    { amount: 50, usd: "$25.00", vip: 1800, goldCost: 280000 },
    { amount: 100, usd: "$50.00", vip: 3750, goldCost: 500000 }
];

const GREEN_ANVIL_PACKS = [
    { amount: 1, usd: "$1.49", vip: 90 },
    { amount: 10, usd: "$9.99", vip: 600 },
    { amount: 20, usd: "$18.99", vip: 1200 },
    { amount: 25, usd: "$22.99", vip: 1550 },
    { amount: 50, usd: "$39.99", vip: 2750 },
    { amount: 100, usd: "$74.99", vip: 5500 }
];

const RARITY_MULTIPLIER = { A: 1.0, AR: 1.35, S: 1.85, SS: 2.5, SSR: 3.5, X: 4.8 };
const RARITY_ORDER = { X: 6, SSR: 5, SS: 4, S: 3, AR: 2, A: 1 };

const EQUIP_SLOTS = [
    { key: "weapon", label: "Fegyver", icon: "⚔️" },
    { key: "helmet", label: "Sisak", icon: "🪖" },
    { key: "armor", label: "Mellvért", icon: "🛡️" },
    { key: "pants", label: "Nadrág", icon: "👖" },
    { key: "boots", label: "Cipő", icon: "👢" }
];

const EQUIP_NAMES = {
    weapon: ["Vas Penge", "Acél Katana", "Rúna Kard", "Sárkányölő", "Égi Excalibur"],
    helmet: ["Bőr Fejpánt", "Acél Sisak", "Lovagi Korona", "Démon Maszk", "Napkorona"],
    armor: ["Vászon Tunika", "Láncing", "Mithril Mellvért", "Sárkánypikkely Páncél", "Isteni Vértezet"],
    pants: ["Utazó Nadrág", "Vasalásos Nadrág", "Árnyék Lábvédő", "Főnix Nadrág", "Égi Lábvért"],
    boots: ["Bőr Csizma", "Acél Bakancs", "Széljáró Csizma", "Villám Léptek", "Hermész Csizmája"]
};

// 2 ÉS 3 KARAKTERES KÖTELÉKEK + EXTRA JUTALMAK
const HERO_BONDS = [
    { id: "b1", title: "Vörös és Nap Penge (2 Hős)", ids: [1, 2], bonus: "+15% Csapat Power", extraGold: 2500, extraSoul: 60, extraAnver: 1 },
    { id: "b2", title: "Hold és Sárkány (2 Hős)", ids: [3, 4], bonus: "+15% Csapat HP", extraGold: 2500, extraSoul: 60, extraAnver: 1 },
    { id: "b3", title: "Karmazsin Trió (3 Hős)", ids: [51, 1, 52], bonus: "+28% Csapat ATK", extraGold: 6000, extraSoul: 150, extraAnver: 2 },
    { id: "b4", title: "Árnyék Szövetség (2 Hős)", ids: [7, 9], bonus: "+12% Kritikus Sebzés", extraGold: 2000, extraSoul: 50, extraAnver: 1 },
    { id: "b5", title: "Szentháromság Védők (3 Hős)", ids: [5, 12, 21], bonus: "+20% Pajzs és Védelem", extraGold: 4500, extraSoul: 110, extraAnver: 2 }
];

function createAnimePortraitSVG(hero) {
    const isMaugliPortrait = hero.id === 53 || !!hero.isMaugli;
    if (isMaugliPortrait) {
        return `
        <svg width="102" height="102" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <radialGradient id="maugli-aura" cx="50%" cy="54%" r="55%">
                    <stop offset="0%" stop-color="#f4a261" stop-opacity="0.45"/>
                    <stop offset="100%" stop-color="#07050e" stop-opacity="0"/>
                </radialGradient>
                <linearGradient id="maugli-hat-grad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#f4a261"/>
                    <stop offset="100%" stop-color="#c86d1d"/>
                </linearGradient>
            </defs>
            <rect width="120" height="120" fill="#07050e"/>
            <circle cx="60" cy="62" r="52" fill="url(#maugli-aura)"/>
            <path d="M28,118 L34,77 Q60,69 86,77 L92,118 Z" fill="#171226" stroke="#f4a261" stroke-width="1.2"/>
            <rect x="54" y="65" width="12" height="12" rx="3" fill="#e8be9e"/>
            <path d="M41,49 Q41,71 60,75 Q79,71 79,49 Q79,34 60,34 Q41,34 41,49 Z" fill="#f2cba9"/>
            <path d="M40,46 Q43,33 60,33 Q77,33 80,46 Q73,40 60,40 Q47,40 40,46 Z" fill="#09070f"/>
            <!-- Vékony, húzott kínai szemek -->
            <line x1="43" y1="53.5" x2="54" y2="51.8" stroke="#140b06" stroke-width="2.1" stroke-linecap="round"/>
            <line x1="77" y1="53.5" x2="66" y2="51.8" stroke="#140b06" stroke-width="2.1" stroke-linecap="round"/>
            <ellipse cx="48.5" cy="53" rx="4.6" ry="1.25" transform="rotate(-7 48.5 53)" fill="#140b06"/>
            <ellipse cx="71.5" cy="53" rx="4.6" ry="1.25" transform="rotate(7 71.5 53)" fill="#140b06"/>
            <path d="M55.5,64.5 Q60,66.5 64.5,64.5" fill="none" stroke="#8d5b4c" stroke-width="1.4" stroke-linecap="round"/>
            <!-- A fej tetején ülő kúpos kínai kalap -->
            <polygon points="60,11 16,32 104,32" fill="url(#maugli-hat-grad)" stroke="#ffd166" stroke-width="1.2"/>
            <path d="M16,32 Q60,38 104,32" fill="none" stroke="#ffd166" stroke-width="1.4"/>
        </svg>`;
    }
    const isSigmaDark = hero.id === 52;
    if (isSigmaDark) {
        return `
        <svg width="102" height="102" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <radialGradient id="sigma-spiky-aura" cx="50%" cy="46%" r="55%">
                    <stop offset="0%" stop-color="#9d4edd" stop-opacity="0.48"/>
                    <stop offset="65%" stop-color="#23123b" stop-opacity="0.32"/>
                    <stop offset="100%" stop-color="#06040d" stop-opacity="0"/>
                </radialGradient>
                <linearGradient id="sigma-long-coat" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#161224"/>
                    <stop offset="65%" stop-color="#090710"/>
                    <stop offset="100%" stop-color="#040307"/>
                </linearGradient>
            </defs>
            <rect width="120" height="120" fill="#07050e"/>
            <circle cx="60" cy="56" r="54" fill="url(#sigma-spiky-aura)"/>
            <!-- Hosszú fekete anime kabát / ruha -->
            <path d="M30,68 L23,118 L97,118 L90,68 Q60,60 30,68 Z" fill="url(#sigma-long-coat)" stroke="#7b2cbf" stroke-width="1"/>
            <line x1="60" y1="76" x2="60" y2="118" stroke="#9d4edd" stroke-width="1.5"/>
            <!-- Emberi anime nyak és arc -->
            <rect x="54" y="61" width="12" height="12" rx="3" fill="#f2d4be"/>
            <path d="M40,42 Q40,68 60,72 Q80,68 80,42 Q80,24 60,24 Q40,24 40,42 Z" fill="#fae3d2"/>
            <!-- Szemek és szemöldök -->
            <line x1="44" y1="44" x2="53" y2="46" stroke="#120c1c" stroke-width="1.6" stroke-linecap="round"/>
            <line x1="76" y1="44" x2="67" y2="46" stroke="#120c1c" stroke-width="1.6" stroke-linecap="round"/>
            <ellipse cx="48.5" cy="50" rx="4.2" ry="3.3" fill="#180e26"/>
            <ellipse cx="71.5" cy="50" rx="4.2" ry="3.3" fill="#180e26"/>
            <circle cx="49" cy="49.5" r="1.6" fill="#c77dff"/>
            <circle cx="72" cy="49.5" r="1.6" fill="#c77dff"/>
            <path d="M55.5,62 Q60,64 64.5,62" fill="none" stroke="#8d5b68" stroke-width="1.4" stroke-linecap="round"/>
            <!-- Fekete tüskés anime haj -->
            <polygon points="37,43 27,34 41,35 35,21 48,29 48,12 57,25 61,9 66,25 75,13 73,29 86,21 80,35 94,34 83,43 74,36 66,43 60,36 53,43 45,36" fill="#09070f" stroke="#5a189a" stroke-width="0.7"/>
        </svg>`;
    }
    const isFemale = hero.gender === "F";
    const hairBack = isFemale
        ? `<path d="M22,45 Q15,95 25,112 L95,112 Q105,95 98,45 Z" fill="${hero.hair}"/>`
        : `<path d="M28,45 L25,75 L95,75 L92,45 Z" fill="${hero.hair}"/>`;

    return `
    <svg width="102" height="102" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <defs>
            <radialGradient id="aura-${hero.id}" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="${hero.accent}" stop-opacity="0.5"/>
                <stop offset="100%" stop-color="${hero.accent}" stop-opacity="0"/>
            </radialGradient>
        </defs>
        <circle cx="60" cy="60" r="55" fill="url(#aura-${hero.id})"/>
        ${hairBack}
        <path d="M32,115 Q60,88 88,115 Z" fill="${hero.accent}"/>
        <path d="M44,92 L76,92 L72,115 L48,115 Z" fill="#1e182e"/>
        <rect x="53" y="74" width="14" height="18" rx="4" fill="#ffe0bd"/>
        <path d="M36,46 Q36,80 60,84 Q84,80 84,46 Q84,22 60,22 Q36,22 36,46 Z" fill="#ffe8cc"/>
        <ellipse cx="48" cy="54" rx="5" ry="6" fill="${hero.accent}"/>
        <ellipse cx="72" cy="54" rx="5" ry="6" fill="${hero.accent}"/>
        <circle cx="46" cy="52" r="2" fill="#ffffff"/>
        <circle cx="70" cy="52" r="2" fill="#ffffff"/>
        <path d="M34,48 Q45,18 60,20 Q75,18 86,48 Q74,34 60,42 Q46,34 34,48 Z" fill="${hero.hair}"/>
        <line x1="96" y1="20" x2="106" y2="105" stroke="${hero.accent}" stroke-width="4" stroke-linecap="round"/>
    </svg>`;
}


const CHARACTER_SKINS = {
    s_ssr_1: { id: "s_ssr_1", name: "Karmazsin Eclipse Skin", heroId: 1, accent: "#7b2cbf", hair: "#12091c", atkBonus: 140, hpBonus: 620, powerBonus: 650 },
    s_ssr_2: { id: "s_ssr_2", name: "Asztrális Napkitörés Skin", heroId: 2, accent: "#4facfe", hair: "#e0e7ff", atkBonus: 135, hpBonus: 580, powerBonus: 620 },
    s_ssr_3: { id: "s_ssr_3", name: "Éjféli Holdtündér Skin", heroId: 3, accent: "#b565ff", hair: "#9d4edd", atkBonus: 120, hpBonus: 720, powerBonus: 630 },
    s_lim_51: { id: "s_lim_51", name: "Valkűr Aszcendens Skin", heroId: 51, accent: "#4cc9f0", hair: "#5e17eb", atkBonus: 175, hpBonus: 820, powerBonus: 880 },
    s_lim_52: { id: "s_lim_52", name: "Sigma Abyss Sovereign Skin", heroId: 52, accent: "#c77dff", hair: "#07050c", atkBonus: 480, hpBonus: 2200, powerBonus: 2600 },
    s_maugli_53: { id: "s_maugli_53", name: "Nguyen Jáde Császár Skin", heroId: 53, accent: "#ffb703", hair: "#110b1c", atkBonus: 480, hpBonus: 2200, powerBonus: 2600 }
};

const AKASASHI_PASS_LEVELS = (() => {
    const arr = [];
    for (let lvl = 1; lvl <= 50; lvl++) {
        const isSkinMilestone = lvl % 10 === 0;
        // Kiegyensúlyozott, nem túlzó jutalmak
        const freeGold = 350 + lvl * 85;
        const freeSummon = lvl % 5 === 0 ? 45 : 15;
        const freePurple = lvl % 5 === 0 ? 2 : 1;

        const premGold = freeGold * 2;
        const premSummon = freeSummon * 2;
        const premPurple = freePurple * 2;
        const premGreen = lvl % 5 === 0 ? 3 : 1;

        let freeSkinId = null;
        let premSkinId = null;
        if (lvl === 10) freeSkinId = "s_ssr_1";
        if (lvl === 20) freeSkinId = "s_ssr_2";
        if (lvl === 30) freeSkinId = "s_ssr_3";
        if (lvl === 40) premSkinId = "s_lim_51";
        if (lvl === 50) premSkinId = "s_lim_52";

        arr.push({
            level: lvl,
            reqXp: 120,
            isSkinMilestone,
            free: { gold: freeGold, summon: freeSummon, purple: freePurple, skinId: freeSkinId },
            premium: { gold: premGold, summon: premSummon, purple: premPurple, green: premGreen, skinId: premSkinId }
        });
    }
    return arr;
})();


const TEAM_SYNERGY_WIZARDS = [
    {
        id: "w_meta",
        title: "⚡ Csúcs Sebzés & Kontroll Wizard",
        desc: "Erős robbanó sebzés + gyógyítás + pajzs egyensúlyban.",
        heroIds: [52, 51, 1, 3, 5]
    },
    {
        id: "w_f2p",
        title: "🛡️ Stabil Kezdő / Haladó Wizard",
        desc: "Megbízható védőpajzs, gyógyítás és stabil támadók.",
        heroIds: [26, 14, 15, 21, 18]
    },
    {
        id: "w_shadow",
        title: "🌑 Árnyék & Sötét Áttörés Wizard",
        desc: "Magas kritikus sebzés és sötét szinergiák.",
        heroIds: [52, 7, 9, 4, 11]
    }
];
