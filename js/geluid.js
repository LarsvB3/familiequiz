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

    /* Ruis (voor klikjes, plofjes en het rinkelen van glazen). */
    ruis(duur, vol = 0.2, na = 0, filterFreq = 2000, type = 'bandpass') {
      if (!this.aan || !this.ctx) return;
      const c = this.ctx, t = c.currentTime + na, n = Math.max(1, Math.floor(c.sampleRate * duur));
      const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      src.buffer = buf;
      f.type = type;
      f.frequency.value = filterFreq;
      g.gain.value = vol;
      src.connect(f).connect(g).connect(c.destination);
      src.start(t);
    },
    /* Pion zet een stap: houten 'tok', vooruit steeds iets hoger, achteruit lager. */
    stap(n = 0, terug = false) {
      const f = terug ? Math.max(180, 520 - n * 25) : Math.min(1400, 480 + n * 32);
      this.toon(f, 0.09, 'sine', 0.3, 0, f * 0.6);
      this.ruis(0.025, 0.12, 0, f * 2.5);
    },
    /* Pion komt aan: plof + belletje. */
    land() {
      this.toon(140, 0.25, 'sine', 0.35, 0, 60);
      this.ruis(0.08, 0.15, 0, 400, 'lowpass');
      this.toon(1320, 0.35, 'triangle', 0.1, 0.08);
    },
    /* Tikkende klok; intens loopt van 0 (net begonnen) tot 1 (bijna op). */
    klok(intens, oneven) {
      const i = Math.max(0, Math.min(1, intens));
      const f = (oneven ? 700 : 900) + i * 700;
      this.toon(f, 0.035 + i * 0.03, 'square', 0.025 + i * 0.1);
      if (i > 0.85) this.toon(55 + i * 30, 0.18, 'sine', 0.35 * i); // hartslag in de laatste seconden
    },
    /* Glazen tegen elkaar: proost! */
    proost() {
      [2637, 3136, 3520].forEach((f, k) => { this.toon(f, 0.6, 'sine', 0.08, k * 0.07); this.toon(f * 1.5, 0.3, 'sine', 0.03, k * 0.07); });
      this.ruis(0.05, 0.1, 0, 6000, 'highpass');
    },
    /* Tromgeroffel dat aanzwelt. */
    roffel(sec = 1.2) {
      this.init();
      const n = Math.round(sec * 22);
      for (let k = 0; k < n; k++) this.ruis(0.05, 0.06 + (0.22 * k) / n, k / 22, 900 + k * 10);
    },
    tada() {
      this.ruis(0.25, 0.3, 0, 300, 'lowpass');
      [523, 659, 784].forEach((f) => this.toon(f, 0.9, 'triangle', 0.15, 0.02));
      this.toon(1046, 0.9, 'triangle', 0.12, 0.12);
    },
    /* Slagboom: dicht = zware klap, open = opgaand belletje. */
    slagboom(open) {
      this.init();
      if (open) { [523, 659, 784, 1046, 1318].forEach((f, k) => this.toon(f, 0.3, 'triangle', 0.15, k * 0.09)); this.ruis(0.5, 0.15, 0, 3000, 'highpass'); }
      else { this.toon(400, 0.4, 'sawtooth', 0.12, 0, 90); this.toon(70, 0.5, 'sine', 0.5, 0.38); this.ruis(0.15, 0.4, 0.38, 250, 'lowpass'); this.toon(988, 0.15, 'square', 0.06, 0.6); this.toon(988, 0.15, 'square', 0.06, 0.9); }
    },
    /* Achteruit: glijdend 'woeoeoe'. */
    terug() { this.toon(600, 0.7, 'sawtooth', 0.12, 0, 120); this.toon(900, 0.7, 'triangle', 0.06, 0.05, 180); },

    /* ---------- Eigen muziek bij winst en verlies ---------- */
    // Per soort een lijst nummers: { winst: [{id, naam, start, duur}], verlies: [...], intro: [...] }, per spel
    // in de inhoud (FQ.inh.muziek); de bestanden zelf staan in IndexedDB onder 'muziek:<id>'. De nummers komen om de beurt aan bod.
    muziekInst() {
      const m = (FQ.inh && FQ.inh.muziek && typeof FQ.inh.muziek === 'object' ? FQ.kopie(FQ.inh.muziek) : {});
      ['winst', 'verlies', 'intro'].forEach((soort) => {
        if (m[soort] && !Array.isArray(m[soort])) m[soort] = [{ id: soort, ...m[soort] }]; // oude opzet: één bestand
        if (!Array.isArray(m[soort])) m[soort] = [];
      });
      return m;
    },
    bewaarMuziek(m) { FQ.inh.muziek = m; FQ.bewaar(); },
    /* Wordt dit bestand nog gebruikt door een ander spel (of door de oude, gedeelde instelling)? */
    muziekInGebruik(id) {
      const ids = (m) => (!m || typeof m !== 'object' ? [] : Object.entries(m).flatMap(([soort, l]) => (Array.isArray(l) ? l.map((n) => n && n.id) : l ? [soort] : [])));
      const legacy = FQ.ls.get('fq.muziek', null), lijsten = [FQ.inh && FQ.inh.muziek, legacy];
      Object.keys(FQ.SPELLEN).forEach((sp) => { if (sp !== FQ.spel) { const i = FQ.ls.get('fq.inhoud.' + sp, null); lijsten.push(i && i.muziek); } });
      return lijsten.some((m) => ids(m).includes(id));
    },
    async ruimMuziekOp(id) {
      this.vergeetMuziek(id);
      if (!this.muziekInGebruik(id)) await FQ.img.weg('muziek:' + id);
    },
    _urls: {},
    _speler: null,
    async muziekUrl(id) {
      if (this._urls[id]) return this._urls[id];
      try {
        const blob = await FQ.img.haal('muziek:' + id);
        if (blob instanceof Blob) return (this._urls[id] = URL.createObjectURL(blob));
      } catch (e) { /* geen muziek */ }
      return null;
    },
    vergeetMuziek(id) { if (this._urls[id]) URL.revokeObjectURL(this._urls[id]); delete this._urls[id]; },
    stopMuziek(fade = 0.6) {
      const a = this._speler;
      if (!a) return;
      this._speler = null;
      clearTimeout(a._stop);
      const v0 = a.volume, t0 = performance.now();
      const stap = () => {
        const f = Math.min(1, (performance.now() - t0) / (fade * 1000));
        a.volume = Math.max(0, v0 * (1 - f));
        if (f < 1) requestAnimationFrame(stap);
        else a.pause();
      };
      stap();
    },
    /* Speelt één nummer af (op id). */
    async speelNummer(nr) {
      if (!this.aan || !nr) return false;
      const url = await this.muziekUrl(nr.id);
      if (!url) return false;
      this.stopMuziek(0.2);
      const a = new Audio(url);
      a.volume = 1;
      a.currentTime = Math.max(0, Number(nr.start) || 0);
      this._speler = a;
      try { await a.play(); } catch (e) { this._speler = null; return false; }
      a._stop = setTimeout(() => { if (this._speler === a) this.stopMuziek(1.5); }, Math.max(2, Number(nr.duur) || 15) * 1000);
      return true;
    },
    /* Achtergrondmuziek (bij de uitleg): het volgende nummer, vanaf het beginpunt, net zo lang tot stopMuziek. */
    async speelAchtergrond(soort) {
      this.init();
      const lijst = this.muziekInst()[soort];
      if (!this.aan || !lijst.length) return false;
      const sleutel = 'fq.muziek.volgende.' + FQ.spel + '.' + soort, i = (FQ.ls.get(sleutel, 0) || 0) % lijst.length, nr = lijst[i];
      const url = await this.muziekUrl(nr.id);
      if (!url) return false;
      this.stopMuziek(0.2);
      const a = new Audio(url), start = Math.max(0, Number(nr.start) || 0);
      a.volume = 0.8;
      a.currentTime = start;
      a.addEventListener('ended', () => { if (this._speler === a) { a.currentTime = start; a.play().catch(() => {}); } });
      this._speler = a;
      try { await a.play(); } catch (e) { this._speler = null; return false; }
      FQ.ls.set(sleutel, i + 1);
      return true;
    },
    /* Volgende nummer van deze soort, om de beurt. */
    async speelMuziek(soort) {
      const lijst = this.muziekInst()[soort];
      if (!this.aan || !lijst.length) return false;
      const sleutel = 'fq.muziek.volgende.' + FQ.spel + '.' + soort, start = (FQ.ls.get(sleutel, 0) || 0) % lijst.length;
      for (let k = 0; k < lijst.length; k++) {
        const i = (start + k) % lijst.length;
        if (await this.speelNummer(lijst[i])) { FQ.ls.set(sleutel, i + 1); return Math.max(2, Number(lijst[i].duur) || 15); }
      }
      return false;
    },
    /* Overwinning: eigen muziek, of anders een feestelijk deuntje. Geeft (via een promise) terug hoeveel seconden het duurt. */
    winst() {
      this.init();
      return this.speelMuziek('winst').then((ok) => {
        if (ok) return ok;
        const m = [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1046, 0.36, 0.3], [784, 0.7, 0.12], [1046, 0.82, 0.7]];
        m.forEach(([f, na, d]) => { this.toon(f, d, 'square', 0.12, na); this.toon(f / 2, d, 'triangle', 0.15, na); });
        [0, 0.36, 0.82].forEach((na) => this.ruis(0.12, 0.25, na, 300, 'lowpass'));
        return 2;
      });
    },
    /* Verlies: eigen muziek, of anders een treurige trombone. */
    verlies() {
      this.init();
      return this.speelMuziek('verlies').then((ok) => {
        if (ok) return ok;
        [[392, 0], [370, 0.45], [349, 0.9]].forEach(([f, na]) => this.toon(f, 0.4, 'sawtooth', 0.12, na, f * 0.97));
        this.toon(330, 1.3, 'sawtooth', 0.12, 1.35, 300);
        return 3;
      });
    },
  };
})();
