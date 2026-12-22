const GameEngine = {
    SIZE: 8,
    grid: [],        // { color, special: null|'line-h'|'line-v'|'bomb'|'rainbow', choco: bool, ice: bool }
    jelly: [],       // 0|1|2
    level: null,
    score: 0,
    movesLeft: 0,
    timeLeft: 0,
    timerId: null,
    combo: 0,
    busy: false,
    paused: false,
    selected: null,
    activeBooster: null,
    dragStart: null,

    start(levelConfig) {
        this.stopTimer();
        this.level = JSON.parse(JSON.stringify(levelConfig));
        this.score = 0;
        this.movesLeft = this.level.moves;
        this.timeLeft = this.level.timeLimit;
        this.combo = 0;
        this.busy = false;
        this.paused = false;
        this.selected = null;
        this.activeBooster = null;

        SaveManager.data.stats.gamesPlayed++;
        SaveManager.save();

        this.initBoard();
        this.renderBoard();
        this.updateHUD();
        UI.setMascotExpr('game', 'happy', 'Match 3 or more squishy mochi!');

        if (this.level.mode === 'timeattack') {
            this.timerId = setInterval(() => {
                if (this.paused || this.busy) return;
                this.timeLeft--;
                this.updateHUD();
                if (this.timeLeft <= 0) {
                    this.stopTimer();
                    if (this.score >= this.level.targetScore) this.handleWin();
                    else this.handleLose();
                }
            }, 1000);
        }
    },

    stopTimer() {
        if (this.timerId) { clearInterval(this.timerId); this.timerId = null; }
    },

    randColor() {
        return MOCHI_COLORS[Math.floor(Math.random() * this.level.colorCount)];
    },

    initBoard() {
        this.jelly = Array.from({ length: this.SIZE }, () => Array(this.SIZE).fill(0));
        this.grid = Array.from({ length: this.SIZE }, () => Array(this.SIZE).fill(null));

        for (const [r, c] of this.level.obstacles.jelly) this.jelly[r][c] = 1;

        for (let r = 0; r < this.SIZE; r++) {
            for (let c = 0; c < this.SIZE; c++) {
                if (this.level.obstacles.choco.some(([rr, cc]) => rr === r && cc === c)) {
                    this.grid[r][c] = { color: null, special: null, choco: true, ice: false };
                    continue;
                }
                let color;
                let tries = 0;
                do {
                    color = this.randColor();
                    tries++;
                } while (tries < 20 && (
                    (c >= 2 && this.grid[r][c - 1]?.color === color && this.grid[r][c - 2]?.color === color) ||
                    (r >= 2 && this.grid[r - 1][c]?.color === color && this.grid[r - 2][c]?.color === color)
                ));
                const ice = this.level.obstacles.ice.some(([rr, cc]) => rr === r && cc === c);
                this.grid[r][c] = { color, special: null, choco: false, ice };
            }
        }

        if (!this.findAnyValidMove()) this.shuffleBoard(false);
    },

    renderBoard(spawnSet = null, popSet = null) {
        const board = document.getElementById('board');
        board.innerHTML = '';
        for (let r = 0; r < this.SIZE; r++) {
            for (let c = 0; c < this.SIZE; c++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.dataset.r = r;
                cell.dataset.c = c;
                if (this.jelly[r][c] > 0) cell.classList.add('jelly');
                if (this.selected && this.selected.r === r && this.selected.c === c) cell.classList.add('selected');

                const piece = this.grid[r][c];
                if (piece) {
                    if (piece.ice) cell.classList.add('ice');
                    const wrap = document.createElement('div');
                    wrap.className = 'mochi-piece';
                    const key = `${r},${c}`;
                    if (spawnSet && spawnSet.has(key)) wrap.classList.add('spawning');
                    if (popSet && popSet.has(key)) wrap.classList.add('popping');
                    if (piece.special) wrap.classList.add('special-glow');

                    if (piece.choco) {
                        wrap.innerHTML = SVGArt.chocolateBlock();
                    } else {
                        wrap.innerHTML = SVGArt.mochi(piece.color, piece.special);
                    }
                    cell.appendChild(wrap);
                }

                cell.addEventListener('pointerdown', e => this.onPointerDown(e, r, c));
                cell.addEventListener('pointerenter', e => this.onPointerEnter(e, r, c));
                board.appendChild(cell);
            }
        }
    },

    onPointerDown(e, r, c) {
        SoundFX.init();
        if (this.busy || this.paused) return;

        if (this.activeBooster) {
            this.applyTargetedBooster(this.activeBooster, r, c);
            return;
        }

        const piece = this.grid[r][c];
        if (!piece || piece.choco) return;

        this.dragStart = { r, c, x: e.clientX, y: e.clientY };

        if (!this.selected) {
            this.selected = { r, c };
            SoundFX.click();
            this.renderBoard();
        } else if (this.selected.r === r && this.selected.c === c) {
            this.selected = null;
            this.renderBoard();
        } else if (Math.abs(this.selected.r - r) + Math.abs(this.selected.c - c) === 1) {
            const a = this.selected;
            this.selected = null;
            this.dragStart = null;
            this.attemptSwap(a.r, a.c, r, c);
        } else {
            this.selected = { r, c };
            SoundFX.click();
            this.renderBoard();
        }
    },

    onPointerEnter(e, r, c) {
        if (!this.dragStart || this.busy || this.paused || e.buttons !== 1) return;
        const dr = Math.abs(this.dragStart.r - r);
        const dc = Math.abs(this.dragStart.c - c);
        if (dr + dc === 1) {
            const start = this.dragStart;
            this.dragStart = null;
            this.selected = null;
            this.attemptSwap(start.r, start.c, r, c);
        }
    },

    async attemptSwap(r1, c1, r2, c2) {
        if (this.busy) return;
        const p1 = this.grid[r1][c1];
        const p2 = this.grid[r2][c2];
        if (!p1 || !p2 || p1.choco || p2.choco) return;

        this.busy = true;
        SoundFX.swap();

        // Swap
        this.grid[r1][c1] = p2;
        this.grid[r2][c2] = p1;
        this.renderBoard();
        await this.sleep(140);

        // Rainbow swap special case
        if (p1.color === 'rainbow' || p2.color === 'rainbow') {
            const targetColor = p1.color === 'rainbow' ? p2.color : p1.color;
            this.consumeMove();
            await this.triggerRainbow(r1, c1, r2, c2, targetColor === 'rainbow' ? this.randColor() : targetColor);
            await this.resolveCascades();
            this.afterTurn();
            return;
        }

        const matches = this.findMatches();
        if (matches.groups.length === 0) {
            // Invalid swap bounce-back
            SoundFX.invalid();
            document.getElementById('board').classList.add('shake');
            setTimeout(() => document.getElementById('board').classList.remove('shake'), 260);
            this.grid[r1][c1] = p1;
            this.grid[r2][c2] = p2;
            this.renderBoard();
            await this.sleep(160);
            this.busy = false;
            return;
        }

        this.consumeMove();
        this.combo = 0;
        await this.resolveCascades(matches, { r: r2, c: c2 });
        this.afterTurn();
    },

    consumeMove() {
        if (this.level.mode !== 'endless' && this.level.mode !== 'timeattack') {
            this.movesLeft = Math.max(0, this.movesLeft - 1);
        }
        this.updateHUD();
    },

    findMatches() {
        const horiz = [];
        const vert = [];

        for (let r = 0; r < this.SIZE; r++) {
            let start = 0;
            for (let c = 1; c <= this.SIZE; c++) {
                const prev = this.grid[r][start];
                const curr = c < this.SIZE ? this.grid[r][c] : null;
                const same = prev && !prev.choco && prev.color !== 'rainbow' && curr && !curr.choco && curr.color === prev.color;
                if (!same) {
                    if (c - start >= 3 && prev && !prev.choco && prev.color !== 'rainbow') {
                        const cells = [];
                        for (let k = start; k < c; k++) cells.push([r, k]);
                        horiz.push({ color: prev.color, dir: 'h', cells });
                    }
                    start = c;
                }
            }
        }

        for (let c = 0; c < this.SIZE; c++) {
            let start = 0;
            for (let r = 1; r <= this.SIZE; r++) {
                const prev = this.grid[start][c];
                const curr = r < this.SIZE ? this.grid[r][c] : null;
                const same = prev && !prev.choco && prev.color !== 'rainbow' && curr && !curr.choco && curr.color === prev.color;
                if (!same) {
                    if (r - start >= 3 && prev && !prev.choco && prev.color !== 'rainbow') {
                        const cells = [];
                        for (let k = start; k < r; k++) cells.push([k, c]);
                        vert.push({ color: prev.color, dir: 'v', cells });
                    }
                    start = r;
                }
            }
        }

        const groups = [...horiz, ...vert];
        return { groups, horiz, vert };
    },

    async resolveCascades(initialMatches = null, focusPos = null) {
        let matchData = initialMatches || this.findMatches();

        while (matchData.groups.length > 0) {
            this.combo++;
            if (this.combo > SaveManager.data.stats.bestCombo) {
                SaveManager.data.stats.bestCombo = this.combo;
            }
            SaveManager.data.stats.totalMatches += matchData.groups.length;
            SoundFX.match(this.combo);

            if (this.level.mode === 'timeattack' && this.combo >= 2) {
                this.timeLeft += 3;
                this.spawnPopup(3, 3, `+3s!`, '#2B9348');
            }

            const toClear = new Set();
            const specialsToCreate = [];

            // Detect L/T intersections for Mochi Bomb
            const cellCounts = {};
            for (const g of matchData.groups) {
                for (const [r, c] of g.cells) {
                    const key = `${r},${c}`;
                    toClear.add(key);
                    cellCounts[key] = (cellCounts[key] || 0) + 1;
                }
            }

            for (const [key, count] of Object.entries(cellCounts)) {
                if (count >= 2) {
                    const [r, c] = key.split(',').map(Number);
                    specialsToCreate.push({ r, c, color: this.grid[r][c].color, special: 'bomb' });
                }
            }

            for (const g of matchData.groups) {
                if (g.cells.length >= 5) {
                    const [r, c] = g.cells[Math.floor(g.cells.length / 2)];
                    specialsToCreate.push({ r, c, color: 'rainbow', special: 'rainbow' });
                    SaveManager.data.stats.rainbowsMade++;
                } else if (g.cells.length === 4) {
                    const pick = focusPos && g.cells.some(([rr, cc]) => rr === focusPos.r && cc === focusPos.c)
                        ? [focusPos.r, focusPos.c] : g.cells[1];
                    specialsToCreate.push({ r: pick[0], c: pick[1], color: g.color, special: g.dir === 'h' ? 'line-h' : 'line-v' });
                }
            }

            // Expand triggered special pieces inside toClear
            const expanded = this.expandSpecials(toClear);

            // Adjacent chocolate damage
            const chocoHit = new Set();
            for (const key of expanded) {
                const [r, c] = key.split(',').map(Number);
                for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                    const nr = r + dr, nc = c + dc;
                    if (nr >= 0 && nr < this.SIZE && nc >= 0 && nc < this.SIZE && this.grid[nr][nc]?.choco) {
                        chocoHit.add(`${nr},${nc}`);
                    }
                }
            }

            this.renderBoard(null, expanded);
            await this.sleep(210);

            let clearedCount = 0;
            let firstR = 3, firstC = 3;
            for (const key of expanded) {
                const [r, c] = key.split(',').map(Number);
                if (clearedCount === 0) { firstR = r; firstC = c; }
                const p = this.grid[r][c];
                if (p && !p.choco) {
                    this.spawnParticles(r, c, p.color);
                    if (p.ice) {
                        p.ice = false;
                        this.advanceObjective('ice');
                    } else {
                        this.advanceObjective('collect', p.color);
                        SaveManager.data.stats.totalMochi++;
                        this.grid[r][c] = null;
                        clearedCount++;
                    }
                }
                if (this.jelly[r][c] > 0) {
                    this.jelly[r][c]--;
                    this.advanceObjective('jelly');
                }
            }

            for (const key of chocoHit) {
                const [r, c] = key.split(',').map(Number);
                this.grid[r][c] = null;
                this.spawnParticles(r, c, 'chocolate');
                this.advanceObjective('choco');
            }

            // Spawn newly created specials
            for (const s of specialsToCreate) {
                this.grid[s.r][s.c] = { color: s.color, special: s.special, choco: false, ice: false };
            }

            const gained = clearedCount * 35 * this.combo;
            this.score += gained;
            if (this.score > SaveManager.data.stats.highestScore) SaveManager.data.stats.highestScore = this.score;
            if (this.level.mode === 'endless' && this.score > SaveManager.data.endlessHighScore) {
                SaveManager.data.endlessHighScore = this.score;
            }
            this.advanceObjective('score', null, this.score);
            this.spawnPopup(firstR, firstC, this.combo > 1 ? `+${gained} (${this.combo}x!)` : `+${gained}`);

            if (this.combo >= 3) UI.setMascotExpr('game', 'excited', `${this.combo}x Sweet Combo! Yay!!`);
            else if (this.combo === 2) UI.setMascotExpr('game', 'blushing', 'Nice cascade!');

            const spawnSet = this.applyGravityAndRefill();
            this.updateHUD();
            this.renderBoard(spawnSet, null);
            await this.sleep(240);

            matchData = this.findMatches();
        }
    },

    expandSpecials(initialSet) {
        const result = new Set(initialSet);
        const queue = [...initialSet];
        const visited = new Set();

        while (queue.length > 0) {
            const key = queue.pop();
            if (visited.has(key)) continue;
            visited.add(key);
            const [r, c] = key.split(',').map(Number);
            const p = this.grid[r][c];
            if (!p || !p.special) continue;

            SoundFX.special();
            if (p.special === 'line-h') {
                for (let cc = 0; cc < this.SIZE; cc++) {
                    const k = `${r},${cc}`;
                    if (!result.has(k)) { result.add(k); queue.push(k); }
                }
            } else if (p.special === 'line-v') {
                for (let rr = 0; rr < this.SIZE; rr++) {
                    const k = `${rr},${c}`;
                    if (!result.has(k)) { result.add(k); queue.push(k); }
                }
            } else if (p.special === 'bomb') {
                for (let dr = -1; dr <= 1; dr++) {
                    for (let dc = -1; dc <= 1; dc++) {
                        const nr = r + dr, nc = c + dc;
                        if (nr >= 0 && nr < this.SIZE && nc >= 0 && nc < this.SIZE) {
                            const k = `${nr},${nc}`;
                            if (!result.has(k)) { result.add(k); queue.push(k); }
                        }
                    }
                }
            }
        }
        return result;
    },

    async triggerRainbow(r1, c1, r2, c2, targetColor) {
        SoundFX.special();
        const set = new Set([`${r1},${c1}`, `${r2},${c2}`]);
        for (let r = 0; r < this.SIZE; r++) {
            for (let c = 0; c < this.SIZE; c++) {
                if (this.grid[r][c]?.color === targetColor) set.add(`${r},${c}`);
            }
        }
        this.renderBoard(null, set);
        await this.sleep(240);

        for (const k of set) {
            const [r, c] = k.split(',').map(Number);
            const p = this.grid[r][c];
            if (p && !p.choco) {
                this.spawnParticles(r, c, p.color);
                this.advanceObjective('collect', p.color);
                this.grid[r][c] = null;
            }
        }
        this.score += set.size * 50;
        this.advanceObjective('score', null, this.score);
        this.spawnPopup(r1, c1, `Rainbow! +${set.size * 50}`);
        const spawnSet = this.applyGravityAndRefill();
        this.renderBoard(spawnSet, null);
        this.updateHUD();
        await this.sleep(240);
    },

    applyGravityAndRefill() {
        const spawnSet = new Set();
        for (let c = 0; c < this.SIZE; c++) {
            let writeR = this.SIZE - 1;
            for (let r = this.SIZE - 1; r >= 0; r--) {
                if (this.grid[r][c] && this.grid[r][c].choco) {
                    writeR = r - 1;
                    continue;
                }
                if (this.grid[r][c]) {
                    while (writeR > r && this.grid[writeR][c] && this.grid[writeR][c].choco) writeR--;
                    if (writeR !== r) {
                        this.grid[writeR][c] = this.grid[r][c];
                        this.grid[r][c] = null;
                        spawnSet.add(`${writeR},${c}`);
                    }
                    writeR--;
                }
            }
            for (let r = writeR; r >= 0; r--) {
                if (!this.grid[r][c]) {
                    this.grid[r][c] = { color: this.randColor(), special: null, choco: false, ice: false };
                    spawnSet.add(`${r},${c}`);
                }
            }
        }
        return spawnSet;
    },

    findAnyValidMove() {
        for (let r = 0; r < this.SIZE; r++) {
            for (let c = 0; c < this.SIZE; c++) {
                const p = this.grid[r][c];
                if (!p || p.choco) continue;
                if (p.color === 'rainbow') return { r, c };
                for (const [dr, dc] of [[0, 1], [1, 0]]) {
                    const nr = r + dr, nc = c + dc;
                    if (nr < this.SIZE && nc < this.SIZE && this.grid[nr][nc] && !this.grid[nr][nc].choco) {
                        this.grid[r][c] = this.grid[nr][nc];
                        this.grid[nr][nc] = p;
                        const ok = this.findMatches().groups.length > 0;
                        this.grid[nr][nc] = this.grid[r][c];
                        this.grid[r][c] = p;
                        if (ok) return { r, c };
                    }
                }
            }
        }
        return null;
    },

    shuffleBoard(showMsg = true) {
        const movable = [];
        for (let r = 0; r < this.SIZE; r++) {
            for (let c = 0; c < this.SIZE; c++) {
                const p = this.grid[r][c];
                if (p && !p.choco && !p.ice) movable.push(p.color);
            }
        }
        for (let i = movable.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [movable[i], movable[j]] = [movable[j], movable[i]];
        }
        let idx = 0;
        for (let r = 0; r < this.SIZE; r++) {
            for (let c = 0; c < this.SIZE; c++) {
                const p = this.grid[r][c];
                if (p && !p.choco && !p.ice) p.color = movable[idx++];
            }
        }
        if (showMsg) UI.toast('Board shuffled! ✨');
        this.renderBoard();
    },

    activateBooster(id) {
        if (this.busy || this.paused) return;
        if ((SaveManager.data.boosters[id] || 0) <= 0) {
            UI.toast('Buy more in the Shop! 🛍');
            return;
        }
        if (id === 'shuffle') {
            SaveManager.data.boosters.shuffle--;
            SaveManager.save();
            SoundFX.special();
            this.shuffleBoard(true);
            UI.renderBoosters();
            return;
        }
        if (id === 'moves') {
            if (this.level.mode === 'timeattack') {
                this.timeLeft += 15;
                UI.toast('+15 seconds! ⏱');
            } else {
                this.movesLeft += 5;
                UI.toast('+5 moves added! ➕');
            }
            SaveManager.data.boosters.moves--;
            SaveManager.save();
            SoundFX.coin();
            this.updateHUD();
            UI.renderBoosters();
            return;
        }
        this.activeBooster = this.activeBooster === id ? null : id;
        UI.renderBoosters();
        if (this.activeBooster) UI.toast(`Tap a mochi to use ${id}!`);
    },

    async applyTargetedBooster(id, r, c) {
        this.busy = true;
        SaveManager.data.boosters[id]--;
        SaveManager.save();
        this.activeBooster = null;
        UI.renderBoosters();

        if (id === 'hammer') {
            SoundFX.special();
            const p = this.grid[r][c];
            if (p?.choco) this.advanceObjective('choco');
            else if (p) { this.advanceObjective('collect', p.color); this.spawnParticles(r, c, p.color); }
            this.grid[r][c] = null;
            if (this.jelly[r][c] > 0) { this.jelly[r][c]--; this.advanceObjective('jelly'); }
            this.score += 100;
            this.spawnPopup(r, c, 'BONK! +100');
        } else if (id === 'rainbow') {
            const target = this.grid[r][c]?.color || this.randColor();
            await this.triggerRainbow(r, c, r, c, target);
        } else if (id === 'bomb') {
            SoundFX.special();
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    const nr = r + dr, nc = c + dc;
                    if (nr >= 0 && nr < this.SIZE && nc >= 0 && nc < this.SIZE) {
                        const p = this.grid[nr][nc];
                        if (p?.choco) this.advanceObjective('choco');
                        else if (p) { this.spawnParticles(nr, nc, p.color); this.advanceObjective('collect', p.color); }
                        this.grid[nr][nc] = null;
                        if (this.jelly[nr][nc] > 0) { this.jelly[nr][nc]--; this.advanceObjective('jelly'); }
                    }
                }
            }
            this.score += 250;
            this.spawnPopup(r, c, 'BOOM! +250');
        }

        const spawnSet = this.applyGravityAndRefill();
        this.updateHUD();
        this.renderBoard(spawnSet, null);
        await this.sleep(240);
        await this.resolveCascades();
        this.afterTurn();
    },

    advanceObjective(type, color = null, absoluteVal = null) {
        for (const obj of this.level.objectives) {
            if (obj.type !== type) continue;
            if (type === 'score') {
                obj.current = Math.min(obj.target, absoluteVal || this.score);
            } else if (type === 'collect') {
                if (obj.color === color) obj.current = Math.min(obj.target, obj.current + 1);
            } else {
                obj.current = Math.min(obj.target, obj.current + 1);
            }
        }
    },

    allObjectivesDone() {
        return this.level.objectives.every(o => o.current >= o.target);
    },

    afterTurn() {
        this.busy = false;
        this.updateHUD();
        UI.checkAchievements();

        if (this.level.mode === 'endless') {
            if (!this.findAnyValidMove()) this.shuffleBoard(true);
            return;
        }

        if (this.allObjectivesDone()) {
            this.handleWin();
            return;
        }

        if (this.level.mode !== 'timeattack' && this.movesLeft <= 0) {
            this.handleLose();
            return;
        }

        if (!this.findAnyValidMove()) {
            this.shuffleBoard(true);
        }
    },

    handleWin() {
        this.stopTimer();
        SoundFX.victory();
        SaveManager.data.stats.gamesWon++;
        const stars = this.score >= this.level.targetScore * 1.45 ? 3 : (this.score >= this.level.targetScore * 1.05 ? 2 : 1);

        if (this.level.mode === 'campaign') {
            const prev = SaveManager.data.levelStars[this.level.levelNum] || 0;
            if (prev === 0) SaveManager.data.stats.levelsCompleted++;
            if (stars > prev) {
                SaveManager.data.stars += (stars - prev);
                SaveManager.data.levelStars[this.level.levelNum] = stars;
            }
            if (this.level.levelNum >= SaveManager.data.unlockedLevel && this.level.levelNum < 1000) {
                SaveManager.data.unlockedLevel = this.level.levelNum + 1;
            }
        } else if (this.level.mode === 'daily') {
            SaveManager.data.dailyChallengeDate = SaveManager.todayStr();
        }

        SaveManager.data.coins += this.level.rewardCoins;
        SaveManager.data.gems += this.level.rewardGems;
        SaveManager.save();
        UI.checkAchievements();
        UI.updateCurrencies();

        document.getElementById('vic-mascot').innerHTML = SVGArt.mascot(SaveManager.data.equippedMascot, 'excited');
        document.getElementById('vic-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
        document.getElementById('vic-summary').textContent = `Score: ${this.score.toLocaleString()}`;
        document.getElementById('vic-rewards').innerHTML =
            `<span class="pill">+${this.level.rewardCoins} <img src="assets/coins.svg" width="24" height="24"/></span>` +
            (this.level.rewardGems ? `<span class="pill">+${this.level.rewardGems} 💎</span>` : '');
        document.getElementById('vic-next-btn').style.display = this.level.mode === 'campaign' && this.level.levelNum < 1000 ? 'inline-flex' : 'none';
        document.getElementById('modal-victory').classList.add('active');
    },

    handleLose() {
        this.stopTimer();
        SoundFX.defeat();
        document.getElementById('def-mascot').innerHTML = SVGArt.mascot(SaveManager.data.equippedMascot, 'sad');
        document.getElementById('def-summary').textContent = `Score: ${this.score.toLocaleString()} / Target: ${this.level.targetScore.toLocaleString()}`;
        document.getElementById('modal-defeat').classList.add('active');
    },

    updateHUD() {
        document.getElementById('hud-mode-label').textContent = this.level.title;
        document.getElementById('hud-score').textContent = this.score.toLocaleString();
        document.getElementById('hud-target').textContent = this.level.mode === 'endless' ? '∞' : this.level.targetScore.toLocaleString();
        if (this.level.mode === 'timeattack') {
            document.getElementById('hud-limit-label').textContent = 'Time';
            document.getElementById('hud-limit').textContent = `${this.timeLeft}s`;
        } else if (this.level.mode === 'endless') {
            document.getElementById('hud-limit-label').textContent = 'Combo';
            document.getElementById('hud-limit').textContent = `${this.combo}x`;
        } else {
            document.getElementById('hud-limit-label').textContent = 'Moves';
            document.getElementById('hud-limit').textContent = this.movesLeft;
        }

        const pct = Math.min(100, (this.score / Math.max(1, this.level.targetScore)) * 100);
        document.getElementById('hud-progress').style.width = `${pct}%`;

        document.getElementById('hud-objectives').innerHTML = this.level.objectives.map(o => {
            const done = o.current >= o.target;
            return `<span class="obj-pill ${done ? 'done' : ''}">${done ? '✅' : '🎯'} ${o.label}: ${Math.min(o.current, o.target)}/${o.target}</span>`;
        }).join('');
    },

    spawnPopup(r, c, text, color = '#FF5D8F') {
        const layer = document.getElementById('fx-layer');
        const el = document.createElement('div');
        el.className = 'score-popup';
        el.textContent = text;
        el.style.color = color;
        el.style.left = `${((c + 0.5) / this.SIZE) * 100}%`;
        el.style.top = `${((r + 0.5) / this.SIZE) * 100}%`;
        layer.appendChild(el);
        setTimeout(() => el.remove(), 860);
    },

    spawnParticles(r, c, colorName) {
        const hexMap = { strawberry: '#FF8FAF', matcha: '#8AD190', blueberry: '#C6A8FF', peach: '#FFB58A', chocolate: '#996144', vanilla: '#FFE899', rainbow: '#FFD166' };
        const layer = document.getElementById('fx-layer');
        const cx = ((c + 0.5) / this.SIZE) * 100;
        const cy = ((r + 0.5) / this.SIZE) * 100;
        for (let i = 0; i < 6; i++) {
            const p = document.createElement('div');
            p.className = 'particle';
            p.style.background = hexMap[colorName] || '#FF8FAF';
            p.style.left = `${cx}%`;
            p.style.top = `${cy}%`;
            const angle = (Math.PI * 2 * i) / 6 + Math.random() * 0.4;
            const dist = 26 + Math.random() * 24;
            p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
            p.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
            layer.appendChild(p);
            setTimeout(() => p.remove(), 560);
        }
    },

    sleep(ms) { return new Promise(res => setTimeout(res, ms)); }
};