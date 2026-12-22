'use strict';

/* =========================================================================
   1. CONSTANTS & DATA
   ========================================================================= */
const MOCHI_COLORS = ['strawberry', 'matcha', 'blueberry', 'peach', 'chocolate', 'vanilla'];
const CHAPTER_NAMES = [
    'Strawberry Garden', 'Cotton Candy Valley', 'Mochi Village', 'Lavender Dreams',
    'Peach Blossom Park', 'Chocolate Wonderland', 'Rainbow Dessert Town', 'Sakura Paradise',
    'Bubblegum Kingdom', 'Sweet Cloud Island', 'Matcha Forest', 'Crystal Candy Cave',
    'Vanilla Snowland', 'Jellybean Garden', 'Moonlight Bakery', 'Cherry Blossom Hill',
    'Caramel Kingdom', 'Starry Dessert Sky', 'Magical Mochi Palace', 'Sweet Heaven'
];

const BOOSTERS = [
    { id: 'hammer', name: 'Hammer', icon: '🔨', cost: 120, desc: 'Remove any 1 mochi or obstacle' },
    { id: 'rainbow', name: 'Rainbow', icon: '🌈', cost: 200, desc: 'Clear all mochi of one color' },
    { id: 'shuffle', name: 'Shuffle', icon: '🔀', cost: 90, desc: 'Randomize the entire board' },
    { id: 'moves', name: '+5 Moves', icon: '➕', cost: 150, desc: 'Add 5 extra moves' },
    { id: 'bomb', name: 'Bomb', icon: '💣', cost: 180, desc: 'Clear a 3x3 area' }
];

const MASCOTS = [
    { id: 'pink', name: 'Mochi Pink', rarity: 'common', color: '#FFB6D0', cheek: '#FF7EA5', cost: 0, coinType: 'coins', desc: 'Your cheerful strawberry mochi buddy!' },
    { id: 'matcha', name: 'Matcha Puff', rarity: 'common', color: '#B7E6BC', cheek: '#FF99B5', cost: 250, coinType: 'coins', desc: 'Calm green-tea mochi with cozy vibes.' },
    { id: 'lavender', name: 'Berry Dream', rarity: 'rare', color: '#D8C2FF', cheek: '#FF8FB8', cost: 450, coinType: 'coins', desc: 'Loves starry nights and sweet combos.' },
    { id: 'peach', name: 'Peachy Bun', rarity: 'rare', color: '#FFCCB0', cheek: '#FF7E7E', cost: 500, coinType: 'coins', desc: 'Sunny, bubbly, and full of sparkles.' },
    { id: 'cream', name: 'Vanilla Cloud', rarity: 'epic', color: '#FFF0C2', cheek: '#FF98B0', cost: 40, coinType: 'gems', desc: 'Soft as a cloud from the moonlight bakery.' },
    { id: 'rainbow', name: 'Starlight Mochi', rarity: 'legendary', color: 'url(#mascotRainbow)', cheek: '#FF6B9A', cost: 90, coinType: 'gems', desc: 'Legendary rainbow guardian of Sweet Heaven!' }
];

const THEMES = [
    { id: 'pink', name: 'Strawberry Dream', cost: 0, coinType: 'coins', className: '' },
    { id: 'lavender', name: 'Lavender Sky', cost: 300, coinType: 'coins', className: 'theme-lavender' },
    { id: 'matcha', name: 'Matcha Breeze', cost: 350, coinType: 'coins', className: 'theme-matcha' },
    { id: 'bakery', name: 'Cream Bakery', cost: 30, coinType: 'gems', className: 'theme-bakery' }
];

