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
    categorie: { naam: 'Categorieën bieden', inst: { aantal: 6, seconden: 90, puntenGehaald: 10, puntenMis: 5 } },
    imposter: { naam: 'Imposter', inst: { groep: 6, herhalen: 1, overblijvers: 3, winst: 15, straf: 2, eersteStemNa: 2 } },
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
      rondes: ['dertig', 'wieishet', 'categorie', 'imposter', 'finale'].map(FQ.nieuweRonde),
      buzzerUrl: '',
      versie: 5,
    };
  };

  FQ.normaliseer = (inh, spel) => {
    const d = FQ.leegInhoud(spel);
    if (!inh || typeof inh !== 'object') inh = d;
    if (!inh.avatars || typeof inh.avatars !== 'object') inh.avatars = {};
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
    if (!inh.muziek || typeof inh.muziek !== 'object') inh.muziek = {};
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

  /* Versie 2: ronde 3 wordt Categorieën bieden, ronde 4 Imposter, en de finale krijgt nieuwe vragen.
     Ronde 1 en 2, de teams en het bord blijven precies zoals ze waren. */
  const OUDE_FINALEVRAAG = 'Hoeveel rendieren trekken de slee van de kerstman, Rudolph niet meegeteld?';
  /* Herkenning van oude voorbeeldinhoud (versie 2), zodat alleen die wordt vervangen. */
  const OUD2 = {
    categorie: ['Provincies van Nederland', 'Rendieren van de kerstman', 'Planeten van ons zonnestelsel', 'De elf steden van de Elfstedentocht', 'Landen die aan Duitsland grenzen', 'Bewoonde Nederlandse Waddeneilanden', 'Schaakstukken', 'Sterrenbeelden van de dierenriem', 'Dieren van de Chinese dierenriem', 'Landen van de Europese Unie', 'De Harry Potter-boeken', 'Landen in Zuid-Amerika', 'Koningen en koninginnen van Nederland sinds 1813', 'Kleuren van de Olympische ringen', 'Officiële talen van België'],
    imposter: ['Wat is je favoriete kerstgerecht?', 'Hoeveel uur slaap je gemiddeld per nacht?', 'Welk land wil je ooit nog bezoeken?', 'Welk dier zou je als huisdier willen hebben?', 'Op welke leeftijd is iemand volwassen, vind jij?', 'Wat neem je mee naar een onbewoond eiland?'],
    finale: ['Hoeveel poten heeft een insect?', 'Wat is de hoofdstad van Canada?', 'Welke kleur krijg je als je rood en wit mengt?', 'Wat is de hoofdstad van Duitsland?', 'Wat is de hoofdstad van Zwitserland?', 'Hoeveel maanden heeft een jaar?'],
  };
  /* Finalevragen van versie 3 (te moeilijk); worden in versie 4 vervangen. */
  const OUD3_FINALE = ['Hoeveel geschenken krijg je in totaal in het liedje', 'Wat is de hoofdstad van Myanmar?', 'Welk element heeft het scheikundige symbool K?', 'Welk element heeft het scheikundige symbool W?', 'Wat is de hoofdstad van Marokko?', 'Wie schreef 1984?'];
  /* Imposter-vragen van versie 3 en 4; worden in versie 5 aangevuld. */
  const OUD3_IMP = ['Wat zou jouw artiestennaam zijn als pornoster?', 'Wat zou jouw artiestennaam zijn als stripper?', 'Op een schaal van 1 tot 10: hoe goed ben jij in bed?', 'Wat is een slechte naam voor een condoommerk?', 'Wat is een goede naam voor een seksspeeltje?'];
  const heeftOud = (vragen, lijst) => vragen.some((v) => lijst.some((o) => String(v).trim().startsWith(o)));

  FQ.migreer = (inh, spel) => {
    const versie = inh.versie || 1;
    if (versie >= 9) return [];
    if (versie === 8) { versie9(inh, spel); return []; }
    if (versie === 7) { versie8(inh, spel); versie9(inh, spel); return []; }
    if (versie === 6) { versie7(inh, spel); versie8(inh, spel); versie9(inh, spel); return []; }
    if (versie === 5) { extraFinale(inh, spel); versie7(inh, spel); versie8(inh, spel); versie9(inh, spel); return []; }
    try { localStorage.setItem('fq.inhoud.' + spel + '.voor-update' + (versie > 1 ? '-' + versie : ''), JSON.stringify(inh)); } catch (e) { /* geen ruimte */ }
    const vb = FQ.normaliseer(FQ.voorbeeld(spel), spel), vervangen = [];
    if (versie < 2) {
      if (inh.rondes[2].type === 'foto') { inh.rondes[2] = vb.rondes[2]; vervangen.push(2); }
      if (inh.rondes[3].type === 'vrij') { inh.rondes[3] = vb.rondes[3]; vervangen.push(3); }
      const f = inh.rondes[4];
      if (f.type === 'finale' && (!f.vragen.length || f.vragen.some((v) => String(v).startsWith(OUDE_FINALEVRAAG)))) f.vragen = vb.rondes[4].vragen;
    } else if (versie >= 3) {
      const f = inh.rondes[4];
      if (versie === 3 && f.type === 'finale' && (!f.vragen.length || heeftOud(f.vragen, OUD3_FINALE))) f.vragen = [...vb.rondes[4].vragen];
      // imposter: de oude lijst staat vooraan in de nieuwe, dus een lopend spel klopt nog
      const im = inh.rondes[3];
      if (im.type === 'imposter' && (!im.vragen.length || heeftOud(im.vragen, OUD3_IMP))) im.vragen = [...vb.rondes[3].vragen];
    } else {
      [[2, 'categorie'], [3, 'imposter'], [4, 'finale']].forEach(([i, type]) => {
        const r = inh.rondes[i];
        if (r.type !== type || (r.vragen.length && !heeftOud(r.vragen, OUD2[type]))) return;
        r.vragen = [...vb.rondes[i].vragen];
        if (type === 'imposter') r.inst = { ...r.inst, ...vb.rondes[i].inst };
        if (type === 'categorie' && r.inst.seconden === 60) r.inst.seconden = 90;
        if (type !== 'finale') vervangen.push(i);
      });
    }
    inh.versie = 5;
    extraFinale(inh, spel);
    versie7(inh, spel);
    versie8(inh, spel);
    versie9(inh, spel);
    return vervangen;
  };
  /* Versie 6: extra finalevragen achteraan toevoegen. Bestaande vragen (ook eigen vragen) blijven staan. */
  function extraFinale(inh, spel) {
    const f = inh.rondes[4], extra = (window.FQ_EXTRA_FINALE || {})[spel] || [];
    if (f.type === 'finale') {
      const al = new Set(f.vragen.map((v) => String(v).trim()));
      extra.forEach((v) => { if (!al.has(v)) f.vragen.push(v); });
    }
    inh.versie = 6;
  }

  /* Versie 7 (Kerstdiner): de finalevragen en categorieën die de groep al kent, gaan eruit; er komen nieuwe voor in de plaats.
     Eigen vragen en categorieën en de extra finalevragen van versie 6 blijven staan. */
  function versie7(inh, spel) {
    const v7 = window.FQ_V7;
    if (spel === 'kerst' && v7) {
      const vervang = (r, type, oud, nieuw) => {
        if (r.type !== type) return;
        const weg = new Set(oud), al = new Set();
        r.vragen = r.vragen.filter((v) => !weg.has(String(v).trim()));
        r.vragen.forEach((v) => al.add(String(v).trim()));
        nieuw.forEach((v) => { if (!al.has(v)) r.vragen.push(v); });
      };
      vervang(inh.rondes[4], 'finale', v7.oud.finale, v7.finale);
      vervang(inh.rondes[2], 'categorie', v7.oud.categorie, v7.categorie);
    }
    inh.versie = 7;
  }

  /* Versie 8 (Kerstdiner, nieuwe groep): de bekende categorieën, imposterparen en finalevragen gaan eruit, net als de
     voorbeeldwoorden en -namen in de reservelijsten. De nieuwe komen achteraan. Eigen vragen, categorieën, woorden en
     namen (ook alles in de teamlijsten) blijven staan. */
  function versie8(inh, spel) {
    const v8 = window.FQ_V8;
    if (spel === 'kerst' && v8) {
      const vervang = (lijst, oud, nieuw) => {
        const weg = new Set(oud.map((v) => String(v).trim()));
        const uit = lijst.filter((v) => !weg.has(String(v).trim())), al = new Set(uit.map((v) => String(v).trim()));
        nieuw.forEach((v) => { if (!al.has(v)) { uit.push(v); al.add(v); } });
        return uit;
      };
      const r = inh.rondes;
      if (r[0].type === 'dertig') r[0].pools.reserve = vervang(r[0].pools.reserve || [], v8.oud.woorden, v8.nieuw.woorden);
      if (r[1].type === 'wieishet') r[1].pools.reserve = vervang(r[1].pools.reserve || [], v8.oud.namen, v8.nieuw.namen);
      if (r[2].type === 'categorie') r[2].vragen = vervang(r[2].vragen, v8.oud.categorie, v8.nieuw.categorie);
      if (r[3].type === 'imposter') r[3].vragen = vervang(r[3].vragen, v8.oud.imposter, v8.nieuw.imposter);
      if (r[4].type === 'finale') r[4].vragen = vervang(r[4].vragen, v8.oud.finale, v8.nieuw.finale);
    }
    inh.versie = 8;
  }

  /* Versie 9 (Kerstdiner): bij Wie is het? speelt elk team 3 keer in plaats van 2 (alleen als het nog op 2 stond). */
  function versie9(inh, spel) {
    const w = inh.rondes[1];
    if (spel === 'kerst' && w.type === 'wieishet' && w.inst.beurtenPerTeam === 2) w.inst.beurtenPerTeam = 3;
    inh.versie = 9;
  }

  /* Bij welke finalevraag het volgende spel begint: zo krijg je bij een nieuw spel geen vragen die al geweest zijn. */
  FQ.finaleVanaf = () => (FQ.test ? 0 : Number(FQ.ls.get('fq.finale.vanaf.' + FQ.spel, 0)) || 0);
  FQ.zetFinaleVanaf = (n) => { if (!FQ.test) FQ.ls.set('fq.finale.vanaf.' + FQ.spel, n); };

  FQ.laad = (spel) => {
    FQ.test = false;
    document.body.classList.remove('testmodus');
    FQ.spel = spel;
    const opgeslagen = FQ.ls.get('fq.inhoud.' + spel), hadMuziek = !!(opgeslagen && opgeslagen.muziek);
    FQ.inh = FQ.normaliseer(opgeslagen || FQ.voorbeeld(spel), spel);
    FQ.st = normaliseerStaat(FQ.ls.get('fq.staat.' + spel));
    if (opgeslagen) {
      // Muziek was eerst voor beide spellen samen; nu hoort hij bij elk spel apart. Neem de oude instelling over.
      if (!hadMuziek) FQ.inh.muziek = FQ.kopie(FQ.ls.get('fq.muziek', null) || {});
      const oudeVersie = FQ.inh.versie || 1, oudAantal = FQ.inh.rondes[4].vragen.length;
      const vervangen = FQ.migreer(FQ.inh, spel);
      // Was de finale al gespeeld? Dan begint de volgende finale bij de eerste nieuwe vraag.
      if (oudeVersie < 6 && FQ.st.rondes[4].status === 'klaar' && FQ.ls.get('fq.finale.vanaf.' + spel, null) === null && FQ.inh.rondes[4].vragen.length > oudAantal) FQ.ls.set('fq.finale.vanaf.' + spel, oudAantal);
      // Na versie 7 en 8 zijn de bekende kerstvragen weg: de volgende finale begint weer vooraan.
      if (oudeVersie < 8 && spel === 'kerst') FQ.ls.set('fq.finale.vanaf.' + spel, 0);
      vervangen.forEach((i) => {
        FQ.st.rondes[i] = { status: 'open', data: null };
        FQ.st.log = FQ.st.log.filter((l) => l.ronde !== i);
      });
      if ((FQ.st.rondes[4].data || {}).fase === 'opzet') FQ.st.rondes[4] = { status: 'open', data: null };
      FQ.bewaar();
    }
    document.documentElement.dataset.thema = FQ.SPELLEN[spel].thema;
    document.title = FQ.inh.titel;
  };
  FQ.bewaar = () => {
    if (!FQ.spel) return;
    if (FQ.test) return;
    FQ.ls.set('fq.inhoud.' + FQ.spel, FQ.inh);
    FQ.ls.set('fq.staat.' + FQ.spel, FQ.st);
  };

  /* Nep-inhoud voor de testmodus, zodat je niets van de echte woorden en vragen ziet. */
  const reeks = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1));
  FQ.testInhoud = (inh) => {
    const t = FQ.kopie(inh);
    t.rondes.forEach((r) => {
      const woord = r.type === 'wieishet' ? 'Testpersoon' : 'Testwoord';
      Object.keys(r.pools || {}).forEach((k) => (r.pools[k] = reeks(60, (n) => `${woord} ${k === 'reserve' ? 'R' : k.toUpperCase()}-${n}`)));
      if (r.type === 'categorie') r.vragen = reeks(8, (n) => `Testcategorie ${n} | ${reeks(10 + n * 2, (m) => `Antwoord ${m}`).join('; ')}`);
      else if (r.type === 'imposter') r.vragen = reeks(20, (n) => `Testvraag ${n} voor de groep | Testvraag ${n} voor de imposter`);
      else if (r.type === 'finale') r.vragen = reeks(80, (n) => `Testvraag ${n}: hoeveel is ${n} + ${n}? | ${n * 2}`);
      else if (Array.isArray(r.vragen) && r.vragen.length) r.vragen = r.vragen.map((_, i) => `Testvraag ${i + 1} | Antwoord ${i + 1}`);
      if (Array.isArray(r.categorieen)) r.categorieen = r.categorieen.map((c, i) => ({ ...c, naam: c.naam !== undefined ? `Testcategorie ${i + 1}` : c.naam }));
    });
    return t;
  };

  /* Testmodus: een lege, tijdelijke spelstand die nergens wordt bewaard. */
  FQ.test = false;
  const leegMetTelefoons = (oud) => {
    const st = FQ.leegStaat();
    st.code = oud.code;
    st.telefoons = { ...oud.telefoons };
    return st;
  };
  FQ.startTest = () => {
    FQ.test = true;
    FQ.inh = FQ.testInhoud(FQ.inh);
    FQ.st = leegMetTelefoons(FQ.st);
    document.body.classList.add('testmodus');
  };
  FQ.stopTest = () => {
    if (!FQ.test) return;
    const tel = FQ.st.telefoons;
    FQ.test = false;
    document.body.classList.remove('testmodus');
    FQ.inh = FQ.normaliseer(FQ.ls.get('fq.inhoud.' + FQ.spel) || FQ.voorbeeld(FQ.spel), FQ.spel);
    FQ.st = normaliseerStaat(FQ.ls.get('fq.staat.' + FQ.spel));
    FQ.st.telefoons = { ...FQ.st.telefoons, ...tel };
    FQ.bewaar();
  };
  /* Wist alle voortgang (punten, gespeelde onderdelen); de voorbereide inhoud blijft. */
  FQ.wisVoortgang = (spel = FQ.spel) => {
    const eigen = spel === FQ.spel && FQ.st;
    const oud = eigen && !FQ.test ? FQ.st : FQ.staatVan(spel);
    const st = leegMetTelefoons(oud);
    FQ.ls.set('fq.staat.' + spel, st);
    if (eigen && !FQ.test) FQ.st = st;
  };
  FQ.heeftVoortgang = (st) => st.log.length > 0 || st.rondes.some((r) => r.status !== 'open');
  FQ.staatVan = (spel) => normaliseerStaat(FQ.ls.get('fq.staat.' + spel));

  /* Cartoonpoppetje van een speler (op naam). Zonder plaatje: een rondje met de eerste letter. */
  FQ.ava = (naam, cls = '') => {
    naam = String(naam || '');
    const url = FQ.inh?.avatars?.[naam];
    if (url) return `<img class="ava ${cls}" src="${url}" alt="">`;
    if (!naam) return '';
    const t = FQ.inh?.teams?.find((x) => x.leden.includes(naam));
    return `<span class="ava leeg ${cls}" style="--k:${FQ.e(t ? t.kleur : '#888')}" aria-hidden="true">${FQ.e(naam[0].toUpperCase())}</span>`;
  };
  /* Verkleint een geüpload plaatje tot een klein vierkant (doorzichtigheid blijft). */
  FQ.maakAvatar = (bestand, Z = 200) => new Promise((klaar, fout) => {
    const url = URL.createObjectURL(bestand), im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = Z;
      const f = Math.min(Z / im.naturalWidth, Z / im.naturalHeight), w = im.naturalWidth * f, h = im.naturalHeight * f;
      c.getContext('2d').drawImage(im, (Z - w) / 2, (Z - h) / 2, w, h);
      URL.revokeObjectURL(url);
      let d = c.toDataURL('image/webp', 0.85);
      if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/png');
      klaar(d);
    };
    im.onerror = () => { URL.revokeObjectURL(url); fout(new Error('dit plaatje kan niet worden gelezen')); };
    im.src = url;
  });
  FQ.heeftAva = (naam) => !!FQ.inh?.avatars?.[naam];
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
  const naarDataUrl = (blob) => new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(f.result); f.onerror = () => rej(f.error); f.readAsDataURL(blob); });
  FQ.exporteer = async () => {
    const afb = {};
    for (const r of refs(FQ.inh)) afb[r.slice(4)] = await FQ.img.haal(r.slice(4));
    // muziek: de bestanden zelf gaan mee, als data-url
    const muziek = {};
    for (const l of Object.values(FQ.geluid.muziekInst())) for (const nr of l) {
      const b = await FQ.img.haal('muziek:' + nr.id);
      if (b instanceof Blob) muziek[nr.id] = await naarDataUrl(b);
    }
    return { app: 'familiequiz', versie: 2, muziek, spel: FQ.spel, gemaakt: new Date().toString(), inhoud: FQ.inh, afbeeldingen: afb };
  };
  FQ.importeer = async (obj) => {
    if (!obj || obj.app !== 'familiequiz' || !obj.inhoud) throw new Error('Dit is geen back-up van dit spel.');
    for (const [id, data] of Object.entries(obj.afbeeldingen || {})) if (data) await FQ.img.zet(id, data);
    for (const [id, url] of Object.entries(obj.muziek || {})) {
      if (typeof url !== 'string' || !url.startsWith('data:')) continue;
      await FQ.img.zet('muziek:' + id, await (await fetch(url)).blob());
      FQ.geluid.vergeetMuziek(id);
    }
    const muziekNu = FQ.inh && FQ.inh.muziek, metMuziek = !!obj.inhoud.muziek;
    FQ.inh = FQ.normaliseer(obj.inhoud, FQ.spel);
    if (!metMuziek && muziekNu) FQ.inh.muziek = muziekNu; // oude back-up zonder muziek: huidige muziek houden
    FQ.migreer(FQ.inh, FQ.spel);
    FQ.bewaar();
  };
})();
