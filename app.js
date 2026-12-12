const SUPABASE_URL = "https://kysjfdogyrgjcadvvico.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt5c2pmZG9neXJnamNhZHZ2aWNvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MDAyNDcsImV4cCI6MjExMTM3NjI0N30.YTWV-xGDx3rhBxCR2TM3AW75mFS5FyDpxTjJn5H1a2A";
const SUPABASE_TABLE = "player_profiles";

// ==========================================================
// AKASASHI FIGHTERS (v8)
// - Kötelező bejelentkezés: bejelentkezés nélkül nem lehet játszani
// - Mentés fiókhoz kötve: bejelentkezéskor minden megmarad
// - Valódi játékosok ranglistája: minden belépő játékos + fejlődése + Online/Offline
// - AFK láda offline idő alatt is termel
// - Ellenfelek legyőzésénél skálázódó Gold + Lélekkő, változó számú (2-5) enemy, különböző ritkasággal & felszereléssel
// - Balanszolt VIP 0-100 fejlődés
// - Kötelékek: extra jutalmak 2-3 karakternél + automatikus ellenőrző gomb
// - Sigma Alter: 150 pitynél fixen kijön, egyben karakter + teljes felszerelésszett
// - Karakter nézetben elmosódott háttér ikon a karakter mögött
// ==========================================================

const ACCOUNTS_DB_KEY = "akasashi_fighters_accounts_v8";
const ACTIVE_USER_KEY = "akasashi_fighters_active_email_v8";

let currentAuthMode = "register";
let currentUserEmail = null;

function createDefaultState(playerName = "Játékos") {
    return {
        playerName,
        playerLevel: 1,
        playerExp: 0,
        f2pVipPoints: 0,
        paidVipPoints: 0,
        claimedVipLevels: [0],
        claimedBondBonuses: [],
        gold: 0,
        soulStones: 0,
        summonStones: 0,
        anver: 20,
        greenAnvil: 10,
        passLevel: 1,
        passXp: 0,
        passPremium: false,
        claimedPassFree: [],
        claimedPassPrem: [],
        unlockedSkins: [],
        equippedSkins: {},
        stage: 1,
        wave: 1,
        towerFloor: 1,
        battleMode: "campaign",
        activeSpecialBoss: null,
        speed: 1,
        autoUlt: true,
        pity: { hero: 0, equip: 0, limited_hero: 0, sigma_bundle: 0, maugli_banner: 0 },
        currentBanner: "hero",
        limitedEndTime: Date.now() + 7 * 24 * 60 * 60 * 1000,
        ownedHeroes: [],
        team: [null, null, null, null, null],
        inventoryEquip: [],
        selectedTeamSlot: 0,
        selectedUpgradeHeroUid: null,
        enemies: [],
        lastAfkTimestamp: Date.now(),
        checkinDay: 1,
        checkedInToday: false,
        quests: { battlesWon: 0, pullsDone: 0, upgradesDone: 0, claimed: [] }
    };
}

let state = createDefaultState();

const MAX_SPECIAL_BOSS_LEVEL = 200;

const LIMITED_30_OFFERS = {
    sigma_30: {
        id: "sigma_30",
        title: "⚡ Sigma Alter Skin Csomag",
        heroId: 52,
        heroName: "Sigma Alter",
        skinId: "s_lim_52",
        skinName: "Sigma Abyss Sovereign Skin",
        priceUsd: 30,
        statText: "+480 ATK • +2 200 HP • +2 600 Power",
        rewards: { greenAnvil: 10, anver: 25, soulStones: 120, gold: 45000 }
    },
    maugli_30: {
        id: "maugli_30",
        title: "🏮 Nguyen Dzsángó Maugli Skin Csomag",
        heroId: 53,
        heroName: "Nguyen Dzsángó Maugli",
        skinId: "s_maugli_53",
        skinName: "Nguyen Jáde Császár Skin",
        priceUsd: 30,
        statText: "+480 ATK • +2 200 HP • +2 600 Power",
        rewards: { greenAnvil: 10, anver: 25, soulStones: 120, gold: 45000 }
    }
};

function ensureLimitedOffersTimer() {
    if (!state.limitedOffersEndTime || Date.now() >= state.limitedOffersEndTime) {
        state.limitedOffersEndTime = Date.now() + 48 * 60 * 60 * 1000;
    }
}

function getSpecialBossEntry(bossId) {
    state.specialBossProgress = state.specialBossProgress || {};
    if (!state.specialBossProgress[bossId]) {
        state.specialBossProgress[bossId] = { level: 1, claimedMilestones: [] };
    }
    return state.specialBossProgress[bossId];
}

function openLimitedOffersModal() {
    ensureLimitedOffersTimer();
    renderLimitedOffersModal();
    openModal("limited-offers-modal");
}

function returnToCampaignBattle() {
    state.battleMode = "campaign";
    state.activeSpecialBoss = null;
    state.wave = 1;
    spawnEnemies();
    renderBattleArena();
    logBattle("↩️ Visszatérés a sima kampány harcokhoz!");
}

function syncReturnCampaignButton() {
    const btn = document.getElementById("return-campaign-btn");
    if (!btn) return;
    btn.classList.toggle("hidden", state.battleMode === "campaign");
}