const ACHIEVEMENTS = [
    { id: 'first_match', name: 'First Match', icon: '✨', desc: 'Make your first match', reward: 50, check: s => s.stats.totalMatches >= 1 },
    { id: 'first_win', name: 'First Victory', icon: '🎉', desc: 'Win your first level', reward: 100, check: s => s.stats.levelsCompleted >= 1 },
    { id: 'combo_master', name: 'Combo Master', icon: '⚡', desc: 'Reach a 4x cascade combo', reward: 150, check: s => s.stats.bestCombo >= 4 },
    { id: 'puzzle_expert', name: 'Puzzle Expert', icon: '🧠', desc: 'Reach 100 total matches', reward: 200, check: s => s.stats.totalMatches >= 100 },
    { id: 'mochi_collector', name: 'Mochi Collector', icon: '🍡', desc: 'Collect 200 mochi pieces', reward: 150, check: s => s.stats.totalMochi >= 200 },
    { id: 'daily_player', name: 'Daily Player', icon: '📅', desc: 'Claim a daily reward', reward: 80, check: s => s.dailyStreak >= 1 },
    { id: 'star_champ', name: 'Star Champion', icon: '⭐', desc: 'Earn 15 total stars', reward: 250, check: s => s.stars >= 15 },
    { id: 'level_explorer', name: 'Level Explorer', icon: '🗺', desc: 'Complete 10 levels', reward: 300, check: s => s.stats.levelsCompleted >= 10 },
    { id: 'rainbow_master', name: 'Rainbow Master', icon: '🌈', desc: 'Create or use a Rainbow Mochi', reward: 200, check: s => s.stats.rainbowsMade >= 1 },
    { id: 'endless_survivor', name: 'Endless Survivor', icon: '♾', desc: 'Score 3,000+ in Endless Mode', reward: 250, check: s => s.endlessHighScore >= 3000 }
];

const DAILY_REWARDS = [
    { day: 1, coins: 100, gems: 0, booster: null, label: '100 <img src="assets/coins.svg" width="24" height="24"/>' },
    { day: 2, coins: 150, gems: 5, booster: null, label: '150 <img src="assets/coins.svg" width="24" height="24"/> + 5 💎' },
    { day: 3, coins: 0, gems: 0, booster: 'hammer', label: '1 Hammer 🔨' },
    { day: 4, coins: 250, gems: 10, booster: null, label: '250 <img src="assets/coins.svg" width="24" height="24"/> + 10 💎' },
    { day: 5, coins: 0, gems: 0, booster: 'bomb', label: '1 Bomb 💣' },
    { day: 6, coins: 400, gems: 15, booster: null, label: '400 <img src="assets/coins.svg" width="24" height="24"/> + 15 💎' },
    { day: 7, coins: 600, gems: 30, booster: 'rainbow', label: '600<img src="assets/coins.svg" width="24" height="24"/> 30💎 🌈' }
];

/* =========================================================================
   2. CUSTOM INLINE SVG ARTWORK
   ========================================================================= */
