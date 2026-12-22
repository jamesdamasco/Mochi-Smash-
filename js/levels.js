const LevelGen = {
    getCampaignLevel(num) {
        const chapter = Math.floor((num - 1) / 50);
        const local = (num - 1) % 50;
        const moves = Math.max(14, 24 - Math.floor(chapter / 4) - (local % 5 === 4 ? 2 : 0));
        const targetScore = 900 + (num - 1) * 95 + chapter * 180;
        const colorCount = num < 6 ? 5 : 6;

        const objectives = [];
        const obstacles = { jelly: [], choco: [], ice: [] };

        if (num % 4 === 1) {
            objectives.push({ type: 'score', target: targetScore, current: 0, label: `${targetScore} pts` });
        } else if (num % 4 === 2) {
            const c = MOCHI_COLORS[num % colorCount];
            const qty = 10 + Math.min(26, Math.floor(num / 8));
            objectives.push({ type: 'collect', color: c, target: qty, current: 0, label: `${qty} ${c}` });
        } else if (num % 4 === 3) {
            const count = Math.min(14, 4 + Math.floor(num / 10));
            for (let i = 0; i < count; i++) {
                const r = 2 + ((num + i * 3) % 4);
                const c = 1 + ((num * 2 + i * 5) % 6);
                if (!obstacles.jelly.some(([rr, cc]) => rr === r && cc === c)) obstacles.jelly.push([r, c]);
            }
            objectives.push({ type: 'jelly', target: obstacles.jelly.length, current: 0, label: `${obstacles.jelly.length} Jelly` });
        } else {
            const count = Math.min(8, 2 + Math.floor(num / 16));
            for (let i = 0; i < count; i++) {
                const r = 2 + ((num + i * 2) % 4);
                const c = 2 + ((num + i * 3) % 4);
                if (!obstacles.choco.some(([rr, cc]) => rr === r && cc === c)) obstacles.choco.push([r, c]);
            }
            objectives.push({ type: 'choco', target: obstacles.choco.length, current: 0, label: `${obstacles.choco.length} Choco` });
        }

        if (num >= 8 && num % 5 === 0) {
            for (let i = 0; i < 4; i++) {
                const r = 3 + (i % 2);
                const c = 2 + i;
                if (!obstacles.choco.some(([rr, cc]) => rr === r && cc === c)) obstacles.ice.push([r, c]);
            }
            if (obstacles.ice.length) {
                objectives.push({ type: 'ice', target: obstacles.ice.length, current: 0, label: `${obstacles.ice.length} Ice` });
            }
        }

        return {
            mode: 'campaign',
            levelNum: num,
            title: `Lvl ${num} • ${CHAPTER_NAMES[chapter]}`,
            moves,
            timeLimit: 0,
            targetScore,
            colorCount,
            objectives,
            obstacles,
            rewardCoins: 60 + chapter * 15 + (local % 5 === 4 ? 40 : 0),
            rewardGems: num % 5 === 0 ? 5 : (local % 2 === 0 ? 1 : 0)
        };
    },

    getDailyLevel() {
        const today = SaveManager.todayStr();
        const seed = Number(today.replace(/-/g, '')) % 900 + 10;
        const lvl = this.getCampaignLevel(seed);
        lvl.mode = 'daily';
        lvl.title = `Daily • ${today}`;
        lvl.rewardCoins = 220;
        lvl.rewardGems = 12;
        return lvl;
    },

    getEndlessLevel() {
        return {
            mode: 'endless',
            levelNum: 0,
            title: 'Endless Mode',
            moves: 999,
            timeLimit: 0,
            targetScore: 2500,
            colorCount: 6,
            objectives: [{ type: 'score', target: 999999, current: 0, label: 'High Score!' }],
            obstacles: { jelly: [], choco: [], ice: [] },
            rewardCoins: 0,
            rewardGems: 0
        };
    },

    getTimeAttackLevel() {
        return {
            mode: 'timeattack',
            levelNum: 0,
            title: 'Time Attack',
            moves: 0,
            timeLimit: 90,
            targetScore: 3000,
            colorCount: 6,
            objectives: [{ type: 'score', target: 3000, current: 0, label: '3000 pts' }],
            obstacles: { jelly: [], choco: [], ice: [] },
            rewardCoins: 140,
            rewardGems: 5
        };
    },

    getChallengeLevel() {
        const lvl = this.getCampaignLevel(Math.max(12, SaveManager.data.unlockedLevel + 4));
        lvl.mode = 'challenge';
        lvl.title = 'Challenge Puzzle';
        lvl.moves = 14;
        lvl.rewardCoins = 260;
        lvl.rewardGems = 15;
        return lvl;
    }
};