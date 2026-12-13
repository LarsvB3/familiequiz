'use strict';
/* Opslag, inhoud, spelstand en afbeeldingen. */
(function () {
  const FQ = (window.FQ = window.FQ || {});

  FQ.e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  FQ.uid = () => Math.random().toString(36).slice(2, 10);
  FQ.kopie = (o) => JSON.parse(JSON.stringify(o));
  FQ.wacht = (ms) => new Promise((r) => setTimeout(r, ms));
  FQ.schud = (lijst) => {
    const a = [...(lijst || [])];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  FQ.ls = {
    get(k, d) {
      try {
        const v = localStorage.getItem(k);
        return v ? JSON.parse(v) : d;
      } catch (e) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
        return true;
      } catch (e) {
        FQ.melding?.('Opslaan lukte niet: ' + e.message);
        return false;
      }
    },
    weg(k) {
      try { localStorage.removeItem(k); } catch (e) { /* niets */ }
    },
  };

  FQ.SPELLEN = {
    kerst: { naam: 'Kerstdiner', sub: 'December · 2 teams van 3', thema: 'kerst' },
    familie: { naam: 'Familieweekend', sub: 'Januari · 4 teams van 5 à 6', thema: 'winter' },
  };

  FQ.TYPES = {
    dertig: { naam: '30 Seconds', inst: { seconden: 30, woordenPerKaart: 5, beurtenPerLid: 1, puntPerWoord: 1 } },
    wieishet: { naam: 'Wie is het?', inst: { seconden: 180, beurtenPerTeam: 1, puntPerNaam: 1 } },
    foto: { naam: 'Ingezoomd', inst: { zoomSeconden: 25, startZoom: 10, maxPunten: 5, minPunten: 1, wieSpeelt: 'alle' } },
    vrij: { naam: 'Vrij onderdeel', inst: {} },
    finale: { naam: 'Snelheidsfinale', inst: { seconden: 120, spelersPerTeam: 1, punten: '25, 15, 8, 0', klokStopt: false, naFout: 'volgende' } },
  };
  FQ.KLEUREN = ['#d7263d', '#2a9d8f', '#f4a261', '#7b5cd6', '#3a86ff', '#e76fa8'];

  FQ.nieuweRonde = (type) => ({
    type,
    titel: FQ.TYPES[type].naam,
    inst: { ...FQ.TYPES[type].inst },
    pools: { reserve: [] },
    categorieen: [],
    vragen: [],
    uitleg: '',
  });

  FQ.leegInhoud = (spel) => {
    const n = spel === 'kerst' ? 2 : 4;
    return {
      titel: spel === 'kerst' ? 'Het Kerstbord' : 'Het Winterbord',
      teams: Array.from({ length: n }, (_, i) => ({ id: 't' + (i + 1), naam: 'Team ' + (i + 1), kleur: FQ.KLEUREN[i], leden: [] })),
      bord: { afbeelding: null, vakjes: null, toonVakjes: true, ratio: 16 / 9 },
      rondes: ['dertig', 'wieishet', 'foto', 'vrij', 'finale'].map(FQ.nieuweRonde),
      buzzerUrl: '',
    };
  };

  FQ.normaliseer = (inh, spel) => {
    const d = FQ.leegInhoud(spel);
    if (!inh || typeof inh !== 'object') inh = d;
    inh.titel = inh.titel || d.titel;
    if (!Array.isArray(inh.teams) || !inh.teams.length) inh.teams = d.teams;
    inh.teams.forEach((t, i) => {
      t.id = t.id || 't' + FQ.uid();
      t.naam = t.naam || 'Team ' + (i + 1);
      t.kleur = t.kleur || FQ.KLEUREN[i % FQ.KLEUREN.length];
      if (!Array.isArray(t.leden)) t.leden = [];
    });
    inh.bord = Object.assign({}, d.bord, inh.bord);
    if (!Array.isArray(inh.rondes)) inh.rondes = d.rondes;
    while (inh.rondes.length < 5) inh.rondes.push(d.rondes[inh.rondes.length]);
    inh.rondes = inh.rondes.slice(0, 5);
    inh.rondes.forEach((r) => {
      if (!FQ.TYPES[r.type]) r.type = 'vrij';
      r.inst = Object.assign({}, FQ.TYPES[r.type].inst, r.inst);
      r.pools = r.pools && typeof r.pools === 'object' ? r.pools : {};
      if (!Array.isArray(r.pools.reserve)) r.pools.reserve = [];
      if (!Array.isArray(r.categorieen)) r.categorieen = [];
      r.categorieen.forEach((c) => { if (!Array.isArray(c.fotos)) c.fotos = []; });
      if (!Array.isArray(r.vragen)) r.vragen = [];
      if (typeof r.uitleg !== 'string') r.uitleg = '';
      r.titel = r.titel || FQ.TYPES[r.type].naam;
    });
    if (typeof inh.buzzerUrl !== 'string') inh.buzzerUrl = '';
    return inh;
  };

  const code = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)]).join('');
  FQ.leegStaat = () => ({ log: [], getoond: {}, rondes: Array.from({ length: 5 }, () => ({ status: 'open', data: null })), code: code(), telefoons: {} });

  function normaliseerStaat(st) {
    const d = FQ.leegStaat();
    if (!st || typeof st !== 'object') return d;
    if (!Array.isArray(st.log)) st.log = [];
    st.getoond = st.getoond || {};
    if (!Array.isArray(st.rondes) || st.rondes.length !== 5) st.rondes = d.rondes;
    st.code = st.code || d.code;
    st.telefoons = st.telefoons || {};
    return st;
  }

  FQ.voorbeeld = (spel) => (window.FQ_VOORBEELD && window.FQ_VOORBEELD[spel] ? FQ.kopie(window.FQ_VOORBEELD[spel]) : FQ.leegInhoud(spel));

  FQ.laad = (spel) => {
    FQ.spel = spel;
    FQ.inh = FQ.normaliseer(FQ.ls.get('fq.inhoud.' + spel) || FQ.voorbeeld(spel), spel);
    FQ.st = normaliseerStaat(FQ.ls.get('fq.staat.' + spel));
    document.documentElement.dataset.thema = FQ.SPELLEN[spel].thema;
    document.title = FQ.inh.titel;
  };
  FQ.bewaar = () => {
    if (!FQ.spel) return;
    FQ.ls.set('fq.inhoud.' + FQ.spel, FQ.inh);
    FQ.ls.set('fq.staat.' + FQ.spel, FQ.st);
  };
  FQ.staatVan = (spel) => normaliseerStaat(FQ.ls.get('fq.staat.' + spel));

  FQ.team = (id) => FQ.inh.teams.find((t) => t.id === id) || { id, naam: '?', kleur: '#888', leden: [] };
  FQ.scores = (ronde) => {
    const s = {};
    FQ.inh.teams.forEach((t) => (s[t.id] = 0));
    FQ.st.log.forEach((l) => {
      if (l.team in s && (ronde === undefined || l.ronde === ronde)) s[l.team] += l.punten;
    });
    return s;
  };
  FQ.geefPunten = (ronde, team, punten, reden) => {
    punten = Math.round(Number(punten) || 0);
    if (!punten) return;
    FQ.st.log.push({ ronde, team, punten, reden: reden || '', t: Date.now() });
    FQ.bewaar();
  };
  FQ.wisRondePunten = (ronde) => {
    FQ.st.log = FQ.st.log.filter((l) => l.ronde !== ronde);
    FQ.bewaar();
  };

  /* ---------- Afbeeldingen in IndexedDB ---------- */
  FQ.img = {
    db: null,
    cache: {},
    open() {
      if (this.db) return Promise.resolve(this.db);
      return new Promise((res, rej) => {
        const r = indexedDB.open('familiequiz', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('img');
        r.onsuccess = () => res((this.db = r.result));
        r.onerror = () => rej(r.error);
      });
    },
    async zet(id, data) {
      const db = await this.open();
      await new Promise((res, rej) => {
        const tx = db.transaction('img', 'readwrite');
        tx.objectStore('img').put(data, id);
        tx.oncomplete = res;
        tx.onerror = () => rej(tx.error);
      });
      this.cache[id] = data;
    },
    async haal(id) {
      if (id in this.cache) return this.cache[id];
      const db = await this.open();
      const v = await new Promise((res, rej) => {
        const r = db.transaction('img').objectStore('img').get(id);
        r.onsuccess = () => res(r.result || null);
        r.onerror = () => rej(r.error);
      });
      this.cache[id] = v;
      return v;
    },
    async weg(id) {
      const db = await this.open();
      db.transaction('img', 'readwrite').objectStore('img').delete(id);
      delete this.cache[id];
    },
    /* Een verwijzing is 'idb:<id>' of direct een data:-adres. */
    async url(ref) {
      if (!ref) return null;
      if (ref.startsWith('data:')) return ref;
      if (ref.startsWith('idb:')) {
        try { return await this.haal(ref.slice(4)); } catch (e) { return null; }
      }
      return null;
    },
    async nieuw(bestand, max = 2000) {
      const data = await this.verklein(bestand, max);
      const id = FQ.uid();
      await this.zet(id, data);
      return 'idb:' + id;
    },
    verklein(bestand, max) {
      return new Promise((res, rej) => {
        const u = URL.createObjectURL(bestand);
        const im = new Image();
        im.onload = () => {
          const f = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
          const c = document.createElement('canvas');
          c.width = Math.round(im.naturalWidth * f);
          c.height = Math.round(im.naturalHeight * f);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          URL.revokeObjectURL(u);
          res(c.toDataURL('image/jpeg', 0.86));
        };
        im.onerror = () => rej(new Error('Kon de afbeelding niet lezen'));
        im.src = u;
      });
    },
  };

  /* Vult alle <img data-ref> binnen een element. */
  FQ.vulAfbeeldingen = (root) => {
    (root || document).querySelectorAll('img[data-ref]').forEach(async (im) => {
      const u = await FQ.img.url(im.dataset.ref);
      if (u && im.isConnected) im.src = u;
    });
  };

  /* ---------- Export en import ---------- */
  function refs(inh) {
    const r = [];
    if (inh.bord.afbeelding) r.push(inh.bord.afbeelding);
    inh.rondes.forEach((rd) => rd.categorieen.forEach((c) => c.fotos.forEach((f) => f.img && r.push(f.img))));
    return r.filter((x) => x.startsWith('idb:'));
  }
  FQ.exporteer = async () => {
    const afb = {};
    for (const r of refs(FQ.inh)) afb[r.slice(4)] = await FQ.img.haal(r.slice(4));
    return { app: 'familiequiz', versie: 1, spel: FQ.spel, gemaakt: new Date().toString(), inhoud: FQ.inh, afbeeldingen: afb };
  };
  FQ.importeer = async (obj) => {
    if (!obj || obj.app !== 'familiequiz' || !obj.inhoud) throw new Error('Dit is geen back-up van dit spel.');
    for (const [id, data] of Object.entries(obj.afbeeldingen || {})) if (data) await FQ.img.zet(id, data);
    FQ.inh = FQ.normaliseer(obj.inhoud, FQ.spel);
    FQ.bewaar();
  };
})();
