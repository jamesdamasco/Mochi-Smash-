const SaveManager = {
    KEY: 'mochi_match_save_v1',
    defaults() {
        return {
            playerName: 'Mochi Lover',
            coins: 300,
            gems: 20,
            stars: 0,
            unlockedLevel: 1,
            levelStars: {},
            boosters: { hammer: 2, rainbow: 1, shuffle: 2, moves: 1, bomb: 1 },
            ownedMascots: ['pink'],
            equippedMascot: 'pink',
            ownedThemes: ['pink'],
            activeTheme: 'pink',
            achievements: [],
            dailyStreak: 0,
            lastRewardDate: '',
            dailyChallengeDate: '',
            endlessHighScore: 0,
            stats: {
                levelsCompleted: 0,
                totalMatches: 0,
                totalMochi: 0,
                highestScore: 0,
                gamesPlayed: 0,
                gamesWon: 0,
                bestCombo: 0,
                rainbowsMade: 0
            },
            settings: { sfx: true, music: false, reducedMotion: false }
        };
    },
    data: null,
    load() {
        try {
            const raw = localStorage.getItem(this.KEY);
            const def = this.defaults();
            if (!raw) { this.data = def; return; }
            const parsed = JSON.parse(raw);
            this.data = Object.assign({}, def, parsed, {
                boosters: Object.assign({}, def.boosters, parsed.boosters),
                stats: Object.assign({}, def.stats, parsed.stats),
                settings: Object.assign({}, def.settings, parsed.settings)
            });
        } catch (e) {
            this.data = this.defaults();
        }
    },
    save() {
        try {
            localStorage.setItem(this.KEY, JSON.stringify(this.data));
        } catch (e) { }
    },
    reset() {
        this.data = this.defaults();
        this.save();
    },
    todayStr() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
};