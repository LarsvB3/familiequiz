'use strict';
/* Verbinding met telefoons (buzzers) via PeerJS / WebRTC. Werkt zonder eigen server. */
(function () {
  const FQ = (window.FQ = window.FQ || {});

  /* Voor testen kan een eigen PeerJS-server worden opgegeven: ?peerhost=..&peerport=..&peerpath=..&peersecure=0 */
  FQ.peerOpties = () => {
    const q = new URLSearchParams(location.search), o = { debug: 0 };
    if (q.get('peerhost')) {
      o.host = q.get('peerhost');
      o.port = Number(q.get('peerport') || 443);
      o.path = q.get('peerpath') || '/';
      o.secure = q.get('peersecure') !== '0';
    }
    return o;
  };

  FQ.net = {
    peer: null,
    conns: new Set(),
    status: 'uit', // uit | verbinden | online | geen | fout
    fout: '',
    staatFn: null, // () => object met spelers, fase, ...
    onBuzz: null, // (spelerId, hostTijd, aankomst)
    onWijziging: null,
    start() {
      if (this.peer && !this.peer.destroyed) return;
      const Peer = window.Peer || (window.peerjs && window.peerjs.Peer);
      if (!Peer) { this.zetStatus('geen', 'De buzzer-bibliotheek is niet geladen.'); return; }
      this.zetStatus('verbinden');
      try {
        this.peer = new Peer('fq-' + FQ.st.code, FQ.peerOpties());
      } catch (e) {
        this.zetStatus('fout', e.message);
        return;
      }
      this.peer.on('open', () => this.zetStatus('online'));
      this.peer.on('connection', (c) => this.koppel(c));
      this.peer.on('disconnected', () => {
        if (this.peer && !this.peer.destroyed) setTimeout(() => this.peer && !this.peer.destroyed && this.peer.reconnect(), 1500);
      });
      this.peer.on('error', (e) => {
        if (e.type === 'unavailable-id') {
          // Vorige sessie met dezelfde code is nog niet opgeruimd door de server: even opnieuw proberen.
          this.zetStatus('verbinden', 'Code nog bezet, opnieuw proberen…');
          this.peer.destroy();
          this.peer = null;
          setTimeout(() => this.start(), 4000);
        } else if (e.type === 'peer-unavailable') {
          /* niet relevant voor de host */
        } else {
          this.zetStatus('fout', e.type + ': ' + (e.message || ''));
          if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) {
            this.peer?.destroy();
            this.peer = null;
            setTimeout(() => this.start(), 5000);
          }
        }
      });
    },
    zetStatus(s, f = '') {
      this.status = s;
      this.fout = f;
      this.onWijziging?.();
    },
    koppel(c) {
      c.on('open', () => {
        this.conns.add(c);
        this.stuur(c);
        this.onWijziging?.();
      });
      c.on('data', (d) => this.bericht(c, d));
      const weg = () => {
        this.conns.delete(c);
        this.onWijziging?.();
      };
      c.on('close', weg);
      c.on('error', weg);
    },
    /* Telefoons zijn gekoppeld aan een persoon: de sleutel 'teamId|naam'. Zo blijft iemand
       gekoppeld als hij van het ene telefoonspel naar het volgende gaat. */
    staat() {
      const s = this.staatFn ? this.staatFn() : null;
      return s || { modus: 'wacht', spelers: FQ.alleSpelers() };
    },
    spelerVan(c, staat) {
      const sl = c.apparaat && FQ.st.telefoons[c.apparaat];
      if (!sl) return null;
      return (staat || this.staat()).spelers.find((p) => p.sleutel === sl) || null;
    },
    bericht(c, d) {
      if (!d || typeof d !== 'object') return;
      const nu = Date.now();
      if (d.t === 'ping') return c.send({ t: 'pong', c: d.c, h: Date.now() });
      if (d.t === 'hallo') {
        c.apparaat = String(d.id || '').slice(0, 40);
        this.stuur(c);
        // poppetjes één voor één sturen (kleine berichten werken op elke telefoon)
        Object.entries(FQ.inh.avatars || {}).forEach(([naam, url]) => { try { c.send({ t: 'ava', naam, url }); } catch (e) { /* weg */ } });
        this.onWijziging?.();
        return;
      }
      if (!c.apparaat) return;
      if (d.t === 'kies') {
        const sp = this.staat().spelers.find((p) => p.id === String(d.speler));
        if (!sp) return;
        // één telefoon per persoon: een oude koppeling vervalt
        for (const [app, sl] of Object.entries(FQ.st.telefoons)) if (sl === sp.sleutel) delete FQ.st.telefoons[app];
        FQ.st.telefoons[c.apparaat] = sp.sleutel;
        FQ.bewaar();
        this.zend();
        this.onWijziging?.();
        return;
      }
      const sp = this.spelerVan(c);
      if (!sp) return;
      if (d.t === 'buzz') this.onBuzz?.(sp.id, Number(d.ht) || nu, nu);
      else this.onActie?.(sp.id, d);
    },
    /* Een persoon loskoppelen: de koppeling met zijn telefoon vervalt, zodat hij (op dezelfde of
       een andere telefoon) zijn naam opnieuw kan kiezen. Punten en voortgang blijven staan. */
    ontkoppel(sleutel) {
      for (const [app, sl] of Object.entries(FQ.st.telefoons)) if (sl === sleutel) delete FQ.st.telefoons[app];
      FQ.bewaar();
      this.zend();
      this.onWijziging?.();
    },
    stuur(c) {
      if (!c.open) return;
      const s = this.staat(), mijn = this.spelerVan(c, s);
      const gekoppeld = new Set(Object.values(FQ.st.telefoons));
      const bezet = s.spelers.filter((p) => gekoppeld.has(p.sleutel)).map((p) => p.id);
      const extra = mijn && this.persoonlijkFn ? this.persoonlijkFn(mijn.id) : {};
      try {
        c.send({ t: 'staat', modus: 'wacht', ...s, ...extra, bezet, mijn: mijn ? mijn.id : null });
      } catch (e) { /* verbinding weg */ }
    },
    zend() {
      this.conns.forEach((c) => this.stuur(c));
    },
    /* Welke spelers (id's van het huidige spel) hebben nu een verbonden telefoon? */
    verbonden() {
      const s = new Set(), st = this.staat();
      this.conns.forEach((c) => {
        const sp = c.open && this.spelerVan(c, st);
        if (sp) s.add(sp.id);
      });
      return s;
    },
    /* Een spelscherm verlaat de telefoons: die gaan terug naar 'wacht', met iedereen als keuzelijst. */
    loslaten() {
      this.staatFn = null;
      this.persoonlijkFn = null;
      this.onBuzz = null;
      this.onActie = null;
      this.onWijziging = null;
      setTimeout(() => this.zend(), 0);
    },
    stop() {
      this.peer?.destroy();
      this.peer = null;
      this.conns.clear();
      this.status = 'uit';
    },
  };
  setInterval(() => FQ.net.peer && FQ.net.zend(), 3000);

  FQ.buzzerUrl = () => {
    const eigen = (FQ.inh.buzzerUrl || '').trim();
    let basis;
    if (eigen) basis = eigen.replace(/#.*$/, '');
    else {
      const u = new URL('buzzer.html', location.href);
      const q = new URLSearchParams(location.search);
      q.delete('spel');
      u.search = q.toString();
      basis = u.toString();
    }
    return basis + '#' + FQ.st.code;
  };
  FQ.sleutel = (team, naam) => team + '|' + naam;
  FQ.alleSpelers = () =>
    FQ.inh.teams.flatMap((t) => t.leden.map((n) => ({ id: FQ.sleutel(t.id, n), sleutel: FQ.sleutel(t.id, n), naam: n, team: t.naam, teamId: t.id, kleur: t.kleur })));
  FQ.netTekst = () => {
    const n = FQ.net.verbonden().size;
    return { uit: 'Telefoons staan uit', verbinden: 'Verbinden met de server…', online: `Klaar voor telefoons · ${n} verbonden`, geen: 'Telefoons niet beschikbaar', fout: 'Probleem met de server' }[FQ.net.status] + (FQ.net.fout ? ` (${FQ.net.fout})` : '');
  };
  /* QR-code, adres en status: voor elk spel waarbij telefoons meedoen. */
  FQ.qrBlok = (titel = 'Telefoons', tekst = 'Scan met je telefoon en kies je naam.') => {
    const url = FQ.buzzerUrl();
    return `<div class="qrvak"><h2>${FQ.e(titel)}</h2><p>${FQ.e(tekst)}</p><div class="qr">${FQ.qrSvg(url)}</div>
      <p class="url">${FQ.e(url)}</p><p class="netstatus ${FQ.net.status}">${FQ.e(FQ.netTekst())}</p>
      ${location.protocol === 'file:' && !FQ.inh.buzzerUrl ? '<p class="waarsch-kort">Dit spel draait nu als los bestand. Telefoons kunnen het alleen openen als het spel online staat.</p>' : ''}</div>`;
  };
  FQ.qrSvg = (tekst) => {
    if (!window.qrcode) return '';
    const q = window.qrcode(0, 'M');
    q.addData(tekst);
    q.make();
    return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  };
})();