function renderLimitedOffersModal() {
    const listEl = document.getElementById("limited-offers-list");
    if (!listEl) return;
    ensureLimitedOffersTimer();
    const remMs = Math.max(0, state.limitedOffersEndTime - Date.now());
    const h = Math.floor(remMs / 3600000);
    const m = Math.floor((remMs % 3600000) / 60000);
    const s = Math.floor((remMs % 60000) / 1000);
    const timerEl = document.getElementById("limited-offers-timer");
    if (timerEl) {
        timerEl.textContent = `⏳ Hátralévő idő: ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    state.unlockedSkins = state.unlockedSkins || [];
    state.equippedSkins = state.equippedSkins || {};
    listEl.innerHTML = Object.values(LIMITED_30_OFFERS).map(off => {
        const ownedSkin = state.unlockedSkins.includes(off.skinId);
        const r = off.rewards;
        return `
            <div class="shop-card" style="text-align:left; padding:20px; min-height:220px; display:flex; flex-direction:column; justify-content:space-between; gap:12px;">
                <div>
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
                        <strong style="font-size:17px; color:#ffd166;">${off.title}</strong>
                        <span style="font-size:16px; font-weight:900; color:#38ef7d;">$${off.priceUsd} USD</span>
                    </div>
                    <div style="font-size:13px; color:#f3e8ff; margin-top:10px;">👗 Skin: <strong>${off.skinName}</strong></div>
                    <div style="font-size:12px; color:#7dd3fc; margin-top:4px; font-weight:700;">⚡ ${off.statText}</div>
                    <div style="font-size:12px; color:#d8b4fe; margin-top:8px; line-height:1.45;">🎁 +${r.greenAnvil} Zöld Anver, +${r.anver} Lila Anver, +${r.soulStones} Lélekkő, +${r.gold.toLocaleString("hu-HU")} Gold</div>
                </div>
                <div style="margin-top:6px; display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
                    <button class="primary-btn" style="padding:10px 16px; font-size:13px;" onclick="buyLimitedCharacterOffer('${off.id}')">
                        ${ownedSkin ? "Újravásárlás ($30 PayPal)" : "Megvásárlás PayPalon ($30)"}
                    </button>
                    ${ownedSkin ? `<span style="font-size:12px; color:#38ef7d; font-weight:700;">✔ Skin feloldva</span>` : ""}
                </div>
            </div>
        `;
    }).join("");
}

function buyLimitedCharacterOffer(offerId) {
    const off = LIMITED_30_OFFERS[offerId];
    if (!off) return;
    ensureLimitedOffersTimer();
    if (Date.now() > state.limitedOffersEndTime) {
        alert("Ez a 48 órás limitált ajánlat lejárt!");
        return;
    }
    const auth = authorizePaidOrAdminCurrencyGrant({
        packType: "OFFER30",
        amount: off.priceUsd,
        vip: 300,
        label: `${off.title} ($${off.priceUsd})`,
        priceLabel: `$${off.priceUsd} PayPal`
    });
    if (!auth.allowed) return;

    state.unlockedSkins = state.unlockedSkins || [];
    if (!state.unlockedSkins.includes(off.skinId)) {
        state.unlockedSkins.push(off.skinId);
    }
    state.equippedSkins = state.equippedSkins || {};
    state.equippedSkins[off.heroId] = off.skinId;

    state.greenAnvil = (state.greenAnvil || 0) + off.rewards.greenAnvil;
    state.anver = (state.anver || 0) + off.rewards.anver;
    state.soulStones = (state.soulStones || 0) + off.rewards.soulStones;
    state.gold = (state.gold || 0) + off.rewards.gold;
    addVipPoints(300, true);

    updateHUD();
    saveGame(false);
    renderLimitedOffersModal();
    if (typeof renderHeroesTab === "function") renderHeroesTab();
    if (typeof renderBattleArena === "function") renderBattleArena();
    logBattle(`✨ Megvásárolva: ${off.title} (${off.skinName}) + ${off.rewards.greenAnvil} Zöld Anver, ${off.rewards.anver} Lila Anver, ${off.rewards.soulStones} Lélekkő, ${off.rewards.gold.toLocaleString("hu-HU")} Gold!`);
}

setInterval(() => {
    const modal = document.getElementById("limited-offers-modal");
    if (modal && !modal.classList.contains("hidden")) {
        renderLimitedOffersModal();
    }
}, 1000);
let battleInterval = null;
let turnIndex = 0;

const MAX_STAGE = 10100;

function getStageDifficultyMultiplier(lvl) {
    // Folyamatosan és stabilan erősödő ellenfél-skálázás (1 -> 10100 szintig)
    const baseLinear = 1 + (lvl - 1) * 0.16;
    const smoothCurve = Math.pow(lvl, 1.18) * 0.045;
    const gentleClimb = Math.pow(1.00045, lvl - 1);
    return (baseLinear + smoothCurve) * gentleClimb;
}

function compareByRarityDesc(a, b) {
    const diff = (RARITY_ORDER[b.rarity] || 0) - (RARITY_ORDER[a.rarity] || 0);
    if (diff !== 0) return diff;
    return (b.stars || 0) - (a.stars || 0);
}

// ==========================================================
// BEJELENTKEZÉS, REGISZTRÁCIÓ, NÉV MÓDOSÍTÁS & MENTÉS
// ==========================================================
const ADMIN_EMAIL = "jenmarci07@gmail.com";

const PAYPAL_MERCHANT_EMAIL = "marcijenci@gmail.com";
const PAYPAL_ME_URL = "https://paypal.me/jeneimarcell666";

function getPayPalCheckoutInfo() {
    return `${PAYPAL_ME_URL} (${PAYPAL_MERCHANT_EMAIL})`;
}


function normalizeEmail(rawEmail) {
    return (rawEmail || "").trim().toLowerCase();
}

function purgeForbiddenUsers(db) {
    let changed = false;
    Object.entries(db).forEach(([key, acc]) => {
        const mail = normalizeEmail((acc && acc.email) || key);
        const uname = ((acc && acc.username) || "").trim().toLowerCase();
        if (uname === "alter kiraj" || uname === "alterkiraj" || mail.includes("alter_kiraj") || mail.includes("alterkiraj")) {
            delete db[key];
            changed = true;
        }
    });
    return changed;
}

function getAccountsDB() {
    try {
        const db = JSON.parse(localStorage.getItem(ACCOUNTS_DB_KEY) || "{}");
        if (purgeForbiddenUsers(db)) {
            localStorage.setItem(ACCOUNTS_DB_KEY, JSON.stringify(db));
        }
        return db;
    } catch (e) {
        return {};
    }
}

function saveAccountsDB(db) {
    localStorage.setItem(ACCOUNTS_DB_KEY, JSON.stringify(db));
}

function switchAuthMode(mode) {
    currentAuthMode = mode;
    document.getElementById("tab-reg-btn").classList.toggle("active", mode === "register");
    document.getElementById("tab-login-btn").classList.toggle("active", mode === "login");
    document.getElementById("group-username").style.display = mode === "register" ? "block" : "none";
    document.getElementById("auth-submit-text").textContent =
        mode === "register" ? "Fiók Létrehozása és Belépés" : "Bejelentkezés a Játékba";
    document.getElementById("auth-error").textContent = "";
}

function isEmailAlreadyUsed(db, email) {
    const target = normalizeEmail(email);
    return Object.entries(db).some(([key, acc]) => {
        const accMail = normalizeEmail((acc && acc.email) || key);
        return accMail === target;
    });
}

function isAdminAccount(email) {
    return normalizeEmail(email) === ADMIN_EMAIL;
}

function handleAuthSubmit(e) {
    e.preventDefault();
    const email = normalizeEmail(document.getElementById("auth-email").value);
    const password = document.getElementById("auth-password").value;
    const username = document.getElementById("auth-username").value.trim();
    const errEl = document.getElementById("auth-error");
    const db = getAccountsDB();

    if (currentAuthMode === "register") {
        if (!username || username.length < 2) {
            errEl.textContent = "Adj meg egy legalább 2 karakteres játékosnevet!";
            return;
        }
        if (username.toLowerCase() === "alter kiraj" || username.toLowerCase() === "alterkiraj") {
            errEl.textContent = "Ez a felhasználónév nem engedélyezett!";
            return;
        }
        const delSetBeforeReg = getDeletedAccountsSet();
        if (delSetBeforeReg.has(email)) {
            delSetBeforeReg.delete(email);
            saveDeletedAccountsSet(delSetBeforeReg);
        }
        if (isEmailAlreadyUsed(db, email)) {
            errEl.textContent = "Ezzel az e-mail címmel már létrehoztak fiókot! Egy e-mail cím csak egyszer használható fiók létrehozásakor.";
            return;
        }
        const nameTaken = Object.values(db).some(acc => acc.username.toLowerCase() === username.toLowerCase());
        if (nameTaken) {
            errEl.textContent = "Ez a játékosnév már foglalt! Válassz másikat.";
            return;
        }

        const freshState = createDefaultState(username);
        const starterIds = [26, 38, 14, 39, 27];
        starterIds.forEach((id, idx) => {
            const hero = createHeroInstance(id);
            freshState.ownedHeroes.push(hero);
            freshState.team[idx] = hero.uid;
        });
        freshState.selectedUpgradeHeroUid = freshState.ownedHeroes[0].uid;

        const randomCode = "AKSS-" + Math.random().toString(36).substring(2, 8).toUpperCase();
        freshState.issuedPromoCodes = [randomCode];
        freshState.usedPromoCodes = [];

        const isAdmin = isAdminAccount(email);
        db[email] = {
            email,
            username,
            password,
            isAdmin,
            online: true,
            lastActive: Date.now(),
            state: freshState
        };
        saveAccountsDB(db);

        const noticeEl = document.getElementById("reg-code-notice");
        if (noticeEl) {
            noticeEl.classList.remove("hidden");
            noticeEl.innerHTML = `
                <div>📧 <strong>Sikeres regisztráció!</strong> Értesítést küldtünk a(z) <strong>${email}</strong> címre.${isAdmin ? " <strong>(ADMIN JOGOSULTSÁG AKTÍV)</strong>" : ""}</div>
                <div style="margin-top:4px;">🎁 Ajándék SS karakter kódod: <strong style="color:#ffd166;">${randomCode}</strong> (beválthatod a játékon belüli <strong>Kódbeváltó</strong> fülön egy véletlenszerű SS hősért!).</div>
            `;
        }
        loginSuccess(email);
        pushPlayerProfileToSupabase(true);
        document.getElementById("redeem-code-input").value = randomCode;
    } else {
        const acc = db[email];
        if (!acc || acc.password !== password) {
            errEl.textContent = "Hibás e-mail cím vagy jelszó!";
            return;
        }
        if (isAdminAccount(email)) {
            acc.isAdmin = true;
        }
        acc.online = true;
        acc.lastActive = Date.now();
        saveAccountsDB(db);
        loginSuccess(email);
    }
}

function loginSuccess(email) {
    currentUserEmail = email;
    localStorage.setItem(ACTIVE_USER_KEY, email);
    const db = getAccountsDB();
    const acc = db[email];

    state = {
        ...createDefaultState(acc.username),
        ...(acc.state || {}),
        pity: {
            ...createDefaultState(acc.username).pity,
            ...((acc.state && acc.state.pity) || {})
        },
        quests: {
            ...createDefaultState(acc.username).quests,
            ...((acc.state && acc.state.quests) || {})
        }
    };
    state.playerName = acc.username;

    enforceAdminUiVisibility();
    document.body.classList.remove("locked-auth");
    document.getElementById("auth-gate").classList.add("hidden");
    startSessionSystems();
    (async () => {
        await pullPlayersFromSupabase();
        await pushPlayerProfileToSupabase(true);
        presentNextGiftBoxIfAny();
    })();
}

function logoutUser() {
    if (currentUserEmail) {
        const logoutEmail = currentUserEmail;
        const db = getAccountsDB();
        if (db[logoutEmail]) {
            db[logoutEmail].online = false;
            db[logoutEmail].lastActive = Date.now();
            db[logoutEmail].state = state;
            saveAccountsDB(db);
        }
        pushOfflineStatusToSupabase(logoutEmail);
    }
    localStorage.removeItem(ACTIVE_USER_KEY);
    currentUserEmail = null;
    if (battleInterval) clearInterval(battleInterval);
    enforceAdminUiVisibility();
    document.body.classList.add("locked-auth");
    document.getElementById("auth-gate").classList.remove("hidden");
    switchAuthMode("login");
}

function openDeleteAccountModal() {
    if (!currentUserEmail) return;
    const inputEl = document.getElementById("delete-account-confirm-input");
    const errEl = document.getElementById("delete-account-error");
    if (inputEl) inputEl.value = "";
    if (errEl) errEl.textContent = "";
    openModal("delete-account-modal");
}

async function confirmDeleteOwnAccount() {
    if (!currentUserEmail) return;
    const inputEl = document.getElementById("delete-account-confirm-input");
    const errEl = document.getElementById("delete-account-error");
    const typed = (inputEl ? inputEl.value : "").trim().toUpperCase();

    if (typed !== "TÖRLÉS" && typed !== "TORLES") {
        if (errEl) errEl.textContent = 'A törléshez írd be pontosan: TÖRLÉS';
        return;
    }

    const emailToDelete = normalizeEmail(currentUserEmail);
    const db = getAccountsDB();
    Object.keys(db).forEach(k => {
        if (normalizeEmail(k) === emailToDelete) delete db[k];
    });
    saveAccountsDB(db);
    await deletePlayerAccountFromSupabase(emailToDelete);

    localStorage.removeItem(ACTIVE_USER_KEY);
    currentUserEmail = null;
    if (battleInterval) {
        clearInterval(battleInterval);
        battleInterval = null;
    }
    state = createDefaultState();

    closeModal("delete-account-modal");
    document.body.classList.add("locked-auth");
    document.getElementById("auth-gate").classList.remove("hidden");
    switchAuthMode("register");

    const noticeEl = document.getElementById("reg-code-notice");
    if (noticeEl) {
        noticeEl.classList.add("hidden");
        noticeEl.innerHTML = "";
    }
}


function openRenameModal() {
    document.getElementById("rename-input").value = state.playerName || "";
    openModal("rename-modal");
}

function saveNewPlayerName() {
    const newName = document.getElementById("rename-input").value.trim();
    if (!newName || newName.length < 2) {
        return alert("A játékosnévnek legalább 2 karakter hosszúnak kell lennie!");
    }
    const db = getAccountsDB();
    const nameTaken = Object.entries(db).some(
        ([mail, acc]) => mail !== currentUserEmail && acc.username.toLowerCase() === newName.toLowerCase()
    );
    if (nameTaken) {
        return alert("Ez a játékosnév már foglalt egy másik regisztrált játékosnál!");
    }

    state.playerName = newName;
    saveGame(false);
    updateHUD();
    closeModal("rename-modal");
    logBattle(`✏️ Új játékosnév beállítva: ${newName}`);
}

window.addEventListener("beforeunload", () => {
    if (currentUserEmail) {
        const db = getAccountsDB();
        if (db[currentUserEmail]) {
            db[currentUserEmail].online = false;
            db[currentUserEmail].lastActive = Date.now();
            db[currentUserEmail].state = state;
            saveAccountsDB(db);
        }
    }
});

function showSaveProgressToast(msg) {
    let toast = document.getElementById("save-progress-toast");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "save-progress-toast";
        toast.style.cssText = "position:fixed;bottom:84px;right:18px;z-index:9999;background:linear-gradient(135deg,#1b5e20,#2e7d32);color:#fff;padding:12px 18px;border-radius:12px;font-weight:700;font-size:13px;box-shadow:0 8px 24px rgba(0,0,0,0.45);border:1px solid #66bb6a;transition:opacity 0.3s ease;";
        document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.style.opacity = "1";
    toast.style.display = "block";
    clearTimeout(window.__saveToastTimer);
    window.__saveToastTimer = setTimeout(() => {
        toast.style.opacity = "0";
        setTimeout(() => { toast.style.display = "none"; }, 300);
    }, 2800);
}

function saveGame(showMsg = false) {
    if (!currentUserEmail) return;
    const db = getAccountsDB();
    if (db[currentUserEmail]) {
        db[currentUserEmail].username = state.playerName;
        db[currentUserEmail].isAdmin = isAdminAccount(currentUserEmail);
        db[currentUserEmail].online = true;
        db[currentUserEmail].lastActive = Date.now();
        db[currentUserEmail].state = state;
        saveAccountsDB(db);
    }
    if (showMsg) {
        const msg = "💾 Mentette a jelenlegi progressedet!";
        logBattle(msg);
        showSaveProgressToast(msg);
    }
    pushPlayerProfileToSupabase(true);
    broadcastLiveUpdate("save");
}

function initApp() {
    try {
        const savedEmail = localStorage.getItem(ACTIVE_USER_KEY);
        const db = getAccountsDB();
        if (savedEmail && db[savedEmail]) {
            db[savedEmail].online = true;
            db[savedEmail].lastActive = Date.now();
            saveAccountsDB(db);
            loginSuccess(savedEmail);
            return;
        }
    } catch (e) {
        console.error("initApp error:", e);
    }
    document.body.classList.add("locked-auth");
    const authGate = document.getElementById("auth-gate");
    if (authGate) authGate.classList.remove("hidden");
}

let limitedTimerInterval = null;
let autoSaveInterval = null;

function startSessionSystems() {
    try {
        const sorted = [...(state.ownedHeroes || [])].sort(compareByRarityDesc);
        if (!state.selectedUpgradeHeroUid && sorted[0]) {
            state.selectedUpgradeHeroUid = sorted[0].uid;
        }
    } catch (e) {}

    for (const [fnName, fn] of [
        ["renderShops", renderShops],
        ["renderSpecialBosses", renderSpecialBosses],
        ["spawnEnemies", spawnEnemies],
        ["updateHUD", updateHUD],
        ["renderBattleArena", renderBattleArena],
        ["startBattleLoop", startBattleLoop]
    ]) {
        try { fn(); } catch (e) { console.error(fnName + " error:", e); }
    }

    if (limitedTimerInterval) clearInterval(limitedTimerInterval);
    limitedTimerInterval = setInterval(() => {
        try { updateLimitedTimer(); } catch (e) {}
    }, 1000);

    if (autoSaveInterval) clearInterval(autoSaveInterval);
    autoSaveInterval = setInterval(() => {
        try { saveGame(false); } catch (e) {}
    }, 10000);

    try { startSupabaseLiveLoop(); } catch (e) {}
}

// ==========================================================
// VIP 0–100 LOGIKA (BALANSZOLT)
// ==========================================================
function getEffectiveVipPoints() {
    const f2pCap = VIP_LEVELS[10].reqPoints;
    return Math.min(f2pCap, state.f2pVipPoints) + state.paidVipPoints;
}

function getCurrentVipLevel() {
    const pts = getEffectiveVipPoints();
    let current = 0;
    for (const v of VIP_LEVELS) {
        if (pts >= v.reqPoints) {
            current = v.level;
        } else {
            break;
        }
    }
    return current;
}

function addVipPoints(amount, isPaidOrPull = false) {
    if (isPaidOrPull) {
        state.paidVipPoints += amount;
    } else {
        const f2pCap = VIP_LEVELS[10].reqPoints;
        if (state.f2pVipPoints < f2pCap) {
            state.f2pVipPoints = Math.min(f2pCap, state.f2pVipPoints + amount);
        }
    }
}

function claimVipReward(lvl) {
    const vipObj = VIP_LEVELS.find(v => v.level === lvl);
    if (!vipObj) return;
    if (getCurrentVipLevel() < lvl) return alert("Még nem érted el ezt a VIP szintet!");
    const res = applySingleVipRewardInternal(lvl);
    if (!res) return;

    logBattle(`👑 VIP ${lvl} jutalom átvéve! +${res.purple} Lila Anver, +${res.green} Zöld Anver${res.equips.length ? ", Felszerelés: " + res.equips.join(", ") : ""}`);
    updateHUD();
    saveGame(false);
    renderVipModal();
}

function applySingleVipRewardInternal(lvl) {
    const vipObj = VIP_LEVELS.find(v => v.level === lvl);
    if (!vipObj) return null;
    if (getCurrentVipLevel() < lvl) return null;
    state.claimedVipLevels = Array.isArray(state.claimedVipLevels) ? state.claimedVipLevels : [];
    state.inventoryEquip = Array.isArray(state.inventoryEquip) ? state.inventoryEquip : [];
    if (state.claimedVipLevels.includes(lvl)) return null;

    state.claimedVipLevels.push(lvl);
    const purpleGain = Math.min(10, vipObj.purple || 0);
    const greenGain = Math.min(10, vipObj.green || 0);
    state.anver += purpleGain;
    state.greenAnvil += greenGain;

    const addedEquips = [];
    if (vipObj.equipRarity === "SSR_FULL") {
        FULL_SSR_SET_TEMPLATE.forEach(item => {
            const eq = {
                uid: "eq_" + Math.random().toString(36).substr(2, 9),
                slot: item.slot,
                rarity: "SSR",
                limited: false,
                name: item.name,
                level: 1
            };
            state.inventoryEquip.push(eq);
            addedEquips.push(eq.name);
        });
    } else if (vipObj.equipRarity === "SSR_PART") {
        const count = Math.min(10, vipObj.equipCount || 0);
        for (let i = 0; i < count; i++) {
            const slotObj = EQUIP_SLOTS[i % EQUIP_SLOTS.length];
            const eq = {
                uid: "eq_" + Math.random().toString(36).substr(2, 9),
                slot: slotObj.key,
                rarity: "SSR",
                limited: false,
                name: "Isteni " + slotObj.label,
                level: 1
            };
            state.inventoryEquip.push(eq);
            addedEquips.push(eq.name);
        }
    } else if (vipObj.equipRarity && (vipObj.equipCount || 0) > 0) {
        const rIdx = ["A", "AR", "S", "SS", "SSR"].indexOf(vipObj.equipRarity);
        const count = Math.min(10, vipObj.equipCount);
        for (let i = 0; i < count; i++) {
            const slotObj = EQUIP_SLOTS[i % EQUIP_SLOTS.length];
            const eq = {
                uid: "eq_" + Math.random().toString(36).substr(2, 9),
                slot: slotObj.key,
                rarity: vipObj.equipRarity,
                limited: false,
                name: EQUIP_NAMES[slotObj.key][Math.max(0, rIdx)],
                level: 1
            };
            state.inventoryEquip.push(eq);
            addedEquips.push(eq.name);
        }
    }

    return { level: lvl, purple: purpleGain, green: greenGain, equips: addedEquips };
}

function claimAllAvailableVipRewards() {
    const curLvl = getCurrentVipLevel();
    let claimedLevelsCount = 0;
    let totalPurple = 0;
    let totalGreen = 0;
    const allEquips = [];

    for (let lvl = 1; lvl <= curLvl; lvl++) {
        const res = applySingleVipRewardInternal(lvl);
        if (res) {
            claimedLevelsCount++;
            totalPurple += res.purple;
            totalGreen += res.green;
            allEquips.push(...res.equips);
        }
    }

    if (claimedLevelsCount === 0) {
        alert(`Nincs több beclaimelhető VIP jutalom az aktuális VIP ${curLvl} szintig!`);
        return;
    }

    updateHUD();
    saveGame(false);
    renderVipModal();

    const eqNote = allEquips.length ? ` | Felszerelések (${allEquips.length} db): ${allEquips.slice(0, 6).join(", ")}${allEquips.length > 6 ? "..." : ""}` : "";
    logBattle(`👑 Összes elérhető VIP jutalom átvéve (${claimedLevelsCount} szint, VIP ${curLvl}-ig): +${totalPurple} Lila Anver, +${totalGreen} Zöld Anver${eqNote}!`);
}

function renderVipModal() {
    const curLvl = getCurrentVipLevel();
    const curPts = getEffectiveVipPoints();
    const nextVip = VIP_LEVELS[curLvl + 1];

    let progressText = "";
    if (!nextVip) {
        progressText = `Gratulálunk! Elérted a maximális <strong>VIP 100</strong> szintet! (Össz VIP pont: ${curPts.toLocaleString("hu-HU")})`;
    } else if (nextVip.paidOnly && state.f2pVipPoints >= VIP_LEVELS[10].reqPoints && state.paidVipPoints === 0) {
        const needPaid = nextVip.reqPoints - curPts;
        progressText = `Jelenleg <strong>VIP ${curLvl}</strong> (${curPts.toLocaleString("hu-HU")} / ${nextVip.reqPoints.toLocaleString("hu-HU")} VIP pont).<br>
        <strong>VIP 10 felett (VIP 11–100) csak költéssel / pullokkal léphetsz tovább!</strong> Szükséges még: <strong>${needPaid.toLocaleString("hu-HU")} VIP pont</strong>.`;
    } else {
        const need = Math.max(0, nextVip.reqPoints - curPts);
        const modeNote = nextVip.paidOnly ? " (Csak pull / vásárlás ponttal érhető el)" : " (F2P-vel lassabban, vásárlással gyorsabban)";
        progressText = `Jelenleg <strong>VIP ${curLvl}</strong> (${curPts.toLocaleString("hu-HU")} / ${nextVip.reqPoints.toLocaleString("hu-HU")} VIP pont).<br>
        Következő szint (<strong>VIP ${nextVip.level}</strong>)${modeNote}: még <strong>${need.toLocaleString("hu-HU")} VIP pont</strong> kell!`;
    }

    document.getElementById("vip-status-banner").innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap;">
            <p style="font-size:13px; line-height:1.5; flex:1; min-width:240px;">${progressText}</p>
            <button class="primary-btn" onclick="claimAllAvailableVipRewards()">👑 Minden Elérhető VIP Jutalom</button>
        </div>
    `;

    document.getElementById("vip-levels-list").innerHTML = VIP_LEVELS.map(v => {
        if (v.level === 0) return "";
        const unlocked = curLvl >= v.level;
        const claimed = state.claimedVipLevels.includes(v.level);
        const isCur = curLvl === v.level;
        const eqText = v.equipRarity === "SSR_FULL"
            ? "Teljes SSR Szett (Kard + 4 páncél)"
            : v.equipRarity === "SSR_PART"
                ? `${v.equipCount} db SSR felszerelés`
                : v.equipRarity
                    ? `${v.equipCount} db [${v.equipRarity}] felszerelés`
                    : "Nincs felszerelés";

        return `
        <div class="vip-row ${isCur ? "current" : ""} ${unlocked ? "unlocked" : ""}">
            <div>
                <strong>VIP ${v.level}</strong>
                <span style="font-size:11px; color:var(--gold); margin-left:8px;">(${v.reqPoints.toLocaleString("hu-HU")} pont)</span>
                ${v.paidOnly ? `<span style="font-size:10px; background:#7b1fa2; color:#fff; padding:1px 6px; border-radius:5px; margin-left:6px;">PAID (11–100)</span>` : `<span style="font-size:10px; background:#2e7d32; color:#fff; padding:1px 6px; border-radius:5px; margin-left:6px;">F2P IS</span>`}
                <div style="font-size:12px; color:var(--text-dim); margin-top:3px;">
                    💜 ${v.purple} Lila Anver | 💚 ${v.green} Zöld Anver | ⚔️ ${eqText}
                </div>
                <div style="font-size:11px; color:#b8a9d9;">${v.desc}</div>
            </div>
            <div>
                <button class="primary-btn" ${!unlocked || claimed ? "disabled" : ""} onclick="claimVipReward(${v.level})">
                    ${claimed ? "Átvéve" : unlocked ? "Jutalom Átvétele" : "Zárolva"}
                </button>
            </div>
        </div>`;
    }).join("");
}

// ==========================================================
// HŐS PÉLDÁNYOK & STATISZTIKÁK
// ==========================================================
function createHeroInstance(templateId) {
    const tpl = HERO_TEMPLATES.find(h => h.id === templateId);
    return {
        uid: "h_" + Math.random().toString(36).substr(2, 9),
        templateId: tpl.id,
        name: tpl.name,
        gender: tpl.gender,
        rarity: tpl.rarity,
        role: tpl.role,
        limited: !!tpl.limited,
        skill: tpl.skill,
        hair: tpl.hair,
        accent: tpl.accent,
        weaponName: tpl.weapon,
        level: 1,
        stars: 1,
        awaken: 0,
        currentHp: 0,
        maxHp: 0,
        shield: 0,
        rage: 25,
        equip: { weapon: null, helmet: null, armor: null, pants: null, boots: null }
    };
}

function addOrUpgradeEquipFromPull(newEq) {
    newEq.stars = newEq.stars || 0;
    let existingEq = state.inventoryEquip.find(
        item => item.name === newEq.name && item.slot === newEq.slot && item.rarity === newEq.rarity
    );
    if (!existingEq) {
        for (const h of state.ownedHeroes) {
            const equipped = h.equip && h.equip[newEq.slot];
            if (equipped && equipped.name === newEq.name && equipped.rarity === newEq.rarity) {
                existingEq = equipped;
                break;
            }
        }
    }

    if (existingEq) {
        if ((existingEq.stars || 0) < 5) {
            existingEq.stars = (existingEq.stars || 0) + 1;
            return { upgraded: true, equip: existingEq };
        }
        state.inventoryEquip.push(newEq);
        return { upgraded: false, equip: newEq, maxStarsReached: true };
    }

    state.inventoryEquip.push(newEq);
    return { upgraded: false, equip: newEq };
}

function getDuplicateCountForHero(hero) {
    return state.ownedHeroes.filter(h => h.templateId === hero.templateId && h.uid !== hero.uid).length;
}

function getHeroStats(hero) {
    const mult = RARITY_MULTIPLIER[hero.rarity];
    const limitedBonus = hero.limited ? 1.3 : 1.0;
    const starMult = (1 + (hero.stars - 1) * 0.24 + hero.awaken * 0.30) * limitedBonus;

    let bonusAtk = 0;
    let bonusHp = 0;
    let equipPowerBonus = 0;

    Object.values(hero.equip).forEach(eq => {
        if (eq) {
            const eqMult = RARITY_MULTIPLIER[eq.rarity] * (eq.limited ? 1.65 : 1.0) * (1 + (eq.stars || 0) * 0.22);
            const atkAdd = Math.round(24 * eqMult * (1 + eq.level * 0.3));
            const hpAdd = Math.round(120 * eqMult * (1 + eq.level * 0.3));
            bonusAtk += atkAdd;
            bonusHp += hpAdd;
            equipPowerBonus += Math.round((atkAdd * 3 + hpAdd * 0.5));
        }
    });

    const maxHp = Math.round((500 + hero.level * 75) * mult * starMult) + bonusHp;
    const atk = Math.round((65 + hero.level * 15) * mult * starMult) + bonusAtk;
    const def = Math.round((30 + hero.level * 7) * mult * starMult);

    const power = Math.round((maxHp * 0.45 + atk * 3.2 + def * 2.1) * (1 + hero.stars * 0.14) + equipPowerBonus);
    const eqSkinId = (state.equippedSkins && state.equippedSkins[hero.templateId]) || null;
    const sk = eqSkinId ? CHARACTER_SKINS[eqSkinId] : null;
    const skAtk = sk ? sk.atkBonus : 0;
    const skHp = sk ? sk.hpBonus : 0;
    const skPwr = sk ? sk.powerBonus : 0;

    return {
        maxHp: maxHp + skHp,
        atk: atk + skAtk,
        def,
        power: power + skPwr
    };
}

function computePowerForState(targetState) {
    let base = (targetState.team || []).reduce((sum, uid) => {
        const h = (targetState.ownedHeroes || []).find(x => x.uid === uid);
        return sum + (h ? getHeroStats(h).power : 0);
    }, 0);

    const ownedIds = new Set((targetState.ownedHeroes || []).map(h => h.templateId));
    let bondMult = 1.0;
    HERO_BONDS.forEach(b => {
        if (b.ids.every(id => ownedIds.has(id))) bondMult += 0.1;
    });
    return Math.round(base * bondMult);
}

function getTotalTeamPower() {
    return computePowerForState(state);
}

// ==========================================================
// HUD & NAVIGÁCIÓ
// ==========================================================
function updateHUD() {
    document.getElementById("player-name").textContent = state.playerName || "Játékos";
    document.getElementById("player-level").textContent = `Lv. ${state.playerLevel}`;
    document.getElementById("total-cp").textContent = getTotalTeamPower().toLocaleString("hu-HU");
    document.getElementById("res-gold").textContent = state.gold.toLocaleString("hu-HU");
    document.getElementById("res-soul").textContent = state.soulStones.toLocaleString("hu-HU");
    if (document.getElementById("res-summon")) document.getElementById("res-summon").textContent = (state.summonStones || 0).toLocaleString("hu-HU");
    document.getElementById("res-anver").textContent = state.anver;
    document.getElementById("res-green-anvil").textContent = state.greenAnvil;

    const vipLvl = getCurrentVipLevel();
    document.getElementById("vip-badge").textContent = `VIP ${vipLvl}`;

    const reqExp = state.playerLevel * 100;
    document.getElementById("exp-bar").style.width = `${Math.min(100, (state.playerExp / reqExp) * 100)}%`;

    const hint = document.getElementById("speed-hint");
    if (state.playerLevel >= 30) {
        hint.textContent = "3x sebesség feloldva!";
        hint.style.color = "#38ef7d";
    }

    document.getElementById("tower-floor").textContent = `${state.towerFloor}. Emelet`;
    const ranked = computeRealPlayersLeaderboard();
    const myRank = ranked.findIndex(x => x.email === currentUserEmail) + 1;
    document.getElementById("arena-rank").textContent = `#${Math.max(1, myRank)}`;
}

function gainExp(amount) {
    state.playerExp += amount;
    let req = state.playerLevel * 100;
    while (state.playerExp >= req) {
        state.playerExp -= req;
        state.playerLevel++;
        req = state.playerLevel * 100;
        logBattle(`🎉 Szintlépés! Elérted a ${state.playerLevel}. szintet!`);
    }
    updateHUD();
}

function switchTab(tabName, btnEl) {
    document.querySelectorAll(".view-section").forEach(el => el.classList.remove("active"));
    document.querySelectorAll(".dock-btn").forEach(el => el.classList.remove("active"));

    document.getElementById(`tab-${tabName}`).classList.add("active");
    if (btnEl) btnEl.classList.add("active");

    if (tabName === "heroes") renderHeroesTab();
    if (tabName === "team") renderTeamTab();
    if (tabName === "gacha") updateGachaUI();
}

function toggleEquipCharacterSkin(templateId, skinId) {
    if (!(state.unlockedSkins || []).includes(skinId)) return alert("Ezt a skint még nem oldottad fel az Akasashi Passban!");
    state.equippedSkins = state.equippedSkins || {};
    if (state.equippedSkins[templateId] === skinId) {
        delete state.equippedSkins[templateId];
        logBattle("👗 Skin levéve.");
    } else {
        state.equippedSkins[templateId] = skinId;
        const sk = CHARACTER_SKINS[skinId];
        logBattle(`✨ Skin felvéve: ${sk.name} (+${sk.powerBonus} Power, +${sk.atkBonus} ATK, +${sk.hpBonus} HP)!`);
    }
    updateHUD();
    saveGame(false);
    renderHeroesTab();
    renderBattleArena();
}

function advanceAkasashiPassXp(extraXp = 0) {
    state.passXp = (state.passXp || 0) + extraXp;
    state.passLevel = state.passLevel || 1;
    while (state.passLevel < 50 && state.passXp >= 260) {
        state.passXp -= 120;
        state.passLevel++;
    }
    if (state.passLevel >= 50) {
        state.passLevel = 50;
        state.passXp = 0;
    }
}

function buyAkasashiPassLevel() {
    if ((state.passLevel || 1) >= 50) return alert("Már elérted a maximális 50. Akasashi Pass szintet!");
    const costGreen = 2;
    if ((state.greenAnvil || 0) < costGreen) return alert("Nincs elég Zöld Anvered (2 Zöld Anver szükséges / szint)!");
    state.greenAnvil -= costGreen;
    state.passLevel = (state.passLevel || 1) + 1;
    state.passXp = 0;
    updateHUD();
    saveGame(false);
    renderPassModal();
    logBattle(`🎫 Megvetted a ${state.passLevel}. Akasashi Pass szintet (${costGreen} Zöld Anverért)!`);
}

function activateAkasashiPassPremium() {
    if (state.passPremium) return;
    const costGreen = 12;
    if ((state.greenAnvil || 0) < costGreen) return alert("A Premium Akasashi Pass aktiválásához 12 Zöld Anver szükséges!");
    state.greenAnvil -= costGreen;
    state.passPremium = true;
    updateHUD();
    saveGame(false);
    renderPassModal();
    logBattle("👑 Premium Akasashi Pass aktiválva! 2x Lila Anver, Zöld Anver, Gold és Idézőkő jutalmak elérhetők!");
}

function claimPassReward(lvl, track) {
    const row = AKASASHI_PASS_LEVELS.find(r => r.level === lvl);
    if (!row || (state.passLevel || 1) < lvl) return;
    if (track === "free") {
        if ((state.claimedPassFree || []).includes(lvl)) return;
        state.claimedPassFree.push(lvl);
        state.gold += row.free.gold;
        state.soulStones += Math.round(row.free.summon * 0.4);
        state.anver += row.free.purple;
        if (row.free.skinId) {
            state.unlockedSkins = state.unlockedSkins || [];
            if (!state.unlockedSkins.includes(row.free.skinId)) state.unlockedSkins.push(row.free.skinId);
            const sk = CHARACTER_SKINS[row.free.skinId];
            if (sk) {
                state.equippedSkins = state.equippedSkins || {};
                state.equippedSkins[sk.heroId] = sk.id;
            }
        }
    } else {
        if (!state.passPremium) return alert("Előbb aktiváld a Premium Akasashi Pass-t!");
        if ((state.claimedPassPrem || []).includes(lvl)) return;
        state.claimedPassPrem.push(lvl);
        state.gold += row.premium.gold;
        state.soulStones += Math.round(row.premium.summon * 0.4);
        state.anver += row.premium.purple;
        state.greenAnvil += row.premium.green;
        if (row.premium.skinId) {
            state.unlockedSkins = state.unlockedSkins || [];
            if (!state.unlockedSkins.includes(row.premium.skinId)) state.unlockedSkins.push(row.premium.skinId);
            const sk = CHARACTER_SKINS[row.premium.skinId];
            if (sk) {
                state.equippedSkins = state.equippedSkins || {};
                state.equippedSkins[sk.heroId] = sk.id;
            }
        }
    }
    updateHUD();
    saveGame(false);
    renderPassModal();
}

function claimAllAvailablePassRewards() {
    advanceAkasashiPassXp(0);
    const currentLvl = Math.min(50, Math.max(1, Number(state.passLevel || 1)));
    state.claimedPassFree = Array.isArray(state.claimedPassFree) ? state.claimedPassFree : [];
    state.claimedPassPrem = Array.isArray(state.claimedPassPrem) ? state.claimedPassPrem : [];
    state.unlockedSkins = Array.isArray(state.unlockedSkins) ? state.unlockedSkins : [];
    state.equippedSkins = (state.equippedSkins && typeof state.equippedSkins === "object") ? state.equippedSkins : {};

    let claimedCount = 0;
    let totalGold = 0;
    let totalSoul = 0;
    let totalPurple = 0;
    let totalGreen = 0;
    const newlyUnlockedSkins = [];

    for (let lvl = 1; lvl <= currentLvl; lvl++) {
        const row = AKASASHI_PASS_LEVELS.find(r => r.level === lvl);
        if (!row) continue;

        if (!state.claimedPassFree.includes(lvl)) {
            state.claimedPassFree.push(lvl);
            totalGold += row.free.gold || 0;
            totalSoul += Math.round((row.free.summon || 0) * 0.4);
            totalPurple += row.free.purple || 0;
            if (row.free.skinId) {
                if (!state.unlockedSkins.includes(row.free.skinId)) {
                    state.unlockedSkins.push(row.free.skinId);
                }
                const sk = CHARACTER_SKINS[row.free.skinId];
                if (sk) {
                    state.equippedSkins[sk.heroId] = sk.id;
                    newlyUnlockedSkins.push(sk.name);
                }
            }
            claimedCount++;
        }

        if (state.passPremium && !state.claimedPassPrem.includes(lvl)) {
            state.claimedPassPrem.push(lvl);
            totalGold += row.premium.gold || 0;
            totalSoul += Math.round((row.premium.summon || 0) * 0.4);
            totalPurple += row.premium.purple || 0;
            totalGreen += row.premium.green || 0;
            if (row.premium.skinId) {
                if (!state.unlockedSkins.includes(row.premium.skinId)) {
                    state.unlockedSkins.push(row.premium.skinId);
                }
                const sk = CHARACTER_SKINS[row.premium.skinId];
                if (sk) {
                    state.equippedSkins[sk.heroId] = sk.id;
                    newlyUnlockedSkins.push(sk.name);
                }
            }
            claimedCount++;
        }
    }

    if (claimedCount === 0) {
        alert(`Nincs több beclaimelhető Battle Pass jutalom az aktuális Lv. ${currentLvl} szintig!`);
        return;
    }

    state.gold += totalGold;
    state.soulStones += totalSoul;
    state.anver += totalPurple;
    state.greenAnvil += totalGreen;

    updateHUD();
    saveGame(false);
    renderPassModal();

    const modeLabel = state.passPremium ? "FREE + PREMIUM" : "FREE";
    const skinNote = newlyUnlockedSkins.length ? ` | Skinek: ${newlyUnlockedSkins.join(", ")}` : "";
    logBattle(`🎫 Battle Pass (${modeLabel}, Lv. 1–${currentLvl}) begyűjtve: +${totalGold.toLocaleString("hu-HU")}🪙, +${totalSoul}🔮 Lélekkő, +${totalPurple} Lila Anver${totalGreen ? `, +${totalGreen} Zöld Anver` : ""}${skinNote}!`);
}

function renderPassModal() {
    advanceAkasashiPassXp(0);
    const lvl = state.passLevel || 1;
    document.getElementById("pass-header-controls").innerHTML = `
        <div>
            <strong>Akasashi Pass Szint: ${lvl} / 50</strong>
            <div style="font-size:11px; color:var(--text-dim);">XP: ${state.passXp || 0} / 260 • Státusz: <strong>${state.passPremium ? "PREMIUM AKTÍV" : "FREE"}</strong></div>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="primary-btn" onclick="buyAkasashiPassLevel()">+1 Szint (5 Zöld Anver)</button>
            <button class="primary-btn" style="background:linear-gradient(135deg,#4361ee,#7209b7);" ${state.passPremium ? "disabled" : ""} onclick="activateAkasashiPassPremium()">
                ${state.passPremium ? "Premium Aktív (50. szintnél visszajár 50)" : "Premium Pass (50 Zöld Anver)"}
            </button>
        </div>
    `;

    document.getElementById("pass-levels-list").innerHTML = AKASASHI_PASS_LEVELS.map(r => {
        const unlocked = lvl >= r.level;
        const freeClaimed = (state.claimedPassFree || []).includes(r.level);
        const premClaimed = (state.claimedPassPrem || []).includes(r.level);
        const fSkin = r.free.skinId ? CHARACTER_SKINS[r.free.skinId] : null;
        const pSkin = r.premium.skinId ? CHARACTER_SKINS[r.premium.skinId] : null;

        return `
        <div class="vip-row ${unlocked ? "unlocked" : ""}">
            <div style="flex:1; min-width:220px;">
                <strong>Lv. ${r.level}</strong> ${r.isSkinMilestone ? `<span class="pass-tier-badge pass-prem-pill">SKIN SZINT</span>` : ""}
                <div style="font-size:11px; color:#82b1ff; margin-top:3px;">
                    <span class="pass-tier-badge pass-free-pill">FREE</span>
                    +${r.free.gold}🪙, +${r.free.summon}🔮 Lélekkő, +${r.free.purple} Lila Anver${fSkin ? `, Skin: <strong>${fSkin.name}</strong>` : ""}
                </div>
                <div style="font-size:11px; color:#d88aff; margin-top:3px;">
                    <span class="pass-tier-badge pass-prem-pill">PREMIUM</span>
                    +${r.premium.gold}🪙, +${r.premium.summon}🔮 Lélekkő, +${r.premium.purple} Lila Anver, +${r.premium.green} Zöld Anver${pSkin ? `, Skin: <strong>${pSkin.name}</strong>` : ""}
                </div>
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button class="primary-btn" ${!unlocked || freeClaimed ? "disabled" : ""} onclick="claimPassReward(${r.level}, 'free')">
                    ${freeClaimed ? "Free Átvéve" : "Free"}
                </button>
                <button class="primary-btn" style="background:linear-gradient(135deg,#4361ee,#7209b7);" ${!unlocked || premClaimed || !state.passPremium ? "disabled" : ""} onclick="claimPassReward(${r.level}, 'premium')">
                    ${premClaimed ? "Prem Átvéve" : "Premium"}
                </button>
            </div>
        </div>`;
    }).join("");
}

async function openModal(id) {
    if (id === "leaderboard-modal") {
        await pullPlayersFromSupabase();
        renderLeaderboardModal();
        document.getElementById(id).classList.remove("hidden");
        return;
    }
    if (id === "vip-modal") renderVipModal();
    if (id === "afk-modal") renderAfkModal();
    if (id === "quest-modal") renderQuestModal();
    if (id === "checkin-modal") renderCheckinModal();
    if (id === "bonds-modal") renderBondsModal();
    if (id === "codex-modal") renderCodexModal();
    if (id === "pass-modal") renderPassModal();
    document.getElementById(id).classList.remove("hidden");
}

function closeModal(id) {
    document.getElementById(id).classList.add("hidden");
}

// ==========================================================
// HARCRENDSZER (TÖBB ELLENFÉL, RITKASÁG & FELSZERELÉS, SKÁLÁZÓDÓ JUTALOM)
// ==========================================================
function toggleSpeed() {
    const maxSpeed = state.playerLevel >= 30 ? 3 : 2;
    state.speed = state.speed >= maxSpeed ? 1 : state.speed + 1;
    document.getElementById("speed-btn").textContent = `${state.speed}x Sebesség`;
    startBattleLoop();
}

function toggleAutoUlt() {
    state.autoUlt = !state.autoUlt;
    document.getElementById("auto-ult-btn").textContent = `Auto Ultimate: ${state.autoUlt ? "BE" : "KI"}`;
}

function startBattleLoop() {
    if (battleInterval) clearInterval(battleInterval);
    const delay = Math.round(1250 / state.speed);
    battleInterval = setInterval(executeBattleTurn, delay);
}

function challengeStageBoss() {
    state.battleMode = "boss";
    spawnEnemies();
    renderBattleArena();
    logBattle(`🔥 ${state.stage}. Szint Boss kihívva!`);
}

function startTowerBattle() {
    state.battleMode = "tower";
    switchTab("battle", document.querySelector(".dock-btn"));
    spawnEnemies();
    renderBattleArena();
}

function startSpecialBoss(bossId) {
    const boss = SPECIAL_BOSSES.find(b => b.id === bossId);
    if (!boss) return;
    state.battleMode = "special_boss";
    state.activeSpecialBoss = boss;
    switchTab("battle", document.querySelector(".dock-btn"));
    spawnEnemies();
    renderBattleArena();
    logBattle(`🐉 Különleges Boss Kihívás: ${boss.name}!`);
}

function generateEnemyGearSummary(rarityKey, level) {
    const rIdx = ["A", "AR", "S", "SS", "SSR"].indexOf(rarityKey);
    const slotObj = EQUIP_SLOTS[level % EQUIP_SLOTS.length];
    return `[${rarityKey}] ${EQUIP_NAMES[slotObj.key][Math.max(0, rIdx)]}`;
}

function spawnEnemies() {
    state.enemies = [];
    const mode = state.battleMode;
    const isMilestoneBoss = (mode === "campaign" && state.stage % 10 === 0 && state.wave === 3);

    const isAutoTenStageBoss = (mode === "campaign" && state.stage % 10 === 0);
    if (mode === "special_boss" && state.activeSpecialBoss) {
        const sb = state.activeSpecialBoss;
        const prog = getSpecialBossEntry(sb.id);
        const bLvl = Math.min(MAX_SPECIAL_BOSS_LEVEL, Math.max(1, prog.level || 1));
        const lvlScale = 1 + (bLvl - 1) * 0.085 + Math.pow(bLvl, 1.18) * 0.03;
        const tpl = HERO_TEMPLATES[51];
        const maxHp = Math.round(4500 * sb.hpMult * lvlScale);
        state.enemies.push({
            uid: "sboss_" + Date.now(),
            templateId: tpl.id,
            name: `${sb.name} [Lv.${bLvl}/${MAX_SPECIAL_BOSS_LEVEL}]`,
            rarity: "X",
            role: "DPS",
            hair: tpl.hair,
            accent: "#ff1744",
            level: bLvl,
            stars: 10,
            gearLabel: "Boss Szett",
            maxHp,
            currentHp: maxHp,
            shield: 0,
            rage: 0,
            atk: Math.round(280 * sb.atkMult * lvlScale)
        });
    } else if (mode === "boss" || isMilestoneBoss || isAutoTenStageBoss) {
        const tpl = HERO_TEMPLATES[state.stage % 10];
        const diffMult = getStageDifficultyMultiplier(state.stage);
        const maxHp = Math.round(620 * diffMult * 2.45);
        const bossStars = Math.min(10, Math.max(5, Math.ceil(state.stage / 100)));
        state.enemies.push({
            uid: "boss_" + Date.now(),
            templateId: tpl.id,
            name: `[BOSS] ${tpl.name}`,
            rarity: "SSR",
            role: "DPS",
            hair: tpl.hair,
            accent: "#ff1744",
            level: state.stage,
            stars: bossStars,
            gearLabel: generateEnemyGearSummary("SSR", state.stage),
            maxHp,
            currentHp: maxHp,
            shield: 0,
            rage: 0,
            atk: Math.round(48 * diffMult * 1.32)
        });
    } else {
        const baseLvl = mode === "tower" ? state.towerFloor * 3 : state.stage;
        const poolCounts = [2, 3, 4, 5];
        const count = poolCounts[(baseLvl + state.wave) % poolCounts.length];
        const raritiesPool = ["A", "AR", "S", "SS", "SSR", "X"];
        const diffMult = getStageDifficultyMultiplier(baseLvl);

        for (let i = 0; i < count; i++) {
            const tpl = HERO_TEMPLATES[(baseLvl * 7 + i * 11 + state.wave * 3) % 50];
            const rOffset = Math.min(5, Math.floor(baseLvl / 600) + (i % 2));
            const enemyRarity = raritiesPool[Math.min(5, Math.max(0, rOffset))];
            const rMult = RARITY_MULTIPLIER[enemyRarity];
            const waveMult = 1 + (state.wave - 1) * 0.08;
            const scale = diffMult * waveMult * (0.9 + rMult * 0.14);
            const maxHp = Math.round(290 * scale);

            state.enemies.push({
                uid: "e_" + i + "_" + Date.now(),
                templateId: tpl.id,
                name: `${tpl.name.split(" ")[1]} (${enemyRarity})`,
                rarity: enemyRarity,
                role: i % 3 === 2 ? "Healer" : i % 3 === 1 ? "Shield" : "DPS",
                hair: tpl.hair,
                accent: tpl.accent,
                level: baseLvl,
                stars: Math.min(10, Math.max(1, Math.ceil(baseLvl / 250))),
                gearLabel: generateEnemyGearSummary(enemyRarity === "X" ? "SSR" : enemyRarity, baseLvl + i),
                maxHp,
                currentHp: maxHp,
                shield: 0,
                rage: 0,
                atk: Math.round(32 * scale)
            });
        }
    }

    state.team.forEach(uid => {
        const hero = state.ownedHeroes.find(h => h.uid === uid);
        if (hero) {
            const stats = getHeroStats(hero);
            hero.maxHp = stats.maxHp;
            if (hero.currentHp <= 0 || state.wave === 1 || mode !== "campaign") {
                hero.currentHp = stats.maxHp;
                hero.shield = 0;
                hero.rage = Math.max(hero.rage || 0, 25);
            }
        }
    });

    const chap = Math.ceil(state.stage / 10);
    const sbProg = (mode === "special_boss" && state.activeSpecialBoss) ? getSpecialBossEntry(state.activeSpecialBoss.id) : null;
    document.getElementById("chapter-name").textContent =
        mode === "tower" ? `Démoni Torony - ${state.towerFloor}. Emelet` :
        mode === "special_boss" && state.activeSpecialBoss ? `${state.activeSpecialBoss.name} • Lv. ${sbProg.level} / ${MAX_SPECIAL_BOSS_LEVEL}` :
        `${chap}. Fejezet ${state.stage % 10 === 0 ? "• Boss Szint" : ""}`;

    document.getElementById("stage-title").textContent =
        mode === "campaign" ? `Szint ${state.stage} / ${MAX_STAGE} | Hullám ${state.wave}/3 (${state.enemies.length} ellenfél)` :
        mode === "special_boss" && sbProg ? `Boss Szint ${sbProg.level} / ${MAX_SPECIAL_BOSS_LEVEL}` :
        `Különleges Harc`;
    syncReturnCampaignButton();
}

function applyDamageToUnit(unit, rawDmg, color = "#ff5252", prefix = "-") {
    let dmgLeft = rawDmg;
    if (unit.shield > 0) {
        const absorbed = Math.min(unit.shield, dmgLeft);
        unit.shield -= absorbed;
        dmgLeft -= absorbed;
        showFloatingText(unit.uid, `🛡️ -${absorbed}`, "#5dade2");
    }
    if (dmgLeft > 0) {
        unit.currentHp = Math.max(0, unit.currentHp - dmgLeft);
        showFloatingText(unit.uid, `${prefix}${dmgLeft}`, color);
    }
    triggerHitShake(unit.uid);
}

function triggerUltimate(uid) {
    const hero = state.ownedHeroes.find(h => h.uid === uid);
    if (!hero || hero.rage < 100 || hero.currentHp <= 0) return;

    hero.rage = 0;
    const isAlly = state.team.includes(hero.uid);
    triggerUltAnim(hero.uid, isAlly);

    const stats = getHeroStats(hero);
    const aliveEnemies = state.enemies.filter(e => e.currentHp > 0);
    const allies = state.team.map(id => state.ownedHeroes.find(h => h.uid === id)).filter(h => h && h.currentHp > 0);

    if (hero.role === "Healer") {
        const heal = Math.round(stats.atk * 1.75);
        allies.forEach(a => {
            a.currentHp = Math.min(a.maxHp, a.currentHp + heal);
            triggerHealEffect(a.uid, `+${heal} ULT!`);
        });
        logBattle(`💚 [ULTIMATE] ${hero.name} (${hero.skill}): Csapatgyógyítás (+${heal} HP)!`);
    } else if (hero.role === "Shield") {
        const shieldAmt = Math.round(stats.maxHp * 0.38);
        allies.forEach(a => {
            a.shield += shieldAmt;
            triggerShieldEffect(a.uid, `🛡️ +${shieldAmt}`);
        });
        logBattle(`🛡️ [ULTIMATE] ${hero.name} (${hero.skill}): Védőpajzs az egész csapatra (+${shieldAmt})!`);
    } else {
        const dmg = Math.round(stats.atk * 2.5);
        aliveEnemies.forEach(e => {
            applyDamageToUnit(e, dmg, "#ff9f1a", "ULT -");
        });
        logBattle(`🔥 [ULTIMATE] ${hero.name} (${hero.skill}): ${dmg} sebzés minden ellenfélre!`);
    }
    renderBattleArena();
}

function executeBattleTurn() {
    const allies = state.team
        .map(uid => state.ownedHeroes.find(h => h.uid === uid))
        .filter(h => h && h.currentHp > 0);
    const aliveEnemies = state.enemies.filter(e => e.currentHp > 0);

    if (aliveEnemies.length === 0) {
        handleBattleVictory();
        return;
    }

    if (allies.length === 0) {
        logBattle("💀 A csapatod elesett! Újraindítás a jelenlegi szinten...");
        state.battleMode = "campaign";
        state.wave = 1;
        spawnEnemies();
        renderBattleArena();
        return;
    }

    if (state.autoUlt) {
        const readyHero = allies.find(h => h.rage >= 100);
        if (readyHero) {
            triggerUltimate(readyHero.uid);
            return;
        }
    }

    const combatants = [...allies, ...aliveEnemies];
    const actor = combatants[turnIndex % combatants.length];
    turnIndex++;

    const isAlly = allies.includes(actor);
    triggerAttackAnim(actor.uid, isAlly);

    if (isAlly) {
        const stats = getHeroStats(actor);
        actor.rage = Math.min(100, actor.rage + 35);

        if (actor.role === "Healer") {
            const target = allies.sort((a, b) => (a.currentHp / a.maxHp) - (b.currentHp / b.maxHp))[0];
            const heal = Math.round(stats.atk * 1.25);
            target.currentHp = Math.min(target.maxHp, target.currentHp + heal);
            triggerHealEffect(target.uid, `+${heal}`);
            logBattle(`💚 ${actor.name} gyógyította ${target.name} hőst (+${heal} HP).`);
        } else if (actor.role === "Shield") {
            const target = allies.sort((a, b) => (a.currentHp / a.maxHp) - (b.currentHp / b.maxHp))[0];
            const shieldVal = Math.round(stats.maxHp * 0.22);
            target.shield += shieldVal;
            triggerShieldEffect(target.uid, `🛡️ +${shieldVal}`);
            logBattle(`🛡️ ${actor.name} pajzsot adott ${target.name} hősnek (+${shieldVal}).`);
        } else {
            const target = aliveEnemies[Math.floor(Math.random() * aliveEnemies.length)];
            const isCrit = Math.random() < 0.25;
            const dmg = Math.round(stats.atk * (isCrit ? 1.5 : 1.0));
            applyDamageToUnit(target, dmg, isCrit ? "#ff2a5f" : "#ff6b6b", isCrit ? "CRIT -" : "-");
        }
    } else {
        if (actor.role === "Healer" && aliveEnemies.length > 1) {
            const target = aliveEnemies[0];
            const heal = Math.round(actor.atk * 0.9);
            target.currentHp = Math.min(target.maxHp, target.currentHp + heal);
            triggerHealEffect(target.uid, `+${heal}`);
        } else if (actor.role === "Shield") {
            const shieldVal = Math.round(actor.maxHp * 0.15);
            actor.shield += shieldVal;
            triggerShieldEffect(actor.uid, `🛡️ +${shieldVal}`);
        } else {
            const target = allies[Math.floor(Math.random() * allies.length)];
            target.rage = Math.min(100, target.rage + 20);
            applyDamageToUnit(target, actor.atk, "#f39c12", "-");
        }
    }

    renderBattleArena();
}

function handleBattleVictory() {
    state.quests.battlesWon++;
    addVipPoints(8, false);
    const mode = state.battleMode;
    const lvlScale = mode === "tower" ? state.towerFloor : state.stage;

    const enemyCountBonus = Math.max(1, state.enemies.length);
    // Balanszolt, mindig csak egy kicsivel növekvő jutalom szintenként
    const gentleGrowth = 1 + (lvlScale - 1) * 0.035 + Math.pow(lvlScale, 1.04) * 0.012;
    const scaledGold = Math.round((110 + lvlScale * 18) * gentleGrowth * (1 + (enemyCountBonus - 1) * 0.04));
    const scaledSoul = Math.round((5 + lvlScale * 0.65 + enemyCountBonus * 0.5) * (1 + (lvlScale - 1) * 0.008));
    state.soulStones += scaledSoul;
    state.passXp = (state.passXp || 0) + 25;
    advanceAkasashiPassXp(0);

    if (mode === "special_boss" && state.activeSpecialBoss) {
        const sb = state.activeSpecialBoss;
        const prog = getSpecialBossEntry(sb.id);
        const defeatedLvl = prog.level || 1;
        const bScale = 1 + (defeatedLvl - 1) * 0.04;
        const bossGold = Math.round(sb.rewardGold * bScale);
        const bossSoul = Math.round(sb.rewardSoul * bScale);
        state.anver += sb.rewardAnver;
        state.gold += bossGold;
        state.soulStones += bossSoul;

        let milestoneMsg = "";
        prog.claimedMilestones = prog.claimedMilestones || [];
        if (SPECIAL_BOSS_MILESTONES[defeatedLvl] && !prog.claimedMilestones.includes(defeatedLvl)) {
            prog.claimedMilestones.push(defeatedLvl);
            const ms = SPECIAL_BOSS_MILESTONES[defeatedLvl];
            state.gold += ms.gold;
            state.soulStones += ms.soul;
            state.anver += ms.anver;
            state.greenAnvil = (state.greenAnvil || 0) + (ms.green || 0);
            milestoneMsg = ` | 🎁 Lv.${defeatedLvl} Mérföldkő: +${ms.gold.toLocaleString("hu-HU")} Gold, +${ms.soul} Lélekkő, +${ms.anver} Lila Anver${ms.green ? ", +" + ms.green + " Zöld Anver" : ""}!`;
        }

        if (defeatedLvl < MAX_SPECIAL_BOSS_LEVEL) {
            prog.level = defeatedLvl + 1;
        }
        logBattle(`🐉 ${sb.name} (Lv.${defeatedLvl}) legyőzve! +${sb.rewardAnver} Anver, +${bossGold.toLocaleString("hu-HU")} Gold, +${bossSoul} Lélekkő${milestoneMsg}`);
        state.battleMode = "campaign";
        state.wave = 1;
    } else if (mode === "tower") {
        state.towerFloor++;
        const tSoul = Math.round(25 + state.towerFloor * 1.4);
        const tGold = Math.round(350 + state.towerFloor * 30);
        state.soulStones += tSoul;
        state.gold += tGold;
        logBattle(`🗼 Torony győzelem! +${tSoul} Lélekkő és +${tGold.toLocaleString("hu-HU")} Arany!`);
        state.battleMode = "campaign";
    } else if (mode === "boss") {
        if (state.stage < MAX_STAGE) state.stage++;
        state.wave = 1;
        const bGold = Math.round(550 + state.stage * 28);
        const bSoul = Math.round(18 + state.stage * 1.1);
        state.anver += 1;
        state.gold += bGold;
        state.soulStones += bSoul;
        gainExp(80 + Math.floor(state.stage * 0.4));
        logBattle(`🔥 Szint Boss legyőzve! Következő szint: ${state.stage}/${MAX_STAGE} (+1 Anver, +${bGold.toLocaleString("hu-HU")} Arany, +${bSoul} Lélekkő)`);
        state.battleMode = "campaign";
    } else {
        state.gold += scaledGold;
        if (state.wave < 3) {
            state.wave++;
            logBattle(`⚔️ Hullám legyőzve! +${scaledGold.toLocaleString("hu-HU")} Arany, +${scaledSoul} Lélekkő`);
        } else {
            state.wave = 1;
            const wasMilestone = state.stage % 10 === 0;
            if (state.stage < MAX_STAGE) state.stage++;
            gainExp(45 + Math.floor(state.stage * 1.2));
            if (wasMilestone) {
                state.anver += 2;
                logBattle(`🏆 10. Szintes Boss legyőzve! +2 Anver, +${scaledGold.toLocaleString("hu-HU")} Arany, +${scaledSoul} Lélekkő!`);
            } else {
                logBattle(`⚔️ Szint teljesítve! (${state.stage}/${MAX_STAGE}) +${scaledGold.toLocaleString("hu-HU")} Arany, +${scaledSoul} Lélekkő`);
            }
        }
    }

    updateHUD();
    saveGame(false);
    spawnEnemies();
    renderBattleArena();
}

function renderBattleArena() {
    document.getElementById("ally-field").innerHTML = state.team.map(uid => {
        const h = state.ownedHeroes.find(x => x.uid === uid);
        return h ? renderHeroCardHTML(h, true) : "";
    }).join("");

    document.getElementById("enemy-field").innerHTML = state.enemies.map(e => renderHeroCardHTML(e, true)).join("");

    document.getElementById("ult-dock").innerHTML = state.team.map(uid => {
        const h = state.ownedHeroes.find(x => x.uid === uid);
        if (!h) return "";
        const ready = h.rage >= 100 && h.currentHp > 0;
        return `
        <button class="ult-btn ${ready ? "ready" : ""}" onclick="triggerUltimate('${h.uid}')">
            ⚡ ${h.name} (${h.rage}%)
        </button>`;
    }).join("");
}

function renderHeroCardHTML(unit, combat = false) {
    const hpPct = unit.maxHp > 0 ? Math.max(0, (unit.currentHp / unit.maxHp) * 100) : 100;
    const dead = combat && unit.currentHp <= 0 ? "dead" : "";
    const shieldClass = combat && (unit.shield || 0) > 0 ? "shield-active" : "";
    const starsStr = "★".repeat(Math.min(10, unit.stars || 1));
    const stats = unit.equip ? getHeroStats(unit) : null;
    const hpDisplay = combat
        ? `${Math.max(0, unit.currentHp).toLocaleString("hu-HU")} / ${unit.maxHp.toLocaleString("hu-HU")}`
        : `HP: ${stats ? stats.maxHp.toLocaleString("hu-HU") : "-"}`;

  return `
    <div class="dxd-card ${dead} ${shieldClass}" id="card-${unit.uid}" data-rarity="${unit.rarity}" style="display:flex; flex-direction:column; align-items:center; justify-content:space-between; height:auto;">
        <span class="card-badge-rarity">${unit.rarity}</span>
        <span class="card-badge-role ${unit.role}">${unit.role}</span>
        <div class="card-art" style="width:100%; display:flex; flex-direction:column; justify-content:center; align-items:center;">
            ${createAnimePortraitSVG({ id: unit.templateId, gender: unit.gender || "F", hair: unit.hair, accent: unit.accent })}
        </div>
        <div class="card-footer" style="width:100%; box-sizing:border-box; margin-top:4px; ${(state.equippedSkins && state.equippedSkins[unit.templateId]) ? 'box-shadow: inset 0 1px 0 rgba(199,125,255,0.65); background: rgba(24,14,44,0.97);' : ''}">
            ${(state.equippedSkins && state.equippedSkins[unit.templateId]) ? `<div style="font-size:9px; color:#d88aff; font-weight:800;">✨ ${CHARACTER_SKINS[state.equippedSkins[unit.templateId]].name}</div>` : ""}
            <div class="card-title">${unit.name}</div>
            <div class="card-sub">Lv.${unit.level} ${unit.awaken > 0 ? `+${unit.awaken}` : ""}</div>
            <div class="hero-stars-clean" style="color:#ffd166; font-size:11px; line-height:1.2; margin:2px 0; letter-spacing:1px;">${starsStr}</div>
            ${unit.gearLabel ? `<div style="font-size:9px; color:#c4b5fd; margin-bottom:2px;">⚔️ ${unit.gearLabel}</div>` : ""}
            <div class="hp-numeric-text">❤️ ${hpDisplay}</div>
            ${combat && (unit.shield || 0) > 0 ? `<div class="shield-tag-mini">🛡️ Pajzs: ${unit.shield}</div>` : ""}
            ${combat ? `
                <div class="bar-wrap"><div class="hp-fill" style="width:${hpPct}%"></div></div>
                <div class="bar-wrap"><div class="rage-fill" style="width:${unit.rage || 0}%"></div></div>
            ` : ""}
        </div>
    </div>`;
}

// VIZUÁLIS EFFEKTEK & ANIMÁCIÓK
function triggerAttackAnim(uid, isAlly) {
    const card = document.getElementById(`card-${uid}`);
    if (!card) return;
    const cls = isAlly ? "lunge-right" : "lunge-left";
    card.classList.remove("lunge-right", "lunge-left");
    void card.offsetWidth;
    card.classList.add(cls);
}

function triggerUltAnim(uid, isAlly) {
    const card = document.getElementById(`card-${uid}`);
    if (!card) return;
    const cls = isAlly ? "ult-lunge-right" : "ult-lunge-left";
    card.classList.remove("ult-lunge-right", "ult-lunge-left");
    void card.offsetWidth;
    card.classList.add(cls);

    const wave = document.createElement("div");
    wave.className = "ult-shockwave";
    card.appendChild(wave);
    setTimeout(() => wave.remove(), 800);
}

function triggerHitShake(uid) {
    const card = document.getElementById(`card-${uid}`);
    if (!card) return;
    card.classList.remove("hit-shake");
    void card.offsetWidth;
    card.classList.add("hit-shake");
}

function triggerHealEffect(uid, text) {
    const card = document.getElementById(`card-${uid}`);
    if (!card) return;
    card.classList.add("heal-glow");
    setTimeout(() => card.classList.remove("heal-glow"), 850);

    const overlay = document.createElement("div");
    overlay.className = "heal-cross-overlay";
    overlay.innerHTML = `<div class="green-cross"></div>`;
    card.appendChild(overlay);
    setTimeout(() => overlay.remove(), 950);

    showFloatingText(uid, text, "#2ecc71");
}

function triggerShieldEffect(uid, text) {
    const card = document.getElementById(`card-${uid}`);
    if (!card) return;
    const bubble = document.createElement("div");
    bubble.className = "shield-bubble";
    bubble.textContent = "🛡️";
    card.appendChild(bubble);
    setTimeout(() => bubble.remove(), 950);

    showFloatingText(uid, text, "#5dade2");
}

function showFloatingText(uid, text, color) {
    const card = document.getElementById(`card-${uid}`);
    if (!card) return;
    const el = document.createElement("div");
    el.className = "float-dmg";
    el.style.color = color;
    el.textContent = text;
    card.appendChild(el);
    setTimeout(() => el.remove(), 950);
}

function logBattle(msg) {
    const log = document.getElementById("battle-log");
    const p = document.createElement("p");
    p.textContent = msg;
    log.prepend(p);
    if (log.children.length > 30) log.lastChild.remove();
}

// ==========================================================
// HŐSÖK & FEJLESZTÉS (ELMOSOTT HÁTTÉR IKONNAL MÖGÖTTE)
function getBulkLevelUpCost(currentLevel, steps) {
    let total = 0;
    for (let i = 0; i < steps; i++) {
        total += (currentLevel + i) * 120;
    }
    return total;
}

function getMaxAffordableLevelSteps(currentLevel, goldAvailable, maxCap = Infinity) {
    let steps = 0;
    let spent = 0;
    while (steps < maxCap) {
        const nextCost = (currentLevel + steps) * 120;
        if (spent + nextCost > goldAvailable) break;
        spent += nextCost;
        steps++;
    }
    return { steps, spent };
}

function getBulkAwakenCost(currentAwaken, steps) {
    let total = 0;
    for (let i = 0; i < steps; i++) {
        total += (currentAwaken + i + 1) * 180;
    }
    return total;
}

function getMaxAffordableAwakenSteps(currentAwaken, soulAvailable, maxCap = Infinity) {
    let steps = 0;
    let spent = 0;
    while (steps < maxCap) {
        const nextCost = (currentAwaken + steps + 1) * 180;
        if (spent + nextCost > soulAvailable) break;
        spent += nextCost;
        steps++;
    }
    return { steps, spent };
}

function getBulkEquipCost(currentEquipLevel, steps) {
    let total = 0;
    for (let i = 0; i < steps; i++) {
        total += (currentEquipLevel + i) * 90;
    }
    return total;
}

function getMaxAffordableEquipSteps(currentEquipLevel, goldAvailable, maxCap = Infinity) {
    let steps = 0;
    let spent = 0;
    while (steps < maxCap) {
        const nextCost = (currentEquipLevel + steps) * 90;
        if (spent + nextCost > goldAvailable) break;
        spent += nextCost;
        steps++;
    }
    return { steps, spent };
}

function renderHeroesTab() {
    const filter = document.getElementById("rarity-filter").value;
    let list = [...state.ownedHeroes].sort(compareByRarityDesc);
    if (filter !== "ALL") list = list.filter(h => h.rarity === filter);

    const uniqueIds = new Set(state.ownedHeroes.map(h => h.templateId));
    document.getElementById("owned-count").textContent = `${uniqueIds.size} / 52`;

    document.getElementById("upgrade-hero-list").innerHTML = list.map(h => {
        const active = h.uid === state.selectedUpgradeHeroUid ? "active" : "";
        return `
        <div class="hero-row-item ${active}" style="border-left-color:var(--rarity-${h.rarity})" onclick="selectUpgradeHero('${h.uid}')">
            <span><strong>[${h.rarity}]</strong> ${h.name}</span>
            <span>Lv.${h.level} ★${h.stars}/10</span>
        </div>`;
    }).join("");

    const hero = state.ownedHeroes.find(h => h.uid === state.selectedUpgradeHeroUid);
    const panel = document.getElementById("hero-detail-panel");
    if (!hero) return;

    const stats = getHeroStats(hero);
    const dupCount = getDuplicateCountForHero(hero);
    const lvlCost1 = getBulkLevelUpCost(hero.level, 1);
    const lvlCost50 = getBulkLevelUpCost(hero.level, 50);
    const lvlCost100 = getBulkLevelUpCost(hero.level, 100);
    const lvlMaxAll = getMaxAffordableLevelSteps(hero.level, state.gold);

    const canStarUp = hero.stars < 10 && dupCount >= 1;
    const awakenCost1 = getBulkAwakenCost(hero.awaken, 1);
    const awakenCost50 = getBulkAwakenCost(hero.awaken, 50);
    const awakenCost100 = getBulkAwakenCost(hero.awaken, 100);
    const awakenMaxAll = getMaxAffordableAwakenSteps(hero.awaken, state.soulStones);

    panel.innerHTML = `
        <div class="inspector-blur-bg" aria-hidden="true">
            <div style="transform:scale(2.4);">
                ${createAnimePortraitSVG({ id: hero.templateId, gender: hero.gender || "F", hair: hero.hair, accent: hero.accent })}
            </div>
        </div>

        <div class="inspector-content-layer">
            <div class="inspector-top">
                ${renderHeroCardHTML(hero, false)}
                <div>
                    <h2>${hero.name} <small style="color:var(--gold)">[${hero.rarity}]</small></h2>
                    <p style="font-size:12px; color:var(--text-dim)">Szerep: <strong>${hero.role}</strong> | Ultimate: <strong>${hero.skill}</strong> | Duplikátumok: <strong>${dupCount} db</strong></p>
                    <div class="stat-chips">
                        <span class="stat-chip">❤️ HP: <strong>${stats.maxHp.toLocaleString("hu-HU")}</strong></span>
                        <span class="stat-chip">⚔️ ATK: <strong>${stats.atk.toLocaleString("hu-HU")}</strong></span>
                        <span class="stat-chip">🛡️ DEF: <strong>${stats.def.toLocaleString("hu-HU")}</strong></span>
                        <span class="stat-chip">⚡ POWER: <strong>${stats.power.toLocaleString("hu-HU")}</strong></span>
                    </div>

                    <div style="margin-top:10px;">
                        <div style="font-size:11px; color:#ffd166; font-weight:700; margin-bottom:4px;">⬆️ Karakter Szintlépés (Gold):</div>
                        <div class="upgrade-actions">
                            <button class="primary-btn" onclick="levelUpHeroSteps('${hero.uid}', 1)">+1 Lv (${lvlCost1.toLocaleString("hu-HU")}🪙)</button>
                            <button class="primary-btn" onclick="levelUpHeroSteps('${hero.uid}', 50)">+50 Lv (${lvlCost50.toLocaleString("hu-HU")}🪙)</button>
                            <button class="primary-btn" onclick="levelUpHeroSteps('${hero.uid}', 100)">+100 Lv (${lvlCost100.toLocaleString("hu-HU")}🪙)</button>
                            <button class="primary-btn" style="background:linear-gradient(135deg,#ff9f1a,#ff5400);" onclick="levelUpHeroAll('${hero.uid}')">
                                🔥 ÖSSZES GOLD ERRE (+${lvlMaxAll.steps} Lv)
                            </button>
                        </div>
                    </div>

                    <div style="margin-top:10px;">
                        <div style="font-size:11px; color:#c77dff; font-weight:700; margin-bottom:4px;">🔮 Karakter Ébredés (Lélekkő):</div>
                        <div class="upgrade-actions">
                            <button class="primary-btn" onclick="awakenHeroSteps('${hero.uid}', 1)">+1 Ébredés (${awakenCost1.toLocaleString("hu-HU")}🔮)</button>
                            <button class="primary-btn" onclick="awakenHeroSteps('${hero.uid}', 50)">+50 Ébredés (${awakenCost50.toLocaleString("hu-HU")}🔮)</button>
                            <button class="primary-btn" onclick="awakenHeroSteps('${hero.uid}', 100)">+100 Ébredés (${awakenCost100.toLocaleString("hu-HU")}🔮)</button>
                            <button class="primary-btn" style="background:linear-gradient(135deg,#9d4edd,#5a189a);" onclick="awakenHeroAll('${hero.uid}')">
                                🔮 ÖSSZES LÉLEKKŐ ERRE (+${awakenMaxAll.steps})
                            </button>
                        </div>
                    </div>

                    <div class="upgrade-actions" style="margin-top:10px;">
                        <button class="primary-btn" ${canStarUp ? "" : "disabled"} onclick="starUpHero('${hero.uid}')">
                            ⭐ Csillag +1 (${hero.stars}/10 – 1 Duplikátum)
                        </button>
                        <button class="ghost-btn" onclick="upgradeAllEquip('${hero.uid}', 1)">⚡ Felszerelések +1</button>
                        <button class="ghost-btn" onclick="upgradeAllEquip('${hero.uid}', 50)">⚡ Felszerelések +50</button>
                        <button class="ghost-btn" onclick="upgradeAllEquip('${hero.uid}', 100)">⚡ Felszerelések +100</button>
                        <button class="primary-btn" style="background:linear-gradient(135deg,#00b4d8,#0077b6);" onclick="upgradeAllEquipMax('${hero.uid}')">
                            💎 ÖSSZES FELSZERELÉS MAXRA
                        </button>
                    </div>

                    ${(() => {
                        const heroSkins = Object.values(CHARACTER_SKINS).filter(s => s.heroId === hero.templateId);
                        if (!heroSkins.length) return "";
                        return `<div class="skin-chip-row">` + heroSkins.map(sk => {
                            const ownedSkin = (state.unlockedSkins || []).includes(sk.id);
                            const isEq = (state.equippedSkins || {})[hero.templateId] === sk.id;
                            return `<button class="skin-toggle-btn ${isEq ? "equipped" : ""}" ${ownedSkin ? "" : "disabled style='opacity:0.45'" } onclick="toggleEquipCharacterSkin(${hero.templateId}, '${sk.id}')">
                                ${isEq ? "✅ Rajta: " : ownedSkin ? "👗 Feltesz: " : "🔒 "}${sk.name} (+${sk.powerBonus} PWR)
                            </button>`;
                        }).join("") + `</div>`;
                    })()}
                </div>
            </div>

            <h3 style="margin-top:16px;">Felszerelések (Fegyver, Sisak, Mellvért, Nadrág, Cipő)</h3>
            <div class="equip-grid">
                ${EQUIP_SLOTS.map(slot => {
                    const eq = hero.equip[slot.key];
                    if (!eq) {
                        return `
                        <div class="equip-box">
                            <div>${slot.icon} <strong>${slot.label}</strong></div>
                            <p style="color:#777; font-size:12px; margin:10px 0;">Üres hely</p>
                            <button class="ghost-btn" onclick="openEquipModal('${hero.uid}', '${slot.key}')">Csere</button>
                        </div>`;
                    }
                    const c1 = getBulkEquipCost(eq.level, 1);
                    const c50 = getBulkEquipCost(eq.level, 50);
                    const c100 = getBulkEquipCost(eq.level, 100);
                    const maxEq = getMaxAffordableEquipSteps(eq.level, state.gold);

                    return `
                    <div class="equip-box">
                        <div>${slot.icon} <strong>${slot.label}</strong></div>
                        <p style="color:var(--rarity-${eq.rarity}); font-weight:bold; font-size:12px; margin:6px 0;">
                            [${eq.rarity}] ${eq.name} (+${eq.level}) ${"★".repeat(eq.stars || 0)} (${eq.stars || 0}/5★)
                        </p>
                        <div style="display:flex; flex-direction:column; gap:5px; margin-top:6px;">
                            <button class="primary-btn" onclick="upgradeSingleEquipSteps('${hero.uid}', '${slot.key}', 1)">+1 (${c1.toLocaleString("hu-HU")}🪙)</button>
                            <button class="primary-btn" onclick="upgradeSingleEquipSteps('${hero.uid}', '${slot.key}', 50)">+50 (${c50.toLocaleString("hu-HU")}🪙)</button>
                            <button class="primary-btn" onclick="upgradeSingleEquipSteps('${hero.uid}', '${slot.key}', 100)">+100 (${c100.toLocaleString("hu-HU")}🪙)</button>
                            <button class="primary-btn" style="background:linear-gradient(135deg,#ff9f1a,#ff5400);" onclick="upgradeSingleEquipAll('${hero.uid}', '${slot.key}')">
                                🔥 ÖSSZES GOLD ERRE (+${maxEq.steps})
                            </button>
                        </div>
                        <button class="ghost-btn" onclick="openEquipModal('${hero.uid}', '${slot.key}')">Csere</button>
                    </div>`;
                }).join("")}
            </div>
        </div>
    `;
}

function selectUpgradeHero(uid) {
    state.selectedUpgradeHeroUid = uid;
    renderHeroesTab();
}

function levelUpHeroSteps(uid, steps) {
    const hero = state.ownedHeroes.find(h => h.uid === uid);
    if (!hero) return;
    const cost = getBulkLevelUpCost(hero.level, steps);
    if (state.gold < cost) {
        return alert(`Nincs elég aranyad a +${steps} szinthez! Szükséges: ${cost.toLocaleString("hu-HU")}🪙`);
    }
    state.gold -= cost;
    hero.level += steps;
    state.quests.upgradesDone += steps;
    logBattle(`⬆️ ${hero.name} szintet lépett: +${steps} Lv (új szint: Lv.${hero.level}, -${cost.toLocaleString("hu-HU")}🪙)`);
    updateHUD();
    saveGame(false);
    renderHeroesTab();
    renderBattleArena();
}

function levelUpHeroAll(uid) {
    const hero = state.ownedHeroes.find(h => h.uid === uid);
    if (!hero) return;
    const { steps, spent } = getMaxAffordableLevelSteps(hero.level, state.gold);
    if (steps <= 0) {
        return alert("Nincs elég aranyad egyetlen szintlépésre sem!");
    }
    state.gold -= spent;
    hero.level += steps;
    state.quests.upgradesDone += steps;
    logBattle(`🔥 ÖSSZES GOLD RÁKÖLTÖTTVE: ${hero.name} kapott +${steps} szintet (Lv.${hero.level}, -${spent.toLocaleString("hu-HU")}🪙)!`);
    updateHUD();
    saveGame(false);
    renderHeroesTab();
    renderBattleArena();
}

function awakenHeroSteps(uid, steps) {
    const hero = state.ownedHeroes.find(h => h.uid === uid);
    if (!hero) return;
    const cost = getBulkAwakenCost(hero.awaken, steps);
    if (state.soulStones < cost) {
        return alert(`Nincs elég Lélekköved a +${steps} ébredéshez! Szükséges: ${cost.toLocaleString("hu-HU")}🔮`);
    }
    state.soulStones -= cost;
    hero.awaken += steps;
    state.quests.upgradesDone += steps;
    logBattle(`🔮 ${hero.name} ébredés szintje nőtt: +${steps} (új: +${hero.awaken}, -${cost.toLocaleString("hu-HU")}🔮)`);
    updateHUD();
    saveGame(false);
    renderHeroesTab();
    renderBattleArena();
}

function awakenHeroAll(uid) {
    const hero = state.ownedHeroes.find(h => h.uid === uid);
    if (!hero) return;
    const { steps, spent } = getMaxAffordableAwakenSteps(hero.awaken, state.soulStones);
    if (steps <= 0) {
        return alert("Nincs elég Lélekköved egyetlen ébredésre sem!");
    }
    state.soulStones -= spent;
    hero.awaken += steps;
    state.quests.upgradesDone += steps;
    logBattle(`🔮 ÖSSZES LÉLEKKŐ RÁKÖLTÖTTVE: ${hero.name} kapott +${steps} ébredést (+${hero.awaken}, -${spent.toLocaleString("hu-HU")}🔮)!`);
    updateHUD();
    saveGame(false);
    renderHeroesTab();
    renderBattleArena();
}

function starUpHero(uid) {
    const hero = state.ownedHeroes.find(h => h.uid === uid);
    if (!hero || hero.stars >= 10) return;

    const dupIdx = state.ownedHeroes.findIndex(h => h.templateId === hero.templateId && h.uid !== hero.uid);
    if (dupIdx === -1) return alert("Nincs duplikátumod ebből a karakterből!");

    const removedDup = state.ownedHeroes[dupIdx];
    const teamSlotIdx = state.team.indexOf(removedDup.uid);
    if (teamSlotIdx !== -1) {
        state.team[teamSlotIdx] = hero.uid;
    }
    state.ownedHeroes.splice(dupIdx, 1);

    hero.stars += 1;
    state.quests.upgradesDone++;
    logBattle(`⭐ ${hero.name} elérte a ${hero.stars}. csillagot (10-ből)!`);
    updateHUD();
    saveGame(false);
    renderHeroesTab();
    renderBattleArena();
}

function upgradeSingleEquipSteps(uid, slotKey, steps) {
    const hero = state.ownedHeroes.find(h => h.uid === uid);
    const eq = hero && hero.equip[slotKey];
    if (!eq) return;
    const cost = getBulkEquipCost(eq.level, steps);
    if (state.gold < cost) {
        return alert(`Nincs elég aranyad a +${steps} felszerelés-fejlesztéshez! Szükséges: ${cost.toLocaleString("hu-HU")}🪙`);
    }
    state.gold -= cost;
    eq.level += steps;
    state.quests.upgradesDone += steps;
    logBattle(`⚔️ ${hero.name} – ${eq.name} fejlesztve +${steps} szinttel (új: +${eq.level}, -${cost.toLocaleString("hu-HU")}🪙)`);
    updateHUD();
    saveGame(false);
    renderHeroesTab();
    renderBattleArena();
}

function upgradeSingleEquipAll(uid, slotKey) {
    const hero = state.ownedHeroes.find(h => h.uid === uid);
    const eq = hero && hero.equip[slotKey];
    if (!eq) return;
    const { steps, spent } = getMaxAffordableEquipSteps(eq.level, state.gold);
    if (steps <= 0) {
        return alert("Nincs elég aranyad a felszerelés fejlesztéséhez!");
    }
    state.gold -= spent;
    eq.level += steps;
    state.quests.upgradesDone += steps;
    logBattle(`🔥 ÖSSZES GOLD RÁKÖLTÖTTVE: ${eq.name} kapott +${steps} szintet (+${eq.level}, -${spent.toLocaleString("hu-HU")}🪙)!`);
    updateHUD();
    saveGame(false);
    renderHeroesTab();
    renderBattleArena();
}

function upgradeAllEquip(uid, steps = 1) {
    const hero = state.ownedHeroes.find(h => h.uid === uid);
    if (!hero) return;
    let totalStepsDone = 0;
    let totalSpent = 0;

    EQUIP_SLOTS.forEach(s => {
        const eq = hero.equip[s.key];
        if (!eq) return;
        const cost = getBulkEquipCost(eq.level, steps);
        if (state.gold >= cost) {
            state.gold -= cost;
            eq.level += steps;
            totalStepsDone += steps;
            totalSpent += cost;
        }
    });

    if (totalStepsDone === 0) return alert("Nincs felszerelt tárgyad vagy nincs elég aranyad a kiválasztott fejlesztéshez!");
    state.quests.upgradesDone += totalStepsDone;
    logBattle(`⚡ ${hero.name} felszerelései fejlesztve (+${steps} / tárgy, -${totalSpent.toLocaleString("hu-HU")}🪙)`);
    updateHUD();
    saveGame(false);
    renderHeroesTab();
    renderBattleArena();
}

function upgradeAllEquipMax(uid) {
    const hero = state.ownedHeroes.find(h => h.uid === uid);
    if (!hero) return;
    const equippedSlots = EQUIP_SLOTS.map(s => hero.equip[s.key]).filter(Boolean);
    if (equippedSlots.length === 0) return alert("Nincs felszerelt tárgyad ezen a karakteren!");

    let totalStepsDone = 0;
    let totalSpent = 0;
    let progressed = true;

    while (progressed) {
        progressed = false;
        for (const eq of equippedSlots) {
            const nextCost = eq.level * 90;
            if (state.gold >= nextCost) {
                state.gold -= nextCost;
                eq.level += 1;
                totalStepsDone += 1;
                totalSpent += nextCost;
                progressed = true;
            }
        }
    }

    if (totalStepsDone === 0) return alert("Nincs elég aranyad a felszerelések fejlesztéséhez!");
    state.quests.upgradesDone += totalStepsDone;
    logBattle(`💎 ${hero.name} ÖSSZES felszerelése fejlesztve a meglévő Goldból (+${totalStepsDone} szint összesen, -${totalSpent.toLocaleString("hu-HU")}🪙)!`);
    updateHUD();
    saveGame(false);
    renderHeroesTab();
    renderBattleArena();
}

function openEquipModal(heroUid, slotKey) {
    const grid = document.getElementById("equip-select-grid");
    const matching = state.inventoryEquip
        .filter(item => item.slot === slotKey)
        .sort(compareByRarityDesc);

    grid.innerHTML = matching.length === 0
        ? "<p>Nincs ilyen típusú felszerelésed a raktárban!</p>"
        : matching.map(item => `
            <div class="equip-box" style="border-color:var(--rarity-${item.rarity})">
                <strong style="color:var(--rarity-${item.rarity})">[${item.rarity}] ${item.name}</strong>
                <p>Szint: +${item.level} | Csillag: ${item.stars || 0}/5★</p>
                <button class="primary-btn" onclick="equipItem('${heroUid}', '${slotKey}', '${item.uid}')">Felszerel</button>
            </div>
        `).join("");

    openModal("equip-modal");
}

function equipItem(heroUid, slotKey, itemUid) {
    const hero = state.ownedHeroes.find(h => h.uid === heroUid);
    const idx = state.inventoryEquip.findIndex(i => i.uid === itemUid);
    if (idx === -1) return;

    const picked = state.inventoryEquip.splice(idx, 1)[0];
    if (hero.equip[slotKey]) state.inventoryEquip.push(hero.equip[slotKey]);
    hero.equip[slotKey] = picked;
    closeModal("equip-modal");
    updateHUD();
    saveGame(false);
    renderHeroesTab();
}

// ==========================================================
// CSAPAT & 5 KÜLÖNLEGES BOSS
// ==========================================================
function applyWizardAvailableTeam(wizardId) {
    const wiz = TEAM_SYNERGY_WIZARDS.find(w => w.id === wizardId);
    if (!wiz) return;
    const newSlots = [null, null, null, null, null];
    let placed = 0;
    wiz.heroIds.forEach((tplId, idx) => {
        const found = state.ownedHeroes.find(h => h.templateId === tplId && !newSlots.includes(h.uid));
        if (found && idx < 5) {
            newSlots[idx] = found.uid;
            placed++;
        }
    });
    const sorted = [...state.ownedHeroes].sort(compareByRarityDesc);
    for (let i = 0; i < 5; i++) {
        if (!newSlots[i]) {
            const filler = sorted.find(h => !newSlots.includes(h.uid));
            if (filler) newSlots[i] = filler.uid;
        }
    }
    state.team = newSlots;
    updateHUD();
    saveGame(false);
    renderTeamTab();
    renderBattleArena();
    logBattle(`🧙‍♂️ ${wiz.title} csapat összeállítva (${placed}/5 ajánlott hős beállítva).`);
}

function renderTeamWizardPanel() {
    const panel = document.getElementById("team-wizard-panel");
    if (!panel) return;
    const ownedTplIds = new Set(state.ownedHeroes.map(h => h.templateId));

    panel.innerHTML = `
        <h3>🧙‍♂️ Csapat-Ajánló Varázsló (Szinergia Javaslatok)</h3>
        <p style="font-size:11px; color:var(--text-dim); margin:3px 0 8px;">Megnézheted, melyik hős van meg neked az ajánlott csapatokból, és egy kattintással beállíthatod a meglévőket!</p>
        ${TEAM_SYNERGY_WIZARDS.map(w => {
            const pills = w.heroIds.map(id => {
                const tpl = HERO_TEMPLATES.find(t => t.id === id);
                const hasIt = ownedTplIds.has(id);
                return `<span class="wizard-pill ${hasIt ? "owned" : "missing"}">${hasIt ? "✅ Megvan" : "❌ Nincs meg"}: ${tpl ? tpl.name : id}</span>`;
            }).join("");
            return `
            <div style="margin-bottom:10px; padding-bottom:8px; border-bottom:1px solid rgba(255,255,255,0.08);">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                    <div><strong>${w.title}</strong> <span style="font-size:11px; color:var(--text-dim);">– ${w.desc}</span></div>
                    <button class="primary-btn" onclick="applyWizardAvailableTeam('${w.id}')">Meglévőkkel Beállít</button>
                </div>
                <div class="wizard-picks-row">${pills}</div>
            </div>`;
        }).join("")}
    `;
}

function renderTeamTab() {
    renderTeamWizardPanel();
    document.getElementById("team-slots").innerHTML = state.team.map((uid, idx) => {
        const h = state.ownedHeroes.find(x => x.uid === uid);
        const sel = state.selectedTeamSlot === idx ? "selected" : "";
        return `
        <div class="slot-target ${sel}" onclick="selectTeamSlot(${idx})">
            ${h ? renderHeroCardHTML(h, false) : `<span>#${idx + 1} Hely</span>`}
        </div>`;
    }).join("");

    const sorted = [...state.ownedHeroes].sort(compareByRarityDesc);
    document.getElementById("team-roster").innerHTML = sorted.map(h => `
        <div onclick="assignHeroToSlot('${h.uid}')" style="cursor:pointer;">
            ${renderHeroCardHTML(h, false)}
        </div>
    `).join("");
}

function selectTeamSlot(idx) {
    state.selectedTeamSlot = idx;
    renderTeamTab();
}

function assignHeroToSlot(uid) {
    const oldIdx = state.team.indexOf(uid);
    if (oldIdx !== -1) state.team[oldIdx] = state.team[state.selectedTeamSlot];
    state.team[state.selectedTeamSlot] = uid;

    const assignedHero = state.ownedHeroes.find(h => h.uid === uid);
    if (assignedHero) {
        const stats = getHeroStats(assignedHero);
        assignedHero.maxHp = stats.maxHp;
        assignedHero.currentHp = stats.maxHp;
    }

    updateHUD();
    saveGame(false);
    renderTeamTab();
    renderBattleArena();
}

function renderSpecialBosses() {
    document.getElementById("special-bosses-grid").innerHTML = SPECIAL_BOSSES.map(b => {
        const prog = getSpecialBossEntry(b.id);
        const curLvl = Math.min(MAX_SPECIAL_BOSS_LEVEL, prog.level || 1);
        const scaledRecPower = Math.round(b.recPower * (1 + (curLvl - 1) * 0.09 + Math.pow(curLvl, 1.15) * 0.025));
        const claimed = prog.claimedMilestones || [];
        const milestoneBadges = [50, 100, 150, 200].map(mLvl => {
            const ms = SPECIAL_BOSS_MILESTONES[mLvl];
            const done = claimed.includes(mLvl);
            return `<span style="font-size:10px; padding:2px 6px; border-radius:6px; border:1px solid ${done ? "#38ef7d" : "rgba(255,209,102,0.4)"}; color:${done ? "#38ef7d" : "#ffd166"};">Lv.${mLvl}: ${ms.anver} Lila${ms.green ? "+" + ms.green + " Zöld" : ""}, ${ms.soul} Lélek, ${Math.round(ms.gold/1000)}k Gold</span>`;
        }).join(" ");
        return `
            <div class="mode-card">
                <div class="mode-badge">Min. Power: ${scaledRecPower.toLocaleString("hu-HU")} • Szint ${curLvl} / ${MAX_SPECIAL_BOSS_LEVEL}</div>
                <h4>${b.name}</h4>
                <p style="font-size:12px; color:var(--text-dim)">Jutalom: +${b.rewardAnver} Anver, +${b.rewardGold.toLocaleString("hu-HU")} Gold, +${b.rewardSoul} Lélekkő</p>
                <div style="display:flex; flex-wrap:wrap; gap:4px; margin:8px 0;">${milestoneBadges}</div>
                <button class="primary-btn" onclick="startSpecialBoss('${b.id}')">Boss Megtámadása (Lv.${curLvl})</button>
            </div>
        `;
    }).join("");
}

