'use strict';
/* De speltypes: 30 Seconds, Wie is het?, Ingezoomd, Vrij onderdeel en Snelheidsfinale. */
(function () {
  const FQ = (window.FQ = window.FQ || {});
  const e = FQ.e, $ = FQ.$;
  FQ.rondes = {};
  const mv = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;

  /* Gedeelde stukjes */
  const kop = (i, info = '') =>
    `<header class="balk spelbalk"><button class="knop stil" data-act="lobby">← Bord</button><h1><span class="nr">${i + 1}</span>${e(FQ.inh.rondes[i].titel)}</h1><div class="info">${info}</div><div class="acties"><button class="knop stil" data-act="telefoons">Telefoons</button><button class="knop stil" data-act="geluid">${FQ.geluid.aan ? 'Geluid aan' : 'Geluid uit'}</button><button class="knop stil" data-act="volledig">Volledig scherm</button></div></header>`;
  const rondeStand = (i) => {
    const p = FQ.scores(i), tot = FQ.scores();
    return `<footer class="rondestand">${FQ.inh.teams.map((t) => `<div style="--k:${e(t.kleur)}"><span class="stip"></span><b>${e(t.naam)}</b><span>${p[t.id] < 0 ? '−' + -p[t.id] : '+' + p[t.id]} deze ronde</span><small>vakje ${FQ.vak(tot[t.id])}</small></div>`).join('')}</footer>`;
  };
  FQ.rondeKop = kop;
  FQ.rondeStand = rondeStand;
  const trek = (d, tid) => {
    d.rijen[tid] = d.rijen[tid] || [];
    if (d.rijen[tid].length) return d.rijen[tid].shift();
    if (d.reserve.length) return d.reserve.shift();
    return null;
  };
  const beginRijen = (r) => ({
    rijen: Object.fromEntries(FQ.inh.teams.map((t) => [t.id, FQ.schud(r.pools[t.id] || [])])),
    reserve: FQ.schud(r.pools.reserve),
  });
  const kleinsteTeam = () => Math.min(...FQ.inh.teams.map((t) => Math.max(1, t.leden.length)));
  const poolTekort = (r, nodigPerTeam, wat) => {
    const w = [];
    let tekort = 0;
    FQ.inh.teams.forEach((t) => {
      const heeft = (r.pools[t.id] || []).length;
      if (heeft < nodigPerTeam) tekort += nodigPerTeam - heeft;
    });
    if (tekort > r.pools.reserve.length)
      w.push(`Er zijn ongeveer ${tekort - r.pools.reserve.length} ${wat} te weinig (nodig: ${nodigPerTeam} per team). Vul ze aan bij Voorbereiden.`);
    return w;
  };

  /* ================= 30 SECONDS ================= */
  FQ.rondes.dertig = {
    begin: (r) => ({ beurt: 0, ...beginRijen(r), kaart: null, goed: [], resultaten: [] }),
    beurten(r) {
      const n = Math.max(1, r.inst.beurtenPerLid) * kleinsteTeam(), uit = [];
      for (let i = 0; i < n; i++) FQ.inh.teams.forEach((t) => uit.push({ team: t.id, lid: t.leden.length ? t.leden[i % t.leden.length] : '' }));
      return uit;
    },
    uitleg(r) {
      const s = r.inst, n = Math.max(1, s.beurtenPerLid) * kleinsteTeam();
      return `<p>Per beurt legt één teamlid <b>${s.woordenPerKaart} woorden</b> uit in <b>${s.seconden} seconden</b>. De woorden staan op de tv en op de telefoon van de uitlegger; <b>de raders zitten met hun rug naar de tv</b>.</p>
        <p>De uitlegger vinkt geraden woorden aan op de telefoon; de tv laat meteen zien welke woorden zijn afgevinkt.</p>
        <p>Elk geraden woord is <b>${mv(s.puntPerWoord, 'vakje', 'vakjes')}</b> vooruit. Elk team krijgt <b>${n} beurten</b>, om de beurt.</p>`;
    },
    check(r) {
      const w = poolTekort(r, Math.max(1, r.inst.beurtenPerLid) * kleinsteTeam() * r.inst.woordenPerKaart, 'woorden');
      FQ.inh.teams.forEach((t) => { if (!t.leden.length) w.push(`${t.naam} heeft nog geen teamleden.`); });
      return w;
    },
  };

  FQ.views.r_dertig = {
    render(i) {
      if (i !== undefined) { this.i = i; this.fase = null; this.timer?.stop(); this.timer = null; FQ.koppelNet(this); }
      const r = FQ.inh.rondes[this.i], d = (this.d = FQ.st.rondes[this.i].data), s = r.inst;
      const beurten = FQ.rondes.dertig.beurten(r);
      if (d.beurt >= beurten.length) return FQ.rondeKlaar(this.i);
      const b = (this.b = beurten[d.beurt]), t = FQ.team(b.team);
      if (!this.fase) this.fase = d.kaart ? 'tijd' : 'klaar';
      const totaal = s.seconden * 1000;
      let midden;
      if (this.fase === 'klaar') {
        midden = `<div class="tweekol"><div class="aankondiging" style="--k:${e(t.kleur)}">
          <p class="boven">Beurt ${d.beurt + 1} van ${beurten.length}</p>${FQ.chip(t)}
          ${FQ.ava(b.lid, 'groot')}<h2>${e(b.lid || 'Iemand uit het team')} legt uit</h2>
          <p class="draai">Raders: ga met je rug naar de tv zitten! ${e(b.lid || 'De uitlegger')} start en vinkt af op de telefoon.</p>
          <button class="knop primair groot" data-act="start">Start de tijd <kbd>spatie</kbd></button></div>
          ${FQ.qrBlok('Telefoon', 'De uitlegger vinkt de woorden af op de telefoon. Scan en kies je naam.')}</div>`;
      } else {
        const pt = d.goed.length * s.puntPerWoord;
        midden = `<div class="dertig">
          <div class="kaart30" style="--k:${e(t.kleur)}">${d.kaart.map((w, k) => `<button class="woord${d.goed.includes(k) ? ' goed' : ''}" data-act="woord" data-k="${k}"><kbd>${k + 1}</kbd><span>${e(w)}</span></button>`).join('') || '<p class="leeg">De woorden zijn op. Voeg er meer toe bij Voorbereiden.</p>'}</div>
          <div class="zijkant">${FQ.klokHtml(this.fase === 'tijd' ? 0 : this.timer ? this.timer.rest : totaal, totaal)}
          ${this.fase === 'loopt'
            ? `<p>${e(b.lid || 'De uitlegger')} vinkt af op de telefoon. Hier klikken of een cijfer drukken kan ook.</p><button class="knop" data-act="stop">Klaar, stop de tijd</button>`
            : `<p class="tijdop">Tijd!</p><p>Klopt het aantal geraden woorden?</p><button class="knop primair groot" data-act="bevestig">${mv(pt, 'punt', 'punten')} geven <kbd>enter</kbd></button>`}
          </div></div>`;
      }
      FQ.app.innerHTML = kop(this.i, `${FQ.chip(t)} ${FQ.ava(b.lid, 'klein')}<span>${e(b.lid)} legt uit</span>`) + `<main class="spel">${midden}</main>` + rondeStand(this.i);
      FQ.net.zend();
    },
    staat() {
      const d = this.d, b = this.b;
      if (!d || !b) return null;
      return { modus: 'dertig', spelers: FQ.alleSpelers(), teamId: b.team, teamNaam: FQ.team(b.team).naam, uitlegger: b.lid, fase: this.fase, beurt: d.beurt, aantal: d.kaart ? d.kaart.length : 0, goed: d.goed, punt: FQ.inh.rondes[this.i].inst.puntPerWoord };
    },
    rol(id) {
      const p = FQ.alleSpelers().find((x) => x.id === id);
      if (!p || !this.b || p.teamId !== this.b.team) return 'kijker';
      return p.naam === this.b.lid ? 'uitlegger' : 'rader';
    },
    // Alleen de uitlegger krijgt de woorden op de telefoon.
    persoonlijk(id) { const rol = this.rol(id); return { rol, woorden: rol === 'uitlegger' && this.d.kaart ? this.d.kaart : [] }; },
    actie(id, m) {
      const rol = this.rol(id);
      if (rol === 'kijker' || Number(m.beurt) !== this.d.beurt) return;
      if (m.t === 'start') { if (this.fase === 'klaar') this.act.start.call(this); return; }
      if (rol !== 'uitlegger' || this.fase === 'klaar') return;
      if (m.t === 'woord') { if (this.d.goed.includes(Number(m.k)) !== !!m.aan) this.act.woord.call(this, { dataset: { k: m.k } }); }
      else if (m.t === 'stop' && this.fase === 'loopt') this.act.stop.call(this);
      else if (m.t === 'bevestig' && this.fase === 'tijd') this.act.bevestig.call(this);
    },
    act: {
      start() {
        const s = FQ.inh.rondes[this.i].inst, d = this.d;
        d.kaart = [];
        for (let k = 0; k < s.woordenPerKaart; k++) {
          const w = trek(d, this.b.team);
          if (w) d.kaart.push(w);
        }
        d.goed = [];
        FQ.bewaar();
        this.fase = 'loopt';
        const totaal = s.seconden * 1000;
        this.timer = new FQ.Timer(s.seconden, {
          tik: (ms) => FQ.zetKlok(ms, totaal),
          einde: () => { this.fase = 'tijd'; FQ.geluid.gong(); this.render(); },
        });
        this.render();
        this.timer.start();
      },
      woord(el) {
        if (this.fase === 'klaar') return;
        const k = Number(el.dataset.k), d = this.d;
        if (k >= d.kaart.length) return;
        const j = d.goed.indexOf(k);
        if (j >= 0) d.goed.splice(j, 1);
        else { d.goed.push(k); FQ.geluid.goed(); }
        FQ.bewaar();
        if (this.fase === 'loopt' && d.goed.length === d.kaart.length) {
          this.timer.stop();
          this.fase = 'tijd';
        }
        this.render();
      },
      stop() {
        this.timer?.stop();
        this.fase = 'tijd';
        this.render();
      },
      bevestig() {
        const r = FQ.inh.rondes[this.i], d = this.d;
        const t = FQ.team(this.b.team), n = d.goed.length;
        if (d.kaart.length && n === d.kaart.length) FQ.moment('winst', { titel: 'Alles geraden!', tekst: `${e(this.b.lid)} legde alle ${n} woorden goed uit.`, namen: t.leden, kleur: t.kleur });
        else if (n <= 2) FQ.moment('verlies', { titel: 'Slechte beurt…', tekst: `${e(t.naam)} had er maar ${n === 0 ? 'nul' : n} goed. ${e(this.b.lid)}, dat kan beter!`, namen: [this.b.lid].filter(Boolean), kleur: t.kleur });
        FQ.geefPunten(this.i, this.b.team, d.goed.length * r.inst.puntPerWoord, `30 Seconds – ${this.b.lid}`);
        d.resultaten.push({ team: this.b.team, lid: this.b.lid, woorden: d.kaart, goed: d.goed });
        d.beurt++;
        d.kaart = null;
        d.goed = [];
        FQ.bewaar();
        this.fase = 'klaar';
        this.timer = null;
        this.render();
      },
    },
    toets(ev) {
      if (/^[1-9]$/.test(ev.key) && this.fase !== 'klaar') return this.act.woord.call(this, { dataset: { k: Number(ev.key) - 1 } });
      if (ev.key === ' ' || ev.key === 'Enter') {
        ev.preventDefault();
        if (this.fase === 'klaar') this.act.start.call(this);
        else if (this.fase === 'tijd') this.act.bevestig.call(this);
      }
    },
    weg() { this.timer?.stop(); FQ.net.loslaten(); },
  };

  /* ================= WIE IS HET? ================= */
  const PAS_NA = 10; // seconden voordat je mag passen
  FQ.rondes.wieishet = {
    begin: (r) => ({ beurt: 0, ...beginRijen(r), lopend: null, resultaten: [] }),
    /* Wie raadt: per team een willekeurige volgorde, die één keer wordt vastgelegd. Heeft een team meer leden dan
       beurten, dan valt er dus willekeurig iemand af; bij meer beurten dan leden komt iedereen om de beurt terug. */
    beurten(r, d) {
      if (d && !d.raders && !d.beurt) {
        d.raders = Object.fromEntries(FQ.inh.teams.map((t) => [t.id, FQ.schud([...t.leden])]));
        FQ.bewaar();
      }
      const uit = [];
      for (let i = 0; i < Math.max(1, r.inst.beurtenPerTeam); i++)
        FQ.inh.teams.forEach((t) => {
          const v = d && d.raders && d.raders[t.id] && d.raders[t.id].length ? d.raders[t.id] : t.leden;
          uit.push({ team: t.id, lid: v.length ? v[i % v.length] : '' });
        });
      return uit;
    },
    uitleg(r) {
      const s = r.inst;
      return `<p>Eén teamlid staat <b>met de rug naar de tv</b> en moet raden. De rest van het team ziet een bekende naam op het scherm en legt die uit, <b>zonder de naam zelf te zeggen</b>.</p>
        <p>Je hebt <b>${FQ.fmtTijd(s.seconden * 1000)} ${s.seconden >= 60 ? 'minuten' : 'seconden'}</b>. Elke geraden naam is <b>${mv(s.puntPerNaam, 'vakje', 'vakjes')}</b>. Overslaan mag pas na <b>${PAS_NA} seconden</b>; die naam komt later terug. Elk team krijgt ${mv(Math.max(1, s.beurtenPerTeam), 'beurt', 'beurten')}.</p>
        <p>Het team dat speelt, doet alles zelf op de telefoon: <b>start</b> de tijd, tikt <b>Goed!</b> bij een geraden naam, <b>Pas</b> na ${PAS_NA} seconden, en rondt de beurt af.</p>`;
    },
    check(r) {
      return poolTekort(r, Math.ceil((r.inst.seconden / 180) * 18) * Math.max(1, r.inst.beurtenPerTeam), 'namen');
    },
  };

  FQ.views.r_wieishet = {
    render(i) {
      if (i !== undefined) { this.i = i; this.fase = null; this.timer?.stop(); this.timer = null; this.nr = 0; FQ.koppelNet(this); }
      const r = FQ.inh.rondes[this.i], d = (this.d = FQ.st.rondes[this.i].data), s = r.inst;
      const beurten = FQ.rondes.wieishet.beurten(r, d);
      if (d.beurt >= beurten.length) return FQ.rondeKlaar(this.i);
      const b = (this.b = beurten[d.beurt]), t = FQ.team(b.team), L = d.lopend;
      if (!this.fase) this.fase = L ? 'tijd' : 'klaar';
      if (this.fase === 'tijd' && L && L.huidig) { (d.rijen[b.team] = d.rijen[b.team] || []).unshift(L.huidig); L.huidig = null; FQ.bewaar(); }
      const totaal = s.seconden * 1000;
      let midden;
      if (this.fase === 'klaar') {
        midden = `<div class="tweekol"><div class="aankondiging" style="--k:${e(t.kleur)}"><p class="boven">Beurt ${d.beurt + 1} van ${beurten.length}</p>${FQ.chip(t)}
          ${FQ.ava(b.lid, 'groot')}<h2>${e(b.lid || 'Iemand uit het team')} raadt</h2>
          <p class="draai">${e(b.lid || 'De rader')}: ga met je rug naar de tv staan. De rest van ${e(t.naam)} legt uit en klikt door op de telefoon. Starten kan ook op de telefoon.</p>
          <button class="knop primair groot" data-act="start">Start ${FQ.fmtTijd(totaal)} <kbd>spatie</kbd></button></div>
          ${FQ.qrBlok('Telefoon', 'Het team dat speelt, bedient de telefoon. Scan en kies je naam.')}</div>`;
      } else if (this.fase === 'loopt') {
        midden = `<div class="wie">
          <div class="naamkaart" style="--k:${e(t.kleur)}">${L.huidig ? `<span>${e(L.huidig)}</span>` : '<span class="leeg">Geen namen meer</span>'}</div>
          <div class="zijkant">${FQ.klokHtml(this.timer ? this.timer.rest : totaal, totaal)}<p class="teller"><b>${L.geraden.length}</b> geraden</p></div>
          <div class="rij midden"><button class="knop groot" id="pasknop" data-act="over" ${this.pasOver() > 0 ? 'disabled' : ''}>${this.pasTekst()}</button><button class="knop goed groot" data-act="geraden">Geraden! <kbd>→</kbd></button></div></div>`;
      } else {
        const tel = L.geraden.length - L.af.length;
        midden = `<div class="aankondiging"><p class="tijdop">Tijd!</p><p>${e(b.lid)} raadde deze namen. Klik een naam aan als die toch niet goed was (kan ook op de telefoon).</p>
          <div class="lijstjes">${L.geraden.map((n, k) => `<button class="tag${L.af.includes(k) ? ' af' : ''}" data-act="schrap" data-k="${k}">${e(n)}</button>`).join('') || '<p>Geen namen geraden.</p>'}</div>
          <button class="knop primair groot" data-act="bevestig">${mv(tel * s.puntPerNaam, 'punt', 'punten')} geven <kbd>enter</kbd></button></div>`;
      }
      FQ.app.innerHTML = kop(this.i, `${FQ.chip(t)} ${FQ.ava(b.lid, 'klein')}<span>${e(b.lid)} raadt</span>`) + `<main class="spel">${midden}</main>` + rondeStand(this.i);
      FQ.net.zend();
    },
    /* Passen mag pas PAS_NA seconden nadat een naam in beeld kwam. */
    nieuweNaam() { this.sinds = Date.now(); this.nr = (this.nr || 0) + 1; },
    pasOver() { return Math.max(0, PAS_NA * 1000 - (Date.now() - (this.sinds || 0))); },
    pasTekst() { const o = this.pasOver(); return o > 0 ? `Overslaan kan over ${Math.ceil(o / 1000)} s` : 'Overslaan <kbd>←</kbd>'; },
    werkPasBij() {
      const k = document.getElementById('pasknop');
      if (!k) return;
      const uit = this.pasOver() > 0;
      if (k.disabled !== uit || uit) { k.disabled = uit; k.innerHTML = this.pasTekst(); }
    },
    staat() {
      const r = FQ.inh.rondes[this.i], d = this.d, b = this.b;
      if (!d || !b) return null;
      return {
        modus: 'wieishet',
        spelers: FQ.alleSpelers(),
        teamId: b.team,
        teamNaam: FQ.team(b.team).naam,
        rader: b.lid,
        fase: this.fase,
        nr: this.nr || 0,
        beurt: d.beurt,
        geraden: d.lopend ? d.lopend.geraden.length : 0,
        lijst: this.fase === 'tijd' && d.lopend ? d.lopend.geraden : [],
        af: this.fase === 'tijd' && d.lopend ? d.lopend.af : [],
        punt: r.inst.puntPerNaam,
        pasOver: this.fase === 'loopt' ? this.pasOver() : 0,
        pasNa: PAS_NA,
      };
    },
    rol(id) {
      const p = FQ.alleSpelers().find((x) => x.id === id);
      if (!p || !this.b || p.teamId !== this.b.team) return 'kijker';
      return p.naam === this.b.lid ? 'rader' : 'bediener';
    },
    persoonlijk(id) { return { rol: this.rol(id) }; },
    actie(id, m) {
      const rol = this.rol(id);
      if (rol === 'kijker') return;
      // Starten mag iedereen uit het spelende team (ook de rader, als die als enige een telefoon heeft).
      if (m.t === 'start') { if (this.fase === 'klaar' && Number(m.beurt) === this.d.beurt) this.act.start.call(this); return; }
      if (rol !== 'bediener') return;
      if (this.fase === 'tijd' && Number(m.beurt) === this.d.beurt) {
        if (m.t === 'schrap') this.act.schrap.call(this, { dataset: { k: m.k } });
        else if (m.t === 'bevestig') this.act.bevestig.call(this);
        return;
      }
      if (this.fase !== 'loopt' || Number(m.nr) !== this.nr) return;
      if (m.t === 'goed') this.act.geraden.call(this);
      else if (m.t === 'pas') this.act.over.call(this);
    },
    act: {
      start() {
        const s = FQ.inh.rondes[this.i].inst, d = this.d, totaal = s.seconden * 1000;
        d.lopend = { geraden: [], af: [], huidig: trek(d, this.b.team) };
        this.nieuweNaam();
        FQ.bewaar();
        this.fase = 'loopt';
        this.timer = new FQ.Timer(s.seconden, {
          tik: (ms) => { FQ.zetKlok(ms, totaal); this.werkPasBij(); },
          einde: () => { this.fase = 'tijd'; FQ.geluid.gong(); this.render(); },
        });
        this.render();
        this.timer.start();
      },
      geraden() {
        const L = this.d.lopend;
        if (this.fase !== 'loopt' || !L.huidig) return;
        L.geraden.push(L.huidig);
        L.huidig = trek(this.d, this.b.team);
        this.nieuweNaam();
        FQ.geluid.goed();
        FQ.bewaar();
        if (!L.huidig) { this.timer.stop(); this.fase = 'tijd'; }
        this.render();
      },
      over() {
        const L = this.d.lopend;
        if (this.fase !== 'loopt' || !L.huidig || this.pasOver() > 0) return;
        const oud = L.huidig; // eerst een nieuwe naam pakken, dan pas de overgeslagen naam achteraan zetten
        L.huidig = trek(this.d, this.b.team);
        this.d.rijen[this.b.team].push(oud);
        if (!L.huidig) L.huidig = trek(this.d, this.b.team);
        this.nieuweNaam();
        FQ.bewaar();
        this.render();
      },
      schrap(el) {
        const L = this.d.lopend, k = Number(el.dataset.k), j = L.af.indexOf(k);
        if (j >= 0) L.af.splice(j, 1);
        else L.af.push(k);
        FQ.bewaar();
        this.render();
      },
      bevestig() {
        const s = FQ.inh.rondes[this.i].inst, d = this.d, L = d.lopend;
        const goed = L.geraden.filter((_, k) => !L.af.includes(k));
        FQ.geefPunten(this.i, this.b.team, goed.length * s.puntPerNaam, `Wie is het? – ${this.b.lid}`);
        d.resultaten.push({ team: this.b.team, lid: this.b.lid, geraden: goed });
        d.beurt++;
        d.lopend = null;
        FQ.bewaar();
        this.fase = 'klaar';
        this.timer = null;
        this.render();
      },
    },
    toets(ev) {
      const k = ev.key;
      if (this.fase === 'loopt') {
        if (k === 'ArrowRight' || k === ' ' || k === 'Enter') { ev.preventDefault(); this.act.geraden.call(this); }
        else if (k === 'ArrowLeft' || k === 's') this.act.over.call(this);
      } else if (k === ' ' || k === 'Enter') {
        ev.preventDefault();
        if (this.fase === 'klaar') this.act.start.call(this);
        else this.act.bevestig.call(this);
      }
    },
    weg() { this.timer?.stop(); FQ.net.loslaten(); },
  };

  /* ================= INGEZOOMD ================= */
  FQ.rondes.foto = {
    begin: () => ({ cyclus: [], kiezer: null, speler: null, cat: null, foto: 0, gespeeld: [], onthul: null }),
    uitleg(r) {
      const s = r.inst;
      return `<p>Elke foto begint <b>${s.startZoom}× ingezoomd</b> en zoomt in ${s.zoomSeconden} seconden langzaam uit. Weet je het? Roep het! Hoe eerder goed, hoe meer punten: van <b>${s.maxPunten}</b> naar <b>${s.minPunten}</b>.</p>
        <p>Fout geraden? Dan doet je team niet meer mee voor die foto. <b>Het team dat achteraan staat kiest als eerste een categorie</b>, daarna het volgende team.${s.wieSpeelt === 'kiezer' ? ' Alleen het team dat de categorie koos, mag raden.' : ' Alle teams mogen meeraden.'}</p>`;
    },
    check(r) {
      const w = [];
      const vol = r.categorieen.filter((c) => c.fotos.length);
      if (!vol.length) w.push("Er zijn nog geen foto's toegevoegd.");
      else if (vol.length !== FQ.inh.teams.length) w.push(`Er zijn ${vol.length} categorieën met foto's en ${FQ.inh.teams.length} teams. Het idee is evenveel categorieën als teams.`);
      r.categorieen.forEach((c) => c.fotos.forEach((f) => { if (!f.antwoord) w.push(`Een foto in "${c.naam}" heeft nog geen antwoord.`); }));
      return w;
    },
  };

  FQ.views.r_foto = {
    render(i) {
      if (i !== undefined) { this.i = i; this.fase = null; this.stopAnim(); }
      const r = (this.r = FQ.inh.rondes[this.i]), d = (this.d = FQ.st.rondes[this.i].data), s = r.inst;
      if (d.onthul) this.fase = 'onthul';
      else if (d.cat === null) {
        const over = r.categorieen.map((c, k) => k).filter((k) => !d.gespeeld.includes(k) && r.categorieen[k].fotos.length);
        if (!over.length) return FQ.rondeKlaar(this.i);
        if (!d.kiezer || !FQ.inh.teams.some((t) => t.id === d.kiezer)) {
          let kand = FQ.inh.teams.filter((t) => !d.cyclus.includes(t.id));
          if (!kand.length) { d.cyclus = []; kand = FQ.inh.teams; }
          const sc = FQ.scores(), laag = Math.min(...kand.map((t) => sc[t.id]));
          const k = FQ.schud(kand.filter((t) => sc[t.id] === laag));
          d.kiezer = k[0].id;
          FQ.bewaar();
        }
        this.fase = 'kies';
      } else if (!['zoom', 'antwoord'].includes(this.fase)) this.fase = 'klaar';

      let midden = '', info = '';
      if (this.fase === 'kies') {
        const t = FQ.team(d.kiezer);
        midden = `<div class="aankondiging" style="--k:${e(t.kleur)}">${FQ.chip(t)}<h2>${e(t.naam)} staat het verst achter en kiest een categorie</h2>
          <div class="categorieen">${r.categorieen.map((c, k) => (c.fotos.length ? `<button class="cat${d.gespeeld.includes(k) ? ' gespeeld' : ''}" data-act="kies" data-k="${k}" ${d.gespeeld.includes(k) ? 'disabled' : ''}><b>${e(c.naam || 'Categorie ' + (k + 1))}</b><small>${mv(c.fotos.length, 'foto', "foto's")}</small></button>` : '')).join('')}</div></div>`;
      } else {
        const c = r.categorieen[d.cat], f = c.fotos[d.foto], kiezer = FQ.team(d.speler);
        info = `<span>${e(c.naam)} · foto ${d.foto + 1} van ${c.fotos.length}</span> ${FQ.chip(kiezer)}`;
        const toonTeams = s.wieSpeelt === 'kiezer' ? [kiezer] : FQ.inh.teams;
        const geblokt = this.geblokt || [];
        if (this.fase === 'onthul') {
          const o = d.onthul, wt = o.team ? FQ.team(o.team) : null;
          midden = `<div class="foto-spel"><div class="fotoframe"><img class="volfoto" alt="" data-ref="${e(f.img)}"></div>
            <div class="zijkant"><p class="boven">Het antwoord</p><h2 class="antwoord">${e(f.antwoord || '(geen antwoord ingevuld)')}</h2>
            ${wt ? `<p>${FQ.chip(wt)} +${o.punten}</p>` : '<p>Niemand had het goed.</p>'}
            <button class="knop primair groot" data-act="volgende">Volgende <kbd>spatie</kbd></button></div></div>`;
        } else {
          midden = `<div class="foto-spel"><div class="fotoframe"><div class="zoomvenster"><img class="zoomfoto" alt="" data-ref="${e(f.img)}" style="transform-origin:${f.fx ?? 50}% ${f.fy ?? 50}%;transform:scale(${s.startZoom})"></div>${this.fase === 'klaar' ? '<div class="sluier"><button class="knop primair groot" data-act="start">Start het uitzoomen <kbd>spatie</kbd></button></div>' : ''}</div>
            <div class="zijkant"><p class="boven">Nu waard</p><p class="waard"><b id="waard">${this.punten()}</b> punten</p>
            ${this.fase === 'antwoord'
              ? `<div class="antwoorder" style="--k:${e(FQ.team(this.antwoorder).kleur)}"><b>${e(FQ.team(this.antwoorder).naam)}</b> antwoordt…</div><div class="rij"><button class="knop goed groot" data-act="goed">Goed <kbd>G</kbd></button><button class="knop fout groot" data-act="fout">Fout <kbd>F</kbd></button></div>`
              : `<p class="klein">Wie roept het antwoord?</p><div class="teamknoppen">${toonTeams.map((t) => `<button class="knop teamknop" style="--k:${e(t.kleur)}" data-act="team" data-team="${e(t.id)}" ${geblokt.includes(t.id) || this.fase !== 'zoom' ? 'disabled' : ''}><kbd>${FQ.inh.teams.indexOf(t) + 1}</kbd>${e(t.naam)}</button>`).join('')}</div>
                 <button class="knop stil" data-act="niemand" ${this.fase !== 'zoom' ? 'disabled' : ''}>Niemand weet het, laat zien <kbd>N</kbd></button>`}
            </div></div>`;
        }
      }
      FQ.app.innerHTML = kop(this.i, info) + `<main class="spel">${midden}</main>` + rondeStand(this.i);
      const im = $('.zoomfoto') || $('.volfoto');
      if (im) im.onload = () => this.pasAan(im);
      FQ.vulAfbeeldingen(FQ.app);
      this.zetZoom();
    },
    /* Foto passend maken in het kader, zodat inzoomen op het gekozen punt klopt. */
    pasAan(im) {
      const kader = im.closest('.fotoframe');
      if (!kader) return;
      const a = im.naturalWidth && im.naturalHeight ? im.naturalWidth / im.naturalHeight : 4 / 3;
      const w = Math.min(kader.clientWidth, kader.clientHeight * a);
      Object.assign(im.style, { width: w + 'px', height: w / a + 'px', maxWidth: 'none', maxHeight: 'none' });
    },
    punten() {
      const s = FQ.inh.rondes[this.i].inst, p = Math.min(1, this.p || 0);
      return Math.round(s.maxPunten - (s.maxPunten - s.minPunten) * p);
    },
    zetZoom() {
      const im = $('.zoomfoto');
      if (!im) return;
      const s = FQ.inh.rondes[this.i].inst, p = Math.min(1, this.p || 0);
      im.style.transform = `scale(${Math.pow(Math.max(1, s.startZoom), 1 - p)})`;
      const w = $('#waard');
      if (w) w.textContent = this.punten();
    },
    loop() {
      const s = FQ.inh.rondes[this.i].inst;
      this.t0 = performance.now() - (this.p || 0) * s.zoomSeconden * 1000;
      const stap = (t) => {
        if (this.fase !== 'zoom') return;
        this.p = Math.min(1, (t - this.t0) / (s.zoomSeconden * 1000));
        this.zetZoom();
        if (this.p < 1) this.raf = requestAnimationFrame(stap);
      };
      this.raf = requestAnimationFrame(stap);
    },
    stopAnim() { cancelAnimationFrame(this.raf); },
    magRaden(tid) {
      const s = FQ.inh.rondes[this.i].inst;
      return !(this.geblokt || []).includes(tid) && (s.wieSpeelt !== 'kiezer' || tid === this.d.speler);
    },
    act: {
      kies(el) {
        const d = this.d;
        d.cat = Number(el.dataset.k);
        d.foto = 0;
        d.speler = d.kiezer;
        d.cyclus.push(d.kiezer);
        d.kiezer = null;
        FQ.bewaar();
        this.fase = 'klaar';
        this.render();
      },
      start() {
        this.fase = 'zoom';
        this.p = 0;
        this.geblokt = [];
        this.render();
        this.loop();
      },
      team(el) {
        const tid = el.dataset.team;
        if (this.fase !== 'zoom' || !this.magRaden(tid)) return;
        this.stopAnim();
        this.antwoorder = tid;
        this.fase = 'antwoord';
        FQ.geluid.buzz();
        this.render();
      },
      goed() {
        if (this.fase !== 'antwoord') return;
        const pt = this.punten(), c = this.r.categorieen[this.d.cat];
        FQ.geefPunten(this.i, this.antwoorder, pt, `Ingezoomd – ${c.naam}`);
        this.d.onthul = { team: this.antwoorder, punten: pt };
        FQ.bewaar();
        FQ.geluid.goed();
        this.render();
      },
      fout() {
        if (this.fase !== 'antwoord') return;
        this.geblokt.push(this.antwoorder);
        FQ.geluid.fout();
        const s = FQ.inh.rondes[this.i].inst;
        const over = (s.wieSpeelt === 'kiezer' ? [FQ.team(this.d.speler)] : FQ.inh.teams).filter((t) => this.magRaden(t.id));
        if (!over.length) return this.act.niemand.call(this);
        this.fase = 'zoom';
        this.render();
        this.loop();
      },
      niemand() {
        this.stopAnim();
        this.d.onthul = { team: null, punten: 0 };
        FQ.bewaar();
        this.render();
      },
      volgende() {
        const d = this.d;
        d.onthul = null;
        d.foto++;
        this.p = 0;
        this.fase = null;
        if (d.foto >= this.r.categorieen[d.cat].fotos.length) {
          d.gespeeld.push(d.cat);
          d.cat = null;
        }
        FQ.bewaar();
        this.render();
      },
    },
    toets(ev) {
      const k = ev.key.toLowerCase();
      if (k === ' ' || k === 'enter') {
        ev.preventDefault();
        if (this.fase === 'klaar') this.act.start.call(this);
        else if (this.fase === 'onthul') this.act.volgende.call(this);
        else if (this.fase === 'antwoord' && k === 'enter') this.act.goed.call(this);
      } else if (/^[1-9]$/.test(k) && this.fase === 'zoom') {
        const t = FQ.inh.teams[Number(k) - 1];
        if (t) this.act.team.call(this, { dataset: { team: t.id } });
      } else if (k === 'g') this.act.goed.call(this);
      else if (k === 'f') this.act.fout.call(this);
      else if (k === 'n' && this.fase === 'zoom') this.act.niemand.call(this);
    },
    weg() { this.stopAnim(); },
  };

  /* ================= VRIJ ONDERDEEL ================= */
  FQ.rondes.vrij = {
    begin: () => ({ punten: {} }),
    uitleg: (r) => (r.uitleg ? `<p>${e(r.uitleg).replace(/\n/g, '<br>')}</p>` : '<p>Dit onderdeel vul je zelf in. Speel het spel en geef daarna de punten per team.</p>'),
  };
  FQ.views.r_vrij = {
    render(i) {
      if (i !== undefined) this.i = i;
      const r = FQ.inh.rondes[this.i], d = (this.d = FQ.st.rondes[this.i].data);
      FQ.app.innerHTML = kop(this.i) + `<main class="spel"><div class="vrij">
        ${r.uitleg ? `<div class="uitleg">${FQ.rondes.vrij.uitleg(r)}</div>` : ''}
        <div class="vrij-teams">${FQ.inh.teams.map((t) => `<div class="vrij-team" style="--k:${e(t.kleur)}"><b>${e(t.naam)}</b><span class="groot-getal">${d.punten[t.id] || 0}</span><div class="rij midden">${[-1, 1, 5].map((n) => `<button class="knop" data-act="pas" data-team="${e(t.id)}" data-n="${n}">${n > 0 ? '+' + n : n}</button>`).join('')}</div></div>`).join('')}</div>
        <button class="knop primair groot" data-act="klaar">Punten geven en afronden</button></div></main>`;
    },
    act: {
      pas(el) {
        const p = this.d.punten;
        p[el.dataset.team] = Math.max(0, (p[el.dataset.team] || 0) + Number(el.dataset.n));
        FQ.bewaar();
        this.render();
      },
      klaar() {
        const r = FQ.inh.rondes[this.i];
        FQ.wisRondePunten(this.i);
        FQ.inh.teams.forEach((t) => FQ.geefPunten(this.i, t.id, this.d.punten[t.id] || 0, r.titel));
        FQ.rondeKlaar(this.i);
      },
    },
  };

  /* ================= SNELHEIDSFINALE ================= */
  FQ.rondes.finale = {
    begin(r) {
      const sp = FQ.rondes.finale.standaard(r);
      const n = FQ.rondes.finale.vragen(r).length;
      return { fase: 'opzet', spelers: sp, volgorde: sp.map((s) => s.id), plaats: {}, ronde: 1, vraag: n ? (FQ.finaleVanaf() % n) - 1 : -1 };
    },
    standaard(r) {
      const k = Math.max(1, r.inst.spelersPerTeam), sc = FQ.scores();
      const teams = [...FQ.inh.teams].sort((a, b) => sc[b.id] - sc[a.id]), uit = [];
      for (let n = 0; n < k; n++) teams.forEach((t) => uit.push({ id: t.id + '~' + n, team: t.id, naam: t.leden[n] || `${t.naam} ${n + 1}` }));
      return uit;
    },
    punten: (r) => String(r.inst.punten).split(/[,;\s]+/).filter(Boolean).map((n) => Number(n) || 0),
    vragen: (r) => r.vragen.map((l) => { const [v, ...a] = String(l).split('|'); return { v: v.trim(), a: a.join('|').trim() }; }).filter((q) => q.v),
    uitleg(r) {
      const s = r.inst, p = FQ.rondes.finale.punten(r);
      return `<p>Elk team stuurt <b>${mv(Math.max(1, s.spelersPerTeam), 'speler', 'spelers')}</b> naar voren, met de telefoon als buzzer. De vraag staat op de tv. <b>Wie het eerst drukt, mag antwoorden.</b></p>
        <p>Goed = één plek omhoog. Fout = één plek omlaag. Na <b>${FQ.fmtTijd(s.seconden * 1000)}</b> valt de speler op de onderste plek af. Dat gaat door tot er één over is.</p>
        <p>Punten per eindplek: ${p.map((n, k) => `<b>${k + 1}e</b> ${n}`).join(' · ')}.</p>`;
    },
    check(r) {
      const w = [], n = FQ.rondes.finale.vragen(r).length, sp = FQ.inh.teams.length * Math.max(1, r.inst.spelersPerTeam);
      const perMin = r.inst.klokStopt ? 20 : 8, nodig = Math.ceil((r.inst.seconden / 60) * perMin) * (sp - 1);
      const vanaf = FQ.finaleVanaf() % Math.max(1, n), over = n - vanaf;
      if (over < nodig) w.push(`Er ${over === 1 ? 'is' : 'zijn'} nog ${over} nieuwe ${over === 1 ? 'vraag' : 'vragen'}${vanaf ? ` (vanaf vraag ${vanaf + 1})` : ''}. Reken op ongeveer ${nodig} vragen (zo'n ${perMin} per minuut${r.inst.klokStopt ? ' als de klok stopt tijdens het antwoorden' : ''}).`);
      if (FQ.rondes.finale.punten(r).length < sp) w.push(`Er zijn ${sp} finalisten maar maar ${FQ.rondes.finale.punten(r).length} puntwaarden; de rest krijgt 0.`);
      return w;
    },
  };

  FQ.views.r_finale = {
    render(i) {
      if (i !== undefined) {
        this.i = i;
        this.timer?.stop();
        this.timer = null;
        this.sub = null;
        const d = FQ.st.rondes[i].data;
        if (d.fase === 'spel') d.fase = 'start'; // na herladen: ronde opnieuw
        FQ.net.staatFn = () => this.staat();
        FQ.net.onBuzz = (pid, ht, nu) => this.buzz(pid, ht, nu);
        FQ.net.onWijziging = () => this.netWijziging();
        FQ.net.start();
      }
      const r = (this.r = FQ.inh.rondes[this.i]), d = (this.d = FQ.st.rondes[this.i].data), s = r.inst;
      const sp = (id) => d.spelers.find((x) => x.id === id) || { naam: '?', team: '' };
      const verb = FQ.net.verbonden();
      const ladder = () => `<ol class="ladder">${d.volgorde.map((id, n) => {
          const p = sp(id), t = FQ.team(p.team);
          return `<li data-flip="${e(id)}" style="--k:${e(t.kleur)}" class="${this.winnaar === id && this.sub !== 'vraag' ? 'aan' : ''}${(this.geblokt || []).includes(id) ? ' geblokt' : ''}">
            <span class="plek">${n + 1}</span>${FQ.ava(p.naam)}<span class="tn"><b>${e(p.naam)}</b><small>${e(t.naam)}</small></span>
            ${d.fase === 'opzet' ? `<span class="pijlen"><button class="knop stil klein" data-act="op" data-id="${e(id)}" aria-label="Omhoog">▲</button><button class="knop stil klein" data-act="neer" data-id="${e(id)}" aria-label="Omlaag">▼</button></span>` : ''}
            <span class="bron">${verb.has(id) ? 'telefoon' : ''} <kbd>${d.spelers.indexOf(p) + 1}</kbd></span></li>`;
        }).join('')}${Object.entries(d.plaats).filter(([id]) => !d.volgorde.includes(id)).sort((a, b) => a[1] - b[1]).map(([id, pl]) => `<li class="af" style="--k:${e(FQ.team(sp(id).team).kleur)}" data-flip="${e(id)}"><span class="plek">${pl}</span>${FQ.ava(sp(id).naam)}<span class="tn"><b>${e(sp(id).naam)}</b><small>afgevallen</small></span></li>`).join('')}</ol>`;

      let midden = '';
      if (d.fase === 'opzet') {
        midden = `<div class="opzet">
          <div><h2>Finalisten</h2><p class="klein">Kies per team wie er naar voren komt en zet ze in de startvolgorde (bovenaan = beste plek).</p>
            <div class="kiezers">${d.spelers.map((p) => { const t = FQ.team(p.team); return `<label style="--k:${e(t.kleur)}"><span class="stip"></span><select data-speler="${e(p.id)}">${[...new Set([...t.leden, p.naam])].map((n) => `<option ${n === p.naam ? 'selected' : ''}>${e(n)}</option>`).join('')}</select></label>`; }).join('')}</div>
            ${ladder()}
            <button class="knop stil" data-act="herstel">Standaard finalisten</button></div>
          <div>${FQ.qrBlok('Buzzers', 'Scan met de telefoon en kies je naam.')}
            <p class="klein">Geen telefoon? Spelers kunnen ook op de cijfertoetsen van deze laptop drukken.</p></div>
          </div>
          <div class="rij midden"><button class="knop primair groot" data-act="naarStart">Finale beginnen</button></div>`;
      } else if (d.fase === 'start') {
        midden = `<div class="finale"><div class="links">${ladder()}</div><div class="midden-kol aankondiging">
          <p class="boven">Ronde ${d.ronde} · nog ${d.volgorde.length} spelers</p><h2>Na ${FQ.fmtTijd(s.seconden * 1000)} valt wie onderaan staat af</h2>
          <button class="knop primair groot" data-act="startRonde">Start de klok <kbd>spatie</kbd></button></div></div>`;
      } else if (d.fase === 'spel') {
        const vr = FQ.rondes.finale.vragen(r)[d.vraag] || { v: 'Geen vragen meer', a: '' };
        const w = this.winnaar ? sp(this.winnaar) : null, wt = w ? FQ.team(w.team) : null;
        const t0 = this.buzzes?.[0]?.ht;
        midden = `<div class="finale"><div class="links">${ladder()}</div><div class="midden-kol">
          <div class="vraagkop">${FQ.klokHtml(this.timer ? this.timer.rest : s.seconden * 1000, s.seconden * 1000)}<p class="boven">Vraag ${d.vraag + 1}${this.tijdIsOp ? ' · <b>tijd is op</b>' : ''}</p></div>
          <p class="vraag">${e(vr.v)}</p>
          ${this.sub === 'vraag' ? '<p class="druk">Druk op je buzzer!</p>' : ''}
          ${w && this.sub !== 'vraag' ? `<div class="antwoorder" style="--k:${e(wt.kleur)}">${FQ.ava(w.naam)}<b>${e(w.naam)}</b> drukte als eerste</div>` : ''}
          ${this.buzzes?.length > 1 && this.sub !== 'vraag' ? `<p class="klein">${this.buzzes.slice(1, 4).map((b) => `${e(sp(b.pid).naam)} +${((b.ht - t0) / 1000).toFixed(2).replace('.', ',')} s`).join(' · ')}</p>` : ''}
          ${this.toonAntwoord || this.sub === 'uitslag' ? `<p class="antwoord">${e(vr.a)}</p>` : ''}
          ${this.oordeel && this.sub === 'uitslag' ? `<p class="oordeel ${this.oordeel}">${this.oordeel === 'goed' ? 'Goed! Eén plek omhoog' : this.oordeel === 'fout' ? 'Fout, één plek omlaag' : 'Niemand'}</p>` : ''}
          <div class="rij midden">${this.sub === 'vraag'
            ? '<button class="knop" data-act="niemand">Niemand / volgende <kbd>N</kbd></button>'
            : this.sub === 'gedrukt'
              ? `<button class="knop goed groot" data-act="goed">Goed <kbd>G</kbd></button><button class="knop fout groot" data-act="fout">Fout <kbd>F</kbd></button>${this.toonAntwoord ? '' : '<button class="knop stil" data-act="antwoord">Toon antwoord <kbd>A</kbd></button>'}`
              : `<button class="knop primair groot" data-act="verder">${this.tijdIsOp ? 'Wie valt af?' : 'Volgende vraag'} <kbd>spatie</kbd></button>`}</div>
          </div></div>`;
      } else if (d.fase === 'af') {
        const p = sp(this.afgevallen || d.laatsteAf), pl = d.plaats[p.id] || '';
        midden = `<div class="finale"><div class="links">${ladder()}</div><div class="midden-kol aankondiging" style="--k:${e(FQ.team(p.team).kleur)}">
          <p class="boven">Einde ronde ${d.ronde}</p>${FQ.ava(p.naam, 'groot')}<h2>${e(p.naam)} valt af</h2><p>Plek ${pl} · ${mv(FQ.rondes.finale.punten(r)[pl - 1] || 0, 'punt', 'punten')} voor ${e(FQ.team(p.team).naam)}</p>
          <button class="knop primair groot" data-act="volgendeRonde">Volgende ronde <kbd>spatie</kbd></button></div></div>`;
      } else if (d.fase === 'einde') {
        const pt = FQ.rondes.finale.punten(r);
        const rij = Object.entries(d.plaats).sort((a, b) => a[1] - b[1]);
        midden = `<div class="aankondiging"><p class="boven">De finale is voorbij</p>${FQ.ava(sp(rij[0]?.[0]).naam, 'groot')}<h2>${e(sp(rij[0]?.[0]).naam)} wint de finale!</h2>
          <ol class="podium klein-podium">${rij.map(([id, pl]) => { const p = sp(id), t = FQ.team(p.team); return `<li style="--k:${e(t.kleur)}"><span class="plek">${pl}</span><b>${e(p.naam)}</b><span class="sc">+${pt[pl - 1] || 0}</span><small>${e(t.naam)}</small></li>`; }).join('')}</ol>
          <button class="knop primair groot" data-act="afronden">Punten naar de teams <kbd>spatie</kbd></button></div>`;
      }
      FQ.app.innerHTML = kop(this.i, d.fase === 'spel' || d.fase === 'start' ? `<span>Ronde ${d.ronde}</span>` : '') + `<main class="spel">${midden}</main>`;
    },
    netWijziging() {
      const d = this.d;
      if (!d || !['opzet', 'start'].includes(d.fase)) return;
      if (document.activeElement?.tagName === 'SELECT') return;
      this.render();
    },
    staat() {
      const d = this.d || FQ.st.rondes[this.i]?.data;
      if (!d) return null;
      return {
        modus: 'buzzer',
        titel: FQ.inh.titel,
        spelers: d.spelers.map((p) => ({ id: p.id, sleutel: FQ.sleutel(p.team, p.naam), naam: p.naam, team: FQ.team(p.team).naam, kleur: FQ.team(p.team).kleur })),
        actief: d.volgorde,
        fase: FQ.huidig() === this && d.fase === 'spel' ? (this.sub === 'vraag' ? 'open' : 'dicht') : 'wacht',
        winnaar: this.sub !== 'vraag' ? this.winnaar || null : null,
        geblokt: this.geblokt || [],
        vraag: d.vraag,
      };
    },
    buzz(pid, ht, nu) {
      const d = this.d;
      if (FQ.huidig() !== this || d.fase !== 'spel' || !d.volgorde.includes(pid) || (this.geblokt || []).includes(pid)) return;
      if (this.buzzes.some((b) => b.pid === pid)) return;
      ht = Math.max(this.openTijd, Math.min(ht, nu));
      if (this.sub === 'vraag') {
        this.buzzes.push({ pid, ht });
        if (!this.venster) {
          this.venster = setTimeout(() => {
            this.venster = null;
            this.buzzes.sort((a, b) => a.ht - b.ht);
            this.winnaar = this.buzzes[0].pid;
            this.sub = 'gedrukt';
            if (this.r.inst.klokStopt) this.timer.pauze();
            FQ.geluid.buzz();
            this.render();
            FQ.net.zend();
          }, 160);
        }
      } else if (this.sub === 'gedrukt' && nu - this.openTijd < 60000) {
        this.buzzes.push({ pid, ht });
        this.buzzes.sort((a, b) => a.ht - b.ht);
        this.render();
      }
    },
    volgendeVraag() {
      const d = this.d, n = FQ.rondes.finale.vragen(this.r).length;
      if (this.tijdIsOp) return this.elimineer();
      d.vraag++;
      if (d.vraag >= n) {
        d.vraag = 0;
        FQ.melding('Alle vragen zijn geweest; we beginnen weer bij de eerste.');
      }
      FQ.zetFinaleVanaf(d.vraag + 1);
      this.sub = 'vraag';
      this.buzzes = [];
      this.winnaar = null;
      this.geblokt = [];
      this.toonAntwoord = false;
      this.oordeel = null;
      this.openTijd = Date.now();
      if (this.timer && !this.timer.loopt && !this.timer.klaar) this.timer.start();
      FQ.bewaar();
      this.render();
      FQ.net.zend();
    },
    tijdOp() {
      this.tijdIsOp = true;
      FQ.geluid.gong();
      if (this.sub === 'vraag') {
        clearTimeout(this.venster);
        this.venster = null;
        this.sub = 'uitslag';
        this.oordeel = null;
      }
      this.render();
      FQ.net.zend();
    },
    elimineer() {
      const d = this.d, laatste = d.volgorde[d.volgorde.length - 1];
      d.plaats[laatste] = d.volgorde.length;
      d.volgorde = d.volgorde.slice(0, -1);
      d.laatsteAf = laatste;
      this.afgevallen = laatste;
      this.timer?.stop();
      this.sub = null;
      if (d.volgorde.length <= 1) {
        if (d.volgorde[0]) d.plaats[d.volgorde[0]] = 1;
        d.fase = 'einde';
        const w = d.spelers.find((x) => x.id === d.volgorde[0]);
        if (w) FQ.moment('winst', { titel: `${e(w.naam)} wint de finale!`, tekst: e(FQ.team(w.team)?.naam || ''), namen: [w.naam], kleur: FQ.team(w.team)?.kleur });
        else FQ.geluid.winst();
      } else {
        d.fase = 'af';
        const a = d.spelers.find((x) => x.id === laatste);
        if (a) FQ.moment('verlies', { titel: `${e(a.naam)} ligt eruit`, tekst: `Nog ${d.volgorde.length} spelers over.`, namen: [a.naam], kleur: FQ.team(a.team)?.kleur });
        else FQ.geluid.verlies();
      }
      FQ.bewaar();
      FQ.flip(() => this.render());
      FQ.net.zend();
    },
    schuif(id, richting) {
      const v = this.d.volgorde, k = v.indexOf(id), j = k + richting;
      if (k < 0 || j < 0 || j >= v.length) return;
      [v[k], v[j]] = [v[j], v[k]];
    },
    act: {
      op(el) { FQ.flip(() => { this.schuif(el.dataset.id, -1); FQ.bewaar(); this.render(); }); },
      neer(el) { FQ.flip(() => { this.schuif(el.dataset.id, 1); FQ.bewaar(); this.render(); }); },
      async herstel() {
        if (!(await FQ.vraag('Finalisten en volgorde terugzetten naar de standaard?'))) return;
        FQ.st.rondes[this.i].data = FQ.rondes.finale.begin(this.r);
        FQ.bewaar();
        this.render();
        FQ.net.zend();
      },
      naarStart() {
        this.d.fase = 'start';
        FQ.bewaar();
        this.render();
        FQ.net.zend();
      },
      startRonde() {
        const d = this.d, s = this.r.inst, totaal = s.seconden * 1000;
        d.fase = 'spel';
        this.tijdIsOp = false;
        this.timer = new FQ.Timer(s.seconden, { tik: (ms) => FQ.zetKlok(ms, totaal), einde: () => this.tijdOp() });
        this.volgendeVraag();
      },
      niemand() {
        if (this.sub !== 'vraag') return;
        clearTimeout(this.venster);
        this.venster = null;
        this.sub = 'uitslag';
        this.oordeel = 'niemand';
        this.render();
        FQ.net.zend();
      },
      antwoord() {
        this.toonAntwoord = true;
        this.render();
      },
      goed() {
        if (this.sub !== 'gedrukt') return;
        FQ.geluid.goed();
        this.oordeel = 'goed';
        this.sub = 'uitslag';
        FQ.flip(() => { this.schuif(this.winnaar, -1); FQ.bewaar(); this.render(); });
        FQ.net.zend();
      },
      fout() {
        if (this.sub !== 'gedrukt') return;
        FQ.geluid.fout();
        this.oordeel = 'fout';
        const wie = this.winnaar;
        FQ.flip(() => {
          this.schuif(wie, 1);
          FQ.bewaar();
          if (this.r.inst.naFout === 'opnieuw' && !this.tijdIsOp) {
            this.geblokt.push(wie);
            if (this.d.volgorde.some((id) => !this.geblokt.includes(id))) {
              this.sub = 'vraag';
              this.winnaar = null;
              this.buzzes = [];
              this.openTijd = Date.now();
              if (this.r.inst.klokStopt) this.timer.start();
              this.render();
              FQ.net.zend();
              return;
            }
          }
          this.sub = 'uitslag';
          this.render();
        });
        FQ.net.zend();
      },
      verder() {
        if (this.sub !== 'uitslag') return;
        this.volgendeVraag();
      },
      volgendeRonde() {
        this.d.ronde++;
        this.d.fase = 'start';
        FQ.bewaar();
        this.render();
        FQ.net.zend();
      },
      afronden() {
        const d = this.d, pt = FQ.rondes.finale.punten(this.r), som = {};
        Object.entries(d.plaats).forEach(([id, pl]) => {
          const p = d.spelers.find((x) => x.id === id);
          if (p) som[p.team] = (som[p.team] || 0) + (pt[pl - 1] || 0);
        });
        FQ.wisRondePunten(this.i);
        Object.entries(som).forEach(([tid, n]) => FQ.geefPunten(this.i, tid, n, 'Snelheidsfinale'));
        FQ.rondeKlaar(this.i);
      },
    },
    wijzig(ev) {
      const sel = ev.target.closest('select[data-speler]');
      if (!sel) return;
      const p = this.d.spelers.find((x) => x.id === sel.dataset.speler);
      if (p) p.naam = sel.value;
      FQ.bewaar();
      this.render();
      FQ.net.zend();
    },
    toets(ev) {
      const k = ev.key.toLowerCase(), d = this.d;
      if (/^[1-9]$/.test(k) && d.fase === 'spel') {
        const p = d.spelers[Number(k) - 1];
        if (p) this.buzz(p.id, Date.now(), Date.now());
        return;
      }
      if (k === ' ' || k === 'enter') {
        ev.preventDefault();
        if (d.fase === 'start') this.act.startRonde.call(this);
        else if (d.fase === 'af') this.act.volgendeRonde.call(this);
        else if (d.fase === 'einde') this.act.afronden.call(this);
        else if (d.fase === 'spel' && this.sub === 'uitslag') this.act.verder.call(this);
        else if (d.fase === 'spel' && this.sub === 'gedrukt' && k === 'enter') this.act.goed.call(this);
      } else if (k === 'g') this.act.goed.call(this);
      else if (k === 'f') this.act.fout.call(this);
      else if (k === 'a' && this.sub === 'gedrukt') this.act.antwoord.call(this);
      else if (k === 'n') this.act.niemand.call(this);
    },
    weg() {
      this.timer?.stop();
      clearTimeout(this.venster);
      this.venster = null;
      this.sub = null;
      FQ.net.loslaten();
    },
  };
})();
