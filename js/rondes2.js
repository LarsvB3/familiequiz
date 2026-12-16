'use strict';
/* Spellen waarbij iedereen met de telefoon meedoet: Categorieën bieden en Imposter. */
(function () {
  const FQ = window.FQ;
  const e = FQ.e;
  const mv = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;
  const speler = (id) => FQ.alleSpelers().find((p) => p.id === id) || { id, naam: String(id).split('|').slice(1).join('|') || '?', teamId: String(id).split('|')[0], kleur: '#888', team: '' };
  const spelerChip = (p, extra = '') => `<span class="spchip ${extra}" style="--k:${e(p.kleur)}">${FQ.ava(p.naam, 'klein')}${e(p.naam)}</span>`;

  /* Gedeeld: een spelscherm dat telefoons gebruikt, koppelt zich aan de netwerklaag. */
  function koppel(view) {
    FQ.net.staatFn = () => (FQ.huidig() === view ? view.staat() : null);
    FQ.net.persoonlijkFn = (id) => (FQ.huidig() === view ? view.persoonlijk(id) : {});
    FQ.net.onActie = (id, d) => FQ.huidig() === view && view.actie(id, d);
    FQ.net.onWijziging = () => view.netWijziging?.();
    FQ.net.start();
    setTimeout(() => FQ.net.zend(), 0);
  }
  FQ.koppelNet = koppel;
  /* Opnieuw tekenen zonder dat een open keuzelijst of invoerveld wordt weggegooid. */
  function zachtTekenen(view) {
    if (['SELECT', 'INPUT'].includes(document.activeElement?.tagName)) return;
    view.render();
  }

  /* ================= CATEGORIEËN BIEDEN ================= */
  FQ.rondes.categorie = {
    lijst(r) {
      return r.vragen
        .map((l) => {
          const [naam, ...rest] = String(l).split('|');
          const t = rest.join('|');
          return { naam: naam.trim(), antwoorden: t.split(t.includes(';') ? ';' : ',').map((x) => x.trim()).filter(Boolean) };
        })
        .filter((c) => c.naam)
        .slice(0, Math.max(1, r.inst.aantal));
    },
    begin: () => ({ idx: 0, fase: 'klaar', biedingen: {}, winnaar: null, teller: 0, resultaat: null, resultaten: [] }),
    uitleg(r) {
      const s = r.inst, n = FQ.rondes.categorie.lijst(r).length;
      return `<p>Er komen <b>${n} categorieën</b> voorbij. Iedereen biedt <b>stiekem op zijn telefoon</b> hoeveel antwoorden hij uit die categorie kan noemen. Niemand ziet wat de anderen bieden. Niet overleggen!</p>
        <p>Het hoogste bod moet het waarmaken${s.seconden > 0 ? ` in ${s.seconden} seconden` : ''}. Gehaald: <b>+${s.puntenGehaald}</b> voor je team. Niet gehaald: <b>−${Math.abs(s.puntenMis)}</b>. Bij een gelijk bod wint wie het eerst bood.</p>`;
    },
    check(r) {
      const w = [], n = FQ.rondes.categorie.lijst(r).length;
      if (n < r.inst.aantal) w.push(`Er zijn ${n} categorieën ingevuld, er worden er ${r.inst.aantal} gespeeld.`);
      if (!FQ.alleSpelers().length) w.push('Vul eerst de teamleden in: iedereen kiest straks zijn naam op de telefoon.');
      return w;
    },
  };

  FQ.views.r_categorie = {
    render(i) {
      if (i !== undefined) {
        this.i = i;
        this.timer?.stop();
        this.timer = null;
        koppel(this);
      }
      const r = (this.r = FQ.inh.rondes[this.i]), d = (this.d = FQ.st.rondes[this.i].data), s = r.inst;
      if (!Array.isArray(d.aangevinkt)) d.aangevinkt = [];
      if (typeof d.extra !== 'number') d.extra = Math.max(0, (d.teller || 0) - d.aangevinkt.length);
      const cats = FQ.rondes.categorie.lijst(r);
      if (d.idx >= cats.length) return FQ.rondeKlaar(this.i);
      const c = (this.c = cats[d.idx]), spelers = FQ.alleSpelers(), verb = FQ.net.verbonden();
      const boven = `<p class="boven">Categorie ${d.idx + 1} van ${cats.length}</p>`;
      const w = d.winnaar ? speler(d.winnaar.id) : null;
      let midden;
      if (d.fase === 'klaar' || d.fase === 'bieden') {
        const geboden = Object.keys(d.biedingen);
        midden = `<div class="tweekol"><div class="aankondiging">${boven}<h2 class="catnaam-groot">${e(c.naam)}</h2>
          ${d.fase === 'klaar'
            ? '<p class="draai">Hoeveel kun jij er noemen? Zo meteen bied je op je telefoon.</p><button class="knop primair groot" data-act="open">Bieden openen <kbd>spatie</kbd></button>'
            : `<p class="draai">Bied nu op je telefoon. Niet overleggen!</p>
               <p class="teller"><b>${geboden.length}</b> van ${spelers.length} hebben geboden</p>
               <div class="chips">${spelers.map((p) => spelerChip(p, (d.biedingen[p.id] ? 'klaar' : '') + (verb.has(p.id) ? '' : ' geenfoon'))).join('')}</div>
               <button class="knop primair groot" data-act="sluit">Bieden sluiten <kbd>spatie</kbd></button>
               <details class="handmatig"><summary>Bod invoeren voor iemand zonder telefoon</summary><div class="rij midden"><select id="hbSpeler" aria-label="Speler">${spelers.map((p) => `<option value="${e(p.id)}">${e(p.naam)} (${e(p.team)})</option>`).join('')}</select><input id="hbBod" type="number" min="1" max="99" value="3" aria-label="Bod"><button class="knop" data-act="handbod">Bod opslaan</button></div><p class="klein">Let op: dan ziet iedereen het bod.</p></details>`}
          </div>${FQ.qrBlok('Meedoen', 'Scan met je telefoon en kies je naam.')}</div>`;
      } else {
        const t = w ? FQ.team(w.teamId) : null, bod = d.winnaar?.n || 0;
        const lijst = `<div class="antwoordtegels">${c.antwoorden.map((a) => `<span>${e(a)}</span>`).join('')}</div>`;
        const vinklijst = `<div class="antwoordtegels klik">${c.antwoorden.map((a, k) => `<button class="${d.aangevinkt.includes(k) ? 'aan' : ''}" data-act="vink" data-k="${k}">${e(a)}</button>`).join('')}</div>`;
        const extraRij = `<div class="rij midden extra-rij"><button class="knop stil" data-act="min" ${d.extra > 0 ? '' : 'disabled'}>−1 <kbd>←</kbd></button><span>Andere goede antwoorden (niet op de lijst): <b>${d.extra}</b></span><button class="knop" data-act="plus">+1 <kbd>→</kbd></button></div>`;
        const loopt = s.seconden <= 0 || !!this.timer;
        if (d.fase === 'spelen' && !loopt) {
          midden = `<div class="aankondiging">${boven}<h2 class="catnaam">${e(c.naam)}</h2>
            <div class="bieder" style="--k:${e(t.kleur)}">${FQ.ava(w.naam, 'groot')}<b>${e(w.naam)}</b> biedt <b>${bod}</b><small>${e(t.naam)}</small></div>
            <p class="draai">${e(w.naam)}: ga met je rug naar de tv zitten! Het team van ${e(w.naam)} vinkt de goede antwoorden aan op de telefoon.</p>
            <button class="knop primair groot" data-act="tijd">Start de tijd <kbd>spatie</kbd></button></div>`;
        } else if (d.fase === 'spelen') {
          midden = `<div class="aankondiging catspel">
            <div class="rij midden groot-rij"><div class="bieder klein-bieder" style="--k:${e(t.kleur)}">${FQ.ava(w.naam, 'middel')}<b>${e(w.naam)}</b><small>${e(t.naam)}</small></div>
              <h2 class="catnaam">${e(c.naam)}</h2>
              ${s.seconden > 0 ? FQ.klokHtml(this.timer ? this.timer.rest : s.seconden * 1000, s.seconden * 1000) : ''}
              <p class="stand-bod"><b>${d.teller}</b> van ${bod}</p></div>
            ${vinklijst}${extraRij}
            <button class="knop stil" data-act="stop">Stoppen</button></div>`;
        } else if (d.fase === 'controle') {
          const gehaald = d.teller >= bod;
          midden = `<div class="aankondiging">${boven}<h2 class="catnaam">${e(c.naam)}</h2>
            <p>${e(w.naam)} bood <b>${bod}</b> en noemde er <b>${d.teller}</b>. Klopt dat? Klik een antwoord aan om het aan of uit te zetten.</p>
            ${vinklijst}${extraRij}
            <span class="stand-bod"><b>${d.teller}</b> van ${bod}</span>
            <button class="knop ${gehaald ? 'goed' : 'fout'} groot" data-act="bevestig">${gehaald ? `Gehaald: +${s.puntenGehaald}` : `Niet gehaald: −${Math.abs(s.puntenMis)}`} voor ${e(t.naam)} <kbd>enter</kbd></button></div>`;
        } else {
          const res = d.resultaat || {};
          midden = `<div class="aankondiging">${boven}<h2 class="catnaam">${e(c.naam)}</h2>
            ${res.geen ? '<p class="draai">Niemand heeft geboden.</p>' : `<p class="oordeel ${res.gehaald ? 'goed' : 'fout'}">${e(w.naam)} ${res.gehaald ? 'heeft het gehaald' : 'heeft het niet gehaald'}: ${res.punten > 0 ? '+' : '−'}${Math.abs(res.punten)} voor ${e(t.naam)}</p>`}
            ${lijst}
            <button class="knop primair groot" data-act="volgende">${d.idx + 1 < cats.length ? 'Volgende categorie' : 'Afronden'} <kbd>spatie</kbd></button></div>`;
        }
      }
      FQ.app.innerHTML = FQ.rondeKop(this.i, w && d.fase !== 'bieden' ? `${spelerChip(w)}` : '') + `<main class="spel">${midden}</main>` + FQ.rondeStand(this.i);
    },
    staat() {
      const d = this.d, c = this.c;
      if (!d || !c) return null;
      const w = d.winnaar ? speler(d.winnaar.id) : null;
      return {
        modus: 'bieden',
        spelers: FQ.alleSpelers(),
        fase: d.fase === 'bieden' ? 'open' : d.fase === 'klaar' ? 'wacht' : 'dicht',
        categorie: d.fase === 'klaar' ? '' : c.naam,
        nr: d.idx + 1,
        winnaar: w ? { id: w.id, naam: w.naam, team: w.team, n: d.winnaar.n } : null,
        uitslag: d.fase === 'uitslag' && d.resultaat && !d.resultaat.geen ? (d.resultaat.gehaald ? 'Gehaald!' : 'Niet gehaald') : '',
        speelt: ['spelen', 'controle'].includes(d.fase),
        loopt: this.magVinken(),
        teller: d.teller,
      };
    },
    magVinken() {
      const d = this.d;
      return d.fase === 'controle' || (d.fase === 'spelen' && (this.r.inst.seconden <= 0 || !!this.timer));
    },
    rol(id) {
      const d = this.d;
      if (!d?.winnaar || !['spelen', 'controle'].includes(d.fase)) return null;
      if (id === d.winnaar.id) return 'bieder';
      return speler(id).teamId === speler(d.winnaar.id).teamId ? 'teller' : 'kijker';
    },
    persoonlijk(id) {
      const d = this.d, rol = this.rol(id), uit = { mijnBod: d?.biedingen[id]?.n || null, rol };
      if (rol === 'teller') Object.assign(uit, { antwoorden: this.c.antwoorden, aangevinkt: d.aangevinkt, extra: d.extra });
      return uit;
    },
    /* Een antwoord aan- of uitzetten (vanaf de tv of de telefoon van het team). */
    vink(k, aan) {
      const d = this.d;
      if (!this.magVinken() || !(k >= 0 && k < this.c.antwoorden.length)) return;
      const i = d.aangevinkt.indexOf(k);
      if (aan && i < 0) { d.aangevinkt.push(k); FQ.geluid.goed(); }
      else if (!aan && i >= 0) d.aangevinkt.splice(i, 1);
      else return;
      this.telOp();
    },
    telOp() {
      const d = this.d;
      d.teller = d.aangevinkt.length + d.extra;
      if (d.fase === 'spelen' && d.teller >= d.winnaar.n) {
        this.timer?.stop();
        d.fase = 'controle';
        FQ.geluid.goed();
      }
      FQ.bewaar();
      this.render();
      FQ.net.zend();
    },
    actie(id, m) {
      const d = this.d;
      if (m.t === 'vink' && this.rol(id) === 'teller') return this.vink(Math.round(Number(m.k)), !!m.aan);
      if (m.t === 'extra' && this.rol(id) === 'teller' && this.magVinken()) { d.extra = Math.max(0, d.extra + (m.n > 0 ? 1 : -1)); return this.telOp(); }
      if (m.t !== 'bod' || d.fase !== 'bieden') return;
      const n = Math.round(Number(m.n));
      if (!(n >= 1 && n <= 99)) return;
      d.biedingen[id] = { n, t: Date.now() };
      FQ.bewaar();
      zachtTekenen(this);
      FQ.net.zend();
    },
    netWijziging() {
      if (['klaar', 'bieden'].includes(this.d?.fase)) zachtTekenen(this);
    },
    act: {
      open() {
        this.d.fase = 'bieden';
        this.d.biedingen = {};
        FQ.bewaar();
        this.render();
        FQ.net.zend();
      },
      handbod() {
        const id = document.getElementById('hbSpeler').value, n = document.getElementById('hbBod').value;
        this.actie(id, { t: 'bod', n });
        document.activeElement?.blur();
        this.render();
      },
      sluit() {
        const d = this.d, bod = Object.entries(d.biedingen).sort((a, b) => b[1].n - a[1].n || a[1].t - b[1].t);
        if (!bod.length) {
          d.fase = 'uitslag';
          d.resultaat = { geen: true };
        } else {
          d.winnaar = { id: bod[0][0], n: bod[0][1].n };
          d.teller = 0;
          d.aangevinkt = [];
          d.extra = 0;
          d.fase = 'spelen';
          FQ.geluid.buzz();
        }
        FQ.bewaar();
        this.render();
        FQ.net.zend();
      },
      tijd() {
        const s = this.r.inst, tot = s.seconden * 1000;
        this.timer = new FQ.Timer(s.seconden, {
          tik: (ms) => FQ.zetKlok(ms, tot),
          einde: () => { FQ.geluid.gong(); this.d.fase = 'controle'; FQ.bewaar(); this.render(); FQ.net.zend(); },
        });
        this.render();
        this.timer.start();
        FQ.net.zend();
      },
      vink(el) {
        const k = Number(el.dataset.k);
        this.vink(k, !this.d.aangevinkt.includes(k));
      },
      plus() {
        const d = this.d;
        if (!this.magVinken()) return;
        d.extra++;
        FQ.geluid.goed();
        this.telOp();
      },
      min() {
        const d = this.d;
        if (!this.magVinken() || d.extra <= 0) return;
        d.extra--;
        this.telOp();
      },
      stop() {
        this.timer?.stop();
        this.d.fase = 'controle';
        FQ.bewaar();
        this.render();
        FQ.net.zend();
      },
      bevestig() {
        const d = this.d, s = this.r.inst, w = speler(d.winnaar.id), gehaald = d.teller >= d.winnaar.n;
        const punten = gehaald ? Math.abs(s.puntenGehaald) : -Math.abs(s.puntenMis);
        FQ.geefPunten(this.i, w.teamId, punten, `Bieden: ${this.c.naam} (${w.naam})`);
        d.resultaat = { gehaald, punten };
        d.resultaten.push({ categorie: this.c.naam, speler: w.id, bod: d.winnaar.n, genoemd: d.teller, punten });
        d.fase = 'uitslag';
        FQ.moment(gehaald ? 'winst' : 'verlies', gehaald
          ? { titel: 'Gehaald!', tekst: `${e(w.naam)} noemde er ${d.teller} bij ${e(this.c.naam)}: +${punten} voor ${e(FQ.team(w.teamId).naam)}.`, namen: [w.naam], kleur: FQ.team(w.teamId).kleur }
          : { titel: 'Niet gehaald…', tekst: `${e(w.naam)} bood ${d.winnaar.n} maar kwam tot ${d.teller}: ${punten} voor ${e(FQ.team(w.teamId).naam)}.`, namen: [w.naam], kleur: FQ.team(w.teamId).kleur });
        FQ.bewaar();
        this.render();
        FQ.net.zend();
      },
      volgende() {
        Object.assign(this.d, { idx: this.d.idx + 1, fase: 'klaar', biedingen: {}, winnaar: null, teller: 0, aangevinkt: [], extra: 0, resultaat: null });
        this.timer = null;
        FQ.bewaar();
        this.render();
        FQ.net.zend();
      },
    },
    toets(ev) {
      const k = ev.key, f = this.d.fase;
      if (k === ' ' || k === 'Enter') {
        ev.preventDefault();
        if (f === 'klaar') this.act.open.call(this);
        else if (f === 'bieden') this.act.sluit.call(this);
        else if (f === 'spelen' && this.r.inst.seconden > 0 && !this.timer) this.act.tijd.call(this);
        else if (f === 'controle' && k === 'Enter') this.act.bevestig.call(this);
        else if (f === 'uitslag') this.act.volgende.call(this);
      } else if (k === 'ArrowRight') this.act.plus.call(this);
      else if (k === 'ArrowLeft') this.act.min.call(this);
    },
    weg() {
      this.timer?.stop();
      FQ.net.loslaten();
    },
  };

  /* ================= IMPOSTER ================= */
  FQ.rondes.imposter = {
    paren: (r) => r.vragen.map((l) => String(l).split('|').map((x) => x.trim())).filter((p) => p.length >= 2 && p[0] && p[1]),
    begin: () => ({ fase: 'opzet', mee: null, potjes: [], p: 0, sub: 'start', paar: 0 }),
    /* Verdeel de spelers in groepen van ongeveer 'groep' personen, door elkaar. */
    groepen(ids, r) {
      const min = r.inst.overblijvers + 1;
      let n = Math.max(1, Math.round(ids.length / Math.max(min, r.inst.groep)));
      while (n > 1 && Math.floor(ids.length / n) < min) n--;
      const g = Array.from({ length: n }, () => []);
      FQ.schud(ids).forEach((id, k) => g[k % n].push(id));
      return g;
    },
    uitleg(r) {
      const s = r.inst;
      return `<p>Iedereen krijgt een vraag op de telefoon en typt een kort antwoord. <b>Eén speler, de imposter, krijgt een net andere vraag</b> en weet dat zelf niet.</p>
        <p>De antwoorden komen op de tv. Na <b>${mv(Math.max(1, s.eersteStemNa || 1), 'vraag', 'vragen')}</b> stem je op je telefoon op wie volgens jou de imposter is; wie de meeste stemmen krijgt, ligt eruit. Daarna komt er steeds een nieuwe vraag en stem je opnieuw.</p>
        <p><b>De imposter blijft het hele potje dezelfde persoon.</b> Misschien heeft hij het na een paar vragen door…</p>
        <p>Elke stem op iemand die géén imposter is, kost je team <b>−${s.straf}</b>. Overleeft de imposter tot de laatste ${s.overblijvers}, dan krijgt zijn team <b>+${s.winst}</b>.</p>`;
    },
    check(r) {
      const w = [], n = FQ.alleSpelers().length, paren = FQ.rondes.imposter.paren(r).length;
      if (n < r.inst.overblijvers + 1) w.push(`Er zijn minstens ${r.inst.overblijvers + 1} spelers nodig.`);
      const potjes = Math.max(1, Math.round(n / Math.max(1, r.inst.groep))), perPotje = Math.max(1, r.inst.eersteStemNa || 1) - 1 + Math.max(1, Math.ceil(n / potjes) - r.inst.overblijvers);
      const nodig = potjes * perPotje * Math.max(1, r.inst.herhalen);
      if (paren < nodig) w.push(`Er zijn ${paren} vraagparen; reken op ongeveer ${nodig}.`);
      return w;
    },
  };

  FQ.views.r_imposter = {
    render(i) {
      if (i !== undefined) {
        this.i = i;
        koppel(this);
      }
      const r = (this.r = FQ.inh.rondes[this.i]), d = (this.d = FQ.st.rondes[this.i].data), s = r.inst;
      const alle = FQ.alleSpelers(), verb = FQ.net.verbonden();
      let midden, info = '';
      if (d.fase === 'opzet') {
        const mee = this.mee();
        const groepen = mee.length >= s.overblijvers + 1 ? FQ.rondes.imposter.groepen(mee, r) : [];
        midden = `<div class="tweekol"><div><h2>Wie doen er mee?</h2><p class="klein">Klik een naam aan om iemand over te slaan. Iedereen heeft een telefoon nodig.</p>
          <div class="chips links">${alle.map((p) => `<button class="spchip ${mee.includes(p.id) ? 'klaar' : 'uit'}${verb.has(p.id) ? '' : ' geenfoon'}" style="--k:${e(p.kleur)}" data-act="mee" data-id="${e(p.id)}">${FQ.ava(p.naam, 'klein')}${e(p.naam)}</button>`).join('')}</div>
          <p>${mee.length} spelers${groepen.length ? ` · ${mv(groepen.length * Math.max(1, s.herhalen), 'potje', 'potjes')} van ongeveer ${Math.round(mee.length / groepen.length)} spelers` : ''}. Een naam met stippellijn heeft nog geen telefoon verbonden.</p>
          <button class="knop primair groot" data-act="start" ${groepen.length ? '' : 'disabled'}>Imposter beginnen <kbd>spatie</kbd></button></div>
          ${FQ.qrBlok('Meedoen', 'Scan met je telefoon en kies je naam.')}</div>`;
      } else {
        const pot = d.potjes[d.p];
        if (!pot) return FQ.rondeKlaar(this.i);
        const ronde = pot.rondes[pot.rondes.length - 1], actief = this.actief(pot);
        info = `<span>Potje ${d.p + 1} van ${d.potjes.length}${pot.rondes.length ? ` · vraag ${pot.rondes.length}` : ''}</span>`;
        if (d.sub === 'start') {
          midden = `<div class="aankondiging"><p class="boven">Potje ${d.p + 1} van ${d.potjes.length}</p><h2>Wie is de imposter?</h2>
            <div class="chips">${pot.spelers.map((id) => spelerChip(speler(id), 'klaar')).join('')}</div>
            <p class="draai">Deze spelers: pak je telefoon. Eén van jullie krijgt steeds een net andere vraag, het hele potje lang.</p>
            <p>Na ${mv(this.eersteNa(), 'vraag', 'vragen')} stemmen jullie voor het eerst; daarna na elke nieuwe vraag.</p>
            <button class="knop primair groot" data-act="vraag">Eerste vraag <kbd>spatie</kbd></button></div>`;
        } else if (d.sub === 'antwoord') {
          const n = actief.filter((id) => ronde.antwoorden[id]).length;
          midden = `<div class="aankondiging"><p class="boven">Vraag ${pot.rondes.length}</p><h2>Beantwoord de vraag op je telefoon</h2>
            <p class="teller"><b>${n}</b> van ${actief.length} hebben geantwoord</p>
            <div class="chips">${actief.map((id) => spelerChip(speler(id), ronde.antwoorden[id] ? 'klaar' : '')).join('')}</div>
            <button class="knop primair groot" data-act="toon">Toon de antwoorden <kbd>spatie</kbd></button></div>`;
        } else if (d.sub === 'tussen') {
          midden = `<div class="aankondiging"><p class="boven">Vraag ${pot.rondes.length} · nog niet stemmen</p><h2>De antwoorden</h2>
            ${this.kaarten(pot, actief, null)}
            <p class="draai">Nog ${mv(this.eersteNa() - pot.rondes.length, 'vraag', 'vragen')} voordat jullie stemmen. De imposter blijft dezelfde.</p>
            <button class="knop primair groot" data-act="vraag">Volgende vraag <kbd>spatie</kbd></button></div>`;
        } else if (d.sub === 'stem') {
          const n = actief.filter((id) => ronde.stemmen[id]).length;
          midden = `<div class="aankondiging"><p class="boven">Vraag ${pot.rondes.length}</p><h2>Wie is de imposter? Stem op je telefoon</h2>
            ${this.kaarten(pot, actief, ronde)}
            <p class="teller"><b>${n}</b> van ${actief.length} hebben gestemd</p>
            <button class="knop primair groot" data-act="sluit">Stemmen sluiten <kbd>spatie</kbd></button></div>`;
        } else {
          const uit = speler(ronde.uit), imp = speler(pot.imposter), paar = FQ.rondes.imposter.paren(r);
          const telling = Object.entries(ronde.telling || {}).sort((a, b) => b[1] - a[1]);
          const max = telling[0]?.[1] || 1;
          const straf = Object.entries(ronde.straf || {}).filter(([, n]) => n);
          midden = `<div class="aankondiging"><p class="boven">Vraag ${pot.rondes.length} · uitslag</p>
            <div class="stembalken">${telling.map(([id, n]) => `<div style="--k:${e(speler(id).kleur)}"><span>${FQ.ava(speler(id).naam, 'klein')}${e(speler(id).naam)}</span><i style="width:${(100 * n) / max}%"></i><b>${n}</b></div>`).join('')}</div>
            <h2>${FQ.ava(uit.naam, 'middel')} ${e(uit.naam)} ligt eruit${ronde.loting ? ' (na loting)' : ''}</h2>
            <p class="oordeel ${ronde.uit === pot.imposter ? 'goed' : 'fout'}">${e(uit.naam)} was ${ronde.uit === pot.imposter ? '<b>wel</b>' : 'niet'} de imposter</p>
            ${straf.length ? `<p>Stemmen op een onschuldige: ${straf.map(([tid, n]) => `${FQ.chip(FQ.team(tid))} −${n}`).join(' ')}</p>` : '<p>Niemand stemde op een onschuldige.</p>'}
            ${pot.einde ? `<div class="onthulling"><p class="boven">${pot.einde === 'imposter' ? `De imposter wint! +${s.winst} voor ${e(FQ.team(imp.teamId).naam)}` : 'De groep wint!'}</p>
              ${FQ.ava(imp.naam, 'groot')}<h2>${e(imp.naam)} was de imposter</h2>
              <ul class="paren">${pot.rondes.map((ro) => { const pr = paar[ro.paar] || ['?', '?']; return `<li><span>Iedereen: ${e(pr[1 - ro.impKant])}</span><span>Imposter: ${e(pr[ro.impKant])}</span></li>`; }).join('')}</ul></div>` : ''}
            ${pot.einde ? '' : `<p class="draai">Nog ${actief.length} spelers over. Er komt een nieuwe vraag; <b>de imposter is nog steeds dezelfde persoon</b>.</p>`}
            <button class="knop primair groot" data-act="verder">${pot.einde ? (d.p + 1 < d.potjes.length ? 'Volgend potje' : 'Afronden') : 'Volgende vraag'} <kbd>spatie</kbd></button></div>`;
        }
      }
      FQ.app.innerHTML = FQ.rondeKop(this.i, info) + `<main class="spel">${midden}</main>` + FQ.rondeStand(this.i);
    },
    eersteNa() { return Math.max(1, Math.round(this.r.inst.eersteStemNa || 1)); },
    /* Antwoordkaarten: het nieuwste antwoord groot, eerdere antwoorden van dit potje klein eronder. */
    kaarten(pot, actief, ronde) {
      return `<div class="antwoordkaarten">${actief.map((id) => {
        const p = speler(id), alle = pot.rondes.map((ro) => ro.antwoorden[id] || '–'), laatste = alle.pop();
        return `<div style="--k:${e(p.kleur)}" class="${ronde && ronde.stemmen[id] ? 'gestemd' : ''}"><small>${FQ.ava(p.naam, 'klein')}${e(p.naam)}</small><b>${e(laatste)}</b>${alle.length ? `<ol class="eerder">${alle.map((a, k) => `<li><span>${k + 1}</span>${e(a)}</li>`).join('')}</ol>` : ''}</div>`;
      }).join('')}</div>`;
    },
    mee() {
      const ids = FQ.alleSpelers().map((p) => p.id);
      return this.d.mee ? this.d.mee.filter((id) => ids.includes(id)) : ids;
    },
    actief(pot) {
      return pot.spelers.filter((id) => !pot.uit.includes(id));
    },
    vraagVoor(pot, ronde, id) {
      const paar = FQ.rondes.imposter.paren(this.r)[ronde.paar] || ['', ''];
      return id === pot.imposter ? paar[ronde.impKant] : paar[1 - ronde.impKant];
    },
    staat() {
      const d = this.d;
      if (!d) return null;
      return { modus: 'imposter', spelers: FQ.alleSpelers(), sub: d.fase === 'opzet' ? 'opzet' : d.sub, potje: d.p + 1, potjes: d.potjes.length };
    },
    persoonlijk(id) {
      const d = this.d;
      if (d.fase === 'opzet') return { rol: this.mee().includes(id) ? 'speler' : 'kijker', tekst: this.mee().includes(id) ? 'Je doet mee. Het spel begint zo.' : 'Je doet deze keer niet mee.' };
      const pot = d.potjes[d.p];
      if (!pot) return { rol: 'kijker', tekst: 'Klaar!' };
      if (!pot.spelers.includes(id)) {
        const later = d.potjes.findIndex((p, k) => k > d.p && p.spelers.includes(id));
        return { rol: 'kijker', tekst: later >= 0 ? `Jij speelt in potje ${later + 1}. Kijk nu mee op de tv.` : 'Je kijkt mee op de tv.' };
      }
      const ronde = pot.rondes[pot.rondes.length - 1];
      if (d.sub === 'uitslag' || pot.einde) {
        const uit = speler(ronde.uit), imp = speler(pot.imposter);
        let tekst = `${uit.naam} ligt eruit en was ${ronde.uit === pot.imposter ? 'de imposter!' : 'niet de imposter.'}`;
        if (pot.einde) tekst += ` ${imp.naam} was de imposter. ${pot.einde === 'imposter' ? 'De imposter wint!' : 'De groep wint!'}`;
        if (pot.einde && id === pot.imposter) tekst += ' Jij was de imposter!';
        if (!pot.einde) tekst += ' Er komt een nieuwe vraag; de imposter is nog steeds dezelfde.';
        return { rol: pot.uit.includes(id) && ronde.uit !== id ? 'uit' : 'speler', tekst, ronde: pot.rondes.length };
      }
      if (pot.uit.includes(id)) return { rol: 'uit', tekst: 'Je bent uitgestemd. Kijk mee op de tv.' };
      if (d.sub === 'start') return { rol: 'speler', tekst: 'Jij speelt in dit potje. Kijk naar de tv.' };
      if (d.sub === 'tussen') return { rol: 'speler', tekst: 'Bekijk de antwoorden op de tv. Er komt nog een vraag voordat jullie stemmen.', ronde: pot.rondes.length };
      const uit = {
        rol: 'speler',
        ronde: pot.rondes.length,
        vraag: this.vraagVoor(pot, ronde, id),
        mijnAntwoord: ronde.antwoorden[id] || '',
      };
      if (d.sub === 'stem') {
        uit.kandidaten = this.actief(pot).filter((x) => x !== id).map((x) => ({ id: x, naam: speler(x).naam, kleur: speler(x).kleur }));
        uit.mijnStem = ronde.stemmen[id] || null;
      }
      return uit;
    },
    actie(id, m) {
      const d = this.d;
      if (d.fase !== 'spel') return;
      const pot = d.potjes[d.p], ronde = pot?.rondes[pot.rondes.length - 1];
      if (!ronde || !this.actief(pot).includes(id)) return;
      if (m.t === 'antwoord' && d.sub === 'antwoord') {
        const t = String(m.tekst || '').trim().slice(0, 80);
        if (!t) return;
        ronde.antwoorden[id] = t;
      } else if (m.t === 'stem' && d.sub === 'stem') {
        const op = String(m.op);
        if (op === id || !this.actief(pot).includes(op)) return;
        ronde.stemmen[id] = op;
      } else return;
      FQ.bewaar();
      zachtTekenen(this);
      FQ.net.zend();
    },
    netWijziging() {
      if (this.d?.fase === 'opzet') zachtTekenen(this);
    },
    act: {
      mee(el) {
        const ids = this.mee(), id = el.dataset.id;
        this.d.mee = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
        FQ.bewaar();
        this.render();
        FQ.net.zend();
      },
      start() {
        const d = this.d, r = this.r, mee = this.mee();
        if (mee.length < r.inst.overblijvers + 1) return;
        d.potjes = [];
        for (let h = 0; h < Math.max(1, r.inst.herhalen); h++)
          FQ.rondes.imposter.groepen(mee, r).forEach((g) => d.potjes.push({ spelers: g, imposter: g[Math.floor(Math.random() * g.length)], rondes: [], uit: [], einde: null }));
        d.p = 0;
        d.sub = 'start';
        d.fase = 'spel';
        FQ.bewaar();
        this.render();
        FQ.net.zend();
      },
      vraag() {
        const d = this.d, paren = FQ.rondes.imposter.paren(this.r);
        if (!paren.length) return FQ.melding('Er zijn geen vraagparen ingevuld.');
        if (d.paar >= paren.length) FQ.melding('Alle vragen zijn geweest; ze worden opnieuw gebruikt.');
        d.potjes[d.p].rondes.push({ paar: d.paar % paren.length, impKant: Math.random() < 0.5 ? 0 : 1, antwoorden: {}, stemmen: {} });
        d.paar++;
        d.sub = 'antwoord';
        FQ.bewaar();
        this.render();
        FQ.net.zend();
      },
      toon() {
        const pot = this.d.potjes[this.d.p], gestemd = pot.rondes.some((ro) => ro.uit);
        this.d.sub = !gestemd && pot.rondes.length < this.eersteNa() ? 'tussen' : 'stem';
        FQ.bewaar();
        this.render();
        FQ.net.zend();
      },
      sluit() {
        const d = this.d, s = this.r.inst, pot = d.potjes[d.p], ronde = pot.rondes[pot.rondes.length - 1];
        const actief = this.actief(pot), telling = {};
        actief.forEach((v) => { const op = ronde.stemmen[v]; if (op && actief.includes(op)) telling[op] = (telling[op] || 0) + 1; });
        if (!Object.keys(telling).length) return FQ.melding('Er is nog niet gestemd.');
        const max = Math.max(...Object.values(telling)), top = Object.keys(telling).filter((id) => telling[id] === max);
        ronde.uit = top[Math.floor(Math.random() * top.length)];
        ronde.loting = top.length > 1;
        ronde.telling = telling;
        pot.uit.push(ronde.uit);
        // Elke stem op een onschuldige kost het team van de stemmer punten (de imposter zelf telt niet mee).
        ronde.straf = {};
        actief.forEach((v) => {
          const op = ronde.stemmen[v];
          if (v === pot.imposter || !op || op === pot.imposter) return;
          const tid = speler(v).teamId;
          ronde.straf[tid] = (ronde.straf[tid] || 0) + Math.abs(s.straf);
        });
        Object.entries(ronde.straf).forEach(([tid, n]) => FQ.geefPunten(this.i, tid, -n, 'Imposter: stem op een onschuldige'));
        if (ronde.uit === pot.imposter) {
          pot.einde = 'groep';
          const im = speler(pot.imposter);
          FQ.moment('verlies', { titel: 'Imposter ontmaskerd!', tekst: `${e(im.naam)} was de imposter en is eruit gestemd.`, namen: [im.naam], kleur: im.kleur });
        } else if (this.actief(pot).length <= s.overblijvers) {
          pot.einde = 'imposter';
          FQ.geefPunten(this.i, speler(pot.imposter).teamId, Math.abs(s.winst), `Imposter wint (${speler(pot.imposter).naam})`);
          FQ.geluid.fanfare();
        } else FQ.geluid.fout();
        d.sub = 'uitslag';
        FQ.bewaar();
        this.render();
        FQ.net.zend();
      },
      verder() {
        const d = this.d, pot = d.potjes[d.p];
        if (d.sub !== 'uitslag') return;
        if (pot.einde) {
          d.p++;
          d.sub = 'start';
          FQ.bewaar();
          if (d.p >= d.potjes.length) return FQ.rondeKlaar(this.i);
          this.render();
          FQ.net.zend();
        } else this.act.vraag.call(this);
      },
    },
    toets(ev) {
      if (ev.key !== ' ' && ev.key !== 'Enter') return;
      ev.preventDefault();
      const d = this.d;
      if (d.fase === 'opzet') this.act.start.call(this);
      else if (d.sub === 'start' || d.sub === 'tussen') this.act.vraag.call(this);
      else if (d.sub === 'antwoord') this.act.toon.call(this);
      else if (d.sub === 'stem') this.act.sluit.call(this);
      else if (d.sub === 'uitslag') this.act.verder.call(this);
    },
    weg() {
      FQ.net.loslaten();
    },
  };
})();