// ==========================================================
// GACHA RENDSZER (80 PITY NORMÁL / 100 PITY LIMITÁLT / 150 PITY SIGMA ALTER + SZETT)
// ==========================================================
function switchGachaBanner(type) {
    state.currentBanner = type;
    const keys = ["hero", "equip", "limited_hero", "sigma_bundle", "maugli_banner"];
    document.querySelectorAll(".gacha-tab").forEach((b, i) => {
        b.classList.toggle("active", keys[i] === type);
    });
    updateGachaUI();
}

function updateGachaUI() {
    const b = state.currentBanner;
    const isLimited = b === "limited_hero";
    const isSigma = b === "sigma_bundle";
    const isMaugliBanner = b === "maugli_banner";
    const stage = document.getElementById("summon-stage");
    stage.classList.toggle("limited-mode", isLimited);
    stage.classList.toggle("sigma-mode", isSigma || isMaugliBanner);

    const timerEl = document.getElementById("limited-timer");
    timerEl.classList.toggle("hidden", !(isLimited || isSigma || isMaugliBanner));

    const maxPity = (isSigma || isMaugliBanner) ? 150 : isLimited ? 100 : 80;
    const curPity = state.pity[b] || 0;
    const pityLabelEl = document.getElementById("pity-label");
    if (pityLabelEl) {
        if (isMaugliBanner || isSigma) {
            pityLabelEl.textContent = "Garantált X Pity";
        } else {
            pityLabelEl.textContent = "Garantált SSR Pity";
        }
    }
    document.getElementById("pity-count").textContent = curPity;
    document.getElementById("pity-max").textContent = maxPity;
    document.getElementById("pity-fill").style.width = `${(curPity / maxPity) * 100}%`;

    const useGreen = isLimited || isSigma || isMaugliBanner;
    const iconHTML = useGreen ? `<i class="green-anvil-gem sm"></i>` : `<i class="anver-gem sm"></i>`;
    const currName = useGreen ? "Zöld Anver" : "Anver";
    document.getElementById("pull-1-cost").innerHTML = `${iconHTML} 1 ${currName}`;
    document.getElementById("pull-10-cost").innerHTML = `${iconHTML} 10 ${currName}`;

    if (b === "hero") {
        document.getElementById("banner-tag").textContent = "NORMÁL BANNER";
        document.getElementById("banner-title").textContent = "Akasashi Hős Idézés";
        document.getElementById("banner-desc").textContent = "Idézz legendás hősöket! 80. húzásnál garantált SSR.";
        document.getElementById("odds-caption").textContent = "SSR 0.35% • SS 1.65% • S 8% • AR 25% • A 65%";
    } else if (b === "equip") {
        document.getElementById("banner-tag").textContent = "FEGYVERTÁR BANNER";
        document.getElementById("banner-title").textContent = "Isteni Fegyvertár";
        document.getElementById("banner-desc").textContent = "Szerezz fegyvereket és páncélokat! 80. húzásnál garantált SSR.";
        document.getElementById("odds-caption").textContent = "SSR 0.35% • SS 1.65% • S 8% • AR 25% • A 65%";
    } else if (b === "limited_hero") {
        document.getElementById("banner-tag").textContent = "LIMITÁLT SSR BANNER";
        document.getElementById("banner-title").textContent = "👑 Crimson Valkyrie Seraphina";
        document.getElementById("banner-desc").textContent = "100. húzásnál garantált SSR hős.";
        document.getElementById("odds-caption").textContent = "100. húzásnál garantált SSR";
    } else if (b === "sigma_bundle") {
        document.getElementById("banner-tag").textContent = "LIMITÁLT X BANNER";
        document.getElementById("banner-title").textContent = "⚡ Sigma Alter";
        document.getElementById("banner-desc").textContent = "150. húzásnál garantált [X] karakter és teljes felszerelésszett.";
        document.getElementById("odds-caption").textContent = "150. húzásnál garantált [X] jutalom";
    } else if (b === "maugli_banner") {
        document.getElementById("banner-tag").textContent = "LIMITÁLT X BANNER";
        document.getElementById("banner-title").textContent = "🏮 Nguyen Dzsángó Maugli";
        document.getElementById("banner-desc").textContent = "150. húzásnál garantált [X] karakter és saját felszerelésszett.";
        document.getElementById("odds-caption").textContent = "150. húzásnál garantált [X] jutalom";
    }
}

