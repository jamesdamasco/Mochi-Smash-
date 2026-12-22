const SoundFX = {
    ctx: null,
    musicTimer: null,
    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => { });
        }
    },
    tone(freq, dur = 0.12, type = 'sine', vol = 0.12, slideTo = null) {
        if (!SaveManager.data.settings.sfx) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + dur);
    },
    click() { this.tone(660, 0.06, 'triangle', 0.08, 880); },
    swap() { this.tone(420, 0.09, 'sine', 0.08, 560); },
    invalid() { this.tone(240, 0.16, 'triangle', 0.1, 160); },
    match(combo = 1) {
        const base = 520 + Math.min(combo, 8) * 75;
        this.tone(base, 0.12, 'sine', 0.11, base * 1.25);
        setTimeout(() => this.tone(base * 1.5, 0.11, 'triangle', 0.07), 50);
    },
    special() {
        [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.18, 'triangle', 0.1), i * 45));
    },
    coin() { this.tone(980, 0.09, 'sine', 0.09, 1320); },
    victory() {
        [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => this.tone(f, 0.25, 'triangle', 0.11), i * 85));
    },
    defeat() {
        [392, 349, 311, 261].forEach((f, i) => setTimeout(() => this.tone(f, 0.24, 'sine', 0.09), i * 110));
    },
    updateMusic() {
        if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
        if (SaveManager.data.settings.music) {
            const notes = [523, 587, 659, 784, 659, 587];
            let idx = 0;
            this.musicTimer = setInterval(() => {
                if (!SaveManager.data.settings.music) return;
                this.init();
                if (!this.ctx) return;
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(notes[idx++ % notes.length], now);
                gain.gain.setValueAtTime(0.025, now);
                gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.5);
                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start(now);
                osc.stop(now + 0.52);
            }, 720);
        }
    }
};