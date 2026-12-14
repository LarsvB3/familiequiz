'use strict';
/* Geluidjes, gemaakt met Web Audio (geen bestanden nodig). */
(function () {
  const FQ = (window.FQ = window.FQ || {});
  FQ.geluid = {
    ctx: null,
    aan: FQ.ls ? FQ.ls.get('fq.geluid', true) : true,
    init() {
      try {
        if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (this.ctx.state === 'suspended') this.ctx.resume();
      } catch (e) { /* geen geluid */ }
    },
    toon(freq, duur, type = 'sine', vol = 0.2, na = 0, naar = null) {
      if (!this.aan || !this.ctx) return;
      const c = this.ctx, t = c.currentTime + na;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (naar) o.frequency.exponentialRampToValueAtTime(naar, t + duur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + duur + 0.05);
    },
    tik() { this.toon(1000, 0.06, 'square', 0.06); },
    stap() { this.toon(700, 0.07, 'triangle', 0.12); },
    goed() { this.toon(660, 0.12, 'triangle', 0.25); this.toon(990, 0.25, 'triangle', 0.25, 0.1); },
    fout() { this.toon(220, 0.35, 'sawtooth', 0.15, 0, 140); },
    gong() { [392, 494, 587].forEach((f) => this.toon(f, 1.2, 'sine', 0.18)); },
    buzz() { this.toon(523, 0.12, 'square', 0.15); this.toon(784, 0.3, 'square', 0.15, 0.1); },
    /* Sirene die een paar seconden loeit; geeft een functie terug om hem te stoppen. */
    sirene(seconden = 4) {
      this.init();
      let n = 0;
      const een = () => {
        this.toon(620, 0.45, 'sawtooth', 0.12, 0, 1250);
        this.toon(1250, 0.45, 'square', 0.06, 0.45, 620);
      };
      een();
      const iv = setInterval(() => { if (++n >= seconden * 1.1) return clearInterval(iv); een(); }, 900);
      return () => clearInterval(iv);
    },
    fanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.toon(f, i === 5 ? 0.8 : 0.18, 'triangle', 0.22, i * 0.15)); },
  };
})();
