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
    bericht(c, d) {
      if (!d || typeof d !== 'object') return;
      const nu = Date.now();
      if (d.t === 'ping') return c.send({ t: 'pong', c: d.c, h: Date.now() });
      if (d.t === 'hallo') {
        c.apparaat = String(d.id || '').slice(0, 40);
        this.stuur(c);
        this.onWijziging?.();
        return;
      }
      if (d.t === 'kies' && c.apparaat) {
        const spelers = this.staatFn?.().spelers || [];
        const id = d.speler === null ? null : String(d.speler);
        if (id !== null && !spelers.some((s) => s.id === id)) return;
        // één telefoon per speler: oude koppeling vervalt
        for (const [app, sp] of Object.entries(FQ.st.telefoons)) if (sp === id) delete FQ.st.telefoons[app];
        if (id === null) delete FQ.st.telefoons[c.apparaat];
        else FQ.st.telefoons[c.apparaat] = id;
        FQ.bewaar();
        this.zend();
        this.onWijziging?.();
        return;
      }
      if (d.t === 'buzz' && c.apparaat) {
        const sp = FQ.st.telefoons[c.apparaat];
        if (sp) this.onBuzz?.(sp, Number(d.ht) || nu, nu);
      }
    },
    stuur(c) {
      if (!c.open) return;
      const s = this.staatFn ? this.staatFn() : { spelers: [], fase: 'wacht' };
      const bezet = Object.values(FQ.st.telefoons);
      try {
        c.send({ t: 'staat', ...s, bezet, mijn: c.apparaat ? FQ.st.telefoons[c.apparaat] || null : null });
      } catch (e) { /* verbinding weg */ }
    },
    zend() {
      this.conns.forEach((c) => this.stuur(c));
    },
    /* Welke spelers hebben nu een verbonden telefoon? */
    verbonden() {
      const s = new Set();
      this.conns.forEach((c) => {
        const sp = c.apparaat && FQ.st.telefoons[c.apparaat];
        if (sp && c.open) s.add(sp);
      });
      return s;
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
  FQ.qrSvg = (tekst) => {
    if (!window.qrcode) return '';
    const q = window.qrcode(0, 'M');
    q.addData(tekst);
    q.make();
    return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  };
})();