function updateLimitedTimer() {
    const diff = Math.max(0, state.limitedEndTime - Date.now());
    const d = Math.floor(diff / (1000 * 60 * 60 * 24));
    const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const m = Math.floor((diff / (1000 * 60)) % 60);
    const s = Math.floor((diff / 1000) % 60);
    const el = document.getElementById("limited-timer");
    if (el) el.textContent = `⏳ Hátralévő idő: ${d} nap ${h} óra ${m} perc ${s} mp`;
}

function rollRarity(bannerType) {
    const isSigma = bannerType === "sigma_bundle";
    const isMaugliBanner = bannerType === "maugli_banner";
    const isLimited = bannerType === "limited_hero";
    const pityCap = (isSigma || isMaugliBanner) ? 150 : isLimited ? 100 : 80;
    state.pity[bannerType] = (state.pity[bannerType] || 0) + 1;

    if (state.pity[bannerType] >= pityCap) {
        state.pity[bannerType] = 0;
        return (isSigma || isMaugliBanner) ? "X" : "SSR";
    }

    const r = Math.random() * 100;
    if ((isSigma || isMaugliBanner) && r < 0.8) {
        state.pity[bannerType] = 0;
        return "X";
    }
    const ssrRate = isLimited ? 1.2 : 0.35;
    if (r < ssrRate) {
        state.pity[bannerType] = 0;
        return "SSR";
    }
    if (r < 3.5) return "SS";
    if (r < 12.0) return "S";
    if (r < 38.0) return "AR";
    return "A";
}

