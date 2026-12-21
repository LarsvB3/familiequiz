'use strict';
/* Welkom: uitleg in schermen aan het begin van de avond, met de onthulling van de teams.
   En de schermen bij de slagboom op vakje 90. */
(function () {
  const FQ = window.FQ;
  const e = FQ.e;
  const mv = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;

  const KORT = {
    dertig: 'Leg zoveel mogelijk woorden uit, zonder het woord zelf te zeggen.',
    wieishet: 'Raad bekende namen, met je rug naar de tv.',
    foto: 'Herken wat er op de foto staat terwijl hij langzaam uitzoomt.',
    vrij: 'Een eigen onderdeel van de spelleider.',
    categorie: 'Bied hoeveel je er kunt noemen, en maak het dan waar.',
    imposter: 'Iedereen krijgt dezelfde vraag, op één iemand na. Wie is de imposter?',
    finale: 'De snelheidsfinale: wie het snelst drukt op de telefoon, mag antwoorden.',
  };

  /* ---------- Welkom-schermen ---------- */
  FQ.views.welkom = {
    render(start) {
      if (start !== undefined) {
        this.s = 0;
        this.vorigeS = -1;
        this.bezig = false;
        this.huidig = null;
        // Volgorde van onthullen: om en om uit elk team, binnen een team door elkaar.
        const rijen = FQ.inh.teams.map((t) => FQ.schud(t.leden.map((n) => ({ naam: n, team: t.id }))));
        this.volgorde = [];
        for (let k = 0; rijen.some((r) => r.length > k); k++) rijen.forEach((r) => r[k] && this.volgorde.push(r[k]));
        this.onthuld = 0;
        FQ.geluid.speelAchtergrond('intro');
      }
      const dia = this.dias()[this.s];
      const n = this.dias().length;
      const nieuw = this.vorigeS !== this.s;
      this.vorigeS = this.s;
      FQ.app.innerHTML = `<main class="welkom" data-dia="${dia.id}">
        <div class="welkom-dia${nieuw ? ' nieuw' : ''}">${dia.html}</div>
        <nav class="welkom-nav">
          <button class="knop stil" data-act="terug" ${this.s ? '' : 'disabled'}>← Vorige</button>
          <div class="stippen">${Array.from({ length: n }, (_, k) => `<span class="${k === this.s ? 'aan' : ''}"></span>`).join('')}</div>
          ${dia.id === 'teams' && this.onthuld < this.volgorde.length
            ? `<button class="knop stil" data-act="alles">Alles tonen</button><button class="knop primair groot" data-act="verder" ${this.bezig ? 'disabled' : ''}>Volgende speler <kbd>spatie</kbd></button>`
            : this.s < n - 1
              ? `<button class="knop primair groot" data-act="verder">Verder <kbd>spatie</kbd></button>`
              : `<button class="knop primair groot" data-act="lobby">Naar het bord <kbd>spatie</kbd></button>`}
        </nav>
        <button class="knop stil welkom-sluit" data-act="lobby">Overslaan</button>
      </main>`;
      FQ.vulAfbeeldingen(FQ.app);
    },
    dias() {
      const teams = FQ.inh.teams, spelers = teams.reduce((n, t) => n + t.leden.length, 0);
      const telefoon = FQ.inh.rondes.some((r) => ['categorie', 'imposter', 'finale', 'wieishet', 'dertig'].includes(r.type));
      const dias = [
        { id: 'hallo', html: `<p class="welkom-boven">Welkom bij</p><h1 class="welkom-titel">${e(FQ.inh.titel)}</h1>
          <p class="welkom-groot">${mv(spelers, 'speler', 'spelers')} · ${mv(teams.length, 'team', 'teams')} · 5 onderdelen · 100 vakjes</p>
          <p>Vanavond strijden jullie in teams om als eerste de finish te halen.</p>` },
        { id: 'regels', html: `<h1>Zo werkt het</h1><div class="welkom-kaarten">
          <div class="wk"><b>1 punt = 1 vakje</b><p>Elk punt dat je team verdient, zet je pion een vakje vooruit op het bord.</p></div>
          <div class="wk"><b>5 onderdelen</b><p>Elk onderdeel is een ander spel. Voor elk onderdeel krijg je eerst uitleg op de tv.</p></div>
          <div class="wk"><b>Finish op 100</b><p>Het team dat aan het eind het verst is, wint. Minpunten bestaan ook: dan ga je terug.</p></div></div>` },
        { id: 'onderdelen', html: `<h1>De onderdelen</h1><ol class="welkom-rondes">${FQ.inh.rondes.map((r, i) => `<li style="--d:${i}"><span class="nr">${i + 1}</span><span><b>${e(r.titel)}</b><small>${e(KORT[r.type] || '')}</small></span></li>`).join('')}</ol>` },
        { id: 'bord', html: FQ.ff()
          ? `<h1>Het bord</h1><p>Op de helft van de vakjes wacht een opdracht. De kleur verraadt wat voor opdracht.</p>
          <div class="welkom-kaarten vier">
            <div class="wk"><i class="o-bonus"></i><b>Bonus</b><p>Gratis vakjes vooruit.</p></div>
            <div class="wk"><i class="o-straf"></i><b>Straf</b><p>Pech: een paar vakjes terug.</p></div>
            <div class="wk"><i class="o-spel"></i><b>Spelletje</b><p>Een duel tegen een ander team; de winnaar gaat vooruit.</p></div>
            <div class="wk"><i class="o-opdracht"></i><b>Opdracht</b><p>Lukt het jullie team? Dan ga je vooruit.</p></div></div>
          <div class="welkom-kaarten twee">
            <div class="wk"><i class="o-iedereen"></i><b>Iedereen</b><p>Iets voor de hele groep, gewoon voor de gezelligheid.</p></div>
            <div class="wk geel"><b>Slagboom bij ${FQ.SLAGBOOM}</b><p>Vóór de finale kom je niet verder dan vakje ${FQ.SLAGBOOM}. Punten erboven blijven in de wacht en tellen gewoon mee.</p></div></div>`
          : `<h1>Het bord</h1><p>Op de helft van de vakjes wacht een opdracht. De kleur verraadt wat voor opdracht.</p>
          <div class="welkom-kaarten vier">
            <div class="wk"><i class="o-drinken"></i><b>Drinken</b><p>Jullie team drinkt.</p></div>
            <div class="wk"><i class="o-uitdelen"></i><b>Uitdelen</b><p>Jullie mogen shotjes uitdelen.</p></div>
            <div class="wk"><i class="o-spel"></i><b>Spelletje</b><p>Een duel of spelletje; de verliezer drinkt.</p></div>
            <div class="wk"><i class="o-iedereen"></i><b>Iedereen</b><p>Een rondje voor (bijna) iedereen.</p></div></div>
          <div class="welkom-kaarten twee">
            <div class="wk rood"><b>Shotje weigeren?</b><p>Mag, maar dan gaat je team <b>${FQ.WEIGER_STAPPEN} vakjes terug per shotje</b>. Limoengroene en grijze vakjes: zomaar een paar vakjes vooruit of terug.</p></div>
            <div class="wk geel"><b>Slagboom bij ${FQ.SLAGBOOM}</b><p>Vóór de finale kom je niet verder dan vakje ${FQ.SLAGBOOM}. Punten erboven blijven in de wacht en tellen gewoon mee.</p></div></div>` },
      ];
      if (telefoon) dias.push({ id: 'telefoon', html: `<h1>Pak je telefoon</h1><div class="welkom-tel"><div class="tel-icoon" aria-hidden="true"><span></span></div>
        <div><p class="welkom-groot">Bij veel onderdelen doe je mee met je telefoon.</p>
        <p>Scan de QR-code op de tv en kies je naam. Je telefoon is je buzzer, je stembiljet en je antwoordblad. Houd hem opgeladen en zet het scherm niet op slot!</p></div></div>` });
      dias.push({ id: 'teams', html: this.teamsHtml() });
      dias.push({ id: 'start', html: `<h1 class="welkom-titel">Klaar?</h1><p class="welkom-groot">Dan beginnen we met onderdeel 1: <b>${e(FQ.inh.rondes[0].titel)}</b></p><p>${FQ.ff() ? 'Succes allemaal, en veel plezier!' : 'Succes allemaal, en proost!'}</p>` });
      return dias;
    },
    teamsHtml() {
      const getoond = this.volgorde.slice(0, this.onthuld), h = this.huidig;
      const kop = this.onthuld === 0 && !h
        ? '<p class="welkom-groot">Wie zit bij wie? Daar komen we nu achter…</p>'
        : h
          ? `<div class="onthul spanning">${FQ.ava(h.naam, 'groot')}<div><b>${e(h.naam)}</b><span>gaat naar…</span></div></div>`
          : this.onthuld >= this.volgorde.length
            ? '<p class="welkom-groot">Dit zijn de teams!</p>'
            : (() => { const l = getoond[getoond.length - 1], t = FQ.team(l.team); return `<div class="onthul klaar" style="--k:${e(t.kleur)}">${FQ.ava(l.naam, 'groot')}<div><b>${e(l.naam)}</b><span>${e(t.naam)}!</span></div></div>`; })();
      return `<h1>De teams</h1>${kop}
        <div class="welkom-teams">${FQ.inh.teams.map((t) => `<div class="wteam" style="--k:${e(t.kleur)}"><h2>${e(t.naam)}</h2>
          <ul>${getoond.filter((x) => x.team === t.id).map((x, k, a) => `<li class="${k === a.length - 1 && x === getoond[getoond.length - 1] && !h ? 'nieuw' : ''}">${FQ.ava(x.naam, 'klein')}${e(x.naam)}</li>`).join('')}</ul></div>`).join('')}</div>`;
    },
    act: {
      verder() {
        const dia = this.dias()[this.s];
        if (dia.id === 'teams' && this.onthuld < this.volgorde.length) {
          if (this.bezig) return;
          this.bezig = true;
          this.huidig = this.volgorde[this.onthuld];
          FQ.geluid.roffel(1.3);
          this.render();
          setTimeout(() => {
            if (FQ.huidig() !== this) return;
            this.huidig = null;
            this.onthuld++;
            this.bezig = false;
            FQ.geluid.tada();
            this.render();
          }, 1400);
          return;
        }
        if (this.s < this.dias().length - 1) { this.s++; FQ.geluid.stap(this.s * 3); this.render(); }
        else FQ.ga('lobby');
      },
      terug() { if (this.s > 0 && !this.bezig) { this.s--; this.render(); } },
      alles() { if (this.bezig) return; this.onthuld = this.volgorde.length; FQ.geluid.tada(); this.render(); },
    },
    weg() { FQ.geluid.stopMuziek(1.2); },
    toets(ev) {
      if (ev.key === ' ' || ev.key === 'Enter' || ev.key === 'ArrowRight') { ev.preventDefault(); this.act.verder.call(this); }
      else if (ev.key === 'ArrowLeft') this.act.terug.call(this);
    },
  };

  /* ---------- Slagboom-schermen ---------- */
  const boom = `<svg class="boom" viewBox="0 0 220 120" aria-hidden="true"><rect x="14" y="40" width="22" height="78" rx="4" class="paal"/><g class="arm"><rect x="25" y="42" width="190" height="16" rx="8" class="balk"/><circle cx="25" cy="50" r="13" class="as"/></g></svg>`;
  function scherm(cls, html) {
    return new Promise((klaar) => {
      const div = document.createElement('div');
      div.className = 'slagboomscherm ' + cls;
      div.setAttribute('role', 'alertdialog');
      div.innerHTML = `<div class="sb-inhoud">${boom}${html}<button class="knop primair groot" data-verder>Verder <kbd>spatie</kbd></button></div>`;
      document.body.append(div);
      let weg = false;
      const sluit = () => {
        if (weg) return;
        weg = true;
        document.removeEventListener('keydown', toets, true);
        div.classList.add('weg');
        setTimeout(() => { div.remove(); klaar(); }, 300);
      };
      const toets = (ev) => { ev.stopPropagation(); if (ev.key === ' ' || ev.key === 'Enter' || ev.key === 'Escape') { ev.preventDefault(); sluit(); } };
      document.addEventListener('keydown', toets, true);
      div.querySelector('[data-verder]').onclick = sluit;
    });
  }
  /* Een team staat (of blijft staan) voor de slagboom. */
  FQ.slagboomDicht_scherm = (teamId, wacht, alWaar) => {
    const t = FQ.team(teamId);
    FQ.geluid.slagboom(false);
    return scherm('dicht', `<p class="sb-label" style="--k:${e(t.kleur)}">${e(t.naam)} · vakje ${FQ.SLAGBOOM}</p>
      <h1>${alWaar ? 'Nog steeds de slagboom!' : 'Slagboom!'}</h1>
      <p class="sb-tekst"><b>${e(t.naam)}</b> ${alWaar ? 'staat nog steeds' : 'is bij'} de slagboom op vakje ${FQ.SLAGBOOM}. Verder komen kan pas als <b>de finale</b> gespeeld is.</p>
      ${wacht > 0 ? `<p class="sb-wacht"><b>+${wacht}</b> ${wacht === 1 ? 'punt staat' : 'punten staan'} in de wacht. Die tellen gewoon mee en gaan na de finale het bord op.</p>` : '<p class="sb-wacht">Elk punt dat jullie nu nog halen, gaat in de wacht en telt gewoon mee.</p>'}
      <div class="avarij groot">${t.leden.map((n) => `<span>${FQ.ava(n, 'middel')}<small>${e(n)}</small></span>`).join('')}</div>`);
  };
  /* Na de finale: de slagboom gaat open. */
  FQ.slagboomOpen_scherm = (wacht) => {
    FQ.geluid.slagboom(true);
    const lijst = FQ.inh.teams.filter((t) => wacht[t.id] > 0);
    return scherm('open', `<p class="sb-label">Na de finale</p><h1>De slagboom gaat open!</h1>
      <p class="sb-tekst">Iedereen loopt nu door naar zijn echte stand.${lijst.length ? ' Punten uit de wacht:' : ''}</p>
      ${lijst.length ? `<ul class="sb-lijst">${lijst.map((t) => `<li style="--k:${e(t.kleur)}"><b>${e(t.naam)}</b> +${wacht[t.id]}</li>`).join('')}</ul>` : ''}`);
  };
})();
