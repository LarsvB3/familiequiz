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
  };
  FQ.bordOpdracht = (vak) => FQ.OPDRACHTEN[vak] || null;
  FQ.WEIGER_STAPPEN = 2; // vakjes terug per geweigerd shotje

  const glas = `<svg class="glas" viewBox="0 0 60 80" aria-hidden="true"><path class="rand" d="M6 6 L54 6 L46 74 L14 74 Z"/><clipPath id="glasvorm"><path d="M8 8 L52 8 L44.5 72 L15.5 72 Z"/></clipPath><g clip-path="url(#glasvorm)"><rect class="drank" x="0" y="20" width="60" height="60"/></g><path class="glans" d="M14 12 L18 66"/></svg>`;

  // voorbeeld: alleen laten zien wat het vakje doet (klik op het bord); er verandert niets aan de stand.
  FQ.alarm = (teamId, opdr, vak, voorbeeld = false) => new Promise((klaar) => {
    const t = FQ.team(teamId);
    const leden = opdr.wie === 'team' ? t.leden : opdr.wie === 'anderen' ? FQ.inh.teams.filter((x) => x.id !== teamId).flatMap((x) => x.leden) : FQ.inh.teams.flatMap((x) => x.leden);
    const weiger = {};
    const div = document.createElement('div');
    div.className = 'alarm o-' + opdr.soort;
    div.style.setProperty('--k', t.kleur);
    div.setAttribute('role', 'alertdialog');
    const label = { drinken: 'Drinken', uitdelen: 'Uitdelen', iedereen: 'Iedereen', spel: 'Spelletje' }[opdr.soort];
    div.innerHTML = `<div class="zwaai links"></div><div class="zwaai rechts"></div>
      <div class="alarm-inhoud">
        <p class="vakje">Vakje ${vak} · ${label}</p>
        <div class="glazen">${glas.repeat(Math.max(1, Math.min(3, opdr.glazen || 1)))}</div>
        <h1>${e(opdr.titel)}</h1>
        <p class="regel">${opdr.tekst.replace(/\{t\}/g, e(t.naam))}</p>
        ${leden.length <= 12 ? `<div class="avarij groot${leden.length > 8 ? ' veel' : ''}">${leden.map((n) => `<span>${FQ.ava(n, 'middel')}<small>${e(n)}</small></span>`).join('')}</div>` : ''}
        ${voorbeeld ? '<p class="voorbeeldlabel">Voorbeeld: zo ziet dit vakje eruit als een team erop landt. Er verandert niets aan de stand.</p>' : ''}
        <div class="weigeren"${voorbeeld ? ' hidden' : ''}><p>Shotje geweigerd? Dan gaat dat team <b>${FQ.WEIGER_STAPPEN} vakjes terug per shotje</b>.</p>
          <div class="weigerteams">${FQ.inh.teams.map((x) => `<div class="weigerteam" style="--k:${e(x.kleur)}"><b>${e(x.naam)}</b>
            <button class="knop klein" data-w="${e(x.id)}" data-n="-1" aria-label="Eén minder">−</button><output data-uit="${e(x.id)}">0</output><button class="knop klein" data-w="${e(x.id)}" data-n="1" aria-label="Eén meer">+</button><small data-terug="${e(x.id)}"></small></div>`).join('')}</div></div>
        <button class="knop primair groot" data-proost>${voorbeeld ? 'Sluiten' : 'Proost! Verder'} <kbd>spatie</kbd></button>
      </div>`;
    document.body.append(div);
    const stop = voorbeeld ? FQ.geluid.sirene(1) : FQ.geluid.sirene(opdr.soort === 'iedereen' ? 6 : 4);
    div.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => {
      const id = b.dataset.w;
      weiger[id] = Math.max(0, Math.min(20, (weiger[id] || 0) + Number(b.dataset.n)));
      div.querySelector(`[data-uit="${CSS.escape(id)}"]`).textContent = weiger[id];
      div.querySelector(`[data-terug="${CSS.escape(id)}"]`).textContent = weiger[id] ? `${weiger[id] * FQ.WEIGER_STAPPEN} vakjes terug` : '';
      div.querySelector('[data-proost]').innerHTML = Object.values(weiger).some(Boolean) ? 'Straf uitdelen en verder <kbd>spatie</kbd>' : 'Proost! Verder <kbd>spatie</kbd>';
    }));
    let weg = false;
    const sluit = () => {
      if (weg) return;
      weg = true;
      stop();
      document.removeEventListener('keydown', toets, true);
      const straf = voorbeeld ? [] : Object.entries(weiger).filter(([, n]) => n > 0);
      straf.forEach(([id, n]) => FQ.geefPunten(-1, id, -n * FQ.WEIGER_STAPPEN, `${n === 1 ? 'Shotje' : n + ' shotjes'} geweigerd (vakje ${vak})`));
      if (straf.length) { FQ.geluid.terug(); FQ.geluid.verlies(); } else if (!voorbeeld) FQ.geluid.proost();
      div.classList.add('weg');
      setTimeout(() => { div.remove(); klaar(straf.length > 0); }, 300);
    };
    const toets = (ev) => {
      if (ev.key === ' ' || ev.key === 'Enter' || ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); sluit(); }
    };
    document.addEventListener('keydown', toets, true);
    div.querySelector('[data-proost]').onclick = sluit;
    setTimeout(() => div.querySelector('[data-proost]')?.focus(), 50);
  });
})();