function doPull(count) {
    const b = state.currentBanner;
    const useGreen = b === "limited_hero" || b === "sigma_bundle" || b === "maugli_banner";

    if (useGreen) {
        if (state.greenAnvil < count) return openModal("shop-modal");
        state.greenAnvil -= count;
    } else {
        if (state.anver < count) return openModal("shop-modal");
        state.anver -= count;
    }

    state.quests.pullsDone += count;
    addVipPoints(count * 14, true);
    updateHUD();

    const cards = [];
    for (let i = 0; i < count; i++) {
        const rarity = rollRarity(b);
        const delayStyle = `style="animation-delay: ${i * 0.06}s"`;

        if (b === "sigma_bundle" && rarity === "X") {
            const sigmaHero = createHeroInstance(52);
            const createdSet = [];
            SIGMA_ALTER_FULL_SET.forEach(item => {
                const eq = {
                    uid: "eq_" + Math.random().toString(36).substr(2, 9),
                    slot: item.slot,
                    rarity: "X",
                    stars: 0,
                    limited: true,
                    name: item.name,
                    level: 1
                };
                const res = addOrUpgradeEquipFromPull(eq);
                createdSet.push(res.equip);
            });
            createdSet.forEach(eq => {
                if (!sigmaHero.equip[eq.slot]) {
                    sigmaHero.equip[eq.slot] = eq;
                }
            });
            state.pity["sigma_bundle"] = 0;
            state.ownedHeroes.push(sigmaHero);

            cards.push(`<div class="pull-reveal-item" ${delayStyle}>${renderHeroCardHTML(sigmaHero, false)}</div>`);
            createdSet.forEach((eq, idx) => {
                const slotObj = EQUIP_SLOTS.find(s => s.key === eq.slot);
                const eqStars = "★".repeat(eq.stars || 0);
                cards.push(`
                    <div class="equip-box pull-reveal-item" style="animation-delay: ${(i + idx + 1) * 0.05}s; border:2px solid var(--rarity-X)">
                        <span class="card-badge-rarity">X</span>
                        <div style="font-size:28px; margin:12px 0;">${slotObj ? slotObj.icon : "⚔️"}</div>
                        <strong>${eq.name}</strong>
                        <div class="equip-stars-row">${eqStars || "☆"} (${eq.stars || 0}/5★)</div>
                        <p style="font-size:11px; color:#c77dff;">Sigma Alter X Szett</p>
                    </div>
                `);
            });
            logBattle("⚡ 150 PITY! Megkaptad az [X] Sigma Alter karaktert és a teljes 5 részes Szigma X felszerelésszettet!");
        } else if (b === "maugli_banner" && rarity === "X") {
            state.pity["maugli_banner"] = 0;
            const maugliHero = createHeroInstance(53);
            const createdSet = [];
            NGUYEN_MAUGLI_FULL_SET.forEach(item => {
                const eq = {
                    uid: "eq_" + Math.random().toString(36).substr(2, 9),
                    slot: item.slot,
                    rarity: "X",
                    stars: 0,
                    limited: true,
                    name: item.name,
                    level: 1
                };
                const res = addOrUpgradeEquipFromPull(eq);
                createdSet.push(res.equip);
                maugliHero.equip[item.slot] = {
                    uid: "eq_" + Math.random().toString(36).substr(2, 9),
                    slot: item.slot,
                    rarity: "X",
                    stars: res.equip.stars || 0,
                    limited: true,
                    name: item.name,
                    level: 1
                };
            });
            state.ownedHeroes.push(maugliHero);
            cards.push(`<div class="pull-reveal-item" ${delayStyle}>${renderHeroCardHTML(maugliHero, false)}</div>`);
            createdSet.forEach((eq, idx) => {
                const slotObj = EQUIP_SLOTS.find(s => s.key === eq.slot);
                const eqStars = "★".repeat(eq.stars || 0);
                cards.push(`
                    <div class="equip-box pull-reveal-item" style="animation-delay: ${(i + idx + 1) * 0.05}s; border:2px solid var(--rarity-X); background: linear-gradient(155deg, rgba(64, 34, 18, 0.95), rgba(22, 14, 28, 0.98));">
                        <span class="card-badge-rarity">X</span>
                        <div style="font-size:28px; margin:12px 0;">${slotObj ? slotObj.icon : "⚔️"}</div>
                        <strong>${eq.name}</strong>
                        <div class="equip-stars-row">${eqStars || "☆"} (${eq.stars || 0}/5★)</div>
                        <p style="font-size:11px; color:#f4a261; font-weight:700;">Nguyen Dzsángó Maugli X Szett</p>
                    </div>
                `);
            });
            logBattle("🏮 Megkaptad az [X] Nguyen Dzsángó Maugli karaktert és a teljes 5 részes saját X felszerelésszettjét! Pity nullázva.");
            playMaugliPullSound();
        } else if (b === "hero" || b === "limited_hero" || b === "sigma_bundle" || b === "maugli_banner") {
            let tpl;
            if (b === "limited_hero" && rarity === "SSR") {
                tpl = HERO_TEMPLATES.find(h => h.id === 51);
            } else {
                const pool = HERO_TEMPLATES.filter(h => !h.limited && h.rarity === rarity);
                tpl = pool[Math.floor(Math.random() * pool.length)];
            }
            const newHero = createHeroInstance(tpl.id);
            state.ownedHeroes.push(newHero);
            cards.push(`<div class="pull-reveal-item" ${delayStyle}>${renderHeroCardHTML(newHero, false)}</div>`);
        } else {
            const slotObj = EQUIP_SLOTS[Math.floor(Math.random() * EQUIP_SLOTS.length)];
            const rIdx = ["A", "AR", "S", "SS", "SSR"].indexOf(rarity);
            const rawEq = {
                uid: "eq_" + Math.random().toString(36).substr(2, 9),
                slot: slotObj.key,
                rarity,
                stars: 0,
                limited: false,
                name: EQUIP_NAMES[slotObj.key][rIdx],
                level: 1
            };
            const pullRes = addOrUpgradeEquipFromPull(rawEq);
            const eq = pullRes.equip;
            const eqStars = "★".repeat(eq.stars || 0);
            cards.push(`
                <div class="equip-box pull-reveal-item" ${delayStyle} style="border:2px solid var(--rarity-${rarity})">
                    <span class="card-badge-rarity">${rarity}</span>
                    <div style="font-size:30px; margin:14px 0;">${slotObj.icon}</div>
                    <strong>${eq.name}</strong>
                    <div class="equip-stars-row">${eqStars || "☆"} (${eq.stars || 0}/5★)</div>
                    <p style="font-size:11px; color:${pullRes.upgraded ? "#72efdd" : "#aaa"};">
                        ${pullRes.upgraded ? `Duplikátum -> Csillag +1 (${eq.stars}/5★)!` : slotObj.label}
                    </p>
                </div>
            `);
        }
    }

    updateGachaUI();
    saveGame(false);
    document.getElementById("pull-results-grid").innerHTML = cards.join("");
    openModal("gacha-modal");
}

