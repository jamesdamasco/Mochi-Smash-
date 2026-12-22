window.addEventListener('DOMContentLoaded', () => {
    SaveManager.load();
    UI.applyThemeAndMotion();
    document.getElementById('loading-mascot').innerHTML = SVGArt.mascot(SaveManager.data.equippedMascot, 'excited');

    const bar = document.getElementById('loading-bar');
    let p = 0;
    const t = setInterval(() => {
        p += 25;
        bar.style.width = `${Math.min(100, p)}%`;
        if (p >= 100) {
            clearInterval(t);
            setTimeout(() => {
                UI.openScreen('menu');
                SoundFX.updateMusic();
            }, 220);
        }
    }, 120);
});