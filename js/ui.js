const UI = {
    currentChapter: 0,
    mascotQuotes: [
        'You are doing wonderfully, sweetie! 💗',
        'Match 4 mochi for a Line Blast!',
        'Match 5 in a row for a Rainbow Mochi! 🌈',
        'L or T-shape matches create a Mochi Bomb!',
        'Squishy mochi make the happiest combos!'
    ],

    openScreen(name) {
        SoundFX.click();
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        const el = document.getElementById(`screen-${name}`);
        if (el) el.classList.add('active');
        this.updateCurrencies();

        if (name === 'menu') {
            document.getElementById('menu-next-lvl').textContent = SaveManager.data.unlockedLevel;
            document.getElementById('menu-endless-best').textContent = SaveManager.data.endlessHighScore.toLocaleString();
            document.getElementById('menu-daily-desc').textContent = SaveManager.data.dailyChallengeDate === SaveManager.todayStr() ? 'Completed today ✅' : "Today's sweet puzzle";
            this.setMascotExpr('menu', 'happy');
        } else if (name === 'chapters') {
            this.renderChapters();
        } else if (name === 'collection') {
            this.renderCollection();
        } else if (name === 'shop') {
            this.renderShop('boosters');
        } else if (name === 'achievements') {
            this.renderAchievements();
        } else if (name === 'stats') {
            this.renderStats();
        } else if (name === 'rewards') {
            this.renderRewards();
        } else if (name === 'settings') {
            this.renderSettings();
        } else if (name === 'profile') {
            document.getElementById('profile-mascot').innerHTML = SVGArt.mascot(SaveManager.data.equippedMascot, 'blushing');
            document.getElementById('profile-name-input').value = SaveManager.data.playerName;
            document.getElementById('profile-levels').textContent = SaveManager.data.stats.levelsCompleted;
        }
    },

    updateCurrencies() {
        document.querySelectorAll('.val-coins').forEach(e => e.textContent = SaveManager.data.coins.toLocaleString());
        document.querySelectorAll('.val-gems').forEach(e => e.textContent = SaveManager.data.gems.toLocaleString());
        document.querySelectorAll('.val-stars').forEach(e => e.textContent = SaveManager.data.stars.toLocaleString());
    },

    applyThemeAndMotion() {
        const theme = THEMES.find(t => t.id === SaveManager.data.activeTheme) || THEMES[0];
        document.body.className = theme.className || '';
        if (SaveManager.data.settings.reducedMotion) document.body.classList.add('reduced-motion');
    },

    setMascotExpr(where, expr, text = null) {
        const id = where === 'menu' ? 'menu-mascot' : 'game-mascot';
        const el = document.getElementById(id);
        if (el) el.innerHTML = SVGArt.mascot(SaveManager.data.equippedMascot, expr);
        if (text) {
            const sp = document.getElementById(`${where}-speech`);
            if (sp) sp.textContent = text;
        }
    },

    pokeMascot() {
        SoundFX.click();
        const q = this.mascotQuotes[Math.floor(Math.random() * this.mascotQuotes.length)];
        this.setMascotExpr('menu', 'blushing', q);
    },
    pokeGameMascot() {
        SoundFX.click();
        this.setMascotExpr('game', 'excited', 'You got this! ✨');
    },

    startCampaignContinue() {
        this.startLevel(LevelGen.getCampaignLevel(SaveManager.data.unlockedLevel));
    },
    startDailyChallenge() {
        if (SaveManager.data.dailyChallengeDate === SaveManager.todayStr()) {
            this.toast('Daily challenge already completed today! 🌟');
        }
        this.startLevel(LevelGen.getDailyLevel());
    },
    startMode(mode) {
        if (mode === 'endless') this.startLevel(LevelGen.getEndlessLevel());
        else if (mode === 'timeattack') this.startLevel(LevelGen.getTimeAttackLevel());
        else if (mode === 'challenge') this.startLevel(LevelGen.getChallengeLevel());
    },
    startLevel(config) {
        this.closeModals();
        this.openScreen('game');
        this.renderBoosters();
        GameEngine.start(config);
    },
    retryLevel() {
        if (GameEngine.level) this.startLevel(GameEngine.level);
    },
    nextLevel() {
        const next = Math.min(1000, (GameEngine.level?.levelNum || 1) + 1);
        this.startLevel(LevelGen.getCampaignLevel(next));
    },
    openPause() {
        GameEngine.paused = true;
        document.getElementById('modal-pause').classList.add('active');
    },
    resumeGame() {
        GameEngine.paused = false;
        this.closeModals();
    },
    quitToMenu() {
        GameEngine.stopTimer();
        this.closeModals();
        this.openScreen('menu');
    },
    closeModals() {
        document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.remove('active'));
    },

    renderBoosters() {
        const bar = document.getElementById('boosters-bar');
        bar.innerHTML = BOOSTERS.map(b => {
            const count = SaveManager.data.boosters[b.id] || 0;
            const active = GameEngine.activeBooster === b.id ? 'active' : '';
            return `<button class="booster-btn ${active}" onclick="GameEngine.activateBooster('${b.id}')" title="${b.desc}">
          <span class="booster-count">${count}</span>
          <span style="font-size:1.3rem;">${b.icon}</span>
          <span>${b.name}</span>
        </button>`;
        }).join('');
    },

    renderChapters() {
        const grid = document.getElementById('chapters-grid');
        grid.innerHTML = CHAPTER_NAMES.map((name, idx) => {
            const startLvl = idx * 50 + 1;
            const endLvl = (idx + 1) * 50;
            const unlocked = SaveManager.data.unlockedLevel >= startLvl;
            let chStars = 0;
            for (let i = startLvl; i <= endLvl; i++) chStars += SaveManager.data.levelStars[i] || 0;
            return `<div class="chapter-card ${unlocked ? '' : 'locked'}" onclick="${unlocked ? `UI.openChapter(${idx})` : `UI.toast('Unlock Level ${startLvl} first!')`}">
          <div style="font-size:0.75rem;font-weight:800;color:var(--strawberry-dark);">CHAPTER ${idx + 1}</div>
          <div style="font-family:var(--font-display);font-weight:600;font-size:1.05rem;">${name}</div>
          <div style="font-size:0.8rem;color:var(--text-soft);">Levels ${startLvl}–${endLvl}</div>
          <div style="font-weight:800;font-size:0.85rem;">${unlocked ? `⭐ ${chStars}/150` : '🔒 Locked'}</div>
        </div>`;
        }).join('');
    },

    openChapter(idx) {
        this.currentChapter = idx;
        const start = idx * 50 + 1;
        document.getElementById('levels-title').textContent = `Ch. ${idx + 1}: ${CHAPTER_NAMES[idx]}`;
        const grid = document.getElementById('levels-grid');
        let html = '';
        for (let i = start; i < start + 50; i++) {
            const unlocked = i <= SaveManager.data.unlockedLevel;
            const stars = SaveManager.data.levelStars[i] || 0;
            const cls = stars > 0 ? 'completed' : (i === SaveManager.data.unlockedLevel ? 'current' : '');
            html += `<button class="level-btn ${cls}" ${unlocked ? '' : 'disabled'} onclick="UI.startLevel(LevelGen.getCampaignLevel(${i}))">
          <span>${i}</span>
          <span class="level-stars">${unlocked ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '🔒'}</span>
        </button>`;
        }
        grid.innerHTML = html;
        this.openScreen('levels');
    },

    renderCollection() {
        const grid = document.getElementById('collection-grid');
        grid.innerHTML = MASCOTS.map(m => {
            const owned = SaveManager.data.ownedMascots.includes(m.id);
            const eq = SaveManager.data.equippedMascot === m.id;
            return `<div class="item-card">
          <div style="width:76px;height:76px;">${SVGArt.mascot(m.id, eq ? 'excited' : 'happy')}</div>
          <span class="rarity-badge rarity-${m.rarity}">${m.rarity}</span>
          <strong>${m.name}</strong>
          <small style="color:var(--text-soft);">${m.desc}</small>
          ${owned
                    ? `<button class="btn btn-sm ${eq ? 'btn-mint' : 'btn-lavender'}" onclick="UI.equipMascot('${m.id}')">${eq ? 'Equipped ✓' : 'Equip'}</button>`
                    : `<button class="btn btn-sm btn-cream" onclick="UI.buyMascot('${m.id}')">${m.cost} ${m.coinType === 'gems' ? '💎' : '<img src="assets/coins.svg" width="24" height="24"/>'}</button>`}
        </div>`;
        }).join('');
    },

    equipMascot(id) {
        SaveManager.data.equippedMascot = id;
        SaveManager.save();
        SoundFX.click();
        this.renderCollection();
        this.toast('Mascot equipped! 🍡');
    },

    buyMascot(id) {
        const m = MASCOTS.find(x => x.id === id);
        if (!m || SaveManager.data.ownedMascots.includes(id)) return;
        if (SaveManager.data[m.coinType] < m.cost) {
            this.toast(`Not enough ${m.coinType}!`);
            return;
        }
        SaveManager.data[m.coinType] -= m.cost;
        SaveManager.data.ownedMascots.push(id);
        SaveManager.data.equippedMascot = id;
        SaveManager.save();
        SoundFX.coin();
        this.updateCurrencies();
        this.renderCollection();
        this.renderShop('mascots');
        this.toast(`Unlocked ${m.name}! 🎉`);
    },

    renderShop(tab = 'boosters') {
        const grid = document.getElementById('shop-grid');
        if (tab === 'boosters') {
            grid.innerHTML = BOOSTERS.map(b => `<div class="item-card">
          <div style="font-size:2.2rem;">${b.icon}</div>
          <strong>${b.name}</strong>
          <small style="color:var(--text-soft);">${b.desc}</small>
          <small style="font-weight:800;">Owned: ${SaveManager.data.boosters[b.id] || 0}</small>
          <button class="btn btn-sm btn-cream" onclick="UI.buyBooster('${b.id}')">${b.cost} <img src="assets/coins.svg" width="24" height="24"/></button>
        </div>`).join('');
        } else if (tab === 'mascots') {
            this.renderCollection();
            grid.innerHTML = document.getElementById('collection-grid').innerHTML;
        } else {
            grid.innerHTML = THEMES.map(t => {
                const owned = SaveManager.data.ownedThemes.includes(t.id);
                const active = SaveManager.data.activeTheme === t.id;
                return `<div class="item-card">
            <div style="font-size:2rem;">🎨</div>
            <strong>${t.name}</strong>
            ${owned
                        ? `<button class="btn btn-sm ${active ? 'btn-mint' : 'btn-lavender'}" onclick="UI.setTheme('${t.id}')">${active ? 'Active ✓' : 'Apply'}</button>`
                        : `<button class="btn btn-sm btn-cream" onclick="UI.buyTheme('${t.id}')">${t.cost} ${t.coinType === 'gems' ? '💎' : '<img src="assets/coins.svg" width="24" height="24"/>'}</button>`}
          </div>`;
            }).join('');
        }
    },

    buyBooster(id) {
        const b = BOOSTERS.find(x => x.id === id);
        if (SaveManager.data.coins < b.cost) { this.toast('Not enough coins! <img src="assets/coins.svg" width="24" height="24"/>'); return; }
        SaveManager.data.coins -= b.cost;
        SaveManager.data.boosters[id] = (SaveManager.data.boosters[id] || 0) + 1;
        SaveManager.save();
        SoundFX.coin();
        this.updateCurrencies();
        this.renderShop('boosters');
        this.toast(`Bought 1 ${b.name}!`);
    },

    buyTheme(id) {
        const t = THEMES.find(x => x.id === id);
        if (SaveManager.data[t.coinType] < t.cost) { this.toast(`Not enough ${t.coinType}!`); return; }
        SaveManager.data[t.coinType] -= t.cost;
        SaveManager.data.ownedThemes.push(id);
        SaveManager.save();
        SoundFX.coin();
        this.updateCurrencies();
        this.setTheme(id);
        this.renderShop('themes');
    },

    setTheme(id) {
        SaveManager.data.activeTheme = id;
        SaveManager.save();
        this.applyThemeAndMotion();
        this.renderShop('themes');
        this.toast('Theme applied! 🎨');
    },

    checkAchievements() {
        let unlockedAny = false;
        for (const a of ACHIEVEMENTS) {
            if (!SaveManager.data.achievements.includes(a.id) && a.check(SaveManager.data)) {
                SaveManager.data.achievements.push(a.id);
                SaveManager.data.coins += a.reward;
                unlockedAny = true;
                this.toast(`🏆 ${a.name} (+${a.reward} <img src="assets/coins.svg" width="24" height="24"/>)`);
            }
        }
        if (unlockedAny) {
            SaveManager.save();
            this.updateCurrencies();
        }
    },

    renderAchievements() {
        document.getElementById('ach-count').textContent = `${SaveManager.data.achievements.length}/${ACHIEVEMENTS.length}`;
        document.getElementById('achievements-grid').innerHTML = ACHIEVEMENTS.map(a => {
            const done = SaveManager.data.achievements.includes(a.id);
            return `<div class="item-card" style="${done ? 'border-color:var(--mint-dark);background:#F2FFF4;' : 'opacity:0.78;'}">
          <div style="font-size:2rem;">${a.icon}</div>
          <strong>${a.name}</strong>
          <small style="color:var(--text-soft);">${a.desc}</small>
          <span class="pill" style="font-size:0.78rem;">${done ? '✅ Unlocked' : `Reward: ${a.reward} <img src="assets/coins.svg" width="24" height="24"/>`}</span>
        </div>`;
        }).join('');
    },

    renderStats() {
        const s = SaveManager.data.stats;
        const winRate = s.gamesPlayed ? Math.round((s.gamesWon / s.gamesPlayed) * 100) : 0;
        const boxes = [
            ['Levels Completed', s.levelsCompleted],
            ['Total Matches', s.totalMatches],
            ['Mochi Collected', s.totalMochi],
            ['Highest Score', s.highestScore.toLocaleString()],
            ['Total Stars', SaveManager.data.stars],
            ['Games Played', s.gamesPlayed],
            ['Win Rate', `${winRate}%`],
            ['Best Combo', `${s.bestCombo}x`],
            ['Endless High', SaveManager.data.endlessHighScore.toLocaleString()],
            ['Daily Streak', `${SaveManager.data.dailyStreak}d`]
        ];
        document.getElementById('stats-grid').innerHTML = boxes.map(([lbl, val]) =>
            `<div class="stat-box"><div class="stat-box-val">${val}</div><div class="stat-box-lbl">${lbl}</div></div>`
        ).join('');
    },

    renderRewards() {
        const today = SaveManager.todayStr();
        const canClaim = SaveManager.data.lastRewardDate !== today;
        const nextIdx = SaveManager.data.dailyStreak % 7;
        document.getElementById('reward-streak').textContent = SaveManager.data.dailyStreak;
        document.getElementById('rewards-grid').innerHTML = DAILY_REWARDS.map((r, i) => {
            const claimed = i < nextIdx;
            const isToday = i === nextIdx && canClaim;
            return `<div class="day-card ${claimed ? 'claimed' : ''} ${isToday ? 'today' : ''}">
          <strong>Day ${r.day}</strong>
          <span style="font-size:0.8rem;font-weight:700;">${r.label}</span>
          ${isToday
                    ? `<button class="btn btn-sm" onclick="UI.claimDailyReward(${i})">Claim</button>`
                    : `<span style="font-size:0.75rem;color:var(--text-soft);">${claimed ? 'Claimed ✓' : 'Locked'}</span>`}
        </div>`;
        }).join('');
    },

    claimDailyReward(idx) {
        const today = SaveManager.todayStr();
        if (SaveManager.data.lastRewardDate === today) {
            this.toast('Already claimed today! 🎁');
            return;
        }
        const r = DAILY_REWARDS[idx];
        SaveManager.data.coins += r.coins;
        SaveManager.data.gems += r.gems;
        if (r.booster) SaveManager.data.boosters[r.booster] = (SaveManager.data.boosters[r.booster] || 0) + 1;
        SaveManager.data.lastRewardDate = today;
        SaveManager.data.dailyStreak++;
        SaveManager.save();
        SoundFX.victory();
        this.checkAchievements();
        this.updateCurrencies();
        this.renderRewards();
        this.toast(`Claimed ${r.label}! 🎉`);
    },

    renderSettings() {
        const s = SaveManager.data.settings;
        const btn = (id, on) => {
            const e = document.getElementById(id);
            e.textContent = on ? 'ON' : 'OFF';
            e.className = `btn btn-sm ${on ? 'btn-mint' : 'btn-white'}`;
        };
        btn('toggle-sfx', s.sfx);
        btn('toggle-music', s.music);
        btn('toggle-motion', s.reducedMotion);
    },

    toggleSetting(key) {
        SaveManager.data.settings[key] = !SaveManager.data.settings[key];
        SaveManager.save();
        this.applyThemeAndMotion();
        SoundFX.updateMusic();
        this.renderSettings();
    },

    saveProfileName() {
        const v = document.getElementById('profile-name-input').value.trim();
        if (v) SaveManager.data.playerName = v;
        SaveManager.save();
        this.toast('Profile updated! 👤');
    },

    confirmReset() {
        document.getElementById('confirm-title').textContent = 'Reset All Progress?';
        document.getElementById('confirm-msg').textContent = 'This will erase all levels, coins, gems, stars, and unlocked mascots.';
        const yes = document.getElementById('confirm-yes');
        yes.onclick = () => {
            SaveManager.reset();
            this.applyThemeAndMotion();
            this.closeModals();
            this.updateCurrencies();
            this.openScreen('menu');
            this.toast('Progress reset.');
        };
        document.getElementById('modal-confirm').classList.add('active');
    },

    toast(msg) {
        const wrap = document.getElementById('toast-wrap');
        const el = document.createElement('div');
        el.className = 'toast';
        el.textContent = msg;
        wrap.appendChild(el);
        setTimeout(() => el.remove(), 2450);
    }
};