// ==========================================================
// BOLT
// ==========================================================
function renderShops() {
    document.getElementById("anver-shop-grid").innerHTML = ANVER_SHOP_PACKS.map(p => `
        <div class="shop-card">
            <span class="anver-gem lg"></span>
            <h3>${p.amount} Anver</h3>
            <small>+${p.vip.toLocaleString("hu-HU")} VIP Pont</small>
            <button class="primary-btn" style="width:100%; margin-top:8px;" onclick="buyAnverUSD(${p.amount}, ${p.vip})">
                Vásárlás (${p.usd})
            </button>
            ${p.goldCost ? `
                <button class="gold-buy-btn" onclick="buyAnverGold(${p.amount}, ${p.goldCost})">
                    🪙 ${p.goldCost.toLocaleString("hu-HU")} Gold
                </button>
            ` : ""}
        </div>
    `).join("");

    document.getElementById("green-anvil-shop-grid").innerHTML = GREEN_ANVIL_PACKS.map(p => `
        <div class="shop-card" style="border-color:#2ecc71;">
            <span class="green-anvil-gem lg"></span>
            <h3>${p.amount} Zöld Anver</h3>
            <small>+${p.vip.toLocaleString("hu-HU")} VIP Pont</small>
            <button class="primary-btn" style="width:100%; margin-top:8px; background:linear-gradient(135deg,#11998e,#2ecc71); color:#041f0e;"
                onclick="buyGreenAnvilUSD(${p.amount}, ${p.vip})">
                Vásárlás (${p.usd})
            </button>
        </div>
    `).join("");
}


// ==========================================================
// PAYPAL & ADMIN FIZETÉSI VÉDELEM (v10 KINÉZET ÉS HTML MEGTARTÁSÁVAL)
// ==========================================================
const PAYPAL_PAYMENT_RECEIPTS_KEY = "akasashi_fighters_paypal_receipts_v1";
const PAYPAL_PENDING_ORDERS_KEY = "akasashi_fighters_paypal_pending_v1";

function getPayPalReceiptsDB() {
    try {
        return JSON.parse(localStorage.getItem(PAYPAL_PAYMENT_RECEIPTS_KEY) || "{}");
    } catch (e) {
        return {};
    }
}

function savePayPalReceiptsDB(db) {
    localStorage.setItem(PAYPAL_PAYMENT_RECEIPTS_KEY, JSON.stringify(db));
}

function getPayPalPendingDB() {
    try {
        return JSON.parse(localStorage.getItem(PAYPAL_PENDING_ORDERS_KEY) || "{}");
    } catch (e) {
        return {};
    }
}

function savePayPalPendingDB(db) {
    localStorage.setItem(PAYPAL_PENDING_ORDERS_KEY, JSON.stringify(db));
}

function generateOrderRefCode(kind, amount) {
    const cleanUser = (currentUserEmail || "guest").replace(/[^a-z0-9]/gi, "").slice(0, 6).toUpperCase();
    const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
    return `AK-${kind}-${amount}-${cleanUser}-${rand}`;
}

function hasValidPayPalPaymentProof(orderRef, payerNote) {
    const ref = (orderRef || "").trim().toUpperCase();
    const note = (payerNote || "").trim();
    const receipts = getPayPalReceiptsDB();
    if (!ref || ref.length < 10) {
        return { ok: false, reason: "Érvénytelen vagy hiányzó PayPal tranzakció / megrendelés azonosító!" };
    }
    if (receipts[ref]) {
        return { ok: false, reason: "Ezt a PayPal azonosítót már felhasználták egy korábbi jóváírásnál!" };
    }
    if (!note || note.length < 4) {
        return { ok: false, reason: "Add meg a küldéshez használt PayPal nevet vagy e-mail címet az ellenőrzéshez!" };
    }
    return { ok: true, ref, note };
}

function consumePayPalPaymentProof(ref, payloadMeta) {
    const receipts = getPayPalReceiptsDB();
    receipts[ref] = {
        usedAt: new Date().toISOString(),
        email: normalizeEmail(currentUserEmail || ""),
        ...payloadMeta
    };
    savePayPalReceiptsDB(receipts);
}

function openPayPalCheckoutForPack(packType, amount, vip, priceLabel) {
    if (!currentUserEmail) {
        alert("Vásárláshoz előbb jelentkezz be!");
        return null;
    }
    const orderRef = generateOrderRefCode(packType, amount);
    const pending = getPayPalPendingDB();
    pending[orderRef] = {
        orderRef,
        packType,
        amount,
        vip,
        priceLabel,
        email: normalizeEmail(currentUserEmail),
        createdAt: Date.now()
    };
    savePayPalPendingDB(pending);

    try {
        window.open(PAYPAL_ME_URL, "_blank", "noopener,noreferrer");
    } catch (e) {}

    return orderRef;
}

function isStrictOwnerAdminSession() {
    const active = (typeof currentUserEmail !== "undefined" && currentUserEmail)
        ? currentUserEmail
        : (typeof localStorage !== "undefined" ? localStorage.getItem(ACTIVE_USER_KEY) : "");
    return normalizeEmail(active) === ADMIN_EMAIL;
}

function authorizePaidOrAdminCurrencyGrant(opts) {
    if (isStrictOwnerAdminSession()) {
        return { allowed: true, mode: "admin" };
    }

    const orderRef = openPayPalCheckoutForPack(
        opts.packType || "PACK",
        opts.amount || 0,
        opts.vip || 0,
        opts.priceLabel || ""
    );

    const instructions =
        `Fizetés szükséges a PayPal fiókra!\n` +
        `Cél PayPal.Me: ${PAYPAL_ME_URL}\n` +
        `Fogadó PayPal e-mail: ${PAYPAL_MERCHANT_EMAIL}\n` +
        `Csomag: ${opts.label} (${opts.priceLabel})\n` +
        `Referencia kódod: ${orderRef || "N/A"}\n\n` +
        `1. Küldd el az összeget a PayPal linkre.\n` +
        `2. Másold be ide a PayPal tranzakció / utalási azonosítót (min. 10 karakter):`;

    const enteredRef = window.prompt(instructions, orderRef || "");
    if (enteredRef === null) {
        alert("A vásárlás meg lett szakítva — PayPal fizetés nélkül nem írunk jóvá valutát.");
        return { allowed: false, mode: "cancelled" };
    }

    const payerNote = window.prompt(
        "Add meg annak a PayPal fióknak a nevét vagy e-mail címét, amelyről a pénzt küldted:",
        ""
    );
    if (payerNote === null) {
        alert("A vásárlás meg lett szakítva — küldő PayPal azonosítás nélkül nem írunk jóvá valutát.");
        return { allowed: false, mode: "cancelled" };
    }

    const check = hasValidPayPalPaymentProof(enteredRef, payerNote);
    if (!check.ok) {
        alert("⛔ Jóváírás megtagadva: " + check.reason);
        return { allowed: false, mode: "rejected" };
    }

    consumePayPalPaymentProof(check.ref, {
        payerNote: check.note,
        packType: opts.packType,
        amount: opts.amount,
        priceLabel: opts.priceLabel
    });

    return { allowed: true, mode: "paypal_verified", ref: check.ref, payerNote: check.note };
}

function buyAnverUSD(amount, vip) {
    const auth = authorizePaidOrAdminCurrencyGrant({
        packType: "ANVER",
        amount,
        vip,
        label: `${amount} Lila Anver`,
        priceLabel: "PayPal fizetés"
    });
    if (!auth.allowed) return false;

    state.anver += amount;
    addVipPoints(vip, true);
    updateHUD();
    saveGame(false);
    logBattle(`💜 Sikeres beszerzés (${auth.mode === "admin" ? "Admin" : "PayPal ref: " + auth.ref}): +${amount} Lila Anver (+${vip} VIP pont) • PayPal: ${PAYPAL_ME_URL} (${PAYPAL_MERCHANT_EMAIL})!`);
    return true;
}

function buyAnverGold(amount, goldCost) {
    if (state.gold < goldCost) return alert("Nincs elég Aranyad (Gold) ehhez a csomaghoz!");
    state.gold -= goldCost;
    state.anver += amount;
    addVipPoints(Math.round(amount * 4), false);
    updateHUD();
    saveGame(false);
    logBattle(`🪙 ${goldCost.toLocaleString("hu-HU")} Aranyért vettél +${amount} Lila Anvert!`);
}

function buyGreenAnvilUSD(amount, vip) {
    const auth = authorizePaidOrAdminCurrencyGrant({
        packType: "GREEN",
        amount,
        vip,
        label: `${amount} Zöld Anver`,
        priceLabel: "PayPal fizetés"
    });
    if (!auth.allowed) return false;

    state.greenAnvil += amount;
    addVipPoints(vip, true);
    updateHUD();
    saveGame(false);
    logBattle(`💚 Sikeres beszerzés (${auth.mode === "admin" ? "Admin" : "PayPal ref: " + auth.ref}): +${amount} Limitált Zöld Anver (+${vip} VIP pont) • PayPal: ${PAYPAL_ME_URL} (${PAYPAL_MERCHANT_EMAIL})!`);
    return true;
}

// ==========================================================
// VALÓDI JÁTÉKOSOK POWER RANGLISTA (MINDEN BELÉPŐ + FEJLŐDÉSE + ONLINE/OFFLINE)
// ==========================================================
const DELETED_ACCOUNTS_KEY = "akasashi_deleted_accounts_v1";

function getDeletedAccountsSet() {
    try {
        const raw = localStorage.getItem(DELETED_ACCOUNTS_KEY);
        const arr = raw ? JSON.parse(raw) : [];
        return new Set(Array.isArray(arr) ? arr.map(normalizeEmail).filter(Boolean) : []);
    } catch (e) {
        return new Set();
    }
}

function saveDeletedAccountsSet(setObj) {
    try {
        localStorage.setItem(DELETED_ACCOUNTS_KEY, JSON.stringify(Array.from(setObj)));
    } catch (e) {}
}

function formatLastSeenAgo(lastActiveTs) {
    const ts = Number(lastActiveTs || 0);
    if (!ts || ts <= 0) return "ismeretlen ideje";
    const diffSec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return `${diffSec} másodperce`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} perce`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) {
        const remMin = diffMin % 60;
        return remMin > 0 ? `${diffHours} órája és ${remMin} perce` : `${diffHours} órája`;
    }
    const diffDays = Math.floor(diffHours / 24);
    const remHours = diffHours % 24;
    return remHours > 0 ? `${diffDays} napja és ${remHours} órája` : `${diffDays} napja`;
}

function getMergedPlayersMap() {
    const db = getAccountsDB();
    const deletedSet = getDeletedAccountsSet();
    const merged = {};
    Object.values(db).forEach(acc => {
        if (!acc || !acc.email) return;
        const mail = normalizeEmail(acc.email);
        if (deletedSet.has(mail) || (acc.state && acc.state._deleted === true)) return;
        merged[mail] = {
            email: mail,
            username: acc.username || mail.split("@")[0],
            online: !!acc.online && (Date.now() - (acc.lastActive || 0) < 1000 * 90),
            lastActive: Number(acc.lastActive || 0),
            state: acc.state || {}
        };
    });
    Object.values(supabaseRemotePlayers || {}).forEach(rem => {
        if (!rem || !rem.email) return;
        const mail = normalizeEmail(rem.email);
        if (deletedSet.has(mail)) return;
        const existing = merged[mail];
        const remSt = (rem.state && typeof rem.state === "object") ? rem.state : (existing ? existing.state : {});
        if (remSt && remSt._deleted === true) return;
        merged[mail] = {
            email: mail,
            username: rem.username || (existing && existing.username) || mail.split("@")[0],
            online: !!rem.online,
            lastActive: Math.max(Number(rem.lastActive || 0), existing ? Number(existing.lastActive || 0) : 0),
            state: remSt
        };
    });
    return merged;
}

function computeRealPlayersLeaderboard() {
    const merged = getMergedPlayersMap();
    const realPlayers = Object.values(merged).map(acc => {
        const isMe = normalizeEmail(acc.email) === normalizeEmail(currentUserEmail);
        const st = isMe ? state : (acc.state || {});
        const pwr = isMe ? getTotalTeamPower() : computePowerForState(st);
        const isOnline = isMe ? true : !!acc.online;
        const lastActiveTs = isMe ? Date.now() : Number(acc.lastActive || 0);
        return {
            email: acc.email,
            name: acc.username,
            level: st.playerLevel || 1,
            stage: st.stage || 1,
            vip: getVipLevelForState(st),
            power: pwr,
            online: isOnline,
            lastActive: lastActiveTs,
            lastSeenText: isOnline ? "" : formatLastSeenAgo(lastActiveTs),
            isMe
        };
    });
    return realPlayers.sort((a, b) => b.power - a.power);
}

function getVipLevelForState(st) {
    const f2pCap = VIP_LEVELS[10].reqPoints;
    const pts = Math.min(f2pCap, st.f2pVipPoints || 0) + (st.paidVipPoints || 0);
    let cur = 0;
    for (const v of VIP_LEVELS) {
        if (pts >= v.reqPoints) cur = v.level;
        else break;
    }
    return cur;
}

const DAILY_TOP3_REWARDS = [
    { gold: 13500, summon: 1950, anver: 13, green: 3 },
    { gold: 7200, summon: 1350, anver: 7, green: 2 },
    { gold: 4400, summon: 950, anver: 4, green: 1 }
];
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

function getTop3CooldownRemainingMs() {
    const lastTs = Number(state.lastTop3ClaimTimestamp || 0);
    if (!lastTs) return 0;
    return Math.max(0, lastTs + TWENTY_FOUR_HOURS_MS - Date.now());
}

function formatCooldownDuration(ms) {
    const totalSec = Math.max(1, Math.ceil(ms / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${hrs} óra ${mins} perc ${secs} mp`;
}

function claimDailyTop3Reward(rankIdx) {
    const rew = DAILY_TOP3_REWARDS[rankIdx];
    if (!rew || rankIdx > 2) return;

    const remMs = getTop3CooldownRemainingMs();
    if (remMs > 0) {
        alert(`⏳ A napi Top ${rankIdx + 1} jutalmat 24 óránként lehet beclaimelni! Hátralévő idő: ${formatCooldownDuration(remMs)}.`);
        return;
    }

    state.lastTop3ClaimTimestamp = Date.now();
    state.lastTop3ClaimDate = new Date().toISOString().slice(0, 10);
    state.gold += rew.gold;
    state.soulStones += Math.round(rew.summon * 0.4);
    state.anver += rew.anver;
    state.greenAnvil += (rew.green || 0);
    updateHUD();
    saveGame(false);
    renderLeaderboardModal();
    logBattle(`🏆 Napi Top ${rankIdx + 1} jutalom átvéve (24h cooldown): +${rew.gold.toLocaleString("hu-HU")} Arany, +${Math.round(rew.summon * 0.4)} Lélekkő, +${rew.anver} Lila Anver${rew.green ? `, +${rew.green} Zöld Anver` : ""}!`);
}

function renderLeaderboardModal() {
    const ranked = computeRealPlayersLeaderboard();
    const remMs = getTop3CooldownRemainingMs();
    const onCooldown = remMs > 0;
    const cooldownText = onCooldown ? ` (${formatCooldownDuration(remMs)})` : "";

    document.getElementById("leaderboard-list").innerHTML = ranked.length === 0
        ? "<p>Még nincs regisztrált játékos.</p>"
        : ranked.map((entry, idx) => {
            const isTop3 = idx < 3;
            const rew = DAILY_TOP3_REWARDS[idx];
            const soulGain = rew ? Math.round(rew.summon * 0.4) : 0;
            return `
            <div class="quest-row ${entry.isMe ? "me" : ""}">
                <div>
                    <strong>#${idx + 1} ${entry.name} ${entry.isMe ? "(Te)" : ""}</strong>
                    <span class="status-pill ${entry.online ? "online" : "offline"}">
                        <span class="status-dot"></span>
                        ${entry.online ? "Online" : "Offline jelenleg"}
                    </span>
                    ${!entry.online ? `<div style="font-size:11px; color:#f2b880; margin-top:2px;">Offline jelenleg • Utoljára elérhető: <strong>${entry.lastSeenText}</strong></div>` : ""}
                    <div style="font-size:11px; color:var(--text-dim); margin-top:2px;">
                        Fejlődés: <strong>Lv.${entry.level}</strong> • Szint: <strong>${entry.stage}/${MAX_STAGE}</strong> • <strong>VIP ${entry.vip}</strong>
                    </div>
                    ${isTop3 ? `<div style="font-size:11px; color:#9bb8ff; margin-top:2px;">Napi Top ${idx + 1} bónusz (24h): +${rew.gold.toLocaleString("hu-HU")}🪙, +${soulGain}🔮 Lélekkő, +${rew.anver} Lila Anver${rew.green ? `, +${rew.green} Zöld Anver` : ""}</div>` : ""}
                </div>
                <div style="text-align:right;">
                    <div style="color:var(--gold); font-weight:900;">⚡ ${entry.power.toLocaleString("hu-HU")} Power</div>
                    ${entry.isMe && isTop3 ? `
                        <button class="primary-btn" style="margin-top:6px;" ${onCooldown ? "disabled" : ""} onclick="claimDailyTop3Reward(${idx})">
                            ${onCooldown ? `24h Cooldown${cooldownText}` : "Napi Bónusz"}
                        </button>
                    ` : ""}
                </div>
            </div>`;
        }).join("");
}

// ==========================================================
// OFFLINE IS MŰKÖDŐ AFK LÁDA, KÜLDETÉSEK, BELÉPÉS, KÖTELÉKEK, GALÉRIA
// ==========================================================
function renderAfkModal() {
    const now = Date.now();
    const rawMins = Math.floor((now - (state.lastAfkTimestamp || now)) / 60000);
    const mins = Math.max(1, Math.min(1440, rawMins));
    const gold = Math.round(mins * (55 + state.stage * 4.5));
    const souls = Math.floor(mins * (2 + state.stage * 0.25));
    document.getElementById("afk-rewards-display").innerHTML = `
        <p style="margin:12px 0;">Offline / távolléti idő: <strong>${mins} perc</strong> (max. 1440 perc / 24 óra)</p>
        <p>🪙 <strong>+${gold.toLocaleString("hu-HU")} Arany</strong> | 🔮 <strong>+${souls.toLocaleString("hu-HU")} Lélekkő</strong></p>
    `;
}

function claimAfkRewards() {
    const now = Date.now();
    const rawMins = Math.floor((now - (state.lastAfkTimestamp || now)) / 60000);
    const mins = Math.max(1, Math.min(1440, rawMins));
    const gold = Math.round(mins * (55 + state.stage * 4.5));
    const souls = Math.floor(mins * (2 + state.stage * 0.25));
    state.gold += gold;
    state.soulStones += souls;
    state.lastAfkTimestamp = now;
    updateHUD();
    saveGame(false);
    closeModal("afk-modal");
    logBattle(`⏳ AFK láda begyűjtve (${mins} perc): +${gold.toLocaleString("hu-HU")} Arany, +${souls} Lélekkő!`);
}

let activeQuestSubtab = "daily";

function switchQuestSubtab(sub) {
    activeQuestSubtab = sub;
    document.getElementById("quest-tab-daily").classList.toggle("active", sub === "daily");
    document.getElementById("quest-tab-weekly").classList.toggle("active", sub === "weekly");
    renderQuestModal();
}

function renderQuestModal() {
    const dailyDefs = [
        { id: "dq1", title: "Napi 1: Nyerj 6 harcot", prog: state.quests.battlesWon, target: 6, gold: 450, summon: 40, anver: 1, vip: 50 },
        { id: "dq2", title: "Napi 2: Végezz 8 Idézést", prog: state.quests.pullsDone, target: 8, gold: 350, summon: 35, anver: 1, vip: 55 },
        { id: "dq3", title: "Napi 3: Fejlessz 6 alkalommal", prog: state.quests.upgradesDone, target: 6, gold: 400, summon: 30, anver: 1, vip: 50 },
        { id: "dq4", title: "Napi 4: Nyerj 14 harcot", prog: state.quests.battlesWon, target: 14, gold: 750, summon: 65, anver: 2, vip: 75 },
        { id: "dq5", title: "Napi 5: Végezz 18 Idézést", prog: state.quests.pullsDone, target: 18, gold: 800, summon: 70, anver: 2, vip: 85 }
    ];

    const weeklyDefs = [
        { id: "wq1", title: "Heti 1: Nyerj 45 harcot", prog: state.quests.battlesWon, target: 45, gold: 2400, summon: 220, anver: 4, vip: 160 },
        { id: "wq2", title: "Heti 2: Végezz 60 Idézést", prog: state.quests.pullsDone, target: 60, gold: 2600, summon: 250, anver: 5, vip: 180 },
        { id: "wq3", title: "Heti 3: Fejlessz 35 alkalommal", prog: state.quests.upgradesDone, target: 35, gold: 2200, summon: 200, anver: 4, vip: 150 },
        { id: "wq4", title: "Heti 4: Nyerj 90 harcot", prog: state.quests.battlesWon, target: 90, gold: 4200, summon: 380, anver: 7, vip: 240 },
        { id: "wq5", title: "Heti 5: Végezz 120 Idézést", prog: state.quests.pullsDone, target: 120, gold: 5000, summon: 450, anver: 8, vip: 280 }
    ];

    const list = activeQuestSubtab === "weekly" ? weeklyDefs : dailyDefs;
    document.getElementById("quest-list").innerHTML = list.map(q => {
        const claimed = state.quests.claimed.includes(q.id);
        const done = q.prog >= q.target;
        return `
        <div class="quest-row">
            <div><strong>${q.title}</strong> (${Math.min(q.prog, q.target)}/${q.target})
                <div style="font-size:11px; color:var(--gold)">Jutalom: +${q.gold.toLocaleString("hu-HU")}🪙, +${q.summon}🔮 Lélekkő, +${q.anver} Lila Anver, +${q.vip} VIP</div>
            </div>
            <button class="primary-btn" ${claimed || !done ? "disabled style='opacity:0.5'" : ""}
                onclick="claimQuest('${q.id}', ${q.gold}, ${q.summon}, ${q.anver}, ${q.vip})">${claimed ? "Átvéve" : done ? "Átvétel" : "Folyamatban"}</button>
        </div>`;
    }).join("");
}

function claimQuest(id, goldAmt, summonAmt, anverAmt, vip) {
    if (state.quests.claimed.includes(id)) return;
    state.quests.claimed.push(id);
    state.gold += goldAmt;
    state.soulStones += Math.round(summonAmt * 0.4);
    state.anver += anverAmt;
    addVipPoints(vip, false);
    updateHUD();
    saveGame(false);
    renderQuestModal();
}

function renderCheckinModal() {
    const rewards = [2, 3, 4, 5, 6, 8, 10];
    document.getElementById("checkin-grid").innerHTML = rewards.map((amt, i) => {
        const day = i + 1;
        const isToday = day === state.checkinDay && !state.checkedInToday;
        return `
        <div class="checkin-day" style="${isToday ? "border-color:var(--gold)" : ""}">
            <strong>${day}. Nap</strong>
            <div class="anver-gem sm" style="margin:6px auto; display:block;"></div>
            <div>+${amt} Anver</div>
            ${isToday ? `<button class="primary-btn" style="margin-top:6px" onclick="claimCheckin(${amt})">Átvétel</button>` : ""}
        </div>`;
    }).join("");
}

