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
          vk.map((p, i) => `<div class="vak${i === 0 ? ' start' : i === 100 ? ' finish' : i % 10 === 0 ? ' tien' : ''}" style="left:${p.x}%;top:${p.y}%">${i === 0 ? 'Start' : i === 100 ? '★' : i}</div>`).join('')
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
    /* Laat pionnen stap voor stap lopen, team voor team. */
    async animeer(root, van, naar) {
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
      }
    },
  };
})();
