'use strict';
/* Het spelbord: 100 vakjes plus start, standaard als spiraal (zoals een ganzenbord). */
(function () {
  const FQ = (window.FQ = window.FQ || {});
  const e = FQ.e;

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
          vk.map((p, i) => `<div class="vak${i === 0 ? ' start' : i === 100 ? ' finish' : i === 50 ? ' tien vijftig' : i % 10 === 0 ? ' tien' : i % 10 === 5 ? ' vijf' : ''}" style="left:${p.x}%;top:${p.y}%">${i === 0 ? 'Start' : i === 100 ? '★' : i}</div>`).join('')
        : '';
      const pionnen = opties.geenPionnen ? '' : FQ.inh.teams.map((t) => `<div class="pion" data-team="${e(t.id)}" style="--k:${e(t.kleur)}" title="${e(t.naam)}">${e((t.naam.replace(/^team\s+/i, '')[0] || '?').toUpperCase())}</div>`).join('');
      return `<div class="bord${b.afbeelding ? ' eigen' : ''}" style="aspect-ratio:${this.ratio()}">
        ${b.afbeelding ? `<img class="achter" alt="" data-ref="${e(b.afbeelding)}">` : ''}
        ${route}${pionnen}${opties.extra || ''}</div>`;
    },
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
          el.style.setProperty('--dx', n > 1 ? Math.cos(hoek) * 1.5 + 'cqw' : '0px');
          el.style.setProperty('--dy', n > 1 ? Math.sin(hoek) * 1.5 + 'cqw' : '0px');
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
        while (nu !== doel) {
          if (!root.isConnected) return;
          nu += doel > nu ? 1 : -1;
          pos[id] = nu;
          this.plaats(root, pos);
          FQ.geluid.stap();
          await FQ.wacht(dt);
        }
        el?.classList.remove('actief');
        await FQ.wacht(350);
        if (naAankomst && root.isConnected) await naAankomst(id, doel);
      }
    },
  };

  /* ---------- Shotjes ---------- */
  // 5, 15, 25 …: één shotje · 10, 20, 30 …: hele team een shot of één iemand een adtje · 50: iedereen
  FQ.shotRegel = (vak) => (vak === 50 ? 'iedereen' : vak > 0 && vak % 10 === 0 ? 'team' : vak % 10 === 5 ? 'shot' : null);

  const glas = `<svg class="glas" viewBox="0 0 60 80" aria-hidden="true"><path class="rand" d="M6 6 L54 6 L46 74 L14 74 Z"/><clipPath id="glasvorm"><path d="M8 8 L52 8 L44.5 72 L15.5 72 Z"/></clipPath><g clip-path="url(#glasvorm)"><rect class="drank" x="0" y="20" width="60" height="60"/></g><path class="glans" d="M14 12 L18 66"/></svg>`;

  FQ.alarm = (teamId, regel, vak) => new Promise((klaar) => {
    const t = FQ.team(teamId);
    const tekst = {
      shot: ['SHOTJE!', `Eén iemand van <b>${e(t.naam)}</b> neemt een shotje.`, t.leden],
      team: ['SHOTS!', `<b>${e(t.naam)}</b>: het hele team neemt een shot, <em>óf</em> één iemand neemt een adtje.`, t.leden],
      iedereen: ['IEDEREEN SHOTTEN!', `${e(t.naam)} landt op vakje 50: <b>iedereen</b> in het spel neemt een shot, ook de tegenstanders!`, FQ.inh.teams.flatMap((x) => x.leden)],
    }[regel];
    const div = document.createElement('div');
    div.className = 'alarm ' + regel;
    div.style.setProperty('--k', t.kleur);
    div.setAttribute('role', 'alertdialog');
    div.innerHTML = `<div class="zwaai links"></div><div class="zwaai rechts"></div>
      <div class="alarm-inhoud">
        <p class="vakje">Vakje ${vak}</p>
        <div class="glazen">${regel === 'shot' ? glas : glas + glas + glas}</div>
        <h1>${tekst[0]}</h1>
        <p class="regel">${tekst[1]}</p>
        <div class="avarij groot">${tekst[2].map((n) => `<span>${FQ.ava(n, 'middel')}<small>${e(n)}</small></span>`).join('')}</div>
        <button class="knop primair groot" data-proost>Proost! Verder <kbd>spatie</kbd></button>
      </div>`;
    document.body.append(div);
    const stop = FQ.geluid.sirene(regel === 'iedereen' ? 6 : 4);
    let weg = false;
    const sluit = () => {
      if (weg) return;
      weg = true;
      stop();
      document.removeEventListener('keydown', toets, true);
      div.classList.add('weg');
      setTimeout(() => { div.remove(); klaar(); }, 300);
    };
    const toets = (ev) => {
      if (ev.key === ' ' || ev.key === 'Enter' || ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); sluit(); }
    };
    document.addEventListener('keydown', toets, true);
    div.querySelector('[data-proost]').onclick = sluit;
    setTimeout(() => div.querySelector('[data-proost]')?.focus(), 50);
  });
})();