function claimCheckin(amt) {
    state.anver += amt;
    addVipPoints(75, false);
    state.checkedInToday = true;
    state.nextCheckinAvailableAt = Date.now() + 24 * 60 * 60 * 1000;
    state.checkinDay = state.checkinDay >= 7 ? 1 : state.checkinDay + 1;
    updateHUD();
    saveGame(false);
    renderCheckinModal();
    const timerEl = document.getElementById("checkin-next-timer");
    if (timerEl) {
        timerEl.textContent = "⏳ Beváltva! A következő napi Anver jutalmat 24 óra múlva kapod meg.";
    }
    logBattle("📅 Napi Anver beváltva! Következő jutalom 24 óra múlva.");
}

// KÖTELÉKEK: EXTRA JUTALMAK (2-3 KARAKTER) + AUTOMATIKUS ELLENŐRZÉS GOMB
function autoCheckAndClaimBonds() {
    const ownedIds = new Set(state.ownedHeroes.map(h => h.templateId));
    let newlyClaimed = [];
    let totalGold = 0;
    let totalSoul = 0;
    let totalAnver = 0;

    HERO_BONDS.forEach(b => {
        const unlocked = b.ids.every(id => ownedIds.has(id));
        const alreadyClaimed = state.claimedBondBonuses.includes(b.id);
        if (unlocked && !alreadyClaimed) {
            state.claimedBondBonuses.push(b.id);
            totalGold += b.extraGold;
            totalSoul += b.extraSoul;
            totalAnver += b.extraAnver;
            newlyClaimed.push(b.title);
        }
    });

    const banner = document.getElementById("bond-check-result");
    if (newlyClaimed.length > 0) {
        state.gold += totalGold;
        state.soulStones += totalSoul;
        state.anver += totalAnver;
        updateHUD();
        saveGame(false);
        banner.innerHTML = `✅ Megtalálva és átvéve: <strong>${newlyClaimed.join(", ")}</strong>! Extra jutalom: <strong>+${totalGold.toLocaleString("hu-HU")} Arany, +${totalSoul} Lélekkő, +${totalAnver} Lila Anver</strong>!`;
    } else {
        const activeCount = HERO_BONDS.filter(b => b.ids.every(id => ownedIds.has(id))).length;
        banner.innerHTML = `ℹ️ Ellenőrzés kész: jelenleg <strong>${activeCount} / ${HERO_BONDS.length}</strong> köteléked aktív. Nincs új átvehető extra kötelékjutalom.`;
    }
    renderBondsModal();
}

function renderBondsModal() {
    const ownedIds = new Set(state.ownedHeroes.map(h => h.templateId));
    document.getElementById("bonds-list").innerHTML = HERO_BONDS.map(b => {
        const unlocked = b.ids.every(id => ownedIds.has(id));
        const claimed = state.claimedBondBonuses.includes(b.id);
        const names = b.ids.map(id => {
            const tpl = HERO_TEMPLATES.find(h => h.id === id);
            const hasOne = ownedIds.has(id);
            return `${hasOne ? "✅" : "❌"} ${tpl ? tpl.name : id}`;
        }).join(" • ");

        return `
        <div class="bond-row" style="${unlocked ? "border-color:#2ecc71" : ""}">
            <div>
                <strong>${b.title}</strong> (${b.bonus})
                <div style="font-size:11px; color:var(--text-dim); margin-top:2px;">${names}</div>
                <div style="font-size:11px; color:var(--gold); margin-top:2px;">
                    Extra csomag: +${b.extraGold.toLocaleString("hu-HU")} Arany, +${b.extraSoul} Lélekkő, +${b.extraAnver} Lila Anver
                </div>
            </div>
            <span style="color:${unlocked ? "#2ecc71" : "#888"}; font-weight:bold; font-size:12px;">
                ${claimed ? "EXTRA ÁTVÉVE" : unlocked ? "AKTÍV" : "Hiányzik"}
            </span>
        </div>`;
    }).join("");
}

function renderCodexModal() {
    const ownedIds = new Set(state.ownedHeroes.map(h => h.templateId));
    const sorted = [...HERO_TEMPLATES].sort(compareByRarityDesc);
    document.getElementById("codex-grid").innerHTML = sorted.map(tpl => {
        const has = ownedIds.has(tpl.id);
        return `
        <div style="${has ? "" : "opacity:0.45; filter:grayscale(80%);"}">
            ${renderHeroCardHTML({
                uid: "codex_" + tpl.id, templateId: tpl.id, name: tpl.name, gender: tpl.gender,
                rarity: tpl.rarity, role: tpl.role, hair: tpl.hair, accent: tpl.accent, level: 1, stars: 1, awaken: 0
            }, false)}
        </div>`;
    }).join("");
}

// INDÍTÁS
initApp();

function downloadAndroidApk() {
    const manifest = "Akasashi Fighters Android APK Package (v11) - WebView Bundle";
    const encoder = new TextEncoder();
    const entries = [
        { name: "AndroidManifest.xml", data: encoder.encode(manifest) },
        { name: "assets/www/index.html", data: encoder.encode(document.documentElement.outerHTML) },
        { name: "assets/www/game_state_info.txt", data: encoder.encode("Player: " + (state.playerName || "Player") + "\nLevel: " + state.playerLevel) }
    ];

    function crc32(bytes) {
        let c = 0xffffffff;
        for (let i = 0; i < bytes.length; i++) {
            c ^= bytes[i];
            for (let k = 0; k < 8; k++) {
                c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
            }
        }
        return (c ^ 0xffffffff) >>> 0;
    }

    const localParts = [];
    const centralParts = [];
    let offset = 0;

    entries.forEach(ent => {
        const nameBytes = encoder.encode(ent.name);
        const crc = crc32(ent.data);
        const size = ent.data.length;

        const lh = new Uint8Array(30 + nameBytes.length);
        const lv = new DataView(lh.buffer);
        lv.setUint32(0, 0x04034b50, true);
        lv.setUint16(4, 20, true);
        lv.setUint16(6, 0, true);
        lv.setUint16(8, 0, true);
        lv.setUint16(10, 0, true);
        lv.setUint16(12, 0, true);
        lv.setUint32(14, crc, true);
        lv.setUint32(18, size, true);
        lv.setUint32(22, size, true);
        lv.setUint16(26, nameBytes.length, true);
        lv.setUint16(28, 0, true);
        lh.set(nameBytes, 30);

        localParts.push(lh, ent.data);

        const ch = new Uint8Array(46 + nameBytes.length);
        const cv = new DataView(ch.buffer);
        cv.setUint32(0, 0x02014b50, true);
        cv.setUint16(4, 20, true);
        cv.setUint16(6, 20, true);
        cv.setUint16(8, 0, true);
        cv.setUint16(10, 0, true);
        cv.setUint16(12, 0, true);
        cv.setUint16(14, 0, true);
        cv.setUint32(16, crc, true);
        cv.setUint32(20, size, true);
        cv.setUint32(24, size, true);
        cv.setUint16(28, nameBytes.length, true);
        cv.setUint16(30, 0, true);
        cv.setUint16(32, 0, true);
        cv.setUint16(34, 0, true);
        cv.setUint16(36, 0, true);
        cv.setUint32(38, 0, true);
        cv.setUint32(42, offset, true);
        ch.set(nameBytes, 46);

        centralParts.push(ch);
        offset += lh.length + size;
    });

    let cdSize = 0;
    centralParts.forEach(p => cdSize += p.length);

    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    const blob = new Blob([...localParts, ...centralParts, eocd], { type: "application/vnd.android.package-archive" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Akasashi-Fighters.apk";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    logBattle("🤖 Akasashi-Fighters.apk letöltése elindult!");
}

async function openAdminPanelModal() {
    if (!isAdminAccount(currentUserEmail)) {
        return alert("Ehhez a felülethez csak a jenmarci07@gmail.com adminisztrátor fér hozzá!");
    }
    await pullPlayersFromSupabase();
    const db = getAccountsDB();
    const targetSelect = document.getElementById("admin-target-email");
    const heroSelect = document.getElementById("admin-hero-select");
    const fb = document.getElementById("admin-panel-feedback");
    if (fb) fb.textContent = "";

    if (targetSelect) {
        const merged = getMergedPlayersMap();
        const entries = Object.values(merged);
        targetSelect.innerHTML = entries.map(acc => {
            const isMe = normalizeEmail(acc.email) === normalizeEmail(currentUserEmail);
            const statusTag = (isMe || acc.online) ? " [ONLINE]" : " [OFFLINE]";
            return `<option value="${acc.email}">${acc.username} (${acc.email})${statusTag}${isMe ? " [SAJÁT FIÓK]" : ""}</option>`;
        }).join("");
        if (currentUserEmail) targetSelect.value = currentUserEmail;
    }

    if (heroSelect && typeof HERO_TEMPLATES !== "undefined") {
        const sortedTpls = [...HERO_TEMPLATES].sort((a, b) => (RARITY_ORDER[b.rarity] || 0) - (RARITY_ORDER[a.rarity] || 0));
        heroSelect.innerHTML = sortedTpls.map(t => `<option value="${t.id}">[${t.rarity}] ${t.name} (${t.role})</option>`).join("");
    }

    openModal("admin-panel-modal");
}


function refreshActiveViewsAfterExternalSync() {
    try {
        updateHUD();
        if (document.getElementById("tab-heroes") && document.getElementById("tab-heroes").classList.contains("active")) {
            renderHeroesTab();
        }
        if (document.getElementById("tab-team") && document.getElementById("tab-team").classList.contains("active")) {
            renderTeamTab();
        }
        if (document.getElementById("tab-battle") && document.getElementById("tab-battle").classList.contains("active")) {
            renderBattleArena();
        }
    } catch (e) {
        console.error("refreshActiveViewsAfterExternalSync error:", e);
    }
}

function enforceAdminUiVisibility() {
    const isOwner = isStrictOwnerAdminSession();
    const adminBtn = document.getElementById("admin-panel-btn");
    const adminModal = document.getElementById("admin-panel-modal");
    if (adminBtn) {
        adminBtn.classList.toggle("hidden", !isOwner);
        adminBtn.style.display = isOwner ? "" : "none";
    }
    if (!isOwner && adminModal && !adminModal.classList.contains("hidden")) {
        adminModal.classList.add("hidden");
    }
}

function showAdminSentConfirmation(text) {
    const fb = document.getElementById("admin-panel-feedback");
    if (fb) fb.textContent = text;
    if (typeof showSaveProgressToast === "function") {
        showSaveProgressToast(text);
    }
    if (typeof logBattle === "function") {
        logBattle(`🛡️ ${text}`);
    }
}

function buildFreshStarterOnlyState(playerName) {
    const fresh = createDefaultState(playerName || "Játékos");
    const starterIds = [26, 38, 14, 39, 27];
    fresh.ownedHeroes = [];
    fresh.team = [null, null, null, null, null];
    starterIds.forEach((id, idx) => {
        const hero = createHeroInstance(id);
        if (hero) {
            const stats = getHeroStats(hero);
            hero.maxHp = stats.maxHp;
            hero.currentHp = stats.maxHp;
            fresh.ownedHeroes.push(hero);
            fresh.team[idx] = hero.uid;
        }
    });
    if (fresh.ownedHeroes[0]) {
        fresh.selectedUpgradeHeroUid = fresh.ownedHeroes[0].uid;
    }
    fresh.gold = 0;
    fresh.soulStones = 0;
    fresh.summonStones = 0;
    fresh.anver = 0;
    fresh.greenAnvil = 0;
    return fresh;
}

function applyAdminMutationToTarget(targetEmail, mutatorFn, giftSpec = null) {
    if (!isStrictOwnerAdminSession()) return false;
    const normTarget = normalizeEmail(targetEmail);
    const db = getAccountsDB();
    const remote = (typeof supabaseRemotePlayers === "object" && supabaseRemotePlayers && supabaseRemotePlayers[normTarget])
        ? supabaseRemotePlayers[normTarget]
        : null;

    if (!db[normTarget]) {
        const fallbackName = (remote && remote.username) || normTarget.split("@")[0];
        db[normTarget] = {
            email: normTarget,
            username: fallbackName,
            password: "",
            isAdmin: isAdminAccount(normTarget),
            online: !!(remote && remote.online),
            lastActive: Number((remote && remote.lastActive) || Date.now()),
            state: (remote && remote.state && typeof remote.state === "object")
                ? remote.state
                : createDefaultState(fallbackName),
            pendingGifts: []
        };
    } else if (remote && remote.state && typeof remote.state === "object") {
        const localTs = Number((db[normTarget].state && db[normTarget].state._remoteSyncTs) || 0);
        const remoteTs = Number(remote.state._remoteSyncTs || 0);
        if (remoteTs > localTs) {
            db[normTarget].state = remote.state;
        }
        db[normTarget].username = remote.username || db[normTarget].username;
        db[normTarget].online = !!remote.online;
        db[normTarget].lastActive = Math.max(Number(db[normTarget].lastActive || 0), Number(remote.lastActive || 0));
    }

    const acc = db[normTarget];
    const isSelf = normTarget === normalizeEmail(currentUserEmail);
    const targetState = isSelf
        ? state
        : {
            ...createDefaultState(acc.username),
            ...(acc.state || {}),
            pity: {
                ...createDefaultState(acc.username).pity,
                ...((acc.state && acc.state.pity) || {})
            },
            quests: {
                ...createDefaultState(acc.username).quests,
                ...((acc.state && acc.state.quests) || {})
            }
        };

    mutatorFn(targetState, acc);

    const syncTs = Date.now() + 10;
    targetState._remoteSyncTs = syncTs;

    if (isSelf) {
        state = targetState;
        state._remoteSyncTs = syncTs;
        acc.state = state;
        acc.username = state.playerName;
        acc.online = true;
        acc.lastActive = Date.now();
        saveAccountsDB(db);
        pushPlayerProfileToSupabase(true);
        updateHUD();
        renderHeroesTab();
        renderTeamTab();
        renderBattleArena();
    } else {
        if (giftSpec) {
            const giftEntry = {
                id: "gift_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
                sender: currentUserEmail || ADMIN_EMAIL,
                createdAt: Date.now(),
                _alreadyApplied: true,
                ...giftSpec
            };
            acc.pendingGifts = Array.isArray(acc.pendingGifts) ? acc.pendingGifts : [];
            acc.pendingGifts.push(giftEntry);
            targetState.pendingGifts = [...acc.pendingGifts];
        }

        acc.state = targetState;
        acc.username = targetState.playerName || acc.username;
        acc.lastActive = Date.now();
        if (supabaseRemotePlayers && supabaseRemotePlayers[normTarget]) {
            supabaseRemotePlayers[normTarget].state = targetState;
            supabaseRemotePlayers[normTarget].lastActive = Date.now();
            supabaseRemotePlayers[normTarget].pendingGifts = [...(acc.pendingGifts || [])];
        }
        saveAccountsDB(db);
        pushTargetPlayerProfileToSupabase(normTarget, acc, targetState, true);
    }

    broadcastLiveUpdate("admin_mutation");
    refreshActiveViewsAfterExternalSync();
    return { acc, isSelf };
}

function adminGrantCurrency(fieldKey) {
    if (!isStrictOwnerAdminSession()) {
        const fb = document.getElementById("admin-panel-feedback");
        const msg = "Csak a jenmarci07@gmail.com fiók adhat hozzá ingyen pénzt vagy valutát! Más fiókoknak fizetős.";
        if (fb) fb.textContent = msg;
        alert(msg);
        return false;
    }
    const targetEmailEl = document.getElementById("admin-target-email");
    const targetEmail = targetEmailEl ? targetEmailEl.value : currentUserEmail;
    const inputMap = {
        anver: { id: "admin-add-anver", label: "Lila Anver", icon: "💜" },
        greenAnvil: { id: "admin-add-green", label: "Zöld Anver", icon: "💚" },
        gold: { id: "admin-add-gold", label: "Gold", icon: "🪙" },
        soulStones: { id: "admin-add-soul", label: "Lélekkő", icon: "🔮" }
    };
    const meta = inputMap[fieldKey];
    if (!meta) return false;
    const amtInput = document.getElementById(meta.id);
    const amt = Math.max(1, Math.floor(Number(amtInput ? amtInput.value : 0) || 0));

    const normTarget = normalizeEmail(targetEmail);
    const isSelf = normTarget === normalizeEmail(currentUserEmail);

    const res = applyAdminMutationToTarget(
        targetEmail,
        (st) => {
            if (!isStrictOwnerAdminSession()) return;
            st[fieldKey] = (Number(st[fieldKey]) || 0) + amt;
        },
        isSelf ? null : {
            type: "currency",
            fieldKey,
            amount: amt,
            summaryText: `${meta.icon} +${amt.toLocaleString("hu-HU")} ${meta.label}`
        }
    );

    if (res) {
        showAdminSentConfirmation(`Sikeresen elküldve -> ${res.acc.username}! (+${amt.toLocaleString("hu-HU")} ${meta.label})`);
    }
}

function adminGrantHero() {
    if (!isStrictOwnerAdminSession()) return;
    const targetEmail = document.getElementById("admin-target-email").value;
    const tplId = Number(document.getElementById("admin-hero-select").value);
    const count = Math.max(1, Math.min(20, Math.floor(Number(document.getElementById("admin-hero-count").value) || 1)));
    const tpl = HERO_TEMPLATES.find(h => h.id === tplId);
    if (!tpl) return;

    const normTarget = normalizeEmail(targetEmail);
    const isSelf = normTarget === normalizeEmail(currentUserEmail);

    const res = applyAdminMutationToTarget(
        targetEmail,
        (st) => {
            st.ownedHeroes = st.ownedHeroes || [];
            for (let i = 0; i < count; i++) {
                const heroInst = createHeroInstance(tpl.id);
                const stats = getHeroStats(heroInst);
                heroInst.maxHp = stats.maxHp;
                heroInst.currentHp = stats.maxHp;
                st.ownedHeroes.push(heroInst);
                if (!st.selectedUpgradeHeroUid) {
                    st.selectedUpgradeHeroUid = heroInst.uid;
                }
            }
        },
        isSelf ? null : {
            type: "hero",
            templateId: tpl.id,
            count,
            summaryText: `👘 ${count}x [${tpl.rarity}] ${tpl.name}`
        }
    );

    if (res) {
        showAdminSentConfirmation(`Sikeresen elküldve -> ${res.acc.username}! (${count}x [${tpl.rarity}] ${tpl.name})`);
    }
}

function adminResetStageProgress() {
    if (!isStrictOwnerAdminSession()) return;
    const targetEmail = document.getElementById("admin-target-email").value;

    const res = applyAdminMutationToTarget(targetEmail, (st) => {
        st.stage = 1;
        st.wave = 1;
        st.towerFloor = 1;
        st.battleMode = "campaign";
        st.activeSpecialBoss = null;
        if (st === state) {
            spawnEnemies();
            renderBattleArena();
        }
    });

    if (res) {
        showAdminSentConfirmation(`Sikeresen elküldve -> ${res.acc.username}! (Fő szint és torony haladás nullázva)`);
    }
}

function adminResetCurrencies(keysToReset, labelText) {
    if (!isStrictOwnerAdminSession()) return;
    const targetEmail = document.getElementById("admin-target-email").value;

    const res = applyAdminMutationToTarget(targetEmail, (st) => {
        keysToReset.forEach((k) => {
            st[k] = 0;
        });
    });

    if (res) {
        showAdminSentConfirmation(`Sikeresen elküldve -> ${res.acc.username}! (${labelText} nullázva)`);
    }
}

function adminFullResetTargetAccount() {
    if (!isStrictOwnerAdminSession()) {
        return alert("Ehhez a művelethez csak a jenmarci07@gmail.com adminisztrátor fér hozzá!");
    }
    const targetSelect = document.getElementById("admin-target-email");
    const targetEmail = normalizeEmail(targetSelect ? targetSelect.value : "");
    if (!targetEmail) return;

    const merged = getMergedPlayersMap();
    const targetInfo = merged[targetEmail];
    const displayName = (targetInfo && targetInfo.username) ? `${targetInfo.username} (${targetEmail})` : targetEmail;

    if (!confirm(`Biztosan TELJESEN lenullázod ezt a játékost?\n\n${displayName}\n\nMinden pénze, valutája, felszerelése, haladása és extra karaktere törlődik, és csak az 5 alap karakter marad meg!`)) {
        return;
    }

    const res = applyAdminMutationToTarget(targetEmail, (st, acc) => {
        const keepName = st.playerName || (acc && acc.username) || "Játékos";
        const keepIssued = Array.isArray(st.issuedPromoCodes) ? [...st.issuedPromoCodes] : [];
        const keepUsed = Array.isArray(st.usedPromoCodes) ? [...st.usedPromoCodes] : [];
        const fresh = buildFreshStarterOnlyState(keepName);
        fresh.issuedPromoCodes = keepIssued;
        fresh.usedPromoCodes = keepUsed;

        Object.keys(st).forEach(k => { delete st[k]; });
        Object.assign(st, fresh);

        if (acc) {
            acc.pendingGifts = [];
        }
        if (st === state) {
            spawnEnemies();
            renderHeroesTab();
            renderTeamTab();
            renderBattleArena();
            updateHUD();
        }
    });

    if (res) {
        showAdminSentConfirmation(`💥 Teljes fiók nullázva -> ${res.acc.username}! (Minden pénz/karakter elvéve, csak az 5 alap karakter maradt meg)`);
    }
}

async function adminHardDeleteTargetAccount() {
    if (!isStrictOwnerAdminSession()) {
        return alert("Ehhez a művelethez csak a jenmarci07@gmail.com adminisztrátor fér hozzá!");
    }
    const targetSelect = document.getElementById("admin-target-email");
    const targetEmail = normalizeEmail(targetSelect ? targetSelect.value : "");
    if (!targetEmail) return;
    if (targetEmail === normalizeEmail(currentUserEmail)) {
        return alert("A saját admin fiókodat (jenmarci07@gmail.com) innen nem törölheted!");
    }

    const merged = getMergedPlayersMap();
    const targetInfo = merged[targetEmail];
    const displayName = (targetInfo && targetInfo.username) ? `${targetInfo.username} (${targetEmail})` : targetEmail;

    if (!confirm(`Biztosan VÉGLEGESEN törlöd ezt a fiókot az adatbázisból és a ranglistáról?\n\n${displayName}\n\nEz a művelet nem vonható vissza!`)) {
        return;
    }

    const db = getAccountsDB();
    Object.keys(db).forEach(k => {
        if (normalizeEmail(k) === targetEmail) delete db[k];
    });
    saveAccountsDB(db);

    await deletePlayerAccountFromSupabase(targetEmail);
    await pullPlayersFromSupabase();
    updateHUD();
    renderLeaderboardModal();

    if (targetSelect) {
        const freshMerged = getMergedPlayersMap();
        targetSelect.innerHTML = Object.values(freshMerged).map(acc => {
            const isMe = normalizeEmail(acc.email) === normalizeEmail(currentUserEmail);
            const statusTag = (isMe || acc.online) ? " [ONLINE]" : " [OFFLINE]";
            return `<option value="${acc.email}">${acc.username} (${acc.email})${statusTag}${isMe ? " [SAJÁT FIÓK]" : ""}</option>`;
        }).join("");
        if (currentUserEmail) targetSelect.value = normalizeEmail(currentUserEmail);
    }

    showAdminSentConfirmation(`🗑️ Fiók véglegesen törölve az adatbázisból és a ranglistáról: ${displayName}`);
}

// ==========================================================
// STABIL VALÓS IDEJŰ / AZONNALI SZINKRONIZÁLÁS (LAPOK / ESZKÖZÖK KÖZÖTT)
// ==========================================================
const AKASASHI_LIVE_CHANNEL_NAME = "akasashi_fighters_live_sync_v9";
let akasashiLiveChannel = null;

if (typeof BroadcastChannel !== "undefined") {
    try {
        akasashiLiveChannel = new BroadcastChannel(AKASASHI_LIVE_CHANNEL_NAME);
        akasashiLiveChannel.onmessage = (ev) => {
            handleIncomingLiveSync(ev.data);
        };
    } catch (e) {}
}

function broadcastLiveUpdate(reason = "sync") {
    if (!akasashiLiveChannel) return;
    try {
        akasashiLiveChannel.postMessage({
            type: "account_sync",
            email: currentUserEmail,
            reason,
            ts: Date.now()
        });
    } catch (e) {}
}

function syncOwnStateFromStoredIfExternal(extState) {
    if (!extState || !currentUserEmail) return;
    // Csak akkor frissítjük a memóriában lévő state-et külső forrásból, ha pl. admin művelet történt rajta
    const prevHpMap = {};
    (state.ownedHeroes || []).forEach(h => {
        prevHpMap[h.uid] = { currentHp: h.currentHp, maxHp: h.maxHp, rage: h.rage, shield: h.shield };
    });

    state = {
        ...createDefaultState(extState.playerName || state.playerName),
        ...extState,
        ownedHeroes: Array.isArray(extState.ownedHeroes) ? extState.ownedHeroes : [],
        team: Array.isArray(extState.team) ? extState.team : [null, null, null, null, null],
        inventoryEquip: Array.isArray(extState.inventoryEquip) ? extState.inventoryEquip : [],
        pity: { ...(extState.pity || {}) },
        quests: { ...(extState.quests || {}) }
    };

    (state.ownedHeroes || []).forEach(h => {
        if (prevHpMap[h.uid]) {
            h.currentHp = Math.min(getHeroStats(h).maxHp, prevHpMap[h.uid].currentHp);
            h.maxHp = getHeroStats(h).maxHp;
            h.rage = prevHpMap[h.uid].rage;
            h.shield = prevHpMap[h.uid].shield;
        }
    });

    updateHUD();
    if (document.getElementById("tab-heroes") && document.getElementById("tab-heroes").classList.contains("active")) {
        renderHeroesTab();
    }
    if (document.getElementById("tab-team") && document.getElementById("tab-team").classList.contains("active")) {
        renderTeamTab();
    }
    if (document.getElementById("tab-battle") && document.getElementById("tab-battle").classList.contains("active")) {
        renderBattleArena();
    }
}

function refreshLiveUIOnly() {
    if (!currentUserEmail) return;
    updateHUD();

    const lbModal = document.getElementById("leaderboard-modal");
    pullPlayersFromSupabase();
    if (lbModal && !lbModal.classList.contains("hidden")) {
        renderLeaderboardModal();
    }

    const adminModal = document.getElementById("admin-panel-modal");
    if (adminModal && !adminModal.classList.contains("hidden")) {
        const targetSelect = document.getElementById("admin-target-email");
        const prevVal = targetSelect ? targetSelect.value : null;
        const freshDb = getAccountsDB();
        if (targetSelect) {
            targetSelect.innerHTML = Object.values(freshDb).map(acc => {
                const isMe = normalizeEmail(acc.email) === normalizeEmail(currentUserEmail);
                const onlineTag = (isMe || (!!acc.online && (Date.now() - (acc.lastActive || 0) < 1000 * 60 * 15))) ? "🟢 Online" : "⚫ Offline";
                return `<option value="${acc.email}">${acc.username} (${acc.email}) – ${onlineTag}${isMe ? " [SAJÁT FIÓK]" : ""}</option>`;
            }).join("");
            if (prevVal && freshDb[normalizeEmail(prevVal)]) {
                targetSelect.value = prevVal;
            }
        }
    }
}

function handleIncomingLiveSync(payload) {
    if (!payload || !currentUserEmail) return;
    if (payload.reason === "admin_mutation" && normalizeEmail(payload.email) === normalizeEmail(currentUserEmail)) {
        const db = getAccountsDB();
        const myAcc = db[normalizeEmail(currentUserEmail)];
        if (myAcc && myAcc.state) {
            syncOwnStateFromStoredIfExternal(myAcc.state);
        }
    }
    refreshLiveUIOnly();
}

window.addEventListener("storage", (e) => {
    if (!currentUserEmail) return;
    if (e.key === ACCOUNTS_DB_KEY || e.key === ACTIVE_USER_KEY) {
        refreshLiveUIOnly();
    }
});

// Könnyed státusz-frissítés 5 másodpercenként (nem bontja meg a húzást vagy a harcot)
setInterval(() => {
    if (!currentUserEmail) return;
    const db = getAccountsDB();
    if (db[currentUserEmail]) {
        db[currentUserEmail].online = true;
        db[currentUserEmail].lastActive = Date.now();
        localStorage.setItem(ACCOUNTS_DB_KEY, JSON.stringify(db));
    }
    const lbModal = document.getElementById("leaderboard-modal");
    if (lbModal && !lbModal.classList.contains("hidden")) {
        renderLeaderboardModal();
    }
}, 5000);

// ==========================================================
// SUPABASE ÉLŐ MULTIPLAYER, AJÁNDÉKDOBOZ & ADATBÁZIS-TÖRLÉS
// ==========================================================

let supabaseRemotePlayers = {};
let supabaseSyncInFlight = false;
let activeGiftQueueForUser = [];
let currentlyDisplayedGift = null;

function hasRealSupabaseKey() {
    return typeof SUPABASE_URL === "string"
        && SUPABASE_URL.startsWith("https://")
        && typeof SUPABASE_ANON_KEY === "string"
        && SUPABASE_ANON_KEY.length > 20
        && !SUPABASE_ANON_KEY.includes(".placeholder");
}

function getSupabaseHeaders() {
    const isJwt = typeof SUPABASE_ANON_KEY === "string" && SUPABASE_ANON_KEY.startsWith("eyJ");
    const headers = {
        "apikey": SUPABASE_ANON_KEY,
        "Content-Type": "application/json",
        "Prefer": "return=representation,resolution=merge-duplicates"
    };
    if (isJwt) {
        headers["Authorization"] = `Bearer ${SUPABASE_ANON_KEY}`;
    }
    return headers;
}

function collectPendingGiftsForCurrentUser(remotePayload, remoteSt) {
    const mail = normalizeEmail(currentUserEmail);
    if (!mail) return [];
    const db = getAccountsDB();
    const acc = db[mail] || {};
    const fromDb = Array.isArray(acc.pendingGifts) ? acc.pendingGifts : [];
    const fromState = Array.isArray(state && state.pendingGifts) ? state.pendingGifts : [];
    const fromRemotePayload = (remotePayload && Array.isArray(remotePayload.pendingGifts)) ? remotePayload.pendingGifts : [];
    const fromRemoteState = (remoteSt && Array.isArray(remoteSt.pendingGifts)) ? remoteSt.pendingGifts : [];

    const seenIds = new Set();
    const merged = [];
    for (const g of [...fromRemotePayload, ...fromRemoteState, ...fromDb, ...fromState]) {
        if (!g || !g.id || seenIds.has(g.id)) continue;
        seenIds.add(g.id);
        merged.push(g);
    }
    return merged;
}

function presentNextGiftBoxIfAny() {
    if (!currentUserEmail) return;
    const modalEl = document.getElementById("gift-drop-modal");
    if (!modalEl) return;
    if (currentlyDisplayedGift || !modalEl.classList.contains("hidden")) return;
    if (!Array.isArray(activeGiftQueueForUser) || activeGiftQueueForUser.length === 0) return;

    const nextGift = activeGiftQueueForUser[0];
    currentlyDisplayedGift = nextGift;

    const senderEl = document.getElementById("gift-drop-sender");
    const itemsEl = document.getElementById("gift-drop-items");
    if (senderEl) {
        senderEl.textContent = `Feladó: Adminisztrátor (${nextGift.sender || ADMIN_EMAIL})`;
    }
    if (itemsEl) {
        itemsEl.innerHTML = `<div>${nextGift.summaryText || "Ajándék csomag"}</div>`;
    }
    modalEl.classList.remove("hidden");
}

function openIncomingGiftBox() {
    if (!currentlyDisplayedGift || !currentUserEmail) return;
    const gift = currentlyDisplayedGift;
    const mail = normalizeEmail(currentUserEmail);

    // Ha az ajándék még nem került rá a state-re (pl. régi csomag esetén), itt is biztosítjuk, hogy ne vesszen el
    if (gift.type === "currency" && gift.fieldKey && gift._alreadyApplied !== true) {
        const addAmt = Number(gift.amount || 0);
        state[gift.fieldKey] = (Number(state[gift.fieldKey]) || 0) + addAmt;
    } else if (gift.type === "hero" && gift.templateId && gift._alreadyApplied !== true) {
        const count = Math.max(1, Number(gift.count || 1));
        state.ownedHeroes = state.ownedHeroes || [];
        for (let i = 0; i < count; i++) {
            const heroInst = createHeroInstance(Number(gift.templateId));
            if (heroInst) {
                const stats = getHeroStats(heroInst);
                heroInst.maxHp = stats.maxHp;
                heroInst.currentHp = stats.maxHp;
                state.ownedHeroes.push(heroInst);
                if (!state.selectedUpgradeHeroUid) {
                    state.selectedUpgradeHeroUid = heroInst.uid;
                }
            }
        }
    }

    activeGiftQueueForUser = activeGiftQueueForUser.filter(item => item.id !== gift.id);
    state.pendingGifts = [...activeGiftQueueForUser];
    state._remoteSyncTs = Date.now() + 10;

    const db = getAccountsDB();
    if (db[mail]) {
        db[mail].pendingGifts = [...activeGiftQueueForUser];
        db[mail].state = state;
        saveAccountsDB(db);
    }

    currentlyDisplayedGift = null;
    const modalEl = document.getElementById("gift-drop-modal");
    if (modalEl) modalEl.classList.add("hidden");

    updateHUD();
    if (document.getElementById("tab-heroes") && document.getElementById("tab-heroes").classList.contains("active")) {
        renderHeroesTab();
    }
    if (document.getElementById("tab-team") && document.getElementById("tab-team").classList.contains("active")) {
        renderTeamTab();
    }
    if (typeof showSaveProgressToast === "function") {
        showSaveProgressToast(`🎁 Megkaptad: ${gift.summaryText || "Ajándék"}!`);
    }
    if (typeof logBattle === "function") {
        logBattle(`🎁 Kinyitottad az ajándékdobozt: ${gift.summaryText || "Ajándék"}!`);
    }

    pushPlayerProfileToSupabase(true);

    if (activeGiftQueueForUser.length > 0) {
        setTimeout(() => presentNextGiftBoxIfAny(), 250);
    }
}

async function deletePlayerAccountFromSupabase(emailToDelete) {
    const mail = normalizeEmail(emailToDelete);
    if (!mail) return;
    const setObj = getDeletedAccountsSet();
    setObj.add(mail);
    saveDeletedAccountsSet(setObj);

    if (supabaseRemotePlayers && supabaseRemotePlayers[mail]) {
        delete supabaseRemotePlayers[mail];
    }

    if (hasRealSupabaseKey()) {
        try {
            const delHeaders = {
                "apikey": SUPABASE_ANON_KEY,
                "Prefer": "return=representation"
            };
            if (typeof SUPABASE_ANON_KEY === "string" && SUPABASE_ANON_KEY.startsWith("eyJ")) {
                delHeaders["Authorization"] = `Bearer ${SUPABASE_ANON_KEY}`;
            }

            const delRes = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?email=eq.${encodeURIComponent(mail)}`, {
                method: "DELETE",
                headers: delHeaders,
                keepalive: true
            });

            let deletedRowsCount = 0;
            if (delRes.ok) {
                try {
                    const deletedJson = await delRes.json();
                    deletedRowsCount = Array.isArray(deletedJson) ? deletedJson.length : 0;
                } catch (_) {
                    deletedRowsCount = 1;
                }
            }

            if (deletedRowsCount === 0) {
                await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?email=eq.${encodeURIComponent(mail)}`, {
                    method: "PATCH",
                    headers: getSupabaseHeaders(),
                    keepalive: true,
                    body: JSON.stringify({
                        is_online: false,
                        last_active: Date.now(),
                        updated_at: new Date().toISOString(),
                        payload: { deleted: true }
                    })
                });
            }
        } catch (e) {
            console.error("Supabase fióktörlés hiba:", e);
        }
    }
}