const SVGArt = {
    mochi(type, special = null) {
        const palettes = {
            strawberry: { fill: '#FFA6C1', shade: '#F07DA0', cheek: '#FF5D8F', top: '<path d="M24 14 Q32 4 40 14 Q36 18 32 16 Q28 18 24 14Z" fill="#7AD189"/>' },
            matcha: { fill: '#B6E6BA', shade: '#8AD190', cheek: '#FF98B5', top: '<circle cx="32" cy="11" r="4" fill="#5CA865"/>' },
            blueberry: { fill: '#CEB6FF', shade: '#A784EB', cheek: '#FF8FB8', top: '<path d="M26 11 L32 6 L38 11 L35 15 L29 15Z" fill="#7B5EC7"/>' },
            peach: { fill: '#FFCBB0', shade: '#F59F76', cheek: '#FF7D8C', top: '<ellipse cx="38" cy="11" rx="7" ry="4" transform="rotate(-25 38 11)" fill="#8AD190"/>' },
            chocolate: { fill: '#B08064', shade: '#85583F', cheek: '#E8929E', top: '<circle cx="26" cy="15" r="2.6" fill="#5E3A28"/><circle cx="37" cy="13" r="2.2" fill="#5E3A28"/>' },
            vanilla: { fill: '#FFF4CE', shade: '#EDD48E', cheek: '#FFA3BC', top: '<circle cx="32" cy="10" r="3.5" fill="#FF8FAF"/><circle cx="27" cy="12" r="2.5" fill="#FFD166"/>' },
            rainbow: { fill: 'url(#rbGrad)', shade: '#FF8FAF', cheek: '#FF5D8F', top: '<path d="M32 4l2.4 5 5.6.8-4 4 .9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-4 5.6-.8z" fill="#FFE066"/>' }
        };
        const p = palettes[type] || palettes.strawberry;
        const defs = type === 'rainbow'
            ? `<defs><linearGradient id="rbGrad" x1="0%" y1="0%" x2="100%" y2="100%">
             <stop offset="0%" stop-color="#FF8FAF"/>
             <stop offset="33%" stop-color="#FFF1A6"/>
             <stop offset="66%" stop-color="#A6F0C6"/>
             <stop offset="100%" stop-color="#C8B6FF"/>
           </linearGradient></defs>`
            : '';

        let specialSvg = '';
        if (special === 'line-h') {
            specialSvg = `<g opacity="0.92"><path d="M6 32h12m28 0h12" stroke="#FFF" stroke-width="5" stroke-linecap="round"/><path d="M10 26l-6 6 6 6M54 26l6 6-6 6" fill="none" stroke="#FFF" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></g>`;
        } else if (special === 'line-v') {
            specialSvg = `<g opacity="0.92"><path d="M32 6v12m0 28v12" stroke="#FFF" stroke-width="5" stroke-linecap="round"/><path d="M26 10l6-6 6 6M26 54l6 6 6-6" fill="none" stroke="#FFF" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></g>`;
        } else if (special === 'bomb') {
            specialSvg = `<circle cx="32" cy="34" r="26" fill="none" stroke="#FFE066" stroke-width="4" stroke-dasharray="6 4"/>`;
        }

        return `<svg viewBox="0 0 64 64" aria-hidden="true">
        ${defs}
        ${specialSvg}
        <path d="M10 38 C10 20 18 12 32 12 C46 12 54 20 54 38 C54 50 45 56 32 56 C19 56 10 50 10 38Z" fill="${p.fill}" stroke="#FFFFFF" stroke-width="2.5"/>
        <path d="M14 44 C18 52 46 52 50 44 C48 52 40 55 32 55 C24 55 16 52 14 44Z" fill="${p.shade}" opacity="0.55"/>
        <ellipse cx="22" cy="23" rx="6" ry="3.2" transform="rotate(-22 22 23)" fill="#FFFFFF" opacity="0.68"/>
        ${p.top}
        <circle cx="23" cy="36" r="3.4" fill="#4A2E3A"/>
        <circle cx="41" cy="36" r="3.4" fill="#4A2E3A"/>
        <circle cx="22" cy="34.8" r="1.2" fill="#FFFFFF"/>
        <circle cx="40" cy="34.8" r="1.2" fill="#FFFFFF"/>
        <ellipse cx="17" cy="41.5" rx="4.2" ry="2.5" fill="${p.cheek}" opacity="0.72"/>
        <ellipse cx="47" cy="41.5" rx="4.2" ry="2.5" fill="${p.cheek}" opacity="0.72"/>
        <path d="M27.5 40 Q32 45 36.5 40" fill="none" stroke="#4A2E3A" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`;
    },

    chocolateBlock() {
        return `<svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="6" y="6" width="52" height="52" rx="12" fill="#7D4C34" stroke="#57311E" stroke-width="3"/>
        <rect x="13" y="13" width="16" height="16" rx="4" fill="#996144"/>
        <rect x="35" y="13" width="16" height="16" rx="4" fill="#996144"/>
        <rect x="13" y="35" width="16" height="16" rx="4" fill="#996144"/>
        <rect x="35" y="35" width="16" height="16" rx="4" fill="#996144"/>
        <ellipse cx="20" cy="18" rx="5" ry="2" fill="#FFFFFF" opacity="0.35"/>
      </svg>`;
    },

    mascot(mascotId = 'pink', expr = 'happy') {
        const m = MASCOTS.find(x => x.id === mascotId) || MASCOTS[0];
        const defs = mascotId === 'rainbow'
            ? `<defs><linearGradient id="mascotRainbow" x1="0%" y1="0%" x2="100%" y2="100%">
             <stop offset="0%" stop-color="#FF9EB8"/><stop offset="50%" stop-color="#FFF0A8"/><stop offset="100%" stop-color="#B8E6FF"/>
           </linearGradient></defs>`
            : '';

        let eyes = `<circle cx="34" cy="48" r="4.5" fill="#4A2E3A"/><circle cx="66" cy="48" r="4.5" fill="#4A2E3A"/>
                  <circle cx="32.5" cy="46.2" r="1.6" fill="#FFF"/><circle cx="64.5" cy="46.2" r="1.6" fill="#FFF"/>`;
        let mouth = `<path d="M43 56 Q50 64 57 56" fill="none" stroke="#4A2E3A" stroke-width="3.5" stroke-linecap="round"/>`;
        let extra = '';

        if (expr === 'excited') {
            eyes = `<path d="M28 50 Q34 41 40 50" fill="none" stroke="#4A2E3A" stroke-width="4" stroke-linecap="round"/>
                <path d="M60 50 Q66 41 72 50" fill="none" stroke="#4A2E3A" stroke-width="4" stroke-linecap="round"/>`;
            mouth = `<path d="M42 54 Q50 68 58 54Z" fill="#FF6B9A" stroke="#4A2E3A" stroke-width="2.5"/>`;
            extra = `<text x="12" y="26" font-size="16">✨</text><text x="74" y="26" font-size="16">✨</text>`;
        } else if (expr === 'sleepy') {
            eyes = `<path d="M28 49 Q34 54 40 49" fill="none" stroke="#4A2E3A" stroke-width="3.5" stroke-linecap="round"/>
                <path d="M60 49 Q66 54 72 49" fill="none" stroke="#4A2E3A" stroke-width="3.5" stroke-linecap="round"/>`;
            mouth = `<circle cx="50" cy="59" r="3" fill="#4A2E3A"/>`;
            extra = `<text x="68" y="24" font-size="14" font-weight="800" fill="#A986E8">Zzz</text>`;
        } else if (expr === 'surprised') {
            eyes = `<circle cx="34" cy="48" r="6" fill="#4A2E3A"/><circle cx="66" cy="48" r="6" fill="#4A2E3A"/>
                <circle cx="32" cy="46" r="2" fill="#FFF"/><circle cx="64" cy="46" r="2" fill="#FFF"/>`;
            mouth = `<ellipse cx="50" cy="60" rx="5" ry="6.5" fill="#FF7D9E" stroke="#4A2E3A" stroke-width="2.5"/>`;
        } else if (expr === 'sad') {
            eyes = `<circle cx="34" cy="50" r="4.2" fill="#4A2E3A"/><circle cx="66" cy="50" r="4.2" fill="#4A2E3A"/>
                <path d="M28 41 L38 44M72 41 L62 44" stroke="#4A2E3A" stroke-width="2.5" stroke-linecap="round"/>`;
            mouth = `<path d="M42 63 Q50 56 58 63" fill="none" stroke="#4A2E3A" stroke-width="3.5" stroke-linecap="round"/>`;
        } else if (expr === 'blushing') {
            mouth = `<path d="M44 58 Q50 62 56 58" fill="none" stroke="#4A2E3A" stroke-width="3" stroke-linecap="round"/>`;
            extra = `<text x="72" y="28" font-size="14">💗</text>`;
        }

        return `<svg viewBox="0 0 100 92" aria-hidden="true">
        ${defs}
        ${extra}
        <path d="M12 56 C12 24 27 14 50 14 C73 14 88 24 88 56 C88 76 74 84 50 84 C26 84 12 76 12 56Z" fill="${m.color}" stroke="#FFFFFF" stroke-width="5"/>
        <ellipse cx="32" cy="29" rx="11" ry="5.5" transform="rotate(-20 32 29)" fill="#FFFFFF" opacity="0.65"/>
        <ellipse cx="24" cy="56" rx="8" ry="4.5" fill="${m.cheek}" opacity="0.72"/>
        <ellipse cx="76" cy="56" rx="8" ry="4.5" fill="${m.cheek}" opacity="0.72"/>
        ${eyes}
        ${mouth}
      </svg>`;
    }
};