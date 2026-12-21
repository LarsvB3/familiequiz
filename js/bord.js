'use strict';
/* Het spelbord: 100 vakjes plus start, standaard als spiraal (zoals een ganzenbord). */
(function () {
  const FQ = (window.FQ = window.FQ || {});
  const e = FQ.e;

  /* Slagboom: vóór de finale kan niemand verder dan SLAGBOOM komen. Punten erboven tellen wel mee
     (ze staan 'in de wacht') en de pion loopt door zodra de finale gespeeld is. */
  FQ.SLAGBOOM = 90;
  FQ.slagboomDicht = () => {
    const i = FQ.inh.rondes.findIndex((r) => r.type === 'finale');
    return i >= 0 && FQ.st.rondes[i]?.status !== 'klaar';
  };
  FQ.vak = (score) => Math.max(0, Math.min(FQ.slagboomDicht() ? FQ.SLAGBOOM : 100, Math.round(Number(score) || 0)));

  FQ.bord = {
    _std: null,
    standaard() {
      if (this._std) return this._std;
      const W = 1600, H = 900, N = 4000, draaien = 3.0, a0 = Math.PI / 2;
      const pts = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N, r = 1 - 0.74 * t, a = a0 + t * draaien * 2 * Math.PI;
        pts.push([W / 2 + Math.cos(a) * r * 730, H / 2 + 10 + Math.sin(a) * r * 380]);
      }
      const len = [0];
      for (let i = 1; i <= N; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      const L = len[N], uit = [];
      let j = 0;
      for (let k = 0; k <= 100; k++) {
        const doel = (L * k) / 100;
        while (j < N - 1 && len[j + 1] < doel) j++;
        const f = Math.min(1, (doel - len[j]) / (len[j + 1] - len[j] || 1));
        const p = pts[j], q = pts[j + 1];
        uit.push({ x: ((p[0] + (q[0] - p[0]) * f) / W) * 100, y: ((p[1] + (q[1] - p[1]) * f) / H) * 100 });
      }
      return (this._std = uit);
    },
    vakjes() {
      const v = FQ.inh.bord.vakjes;
      return Array.isArray(v) && v.length === 101 ? v : this.standaard();
    },
    ratio() {
      return FQ.inh.bord.afbeelding ? FQ.inh.bord.ratio || 16 / 9 : 16 / 9;
    },
    html(opties = {}) {
      const b = FQ.inh.bord, vk = opties.vakjes || this.vakjes();
      const toonRoute = !b.afbeelding || b.toonVakjes || opties.vakjes;
      const route = toonRoute
        ? `<svg class="route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${vk.map((p) => p.x.toFixed(2) + ',' + p.y.toFixed(2)).join(' ')}"/></svg>` +
          vk.map((p, i) => { const o = FQ.bordOpdracht(i); return `<div class="vak${i === 0 ? ' start' : i === 100 ? ' finish' : o ? ' opdr o-' + o.soort + (i === 50 ? ' vijftig' : '') : ''}${i === FQ.SLAGBOOM && FQ.slagboomDicht() ? ' slagboom' : ''}" style="left:${p.x}%;top:${p.y}%"${o ? ` title="${e(o.titel)}" data-act="vakInfo" data-vak="${i}"` : ''}>${i === 0 ? 'Start' : i === 100 ? '★' : i}</div>`; }).join('')
        : '';
      const pionnen = opties.geenPionnen ? '' : FQ.inh.teams.map((t) => `<div class="pion${t.pion ? ' foto' : ''}" data-team="${e(t.id)}" style="--k:${e(t.kleur)}" title="${e(t.naam)}">${t.pion ? `<img src="${e(t.pion)}" alt="">` : e((t.naam.replace(/^team\s+/i, '')[0] || '?').toUpperCase())}</div>`).join('');
      return `<div class="bord${b.afbeelding ? ' eigen' : ''}" style="aspect-ratio:${this.ratio()}">
        ${b.afbeelding ? `<img class="achter" alt="" data-ref="${e(b.afbeelding)}">` : ''}
        ${route}${pionnen}${opties.extra || ''}</div>`;
    },
    /* Een losse pion (voor Voorbereiden). */
    pionHtml(t) { return `<span class="pion los${t.pion ? ' foto' : ''}" style="--k:${e(t.kleur)}">${t.pion ? `<img src="${e(t.pion)}" alt="">` : e((t.naam.replace(/^team\s+/i, '')[0] || '?').toUpperCase())}</span>`; },
    /* Zet de pionnen op hun plek. posities: {teamId: vakje} */
    plaats(root, posities) {
      const vk = this.vakjes(), groepen = {};
      FQ.inh.teams.forEach((t) => {
        const p = Math.max(0, Math.min(100, Math.round(posities[t.id] || 0)));
        (groepen[p] = groepen[p] || []).push(t.id);
      });
      Object.entries(groepen).forEach(([p, ids]) => {
        ids.forEach((id, i) => {
          const el = root.querySelector(`.pion[data-team="${CSS.escape(id)}"]`);
          if (!el) return;
          const n = ids.length, hoek = (2 * Math.PI * i) / n - Math.PI / 2;
          el.style.left = vk[p].x + '%';
          el.style.top = vk[p].y + '%';
          el.style.setProperty('--dx', n > 1 ? Math.cos(hoek) * 2.1 + 'cqw' : '0px');
          el.style.setProperty('--dy', n > 1 ? Math.sin(hoek) * 2.1 + 'cqw' : '0px');
        });
      });
    },
    /* Laat pionnen stap voor stap lopen, team voor team. naAankomst(teamId, vakje) wordt afgewacht. */
    async animeer(root, van, naar, naAankomst) {
      const pos = { ...van };
      this.plaats(root, pos);
      const teams = FQ.inh.teams.map((t) => t.id).filter((id) => (naar[id] || 0) !== (van[id] || 0));
      teams.sort((a, b) => (naar[a] - van[a]) - (naar[b] - van[b]));
      for (const id of teams) {
        const doel = Math.max(0, Math.min(100, naar[id] || 0));
        let nu = Math.max(0, Math.min(100, pos[id] || 0));
        const stappen = Math.abs(doel - nu);
        if (!stappen) continue;
        const dt = Math.max(90, Math.min(260, 5000 / stappen));
        const el = root.querySelector(`.pion[data-team="${CSS.escape(id)}"]`);
        el?.classList.add('actief');
        const terug = doel < nu, start = nu;
        if (terug) FQ.geluid.terug();
        while (nu !== doel) {
          if (!root.isConnected) return;
          nu += doel > nu ? 1 : -1;
          pos[id] = nu;
          this.plaats(root, pos);
          FQ.geluid.stap(Math.abs(nu - start), terug);
          await FQ.wacht(dt);
        }
        el?.classList.remove('actief');
        FQ.geluid.land();
        await FQ.wacht(350);
        // Alleen bij vooruitgaan wacht er een opdracht; achteruit niet (anders blijf je hangen).
        if (naAankomst && !terug && root.isConnected) await naAankomst(id, doel);
      }
    },
  };

  /* ---------- Opdrachten op het bord ---------- */
  // soort: drinken (zelf), uitdelen, iedereen, spel. wie: wie er (mogelijk) drinkt: team, anderen of iedereen.
  // {t} wordt de naam van het team dat op het vakje landt.
  FQ.OPDRACHTEN = {
    5: { soort: 'drinken', titel: 'Opwarmertje', tekst: 'Eén iemand van <b>{t}</b> neemt een shotje. Jullie kiezen zelf wie.', glazen: 1, wie: 'team' },
    10: { soort: 'uitdelen', titel: 'Uitdelen!', tekst: '<b>{t}</b> mag <b>2 shotjes</b> uitdelen, aan wie jullie maar willen.', glazen: 2, wie: 'anderen' },
    15: { soort: 'drinken', titel: 'De jongste', tekst: 'De <b>jongste</b> van <b>{t}</b> neemt een shotje.', glazen: 1, wie: 'team' },
    20: { soort: 'drinken', titel: 'Teamshot', tekst: 'Het hele team van <b>{t}</b> neemt een shot, <em>óf</em> één iemand doet een adtje.', glazen: 3, wie: 'team' },
    25: { soort: 'spel', titel: 'Duel!', tekst: 'Eén van <b>{t}</b> daagt iemand uit een ander team uit: <b>steen, papier, schaar</b>. De verliezer neemt een shotje.', glazen: 1, wie: 'iedereen' },
    30: { soort: 'uitdelen', titel: 'Adtje cadeau', tekst: '<b>{t}</b> wijst iemand uit een ander team aan die een <b>adtje</b> doet.', glazen: 1, wie: 'anderen' },
    35: { soort: 'drinken', titel: 'Drinkmaatje', tekst: 'Eén van <b>{t}</b> kiest een maatje uit een ander team. Jullie nemen <b>samen</b> een shotje, armen in elkaar.', glazen: 2, wie: 'iedereen' },
    40: { soort: 'iedereen', titel: 'Vrijstelling', tekst: '<b>Iedereen</b> neemt een shot, <b>behalve {t}</b>. Proost op jullie!', glazen: 3, wie: 'anderen' },
    45: { soort: 'spel', titel: 'Limoenen!', tekst: 'We spelen <b>3 potjes Limoenen</b>. Elke keer dat je verliest: <b>3 grote slokken</b> of <b>een shot</b>.', glazen: 3, wie: 'iedereen' },
    50: { soort: 'iedereen', titel: 'IEDEREEN SHOTTEN!', tekst: '<b>{t}</b> is halverwege: <b>iedereen</b> in het spel neemt een shot, ook de tegenstanders!', glazen: 3, wie: 'iedereen' },
    55: { soort: 'uitdelen', titel: 'Robin Hood', tekst: 'Het team dat <b>achteraan</b> staat, mag <b>3 shotjes</b> uitdelen. Staan jullie zelf achteraan? Dan delen jullie uit.', glazen: 3, wie: 'iedereen' },
    60: { soort: 'spel', titel: 'Waarheid of shot', tekst: 'De tegenstanders stellen één iemand van <b>{t}</b> een persoonlijke vraag. Eerlijk antwoorden, of een shotje nemen.', glazen: 1, wie: 'team' },
    65: { soort: 'uitdelen', titel: 'Rondje van de zaak', tekst: '<b>{t}</b> geeft <b>elk ander team</b> één shotje. Jullie kiezen wie het drinkt.', glazen: 2, wie: 'anderen' },
    70: { soort: 'drinken', titel: 'Teamshot+', tekst: 'Het hele team van <b>{t}</b> neemt een shot. Daarna mogen jullie er <b>1 uitdelen</b>.', glazen: 3, wie: 'iedereen' },
    75: { soort: 'drinken', titel: 'Adtje!', tekst: 'Eén iemand van <b>{t}</b> doet een <b>adtje</b>. Het team kiest wie.', glazen: 1, wie: 'team' },
    80: { soort: 'spel', titel: 'Noem maar op', tekst: 'Eén van <b>{t}</b> kiest een categorie (bijvoorbeeld automerken). De hele kamer rond noemt iedereen er één. Wie niets weet of iets herhaalt, neemt een shotje.', glazen: 1, wie: 'iedereen' },
    85: { soort: 'uitdelen', titel: 'Bijna thuis', tekst: '<b>{t}</b> deelt <b>één shotje per teamlid</b> uit.', glazen: 3, wie: 'anderen' },
    90: { soort: 'drinken', titel: 'Hoogmoed', tekst: 'Wie bijna wint, betaalt: het <b>hele team</b> van <b>{t}</b> neemt een shot.', glazen: 3, wie: 'team' },
    95: { soort: 'iedereen', titel: 'Op de winst', tekst: '<b>Iedereen behalve {t}</b> neemt een shot. Bijna bij de finish!', glazen: 3, wie: 'anderen' },
    // Extra vakjes (december 2026): de helft van het bord heeft nu een opdracht.
    2: { soort: 'drinken', titel: 'Slokje', tekst: '<b>Iedereen van {t}</b> neemt 2 slokken. Rustig aan, het is nog vroeg.', glazen: 1, wie: 'team' },
    4: { soort: 'vooruit', titel: 'Rugwind', tekst: 'De wind zit mee: <b>{t}</b> gaat <b>2 vakjes vooruit</b>.', punten: 2 },
    7: { soort: 'spel', titel: 'Duimworstelen', tekst: 'Eén van <b>{t}</b> duimworstelt met iemand uit een ander team. De verliezer neemt <b>3 slokken</b>.', glazen: 1, wie: 'iedereen' },
    12: { soort: 'uitdelen', titel: 'Slokkenbank', tekst: '<b>{t}</b> deelt <b>5 slokken</b> uit, verdeeld zoals jullie willen.', glazen: 2, wie: 'anderen' },
    14: { soort: 'terug', titel: 'Gestruikeld', tekst: 'Oeps: <b>{t}</b> gaat <b>2 vakjes terug</b>.', punten: -2 },
    17: { soort: 'iedereen', titel: 'Glazen omhoog', tekst: '<b>Iedereen</b> heft het glas en neemt een slok. Wie het laatst zijn glas omhoog had, neemt er nog één.', glazen: 2, wie: 'iedereen' },
    22: { soort: 'spel', titel: 'Neus!', tekst: 'Op <b>3</b> legt iedereen een vinger op zijn neus. Wie het laatst is, neemt een <b>shotje</b>. {t} telt af.', glazen: 1, wie: 'iedereen' },
    24: { soort: 'drinken', titel: 'Kapitein', tekst: 'De <b>oudste</b> van <b>{t}</b> neemt een shotje.', glazen: 1, wie: 'team' },
    27: { soort: 'vooruit', titel: 'Schatkist', tekst: '<b>{t}</b> vindt een schatkist: <b>3 vakjes vooruit</b>.', punten: 3 },
    32: { soort: 'spel', titel: 'Ik heb nog nooit…', tekst: '<b>{t}</b> bedenkt <b>3 keer</b> "Ik heb nog nooit…". Wie het wél heeft gedaan, neemt een slok.', glazen: 2, wie: 'iedereen' },
    34: { soort: 'uitdelen', titel: 'Cadeautje', tekst: '<b>{t}</b> geeft één <b>shotje</b> cadeau aan iemand uit een ander team.', glazen: 1, wie: 'anderen' },
    37: { soort: 'drinken', titel: 'Tolpoort', tekst: 'Wie hier langs wil, betaalt tol: het <b>hele team</b> van <b>{t}</b> neemt 2 slokken.', glazen: 2, wie: 'team' },
    42: { soort: 'spel', titel: 'Staarwedstrijd', tekst: 'Eén van <b>{t}</b> houdt een staarwedstrijd met iemand uit een ander team. Wie het eerst lacht of knippert, neemt een <b>shotje</b>.', glazen: 1, wie: 'iedereen' },
    44: { soort: 'iedereen', titel: 'Waterval', tekst: '<b>{t}</b> begint te drinken, daarna de rest om de beurt in de kring. Je mag pas stoppen als degene vóór je stopt.', glazen: 3, wie: 'iedereen' },
    47: { soort: 'drinken', titel: 'Spiegel', tekst: 'Eén van <b>{t}</b> neemt een shotje en kiest iemand die het <b>precies na</b> moet doen.', glazen: 2, wie: 'iedereen' },
    52: { soort: 'vooruit', titel: 'Kortere weg', tekst: '<b>{t}</b> neemt een kortere weg: <b>3 vakjes vooruit</b>.', punten: 3 },
    54: { soort: 'uitdelen', titel: 'Wijsvinger', tekst: 'Op 3 wijst iedereen van <b>{t}</b> tegelijk iemand aan. Wie de meeste vingers krijgt, neemt een <b>shotje</b>.', glazen: 1, wie: 'anderen' },
    57: { soort: 'spel', titel: 'Raad het getal', tekst: 'Eén van <b>{t}</b> denkt aan een getal van 1 tot 20; de rest raadt om de beurt. Wie het raadt, mag <b>2 shotjes</b> uitdelen.', glazen: 2, wie: 'iedereen' },
    62: { soort: 'terug', titel: 'Pech', tekst: 'Niet je dag: <b>{t}</b> gaat <b>2 vakjes terug</b>.', punten: -2 },
    64: { soort: 'drinken', titel: 'Lang en kort', tekst: 'De <b>langste</b> en de <b>kortste</b> van <b>{t}</b> nemen samen een shotje.', glazen: 2, wie: 'team' },
    67: { soort: 'iedereen', titel: 'Tafelregel', tekst: '<b>{t}</b> verzint een regel, bijvoorbeeld "niemand zegt ja". Tot het volgende onderdeel: wie de regel breekt, neemt een slok.', glazen: 1, wie: 'iedereen' },
    72: { soort: 'spel', titel: 'Armworstelen', tekst: 'Eén van <b>{t}</b> armworstelt met iemand uit een ander team. De verliezer neemt een <b>shotje</b>.', glazen: 1, wie: 'iedereen' },
    74: { soort: 'vooruit', titel: 'Lift', tekst: '<b>{t}</b> krijgt een lift: <b>4 vakjes vooruit</b>.', punten: 4 },
    77: { soort: 'uitdelen', titel: 'Jackpot', tekst: '<b>{t}</b> mag <b>2 shotjes</b> uitdelen.', glazen: 2, wie: 'anderen' },
    82: { soort: 'drinken', titel: 'Bijna thuis-slok', tekst: 'Het hele team van <b>{t}</b> neemt een slok op hoe ver jullie al zijn.', glazen: 1, wie: 'team' },
    84: { soort: 'terug', titel: 'Terug in de tijd', tekst: '<b>{t}</b> gaat <b>3 vakjes terug</b>.', punten: -3 },
    87: { soort: 'iedereen', titel: 'Op {t}!', tekst: '<b>Iedereen</b> neemt 2 slokken op <b>{t}</b>.', glazen: 2, wie: 'iedereen' },
    92: { soort: 'spel', titel: 'Snelste glas', tekst: 'Eén speler per team drinkt een glas (water mag ook) zo snel mogelijk leeg. De snelste mag <b>2 shotjes</b> uitdelen.', glazen: 2, wie: 'iedereen' },
    94: { soort: 'drinken', titel: 'Zenuwen', tekst: 'Het hele team van <b>{t}</b> neemt een slok van de spanning.', glazen: 1, wie: 'team' },
    97: { soort: 'uitdelen', titel: 'Finishshot', tekst: '<b>{t}</b> deelt <b>3 shotjes</b> uit.', glazen: 3, wie: 'anderen' },
  };

  /* Family friendly: zonder drinken. soort: bonus (vooruit), straf (terug), spel (winnaar krijgt punten),
     opdracht (lukt het het team: punten), iedereen (voor de gezelligheid, zonder punten).
     punten: meteen voor het team op het vakje. winst: voor het winnende team (spel) of als het lukt (opdracht). */
  FQ.OPDRACHTEN_FF = {
    2: { soort: 'bonus', titel: 'Goede start', tekst: 'Lekker begonnen! <b>{t}</b> gaat <b>2 vakjes vooruit</b>.', punten: 2 },
    4: { soort: 'opdracht', titel: 'Kerstkoor', tekst: '<b>{t}</b> zingt samen het refrein van een kerstlied. Zingt het hele team mee?', winst: 2 },
    5: { soort: 'spel', titel: 'Duel!', tekst: 'Eén van <b>{t}</b> daagt iemand uit een ander team uit: <b>steen, papier, schaar</b>, best of 3.', winst: 3 },
    7: { soort: 'straf', titel: 'Gladde ijsbaan', tekst: '<b>{t}</b> glijdt uit: <b>2 vakjes terug</b>.', punten: -2 },
    10: { soort: 'spel', titel: 'Duimworstelen', tekst: 'Eén van <b>{t}</b> duimworstelt met iemand uit een ander team.', winst: 3 },
    12: { soort: 'opdracht', titel: 'Tongbreker', tekst: 'Eén van <b>{t}</b> zegt <b>3 keer snel</b> achter elkaar: <em>"De kat krabt de krullen van de trap."</em> Foutloos?', winst: 2 },
    14: { soort: 'bonus', titel: 'Rugwind', tekst: 'De wind zit mee: <b>{t}</b> gaat <b>3 vakjes vooruit</b>.', punten: 3 },
    15: { soort: 'opdracht', titel: 'Kerstboom', tekst: 'De <b>jongste</b> van <b>{t}</b> noemt binnen <b>30 seconden</b> 8 dingen die je in een kerstboom kunt hangen.', winst: 2 },
    17: { soort: 'spel', titel: 'Staarwedstrijd', tekst: 'Eén van <b>{t}</b> houdt een staarwedstrijd met iemand uit een ander team. Wie het eerst lacht of knippert, verliest.', winst: 3 },
    20: { soort: 'straf', titel: 'Cadeau vergeten', tekst: '<b>{t}</b> is een cadeautje vergeten en moet terug om het te halen: <b>3 vakjes terug</b>.', punten: -3 },
    22: { soort: 'opdracht', titel: 'Uitbeelden', tekst: 'Eén van <b>{t}</b> beeldt een dier uit, zonder geluid. Raadt het eigen team het binnen <b>30 seconden</b>?', winst: 3 },
    24: { soort: 'spel', titel: 'Noem maar op', tekst: '<b>{t}</b> kiest een categorie (bijvoorbeeld automerken). Iedereen noemt er om de beurt één. Wie niets weet of iets herhaalt, ligt eruit. Het team van de laatste die overblijft, wint.', winst: 3 },
    25: { soort: 'bonus', titel: 'Cadeautje!', tekst: '<b>{t}</b> pakt een cadeautje uit: <b>3 vakjes vooruit</b>.', punten: 3 },
    27: { soort: 'opdracht', titel: 'Neuriën', tekst: 'Eén van <b>{t}</b> neuriet een liedje. Raadt het eigen team het binnen <b>30 seconden</b>?', winst: 2 },
    30: { soort: 'spel', titel: 'Limoenen!', tekst: 'We spelen <b>één potje Limoenen</b>. Het team van wie als laatste overblijft, wint.', winst: 3 },
    32: { soort: 'straf', titel: 'Sneeuwstorm', tekst: '<b>{t}</b> raakt de weg kwijt in de sneeuw: <b>2 vakjes terug</b>.', punten: -2 },
    34: { soort: 'opdracht', titel: 'Kerstman', tekst: 'Eén van <b>{t}</b> doet zijn of haar beste <b>kerstman-imitatie</b>. Vinden de andere teams het overtuigend?', winst: 2 },
    35: { soort: 'spel', titel: 'Iets roods!', tekst: 'Eén speler per team. Op <b>3</b>: wie het eerst iets <b>roods</b> aanraakt dat niet van hemzelf is, wint.', winst: 3 },
    37: { soort: 'bonus', titel: 'Kortere weg', tekst: '<b>{t}</b> neemt een kortere weg: <b>3 vakjes vooruit</b>.', punten: 3 },
    40: { soort: 'iedereen', titel: 'Groepsfoto', tekst: 'Tijd voor een <b>groepsfoto</b>, met <b>{t}</b> vooraan in het midden!' },
    42: { soort: 'spel', titel: 'Hoger of lager', tekst: 'Eén van <b>{t}</b> denkt aan een getal van 1 tot 100. De andere teams raden om de beurt, met als hint "hoger" of "lager". Het team dat het raadt, wint.', winst: 3 },
    44: { soort: 'straf', titel: 'Lekke band', tekst: 'De slee van <b>{t}</b> heeft een lekke band: <b>2 vakjes terug</b>.', punten: -2 },
    45: { soort: 'opdracht', titel: 'Tien landen', tekst: '<b>{t}</b> noemt samen binnen <b>30 seconden</b> 10 landen in Europa.', winst: 2 },
    47: { soort: 'spel', titel: 'Schatting', tekst: 'Elk team schat: hoeveel jaar zijn <b>alle spelers samen</b> oud? Het team dat er het dichtst bij zit, wint.', winst: 3 },
    50: { soort: 'bonus', titel: 'Halverwege!', tekst: 'Applaus voor <b>{t}</b>: halverwege! Als beloning <b>2 vakjes vooruit</b>.', punten: 2 },
    52: { soort: 'opdracht', titel: 'Complimentje', tekst: 'Eén van <b>{t}</b> geeft iedereen van een ander team een <b>gemeend compliment</b>. Klinkt het echt gemeend?', winst: 2 },
    54: { soort: 'straf', titel: 'Kerstman kwijt', tekst: '<b>{t}</b> is de kerstman kwijt en gaat hem zoeken: <b>3 vakjes terug</b>.', punten: -3 },
    55: { soort: 'spel', titel: 'Wie lacht, verliest', tekst: 'Eén van <b>{t}</b> probeert iemand uit een ander team binnen <b>30 seconden</b> aan het lachen te krijgen. Lukt het, dan wint {t}; anders het andere team.', winst: 3 },
    57: { soort: 'bonus', titel: 'Sneeuwschuiver', tekst: 'De weg is vrij: <b>{t}</b> gaat <b>2 vakjes vooruit</b>.', punten: 2 },
    60: { soort: 'opdracht', titel: 'Teamfoto', tekst: '<b>{t}</b> maakt binnen <b>30 seconden</b> een creatieve teamfoto in kerstpose. Vinden de andere teams hem mooi?', winst: 2 },
    62: { soort: 'spel', titel: 'Flamingo', tekst: 'Eén speler per team gaat op <b>één been</b> staan, ogen dicht. Wie het langst blijft staan, wint.', winst: 3 },
    64: { soort: 'straf', titel: 'Bevroren', tekst: '<b>{t}</b> is even bevroren: <b>2 vakjes terug</b>.', punten: -2 },
    65: { soort: 'opdracht', titel: 'Zonder ehm', tekst: 'Eén van <b>{t}</b> praat <b>30 seconden</b> over kerst zonder "ehm" te zeggen.', winst: 3 },
    67: { soort: 'iedereen', titel: 'Stoelendans', tekst: '<b>Iedereen</b> schuift één plek op naar links. Nieuwe buren!' },
    70: { soort: 'spel', titel: 'Muziekquiz', tekst: 'Eén van <b>{t}</b> laat 5 seconden van een liedje horen. Wie het eerst titel en artiest noemt, wint voor zijn team.', winst: 3 },
    72: { soort: 'bonus', titel: 'Lift', tekst: '<b>{t}</b> krijgt een lift: <b>4 vakjes vooruit</b>.', punten: 4 },
    74: { soort: 'opdracht', titel: 'Rijmpje', tekst: '<b>{t}</b> maakt binnen <b>1 minuut</b> een rijmpje van 4 regels over een ander team.', winst: 3 },
    75: { soort: 'straf', titel: 'Omweg', tekst: '<b>{t}</b> neemt een verkeerde afslag: <b>3 vakjes terug</b>.', punten: -3 },
    77: { soort: 'spel', titel: 'Merkenstrijd', tekst: 'Eén speler per team noemt om de beurt een <b>automerk</b>. Wie niets weet of iets herhaalt, ligt eruit. De laatste wint.', winst: 3 },
    80: { soort: 'opdracht', titel: 'Wie is het?', tekst: 'Eén van <b>{t}</b> beschrijft iemand in de kamer zonder de naam te noemen. Raadt het eigen team het binnen <b>30 seconden</b>?', winst: 2 },
    82: { soort: 'bonus', titel: 'Sprintje', tekst: '<b>{t}</b> trekt een sprintje: <b>2 vakjes vooruit</b>.', punten: 2 },
    84: { soort: 'opdracht', titel: 'Kop of munt', tekst: 'Eén van <b>{t}</b> kiest kop of munt, en dan gooit iemand anders de munt op. Goed gegokt?', winst: 3 },
    85: { soort: 'straf', titel: 'Valse start', tekst: '<b>{t}</b> was te vroeg weg: <b>2 vakjes terug</b>.', punten: -2 },
    87: { soort: 'opdracht', titel: 'Snel interview', tekst: 'Een ander team stelt één van <b>{t}</b> 3 snelle vragen. Lukt het om elke vraag binnen <b>3 seconden</b> te beantwoorden?', winst: 2 },
    90: { soort: 'spel', titel: 'Toernooi', tekst: 'Eén speler per team: een <b>steen-papier-schaartoernooi</b>. Het team van de winnaar wint.', winst: 3 },
    92: { soort: 'straf', titel: 'Bijna…', tekst: 'Te vroeg gejuicht: <b>{t}</b> gaat <b>2 vakjes terug</b>.', punten: -2 },
    94: { soort: 'opdracht', titel: 'Overwinningsdans', tekst: '<b>{t}</b> doet 10 seconden een overwinningsdansje. Doet het hele team mee?', winst: 2 },
    95: { soort: 'iedereen', titel: 'Staande ovatie', tekst: '<b>Iedereen</b> staat op voor <b>{t}</b>: bijna bij de finish!' },
    97: { soort: 'bonus', titel: 'Eindsprint', tekst: '<b>{t}</b> zet de eindsprint in: <b>2 vakjes vooruit</b>.', punten: 2 },
  };
  FQ.legenda = () => (FQ.ff()
    ? [['bonus', 'Bonus'], ['straf', 'Straf'], ['spel', 'Spelletje'], ['opdracht', 'Opdracht'], ['iedereen', 'Iedereen']]
    : [['drinken', 'Drinken'], ['uitdelen', 'Uitdelen'], ['spel', 'Spelletje'], ['iedereen', 'Iedereen'], ['vooruit', 'Vooruit'], ['terug', 'Terug']]);
  FQ.ff = () => !!(FQ.inh && FQ.inh.familyFriendly);
  FQ.bordOpdracht = (vak) => (FQ.ff() ? FQ.OPDRACHTEN_FF : FQ.OPDRACHTEN)[vak] || null;
  FQ.WEIGER_STAPPEN = 2; // vakjes terug per geweigerd shotje

  const glas = `<svg class="glas" viewBox="0 0 60 80" aria-hidden="true"><path class="rand" d="M6 6 L54 6 L46 74 L14 74 Z"/><clipPath id="glasvorm"><path d="M8 8 L52 8 L44.5 72 L15.5 72 Z"/></clipPath><g clip-path="url(#glasvorm)"><rect class="drank" x="0" y="20" width="60" height="60"/></g><path class="glans" d="M14 12 L18 66"/></svg>`;

  // voorbeeld: alleen laten zien wat het vakje doet (klik op het bord); er verandert niets aan de stand.
  // Belooft true als er punten zijn veranderd (dan lopen de pionnen daarna nog een keer).
  FQ.alarm = (teamId, opdr, vak, voorbeeld = false) => new Promise((klaar) => {
    const t = FQ.team(teamId), ff = FQ.ff();
    const soort = opdr.punten ? 'punten' : opdr.winst ? (opdr.soort === 'spel' ? 'winnaar' : 'gelukt') : ff ? 'geen' : 'drank';
    const wie = opdr.wie || (['bonus', 'straf', 'opdracht', 'vooruit', 'terug'].includes(opdr.soort) ? 'team' : 'iedereen');
    const leden = wie === 'team' ? t.leden : wie === 'anderen' ? FQ.inh.teams.filter((x) => x.id !== teamId).flatMap((x) => x.leden) : FQ.inh.teams.flatMap((x) => x.leden);
    const weiger = {};
    let keuze = null; // winnaar: team-id; gelukt: true/false
    const div = document.createElement('div');
    div.className = 'alarm o-' + opdr.soort + (ff ? ' ff' : '');
    div.style.setProperty('--k', t.kleur);
    div.setAttribute('role', 'alertdialog');
    const label = { drinken: 'Drinken', uitdelen: 'Uitdelen', iedereen: 'Iedereen', spel: 'Spelletje', bonus: 'Bonus', straf: 'Straf', opdracht: 'Opdracht', vooruit: 'Vooruit', terug: 'Terug' }[opdr.soort] || '';
    const vk = (n) => `${n > 0 ? '+' : '−'}${Math.abs(n)} ${Math.abs(n) === 1 ? 'vakje' : 'vakjes'}`;
    const badge = soort === 'punten' ? `<div class="puntbadge ${opdr.punten > 0 ? 'plus' : 'min'}">${vk(opdr.punten)}</div>`
      : soort === 'winnaar' ? `<div class="puntbadge plus klein">${vk(opdr.winst)} voor de winnaar</div>`
      : soort === 'gelukt' ? `<div class="puntbadge plus klein">${vk(opdr.winst)} als het lukt</div>`
      : soort === 'drank' ? `<div class="glazen">${glas.repeat(Math.max(1, Math.min(3, opdr.glazen || 1)))}</div>` : '';
    const kiezen = voorbeeld ? ''
      : soort === 'winnaar' ? `<div class="uitslagkeuze"><p>Wie heeft er gewonnen?</p><div class="rij">${FQ.inh.teams.map((x, k) => `<button class="knop" style="--k:${e(x.kleur)}" data-kies="${e(x.id)}">${e(x.naam)} <kbd>${k + 1}</kbd></button>`).join('')}</div></div>`
      : soort === 'gelukt' ? `<div class="uitslagkeuze"><p>Is het gelukt?</p><div class="rij"><button class="knop" data-gelukt="1">Gelukt! <kbd>1</kbd></button><button class="knop" data-gelukt="0">Niet gelukt <kbd>2</kbd></button></div></div>`
      : '';
    const knopTekst = () => {
      if (voorbeeld) return 'Sluiten';
      if (soort === 'drank') return Object.values(weiger).some(Boolean) ? 'Straf uitdelen en verder' : 'Proost! Verder';
      if (soort === 'winnaar' && keuze) return `${vk(opdr.winst)} voor ${e(FQ.team(keuze).naam)}`;
      if (soort === 'gelukt' && keuze !== null) return keuze ? `${vk(opdr.winst)} en verder` : 'Jammer, verder';
      if (soort === 'winnaar' || soort === 'gelukt') return 'Verder zonder punten';
      return 'Verder';
    };
    div.innerHTML = `<div class="zwaai links"></div><div class="zwaai rechts"></div>
      <div class="alarm-inhoud">
        <p class="vakje">Vakje ${vak} · ${label}</p>
        ${badge}
        <h1>${e(opdr.titel.replace(/\{t\}/g, t.naam))}</h1>
        <p class="regel">${opdr.tekst.replace(/\{t\}/g, e(t.naam))}</p>
        ${leden.length <= 12 && soort !== 'punten' ? `<div class="avarij groot${leden.length > 8 ? ' veel' : ''}">${leden.map((n) => `<span>${FQ.ava(n, 'middel')}<small>${e(n)}</small></span>`).join('')}</div>` : ''}
        ${voorbeeld ? '<p class="voorbeeldlabel">Voorbeeld: zo ziet dit vakje eruit als een team erop landt. Er verandert niets aan de stand.</p>' : ''}
        ${kiezen}
        ${soort === 'drank' ? `<div class="weigeren"${voorbeeld ? ' hidden' : ''}><p>Shotje geweigerd? Dan gaat dat team <b>${FQ.WEIGER_STAPPEN} vakjes terug per shotje</b>.</p>
          <div class="weigerteams">${FQ.inh.teams.map((x) => `<div class="weigerteam" style="--k:${e(x.kleur)}"><b>${e(x.naam)}</b>
            <button class="knop klein" data-w="${e(x.id)}" data-n="-1" aria-label="Eén minder">−</button><output data-uit="${e(x.id)}">0</output><button class="knop klein" data-w="${e(x.id)}" data-n="1" aria-label="Eén meer">+</button><small data-terug="${e(x.id)}"></small></div>`).join('')}</div></div>` : ''}
        <button class="knop primair groot" data-proost>${knopTekst()} <kbd>spatie</kbd></button>
      </div>`;
    document.body.append(div);
    const stop = voorbeeld ? FQ.geluid.sirene(1) : FQ.geluid.sirene(ff ? 2 : opdr.soort === 'iedereen' ? 6 : 4);
    const knop = () => (div.querySelector('[data-proost]').innerHTML = `${knopTekst()} <kbd>spatie</kbd>`);
    div.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => {
      const id = b.dataset.w;
      weiger[id] = Math.max(0, Math.min(20, (weiger[id] || 0) + Number(b.dataset.n)));
      div.querySelector(`[data-uit="${CSS.escape(id)}"]`).textContent = weiger[id];
      div.querySelector(`[data-terug="${CSS.escape(id)}"]`).textContent = weiger[id] ? `${weiger[id] * FQ.WEIGER_STAPPEN} vakjes terug` : '';
      knop();
    }));
    const kies = (v) => {
      keuze = keuze === v ? null : v;
      div.querySelectorAll('[data-kies]').forEach((b) => b.classList.toggle('gekozen', b.dataset.kies === keuze));
      div.querySelectorAll('[data-gelukt]').forEach((b) => b.classList.toggle('gekozen', keuze !== null && (b.dataset.gelukt === '1') === keuze));
      knop();
    };
    div.querySelectorAll('[data-kies]').forEach((b) => (b.onclick = () => kies(b.dataset.kies)));
    div.querySelectorAll('[data-gelukt]').forEach((b) => (b.onclick = () => kies(b.dataset.gelukt === '1')));
    let weg = false;
    const sluit = () => {
      if (weg) return;
      weg = true;
      stop();
      document.removeEventListener('keydown', toets, true);
      const reden = `${opdr.titel.replace(/\{t\}/g, t.naam)} (vakje ${vak})`;
      let plus = false, min = false;
      if (!voorbeeld) {
        if (soort === 'drank') {
          const straf = Object.entries(weiger).filter(([, n]) => n > 0);
          straf.forEach(([id, n]) => FQ.geefPunten(-1, id, -n * FQ.WEIGER_STAPPEN, `${n === 1 ? 'Shotje' : n + ' shotjes'} geweigerd (vakje ${vak})`));
          min = straf.length > 0;
        } else if (soort === 'punten') {
          FQ.geefPunten(-1, teamId, opdr.punten, reden);
          if (opdr.punten > 0) plus = true; else min = true;
        } else if (soort === 'winnaar' && keuze) {
          FQ.geefPunten(-1, keuze, opdr.winst, reden);
          plus = true;
        } else if (soort === 'gelukt' && keuze) {
          FQ.geefPunten(-1, teamId, opdr.winst, reden);
          plus = true;
        }
        if (min) { FQ.geluid.terug(); if (soort === 'drank') FQ.geluid.verlies(); }
        else if (plus) FQ.geluid.tada();
        else if (soort === 'drank') FQ.geluid.proost();
      }
      div.classList.add('weg');
      setTimeout(() => { div.remove(); klaar(plus || min); }, 300);
    };
    const toets = (ev) => {
      if (ev.key === ' ' || ev.key === 'Enter' || ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); sluit(); return; }
      const n = Number(ev.key);
      if (!voorbeeld && n >= 1 && n <= 9) {
        if (soort === 'winnaar' && FQ.inh.teams[n - 1]) { ev.preventDefault(); ev.stopPropagation(); kies(FQ.inh.teams[n - 1].id); }
        else if (soort === 'gelukt' && n <= 2) { ev.preventDefault(); ev.stopPropagation(); kies(n === 1); }
      }
    };
    document.addEventListener('keydown', toets, true);
    div.querySelector('[data-proost]').onclick = sluit;
    setTimeout(() => div.querySelector('[data-proost]')?.focus(), 50);
  });
})();