async function pushPlayerProfileToSupabase(forceOnline = true) {
    if (!hasRealSupabaseKey() || !currentUserEmail || supabaseSyncInFlight) return;
    supabaseSyncInFlight = true;
    try {
        const normEmail = normalizeEmail(currentUserEmail);
        const db = getAccountsDB();
        const acc = db[normEmail];
        if (!state._remoteSyncTs) {
            state._remoteSyncTs = Date.now();
        }
        const pendingList = Array.isArray(activeGiftQueueForUser) && activeGiftQueueForUser.length > 0
            ? activeGiftQueueForUser
            : (Array.isArray(state.pendingGifts) ? state.pendingGifts : []);
        state.pendingGifts = [...pendingList];

        const row = {
            email: normEmail,
            username: state.playerName || (acc && acc.username) || "Játékos",
            is_online: !!forceOnline,
            last_active: Date.now(),
            updated_at: new Date().toISOString(),
            payload: {
                password: acc ? acc.password : "",
                isAdmin: isAdminAccount(normEmail),
                pendingGifts: pendingList,
                state: state
            }
        };

        const res = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?on_conflict=email`, {
            method: "POST",
            headers: getSupabaseHeaders(),
            body: JSON.stringify(row)
        });
        if (!res.ok) {
            const errTxt = await res.text();
            console.error("Supabase push hiba:", res.status, errTxt);
        }
    } catch (e) {
        console.error("Supabase push kivétel:", e);
    } finally {
        supabaseSyncInFlight = false;
    }
}

async function pushTargetPlayerProfileToSupabase(targetEmail, targetAcc, targetState, forceOnline = true) {
    const mail = normalizeEmail(targetEmail);
    if (!hasRealSupabaseKey() || !mail || !targetState) return false;
    try {
        if (!targetState._remoteSyncTs) {
            targetState._remoteSyncTs = Date.now() + 10;
        }
        const pendingList = (targetAcc && Array.isArray(targetAcc.pendingGifts))
            ? targetAcc.pendingGifts
            : (Array.isArray(targetState.pendingGifts) ? targetState.pendingGifts : []);
        targetState.pendingGifts = [...pendingList];

        const payloadObj = {
            password: (targetAcc && targetAcc.password) || "",
            isAdmin: isAdminAccount(mail),
            pendingGifts: pendingList,
            state: targetState
        };

        const row = {
            email: mail,
            username: targetState.playerName || (targetAcc && targetAcc.username) || mail.split("@")[0],
            is_online: targetAcc ? !!targetAcc.online : !!forceOnline,
            last_active: Date.now(),
            updated_at: new Date().toISOString(),
            payload: payloadObj
        };

        const res = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?on_conflict=email`, {
            method: "POST",
            headers: getSupabaseHeaders(),
            body: JSON.stringify(row)
        });

        // Biztonsági PATCH is a célsorra, hogy a payload / pendingGifts biztosan frissüljön
        await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?email=eq.${encodeURIComponent(mail)}`, {
            method: "PATCH",
            headers: getSupabaseHeaders(),
            body: JSON.stringify({
                username: row.username,
                last_active: row.last_active,
                updated_at: row.updated_at,
                payload: payloadObj
            })
        });

        if (!res.ok) {
            const errTxt = await res.text();
            console.error("Supabase target push hiba:", res.status, errTxt);
            return false;
        }
        return true;
    } catch (e) {
        console.error("Supabase target push kivétel:", e);
        return false;
    }
}

async function pullPlayersFromSupabase() {
    if (!hasRealSupabaseKey()) return;
    try {
        const isJwt = typeof SUPABASE_ANON_KEY === "string" && SUPABASE_ANON_KEY.startsWith("eyJ");
        const headers = { "apikey": SUPABASE_ANON_KEY };
        if (isJwt) {
            headers["Authorization"] = `Bearer ${SUPABASE_ANON_KEY}`;
        }
        const res = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?select=email,username,is_online,last_active,updated_at,payload`, {
            method: "GET",
            headers
        });
        if (!res.ok) {
            const errTxt = await res.text();
            console.error("Supabase pull hiba:", res.status, errTxt);
            return;
        }
        const rows = await res.json();
        if (!Array.isArray(rows)) return;

        const db = getAccountsDB();
        const remoteMap = {};
        const deletedSet = getDeletedAccountsSet();
        let ownStateUpdatedFromRemote = false;

        rows.forEach(r => {
            const mail = normalizeEmail(r.email);
            if (!mail) return;
            const p = (r.payload && typeof r.payload === "object") ? r.payload : {};
            if (p.deleted === true) {
                deletedSet.add(mail);
                if (db[mail]) delete db[mail];
                return;
            }
            if (deletedSet.has(mail)) {
                deletedSet.delete(mail);
            }
            const remoteSt = (p.state && typeof p.state === "object") ? p.state : null;
            const lastAct = Number(r.last_active || 0);
            const isOnline = !!r.is_online && (Date.now() - lastAct < 1000 * 90);
            const remoteGifts = Array.isArray(p.pendingGifts)
                ? p.pendingGifts
                : (remoteSt && Array.isArray(remoteSt.pendingGifts) ? remoteSt.pendingGifts : []);

            remoteMap[mail] = {
                email: mail,
                username: r.username || (remoteSt && remoteSt.playerName) || mail.split("@")[0],
                online: isOnline,
                lastActive: lastAct,
                pendingGifts: remoteGifts,
                state: remoteSt
            };

            if (mail === normalizeEmail(currentUserEmail)) {
                const incomingGifts = collectPendingGiftsForCurrentUser(p, remoteSt);
                if (incomingGifts.length > 0) {
                    activeGiftQueueForUser = incomingGifts;
                    if (db[mail]) {
                        db[mail].pendingGifts = [...incomingGifts];
                    }
                    presentNextGiftBoxIfAny();
                }

                if (remoteSt) {
                    const localTs = Number((state && state._remoteSyncTs) || 0);
                    const remoteTs = Number(remoteSt._remoteSyncTs || 0);
                    if (remoteTs > localTs) {
                        syncOwnStateFromStoredIfExternal(remoteSt);
                        if (db[mail]) {
                            db[mail].state = state;
                            db[mail].username = state.playerName || db[mail].username;
                            db[mail].online = true;
                            db[mail].lastActive = Date.now();
                        }
                        ownStateUpdatedFromRemote = true;
                    }
                }
            } else if (remoteSt) {
                db[mail] = {
                    email: mail,
                    username: r.username || remoteSt.playerName || mail.split("@")[0],
                    password: (db[mail] && db[mail].password) || p.password || "",
                    isAdmin: isAdminAccount(mail),
                    online: isOnline,
                    lastActive: lastAct,
                    pendingGifts: remoteGifts,
                    state: remoteSt
                };
            }
        });

        // Ha egy fiókot töröltek az adatbázisból (már nincs benne a Supabase rows listájában),
        // töröljük a helyi tárolóból is, hogy a többi játékos ranglistájáról is azonnal eltűnjön!
        let remoteListChanged = false;
        const activeRemoteEmails = new Set(Object.keys(remoteMap));
        Object.keys(db).forEach(localMail => {
            const normLocal = normalizeEmail(localMail);
            if (!normLocal) return;
            if (normLocal === normalizeEmail(currentUserEmail)) return;
            if (!activeRemoteEmails.has(normLocal)) {
                delete db[localMail];
                deletedSet.add(normLocal);
                remoteListChanged = true;
            }
        });
        saveDeletedAccountsSet(deletedSet);

        supabaseRemotePlayers = remoteMap;
        saveAccountsDB(db);

        if (remoteListChanged) {
            updateHUD();
        }

        if (ownStateUpdatedFromRemote || remoteListChanged || (document.getElementById("leaderboard-modal") && !document.getElementById("leaderboard-modal").classList.contains("hidden"))) {
            renderLeaderboardModal();
        }
    } catch (e) {
        console.error("Supabase pull kivétel:", e);
    }
}

function markRemoteSyncTimestampOnTarget(st) {
    if (st && typeof st === "object") {
        st._remoteSyncTs = Date.now() + 10;
    }
}

async function pushOfflineStatusToSupabase(emailToSetOffline) {
    const mail = normalizeEmail(emailToSetOffline);
    if (!hasRealSupabaseKey() || !mail) return;
    try {
        await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?email=eq.${encodeURIComponent(mail)}`, {
            method: "PATCH",
            headers: getSupabaseHeaders(),
            keepalive: true,
            body: JSON.stringify({
                is_online: false,
                last_active: Date.now(),
                updated_at: new Date().toISOString()
            })
        });
    } catch (e) {}
}

window.addEventListener("beforeunload", () => {
    if (currentUserEmail) {
        pushOfflineStatusToSupabase(currentUserEmail);
    }
});

let supabaseLiveLoopInterval = null;
function startSupabaseLiveLoop() {
    if (supabaseLiveLoopInterval) clearInterval(supabaseLiveLoopInterval);
    enforceAdminUiVisibility();
    supabaseLiveLoopInterval = setInterval(async () => {
        enforceAdminUiVisibility();
        if (!currentUserEmail || !hasRealSupabaseKey()) return;
        await pushPlayerProfileToSupabase(true);
        await pullPlayersFromSupabase();
    }, 2000);
}


window.addEventListener("pageshow", () => {
    if (currentUserEmail && hasRealSupabaseKey()) {
        pullPlayersFromSupabase();
    }
});


let maugliSongAudio = null;
function playMaugliPullSound() {
    try {
        if (maugliSongAudio) {
            maugliSongAudio.pause();
            maugliSongAudio.currentTime = 0;
        }
        maugliSongAudio = new Audio("chinese-meme-song.mp3?v=30");
        maugliSongAudio.volume = 0.85;
        maugliSongAudio.play().catch(() => {});
    } catch (e) {}
}
