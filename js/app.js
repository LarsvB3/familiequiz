'use strict';
/* Schermen, navigatie en gedeelde onderdelen. */
(function () {
  const FQ = (window.FQ = window.FQ || {});
  const e = FQ.e;
  const $ = (s, r = document) => r.querySelector(s);
  FQ.$ = $;
  FQ.views = FQ.views || {};
  let huidig = null;

  FQ.ga = (naam, ...args) => {
    try { huidig?.weg?.(); } catch (err) { console.error(err); }
    huidig = FQ.views[naam];
    FQ.app = $('#app');
    window.scrollTo(0, 0);
    huidig.render(...args);
  };
  FQ.huidig = () => huidig;

  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act]');
    if (!el || el.disabled || FQ.dialoogOpen) return;
    const f = huidig?.act?.[el.dataset.act] || FQ.globaal[el.dataset.act];
    if (f) {
      ev.preventDefault();
      f.call(huidig, el, ev);
    }
  });
  document.addEventListener('keydown', (ev) => {
    if (FQ.dialoogOpen) return;
    if (ev.target.matches?.('input[data-toevoeg]') && ev.key === 'Enter') {
      ev.preventDefault();
      huidig?.act?.poolVoeg?.call(huidig, ev.target);
      return;
    }
    if (ev.target.matches?.('input, textarea, select')) return;
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    huidig?.toets?.(ev);
  });
  document.addEventListener('input', (ev) => huidig?.invoer?.(ev));
  document.addEventListener('change', (ev) => huidig?.wijzig?.(ev));
  document.addEventListener('pointerdown', () => FQ.geluid.init());
  document.addEventListener('keydown', () => FQ.geluid.init());

  FQ.globaal = {
    volledig() {
      if (document.fullscreenElement) document.exitFullscreen?.();
      else document.documentElement.requestFullscreen?.().catch(() => FQ.melding('Volledig scherm wordt hier niet toegestaan.'));
    },
    geluid() {
      FQ.geluid.aan = !FQ.geluid.aan;
      FQ.ls.set('fq.geluid', FQ.geluid.aan);
      if (!FQ.geluid.aan) FQ.geluid.stopMuziek(0.2);
      document.querySelectorAll('[data-act="geluid"]').forEach((b) => (b.textContent = FQ.geluid.aan ? 'Geluid aan' : 'Geluid uit'));
    },
    telefoons() { FQ.telefoonsVenster(); },
    ff() {
      if (document.querySelector('.alarm') || document.querySelector('.pion.actief')) return;
      FQ.inh.familyFriendly = !FQ.ff();
      FQ.bewaar();
      FQ.melding(FQ.ff() ? 'Family friendly staat aan: het bord heeft nu opdrachten zonder drinken.' : 'Family friendly staat uit: het bord heeft weer drankopdrachten.');
      FQ.huidig()?.render?.();
    },
    home() { FQ.ga('start'); },
    lobby() { FQ.ga('lobby'); },
    beheer() { FQ.ga('beheer'); },
  };

  /* ---------- Kleine hulpjes ---------- */
  FQ.melding = (tekst) => {
    const m = document.createElement('div');
    m.className = 'melding';
    m.textContent = tekst;
    document.body.append(m);
    setTimeout(() => m.classList.add('weg'), 3200);
    setTimeout(() => m.remove(), 3800);
  };
  FQ.vraag = (tekst, { ja = 'Ja', nee = 'Annuleren', gevaar = false } = {}) =>
    new Promise((res) => {
      const d = document.createElement('div');
      d.className = 'dialoog';
      d.innerHTML = `<div class="dlg" role="dialog" aria-modal="true"><p>${e(tekst)}</p><div class="rij eind"><button class="knop stil" data-x="0">${e(nee)}</button><button class="knop ${gevaar ? 'fout' : 'primair'}" data-x="1">${e(ja)}</button></div></div>`;
      document.body.append(d);
      FQ.dialoogOpen = true;
      const sluit = (v) => {
        d.remove();
        FQ.dialoogOpen = false;
        document.removeEventListener('keydown', esc, true);
        res(v);
      };
      const esc = (ev) => {
        if (ev.key === 'Escape') { ev.stopPropagation(); sluit(false); }
      };
      document.addEventListener('keydown', esc, true);
      d.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-x]');
        if (b) sluit(b.dataset.x === '1');
      });
      d.querySelector('[data-x="1"]').focus();
    });
  /* Overzicht van alle telefoons, met loskoppelen. Opent over elk scherm heen, het spel loopt gewoon door. */
  FQ.telefoonsVenster = () => {
    const d = document.createElement('div');
    d.className = 'dialoog';
    document.body.append(d);
    FQ.dialoogOpen = true;
    const teken = () => {
      const gekoppeld = new Set(Object.values(FQ.st.telefoons || {}));
      const verbonden = new Set();
      FQ.net.conns.forEach((c) => { const sl = c.open && c.apparaat && FQ.st.telefoons[c.apparaat]; if (sl) verbonden.add(sl); });
      const rij = (p) => {
        const st = verbonden.has(p.sleutel) ? ['aan', 'verbonden'] : gekoppeld.has(p.sleutel) ? ['half', 'gekoppeld, nu niet verbonden'] : ['uit', 'geen telefoon'];
        return `<li><span class="tstip ${st[0]}"></span><b>${e(p.naam)}</b><small>${e(p.team)} · ${st[1]}</small>${gekoppeld.has(p.sleutel) ? `<button class="knop stil klein" data-los="${e(p.sleutel)}">Loskoppelen</button>` : ''}</li>`;
      };
      const html = `<div class="dlg telvenster" role="dialog" aria-modal="true"><h2>Telefoons</h2>
        <p class="klein">Kan iemand zijn naam niet meer kiezen (grijs op de telefoon)? Koppel die persoon hier los. Daarna kiest die op de telefoon opnieuw zijn of haar naam. Punten en voortgang blijven staan.</p>
        <ul class="tellijst">${FQ.alleSpelers().map(rij).join('')}</ul>
        <div class="rij eind"><button class="knop primair" data-x="1">Sluiten</button></div></div>`;
      if (d.dataset.h !== html) { d.dataset.h = html; d.innerHTML = html; }
    };
    teken();
    const iv = setInterval(teken, 1000);
    const sluit = () => {
      clearInterval(iv);
      d.remove();
      FQ.dialoogOpen = false;
      document.removeEventListener('keydown', esc, true);
    };
    const esc = (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); sluit(); } };
    document.addEventListener('keydown', esc, true);
    d.addEventListener('click', (ev) => {
      const los = ev.target.closest('[data-los]');
      if (los) {
        const sp = FQ.alleSpelers().find((p) => p.sleutel === los.dataset.los);
        FQ.net.ontkoppel(los.dataset.los);
        FQ.melding(`${sp ? sp.naam : 'Speler'} is losgekoppeld en kan opnieuw inloggen.`);
        teken();
      } else if (ev.target.closest('[data-x]') || ev.target === d) sluit();
    });
  };
  FQ.chip = (t) => `<span class="chip" style="--k:${e(t.kleur)}">${e(t.naam)}</span>`;
  FQ.fmtTijd = (ms) => {
    const s = Math.ceil(ms / 1000);
    return s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : String(s);
  };
  FQ.klokHtml = (ms, totaal) =>
    `<div class="klok${ms < 5500 ? ' laag' : ''}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" class="bg"/><circle cx="60" cy="60" r="54" class="vg" pathLength="100" style="stroke-dashoffset:${100 - (100 * ms) / totaal}"/></svg><span>${FQ.fmtTijd(ms)}</span></div>`;
  FQ.zetKlok = (ms, totaal) => {
    const k = $('.klok');
    if (!k) return;
    k.querySelector('span').textContent = FQ.fmtTijd(ms);
    k.querySelector('.vg').style.strokeDashoffset = 100 - (100 * ms) / totaal;
    k.classList.toggle('laag', ms < 5500);
  };

  /* ---------- Moment: groot scherm bij iets goeds of slechts, zolang de muziek speelt ---------- */
  // soort: 'winst' of 'verlies'. titel/tekst zijn html-veilig te maken door de aanroeper (gebruik FQ.e).
  let momentSluit = null, naMoment = [];
  FQ.sluitMoment = () => momentSluit?.();
  /* Voer iets uit zodra het huidige moment weg is (of meteen als er geen moment is). */
  FQ.naMoment = (fn) => (momentSluit ? naMoment.push(fn) : fn());
  FQ.moment = (soort, { titel, tekst = '', namen = [], kleur = null } = {}) => {
    FQ.sluitMoment();
    const div = document.createElement('div');
    div.className = 'moment ' + soort;
    if (kleur) div.style.setProperty('--k', kleur);
    div.setAttribute('role', 'alertdialog');
    div.innerHTML = `<div class="moment-inhoud">
      <p class="moment-label">${soort === 'winst' ? 'Yes!' : 'Ai…'}</p>
      <h1>${titel}</h1>${tekst ? `<p class="moment-tekst">${tekst}</p>` : ''}
      ${namen.length ? `<div class="avarij groot">${namen.map((n) => `<span>${FQ.ava(n, 'groot')}<small>${e(n)}</small></span>`).join('')}</div>` : ''}
      <button class="knop primair groot" data-verder>Verder <kbd>spatie</kbd></button></div>`;
    document.body.append(div);
    if (soort === 'winst') FQ.konfetti();
    let weg = false, klok = null;
    const sluit = (stilte = true) => {
      if (weg) return;
      weg = true;
      momentSluit = null;
      clearTimeout(klok);
      if (stilte) FQ.geluid.stopMuziek(0.8);
      document.removeEventListener('keydown', toets, true);
      div.classList.add('weg');
      setTimeout(() => div.remove(), 350);
      const wacht = naMoment;
      naMoment = [];
      wacht.forEach((fn) => fn());
    };
    const toets = (ev) => {
      ev.stopPropagation(); // het scherm erachter reageert niet zolang het moment er staat
      if (ev.key === ' ' || ev.key === 'Enter' || ev.key === 'Escape') { ev.preventDefault(); sluit(); }
    };
    momentSluit = sluit;
    document.addEventListener('keydown', toets, true);
    div.querySelector('[data-verder]').onclick = () => sluit();
    // Vanzelf weg als de muziek klaar is (minstens 6 seconden in beeld).
    Promise.resolve(FQ.geluid[soort]()).then((sec) => { if (!weg) klok = setTimeout(() => sluit(false), Math.max(6, (Number(sec) || 3) + 0.8) * 1000); });
  };

  FQ.Timer = class {
    constructor(sec, { tik, einde, aftellen = true } = {}) {
      this.totaal = sec * 1000;
      this.verstreken = 0;
      this.loopt = false;
      this.tik = tik;
      this.einde = einde;
      this.aftellen = aftellen;
    }
    get rest() {
      return Math.max(0, this.totaal - this.verstreken - (this.loopt ? performance.now() - this.t0 : 0));
    }
    start() {
      if (this.loopt || this.klaar) return;
      this.loopt = true;
      this.t0 = performance.now();
      if (this.aftellen) { FQ.sluitMoment(); FQ.geluid.stopMuziek(); }
      this.iv = setInterval(() => this.stap(), 100);
      this.stap();
    }
    pauze() {
      if (!this.loopt) return;
      this.verstreken += performance.now() - this.t0;
      this.loopt = false;
      clearInterval(this.iv);
    }
    stop() {
      this.pauze();
      clearInterval(this.iv);
    }
    stap() {
      const r = this.rest;
      this.tik?.(r);
      // Tikkende klok die sneller, hoger en harder wordt naarmate de tijd opraakt.
      if (this.aftellen && r > 0) {
        const sec = r / 1000, frac = r / this.totaal;
        const iv = sec <= 5 ? 250 : sec <= 10 ? 400 : frac < 0.25 ? 550 : frac < 0.5 ? 750 : 1000;
        const nu = performance.now();
        if (!this.laatsteTik || nu - this.laatsteTik >= iv - 20) {
          this.laatsteTik = nu;
          this.tikNr = (this.tikNr || 0) + 1;
          FQ.geluid.klok(sec <= 5 ? 0.9 + (5 - sec) / 50 : Math.min(0.85, 1 - frac), this.tikNr % 2);
        }
      }
      if (r <= 0 && !this.klaar) {
        this.klaar = true;
        this.stop();
        this.einde?.();
      }
    }
  };

  /* FLIP-animatie: elementen met data-flip schuiven soepel naar hun nieuwe plek. */
  FQ.flip = (doe) => {
    const voor = {};
    document.querySelectorAll('[data-flip]').forEach((el) => (voor[el.dataset.flip] = el.getBoundingClientRect()));
    doe();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.querySelectorAll('[data-flip]').forEach((el) => {
      const a = voor[el.dataset.flip];
      if (!a) return;
      const b = el.getBoundingClientRect(), dy = a.top - b.top, dx = a.left - b.left;
      if (!dx && !dy) return;
      el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
  };

  FQ.konfetti = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = document.createElement('canvas');
    c.className = 'konfetti';
    document.body.append(c);
    const x = c.getContext('2d'), W = (c.width = innerWidth), H = (c.height = innerHeight);
    const kl = ['#f4c247', '#d7263d', '#2a9d8f', '#ffffff', '#3a86ff', '#ff9f43'];
    const d = Array.from({ length: 220 }, () => ({ x: Math.random() * W, y: -Math.random() * H, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 4, r: Math.random() * 6, k: kl[Math.floor(Math.random() * kl.length)], a: Math.random() * 6 }));
    const t0 = performance.now();
    (function teken(t) {
      x.clearRect(0, 0, W, H);
      d.forEach((p) => {
        p.x += p.vx; p.y += p.vy; p.a += 0.1;
        if (p.y > H) { p.y = -10; p.x = Math.random() * W; }
        x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.k; x.fillRect(-4, -2, 8 + p.r, 4); x.restore();
      });
      if (t - t0 < 7000 && c.isConnected) requestAnimationFrame(teken);
      else c.remove();
    })(t0);
  };

  /* ---------- Startscherm ---------- */
  FQ.views.start = {
    render() {
      FQ.net.stop();
      FQ.stopTest();
      document.documentElement.dataset.thema = 'start';
      document.title = 'Familiequiz';
      FQ.app.innerHTML = `<main class="startscherm">
        <div class="start-kop"><h1>Familiequiz</h1><p>Vijf onderdelen, honderd vakjes. Kies welk spel je wilt spelen of voorbereiden.</p></div>
        <div class="keuzes">${Object.entries(FQ.SPELLEN).map(([id, s]) => {
          const st = FQ.staatVan(id), klaar = st.rondes.filter((r) => r.status === 'klaar').length;
          const titel = FQ.ls.get('fq.inhoud.' + id)?.titel || FQ.voorbeeld(id).titel;
          return `<section class="keuze" data-thema="${s.thema}">
            <div class="keuze-sier" aria-hidden="true"></div>
            <h2>${e(s.naam)}</h2><p class="titel">${e(titel)}</p><p>${e(s.sub)}</p>
            <p class="voortgang">${klaar ? `${klaar} van 5 onderdelen gespeeld` : FQ.heeftVoortgang(st) ? 'Begonnen' : 'Nog niet begonnen'}</p>
            <div class="rij"><button class="knop primair groot" data-act="speel" data-spel="${id}">Spelen</button><button class="knop" data-act="bereid" data-spel="${id}">Voorbereiden</button><button class="knop" data-act="test" data-spel="${id}">Testen</button></div>
            ${FQ.heeftVoortgang(st) ? `<button class="knop stil klein" data-act="wis" data-spel="${id}">Voortgang wissen</button>` : ''}
          </section>`;
        }).join('')}</div>
        <p class="klein">Alles wordt bewaard in deze browser op dit apparaat. Maak via Voorbereiden → Back-up een kopie.</p>
      </main>`;
    },
    act: {
      speel(el) { FQ.laad(el.dataset.spel); FQ.ga('lobby'); },
      bereid(el) { FQ.laad(el.dataset.spel); FQ.ga('beheer'); },
      test(el) { FQ.laad(el.dataset.spel); FQ.startTest(); FQ.ga('lobby'); },
      async wis(el) {
        if (!(await FQ.vraag('Alle voortgang van dit spel wissen? Punten en gespeelde onderdelen gaan weg. Wat je hebt voorbereid (teams, woorden, vragen, bord) blijft staan.', { ja: 'Voortgang wissen', gevaar: true }))) return;
        FQ.wisVoortgang(el.dataset.spel);
        FQ.melding('De voortgang is gewist.');
        this.render();
      },
    },
  };

  /* ---------- Lobby: bord + stand + onderdelen ---------- */
  const STATUS = { open: 'Nog spelen', bezig: 'Bezig', klaar: 'Gespeeld' };
  FQ.balk = (titel, links = '', rechts = '') => `<header class="balk">${links}<h1>${e(titel)}</h1><div class="acties">${rechts}<button class="knop stil" data-act="telefoons">Telefoons</button><button class="knop stil" data-act="geluid">${FQ.geluid.aan ? 'Geluid aan' : 'Geluid uit'}</button><button class="knop stil" data-act="volledig">Volledig scherm</button></div></header>`;

  FQ.views.lobby = {
    render() {
      const sc = FQ.scores(), teams = [...FQ.inh.teams].sort((a, b) => sc[b.id] - sc[a.id]);
      const alles = FQ.st.rondes.every((r) => r.status === 'klaar');
      const volgende = FQ.st.rondes.findIndex((r) => r.status !== 'klaar');
      const knoppen = FQ.test
        ? '<button class="knop stil" data-act="welkom">Uitleg & teams</button><button class="knop" data-act="stopTest">Test stoppen</button>'
        : `<button class="knop stil" data-act="welkom">Uitleg & teams</button><button class="knop stil" data-act="correctie">Punten aanpassen</button>${FQ.heeftVoortgang(FQ.st) ? '<button class="knop stil" data-act="wis">Voortgang wissen</button>' : ''}<button class="knop stil" data-act="beheer">Voorbereiden</button>`;
      FQ.app.innerHTML = `${FQ.balk(FQ.inh.titel, '<button class="knop stil" data-act="home">← Menu</button>', knoppen)}
      ${FQ.test ? '<p class="testuitleg">Testmodus: klik een onderdeel aan om het los te proberen. Je ziet nep-woorden en nep-vragen, zodat er niets wordt verklapt. Punten en voortgang worden niet bewaard; je echte spel blijft zoals het was.</p>' : ''}
      <main class="lobby">
        <div class="bordvak">${FQ.bord.html()}</div>
        <aside class="stand">
          <h2>Stand</h2>
          <ol>${teams.map((t) => `<li style="--k:${e(t.kleur)}" data-flip="${e(t.id)}"><span class="stip"></span><span class="tn"><b>${e(t.naam)}</b><span class="avarij">${t.leden.map((n) => `<span title="${e(n)}">${FQ.ava(n, 'klein')}</span>`).join('')}</span></span><span class="sc" data-score="${e(t.id)}">${FQ.st.getoond[t.id] || 0}${sc[t.id] > FQ.vak(sc[t.id]) && FQ.slagboomDicht() ? `<small class="wacht">+${sc[t.id] - FQ.vak(sc[t.id])} in de wacht</small>` : ''}</span></li>`).join('')}</ol>
          <button class="knop stil ffknop${FQ.ff() ? ' aan' : ''}" data-act="ff" aria-pressed="${FQ.ff()}"><span>Family friendly <small>${FQ.ff() ? '(zonder drinken)' : '(uit: met drankopdrachten)'}</small></span><span class="schakel"></span></button>
          <ul class="shotlegenda">${FQ.legenda().map(([k, n]) => `<li><i class="o-${k}"></i>${n}</li>`).join('')}<li class="regel">De helft van de vakjes heeft een opdracht; klik erop om te zien welke.${FQ.slagboomDicht() ? ` De slagboom bij ${FQ.SLAGBOOM} gaat pas open in de finale; punten erboven blijven in de wacht.` : ''}${FQ.ff() ? '' : ` Shotje geweigerd? ${FQ.WEIGER_STAPPEN} vakjes terug per shotje.`}</li></ul>
          ${!FQ.heeftVoortgang(FQ.st) ? '<button class="knop primair groot" data-act="welkom">Start met de uitleg</button>' : ''}
          ${alles ? '<button class="knop primair groot" data-act="einde">Eindstand</button>' : volgende >= 0 ? `<button class="knop primair groot" data-act="ronde" data-i="${volgende}">Naar onderdeel ${volgende + 1}</button>` : ''}
        </aside>
        <nav class="rondes" aria-label="Onderdelen">${FQ.inh.rondes.map((r, i) => `<button class="ronde-tegel ${FQ.st.rondes[i].status}" data-act="ronde" data-i="${i}"><span class="nr">${i + 1}</span><b>${e(r.titel)}</b><small>${STATUS[FQ.st.rondes[i].status]}</small></button>`).join('')}</nav>
      </main>`;
      const bord = $('.bord');
      FQ.vulAfbeeldingen(bord);
      FQ.bord.plaats(bord, FQ.st.getoond);
      this.loop(bord, sc);
    },
    async loop(bord, sc) {
      const van = { ...FQ.st.getoond }, dicht = FQ.slagboomDicht();
      const wachtVoor = FQ.st.wacht || {}, wachtNu = {};
      FQ.inh.teams.forEach((t) => (wachtNu[t.id] = dicht ? Math.max(0, sc[t.id] - FQ.vak(sc[t.id])) : 0));
      const meerInWacht = dicht ? FQ.inh.teams.filter((t) => (van[t.id] || 0) === FQ.SLAGBOOM && wachtNu[t.id] > (wachtVoor[t.id] || 0)) : [];
      const opengaan = !dicht && FQ.st.slagboomBereikt && !FQ.st.slagboomOpen;
      if (!opengaan && !meerInWacht.length && !FQ.inh.teams.some((t) => (van[t.id] || 0) !== FQ.vak(sc[t.id]))) return;
      await FQ.wacht(700);
      if (!bord.isConnected) return;
      if (opengaan) {
        await FQ.slagboomOpen_scherm(wachtVoor);
        FQ.st.slagboomOpen = true;
        FQ.bewaar();
        bord.querySelector('.vak.slagboom')?.classList.remove('slagboom');
      }
      const doel = {};
      FQ.inh.teams.forEach((t) => (doel[t.id] = FQ.vak(sc[t.id])));
      let straf = false;
      await FQ.bord.animeer(bord, van, doel, async (id, vak) => {
        const opdr = FQ.bordOpdracht(vak);
        if (opdr && (await FQ.alarm(id, opdr, vak))) straf = true;
        if (dicht && vak === FQ.SLAGBOOM && FQ.slagboomDicht()) {
          await FQ.slagboomDicht_scherm(id, Math.max(0, FQ.scores()[id] - FQ.SLAGBOOM), false);
          FQ.st.slagboomBereikt = true;
        }
      });
      // Teams die al bij de slagboom stonden en er punten bij kregen.
      for (const t of meerInWacht) if (bord.isConnected) await FQ.slagboomDicht_scherm(t.id, wachtNu[t.id], true);
      if (!bord.isConnected) return;
      FQ.st.wacht = wachtNu;
      FQ.st.getoond = doel;
      FQ.bewaar();
      FQ.flip(() => {
        const ol = $('.stand ol');
        [...ol.children].sort((a, b) => doel[b.dataset.flip] - doel[a.dataset.flip]).forEach((li) => ol.append(li));
        ol.querySelectorAll('[data-score]').forEach((s) => { const id = s.dataset.score, x = sc[id] - doel[id]; s.innerHTML = doel[id] + (x > 0 && FQ.slagboomDicht() ? `<small class="wacht">+${x} in de wacht</small>` : ''); });
      });
      // Geweigerde shotjes: de pionnen lopen daarna terug.
      if (straf) this.loop(bord, FQ.scores());
    },
    act: {
      ronde(el) {
        const i = Number(el.dataset.i);
        if (FQ.test) { FQ.wisRondePunten(i); FQ.st.rondes[i] = { status: 'open', data: null }; }
        FQ.ga('intro', i);
      },
      stopTest() { FQ.stopTest(); FQ.ga('lobby'); },
      welkom() { FQ.ga('welkom', true); },
      vakInfo(el) {
        if (document.querySelector('.alarm') || document.querySelector('.pion.actief')) return;
        const vak = Number(el.dataset.vak), opdr = FQ.bordOpdracht(vak), sc = FQ.scores();
        // Toon het met het team dat er het dichtst bij staat, zodat de tekst klopt.
        const t = [...FQ.inh.teams].sort((a, b) => Math.abs(sc[a.id] - vak) - Math.abs(sc[b.id] - vak))[0];
        if (opdr && t) FQ.alarm(t.id, opdr, vak, true);
      },
      async wis() {
        if (!(await FQ.vraag('Alle voortgang wissen? Punten en gespeelde onderdelen gaan weg. Wat je hebt voorbereid (teams, woorden, vragen, bord) blijft staan.', { ja: 'Voortgang wissen', gevaar: true }))) return;
        FQ.wisVoortgang();
        FQ.melding('De voortgang is gewist.');
        this.render();
      },
      correctie() { FQ.ga('correctie'); },
      einde() { FQ.ga('einde'); },
    },
    toets(ev) {
      if (ev.key === 'f') FQ.globaal.volledig();
    },
  };

  /* ---------- Punten handmatig aanpassen ---------- */
  FQ.views.correctie = {
    render() {
      const sc = FQ.scores(), log = FQ.st.log.slice(-12).reverse();
      FQ.app.innerHTML = `${FQ.balk('Punten aanpassen', '<button class="knop stil" data-act="lobby">← Bord</button>')}
      <main class="smal">
        <p>Hier pas je de stand aan als er iets misging. Elke wijziging staat in de lijst hieronder en kun je weer weghalen.</p>
        <div class="corr">${FQ.inh.teams.map((t) => `<div class="corr-rij">${FQ.chip(t)}<b class="groot-getal">${sc[t.id]}</b><div class="rij">${[-5, -1, 1, 5].map((n) => `<button class="knop" data-act="pas" data-team="${e(t.id)}" data-n="${n}">${n > 0 ? '+' + n : n}</button>`).join('')}</div></div>`).join('')}</div>
        <h2>Laatste wijzigingen</h2>
        ${log.length ? `<ul class="log">${log.map((l) => `<li>${FQ.chip(FQ.team(l.team))} <b>${l.punten > 0 ? '+' : ''}${l.punten}</b> <span>${e(l.reden)}</span><button class="knop stil klein" data-act="logweg" data-t="${l.t}">Weghalen</button></li>`).join('')}</ul>` : '<p class="klein">Nog geen punten gegeven.</p>'}
      </main>`;
    },
    act: {
      pas(el) {
        FQ.geefPunten(-1, el.dataset.team, Number(el.dataset.n), 'Handmatig aangepast');
        this.render();
      },
      logweg(el) {
        const i = FQ.st.log.findIndex((l) => String(l.t) === el.dataset.t);
        if (i >= 0) FQ.st.log.splice(i, 1);
        FQ.bewaar();
        this.render();
      },
    },
  };

  /* ---------- Intro van een onderdeel ---------- */
  FQ.views.intro = {
    render(i) {
      if (i !== undefined) this.i = i;
      const r = FQ.inh.rondes[this.i], s = FQ.st.rondes[this.i], R = FQ.rondes[r.type];
      const waarsch = R.check ? R.check(r) : [];
      FQ.app.innerHTML = `${FQ.balk(FQ.inh.titel, '<button class="knop stil" data-act="lobby">← Bord</button>')}
      <main class="intro">
        <p class="boven">Onderdeel ${this.i + 1} van 5</p>
        <h1>${e(r.titel)}</h1>
        <div class="uitleg">${R.uitleg(r)}</div>
        ${waarsch.length ? `<ul class="waarsch">${waarsch.map((w) => `<li>${e(w)}</li>`).join('')}</ul>` : ''}
        <div class="rij">
          ${s.status === 'open' ? '<button class="knop primair groot" data-act="begin">Start <kbd>spatie</kbd></button>' : ''}
          ${s.status === 'bezig' ? '<button class="knop primair groot" data-act="verder">Verder spelen <kbd>spatie</kbd></button><button class="knop" data-act="opnieuw">Opnieuw beginnen</button>' : ''}
          ${s.status === 'klaar' ? '<p>Dit onderdeel is al gespeeld.</p><button class="knop" data-act="opnieuw">Opnieuw spelen</button>' : ''}
        </div>
      </main>`;
    },
    act: {
      begin() {
        const r = FQ.inh.rondes[this.i];
        FQ.st.rondes[this.i] = { status: 'bezig', data: FQ.rondes[r.type].begin(r) };
        FQ.bewaar();
        FQ.ga('r_' + r.type, this.i);
      },
      verder() {
        const r = FQ.inh.rondes[this.i];
        if (!FQ.st.rondes[this.i].data) FQ.st.rondes[this.i].data = FQ.rondes[r.type].begin(r);
        FQ.ga('r_' + r.type, this.i);
      },
      async opnieuw() {
        const ok = await FQ.vraag('Opnieuw beginnen? De punten die in dit onderdeel zijn verdiend, worden weggehaald.', { ja: 'Opnieuw beginnen', gevaar: true });
        if (!ok) return;
        FQ.wisRondePunten(this.i);
        this.act.begin.call(this);
      },
    },
    toets(ev) {
      if (ev.key === ' ' || ev.key === 'Enter') {
        ev.preventDefault();
        const s = FQ.st.rondes[this.i].status;
        if (s === 'open') this.act.begin.call(this);
        else if (s === 'bezig') this.act.verder.call(this);
      }
    },
  };

  /* ---------- Uitslag van een onderdeel ---------- */
  FQ.rondeKlaar = (i) => {
    FQ.st.rondes[i].status = 'klaar';
    FQ.bewaar();
    FQ.ga('uitslag', i);
  };
  FQ.views.uitslag = {
    render(i) {
      if (i !== undefined) this.i = i;
      const p = FQ.scores(this.i), teams = [...FQ.inh.teams].sort((a, b) => p[b.id] - p[a.id]);
      FQ.naMoment(() => FQ.geluid.winst());
      FQ.app.innerHTML = `${FQ.balk(FQ.inh.titel)}
      <main class="intro">
        <p class="boven">Onderdeel ${this.i + 1} is klaar</p>
        <h1>${e(FQ.inh.rondes[this.i].titel)}</h1>
        <div class="uitslag">${teams.map((t) => `<div class="uit-team" style="--k:${e(t.kleur)}"><b>${e(t.naam)}</b><span>${p[t.id] < 0 ? '−' + -p[t.id] : '+' + p[t.id]}</span><small>${p[t.id] < 0 ? 'vakjes terug' : 'vakjes vooruit'}</small></div>`).join('')}</div>
        <button class="knop primair groot" data-act="lobby">Naar het bord <kbd>spatie</kbd></button>
      </main>`;
    },
    toets(ev) {
      if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); FQ.ga('lobby'); }
    },
  };

  /* ---------- Eindstand ---------- */
  FQ.views.einde = {
    render() {
      const sc = FQ.scores(), teams = [...FQ.inh.teams].sort((a, b) => sc[b.id] - sc[a.id]);
      let plek = 0, vorige = null;
      const rij = teams.map((t, n) => {
        if (sc[t.id] !== vorige) { plek = n + 1; vorige = sc[t.id]; }
        return { t, plek };
      });
      FQ.app.innerHTML = `${FQ.balk(FQ.inh.titel, '<button class="knop stil" data-act="lobby">← Bord</button>')}
      <main class="einde">
        <p class="boven">Eindstand</p>
        <h1>${e(rij.filter((x) => x.plek === 1).map((x) => x.t.naam).join(' en '))} ${rij.filter((x) => x.plek === 1).length > 1 ? 'winnen samen' : 'wint'}!</h1>
        <ol class="podium">${rij.map(({ t, plek }) => `<li class="p${plek}" style="--k:${e(t.kleur)}"><span class="plek">${plek}</span><b>${e(t.naam)}</b><span class="sc">vakje ${FQ.vak(sc[t.id])}${sc[t.id] > 100 || sc[t.id] < 0 ? ` <small>(${sc[t.id]} punten)</small>` : ''}</span><span class="avarij">${t.leden.map((n) => FQ.ava(n)).join('')}</span><small>${e(t.leden.join(', '))}</small></li>`).join('')}</ol>
      </main>`;
      FQ.naMoment(() => { FQ.geluid.winst(); FQ.konfetti(); });
    },
  };

  window.addEventListener('DOMContentLoaded', () => {
    FQ.app = $('#app');
    const q = new URLSearchParams(location.search);
    if (q.get('spel') && FQ.SPELLEN[q.get('spel')]) {
      FQ.laad(q.get('spel'));
      FQ.ga('lobby');
    } else FQ.ga('start');
  });
})();
