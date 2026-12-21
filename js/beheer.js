'use strict';
/* Voorbereiden: teams, bord, inhoud per onderdeel en back-up. */
(function () {
  const FQ = (window.FQ = window.FQ || {});
  const e = FQ.e, $ = FQ.$;

  const zet = (obj, pad, waarde) => {
    const d = pad.split('.');
    let o = obj;
    for (let k = 0; k < d.length - 1; k++) {
      if (o[d[k]] == null) o[d[k]] = {};
      o = o[d[k]];
    }
    o[d[d.length - 1]] = waarde;
  };
  const haal = (obj, pad) => pad.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);

  const veld = (label, pad, soort = 'tekst', extra = '') => {
    const v = haal(FQ.inh, pad);
    if (soort === 'vink') return `<label class="vink"><input type="checkbox" data-veld="${pad}" data-soort="vink" ${v ? 'checked' : ''}> ${e(label)}</label>`;
    return `<label class="veld"><span>${e(label)}</span><input ${soort === 'getal' ? 'type="number" inputmode="numeric"' : 'type="text"'} data-veld="${pad}" data-soort="${soort}" value="${e(v)}" ${extra}></label>`;
  };
  const keuze = (label, pad, opties, herteken = false) => {
    const v = haal(FQ.inh, pad);
    return `<label class="veld"><span>${e(label)}</span><select data-veld="${pad}" data-soort="tekst" ${herteken ? 'data-herteken' : ''}>${opties.map(([w, t]) => `<option value="${e(w)}" ${String(v) === String(w) ? 'selected' : ''}>${e(t)}</option>`).join('')}</select></label>`;
  };

  FQ.views.beheer = {
    tab: 'teams',
    zichtbaar: new Set(),
    render(tab) {
      if (tab) this.tab = tab;
      const tabs = [['teams', 'Teams'], ['bord', 'Bord'], ...FQ.inh.rondes.map((r, i) => ['r' + i, `${i + 1}. ${r.titel}`]), ['geluid', 'Geluid'], ['backup', 'Back-up']];
      FQ.app.innerHTML = `${FQ.balk('Voorbereiden: ' + FQ.SPELLEN[FQ.spel].naam, '<button class="knop stil" data-act="home">← Menu</button>', '<button class="knop primair" data-act="lobby">Naar het spel</button>')}
        <nav class="tabs scroll">${tabs.map(([id, t]) => `<button class="tab${this.tab === id ? ' aan' : ''}" data-act="tab" data-tab="${id}">${e(t)}</button>`).join('')}</nav>
        <main class="beheer">${this.inhoud()}</main>`;
      FQ.vulAfbeeldingen(FQ.app);
      if (this.tab === 'bord') FQ.bord.plaats($('.beheer .bord'), {});
    },
    inhoud() {
      if (this.tab === 'teams') return this.teams();
      if (this.tab === 'bord') return this.bordTab();
      if (this.tab === 'backup') return this.backup();
      if (this.tab === 'geluid') return this.geluidTab();
      return this.ronde(Number(this.tab.slice(1)));
    },

    /* ---- Teams ---- */
    teams() {
      return `<section><h2>Het spel</h2><div class="velden">${veld('Titel op het scherm', 'titel')}</div></section>
      <section><h2>Teams</h2><p class="klein">Eén naam per regel. De volgorde bepaalt wie wanneer aan de beurt is.</p>
        <div class="teamlijst">${FQ.inh.teams.map((t, i) => `<div class="teamkaart" style="--k:${e(t.kleur)}">
          <div class="rij"><input type="color" data-veld="teams.${i}.kleur" data-soort="tekst" value="${e(t.kleur)}" aria-label="Kleur"><input type="text" class="teamnaam" data-veld="teams.${i}.naam" data-soort="tekst" value="${e(t.naam)}" aria-label="Teamnaam"></div>
          <textarea rows="6" data-veld="teams.${i}.leden" data-soort="lijst" placeholder="Namen, één per regel" aria-label="Teamleden">${e(t.leden.join('\n'))}</textarea>
          ${t.leden.length ? `<div class="avakeuzes">${t.leden.map((n) => `<div class="avakeuze">${FQ.ava(n, 'middel')}<span>${e(n)}</span>
            <label class="knop stil klein">${FQ.heeftAva(n) ? 'Ander plaatje' : 'Poppetje kiezen'}<input type="file" accept="image/*" data-avatar="${e(n)}" hidden></label>
            ${FQ.heeftAva(n) ? `<button class="knop stil klein" data-act="avaWeg" data-naam="${e(n)}">Weghalen</button>` : ''}</div>`).join('')}</div>` : ''}
          <div class="pionkeuze">${FQ.bord.pionHtml(t)}<span><b>Pion op het bord</b><small>${t.pion ? 'Eigen plaatje' : 'Standaard: de eerste letter'}</small></span>
            <label class="knop stil klein">${t.pion ? 'Ander plaatje' : 'Plaatje kiezen'}<input type="file" accept="image/*" data-pion="${i}" hidden></label>
            ${t.pion ? `<button class="knop stil klein" data-act="pionWeg" data-i="${i}">Weghalen</button>` : ''}</div>
          <button class="knop stil klein" data-act="teamWeg" data-i="${i}">Team verwijderen</button></div>`).join('')}</div>
        <p class="klein">Een poppetje komt overal terug waar de naam van die speler staat, ook op de telefoons. Een PNG met doorzichtige achtergrond ziet er het mooist uit.</p>
        <button class="knop" data-act="teamErbij">Team toevoegen</button>
        <button class="knop stil" data-act="husselen">Teams willekeurig indelen</button></section>`;
    },

    /* ---- Bord ---- */
    bordTab() {
      const b = FQ.inh.bord, pl = this.plaatsen;
      const extra = pl ? `<div class="plaatslaag" data-act="plaatsKlik"></div>${pl.map((p, k) => `<div class="vak geplaatst" style="left:${p.x}%;top:${p.y}%">${k === 0 ? 'S' : k}</div>`).join('')}` : '';
      return `<section><h2>Family friendly</h2><p class="klein">Aan: het bord heeft opdrachten <b>zonder drinken</b> (bonussen, straffen, spelletjes en opdrachten voor punten). Uit: het bord met drankopdrachten. Je kunt dit ook op het bordscherm omzetten; de spelstand blijft gewoon staan.</p>
        <button class="knop stil ffknop${FQ.ff() ? ' aan' : ''}" style="max-width:26rem" data-act="ff" aria-pressed="${FQ.ff()}"><span>Family friendly ${FQ.ff() ? 'staat aan' : 'staat uit'}</span><span class="schakel"></span></button></section>
      <section><h2>Het bord</h2>
        <p>Standaard is het bord een spiraal van 100 vakjes, zoals een ganzenbord. Wil je je eigen ontwerp? Upload het als afbeelding en klik daarna de vakjes aan, in volgorde: eerst de start, dan vakje 1 tot en met 100.</p>
        <div class="bordvoorbeeld">${pl ? FQ.bord.html({ geenPionnen: true, vakjes: [], extra }).replace('class="route"', 'class="route verborgen"') : FQ.bord.html()}</div>
        ${pl ? `<div class="rij"><b>Klik vakje ${pl.length === 0 ? 'Start' : pl.length} aan</b> <span class="klein">(${pl.length} van 101)</span>
            <button class="knop" data-act="plaatsTerug" ${pl.length ? '' : 'disabled'}>Laatste weghalen</button>
            <button class="knop stil" data-act="plaatsStop">Annuleren</button>
            <button class="knop primair" data-act="plaatsKlaar" ${pl.length === 101 ? '' : 'disabled'}>Opslaan</button></div>`
          : `<div class="rij"><label class="knop">Eigen bord uploaden<input type="file" accept="image/*" data-bordfoto hidden></label>
            ${b.afbeelding ? `<button class="knop" data-act="plaatsBegin">Vakjes aanklikken</button><button class="knop stil" data-act="bordStandaard">Terug naar het standaardbord</button>` : ''}</div>
            ${b.afbeelding ? `<div class="velden">${veld('Toon genummerde vakjes over mijn afbeelding', 'bord.toonVakjes', 'vink')}</div><p class="klein">${Array.isArray(b.vakjes) && b.vakjes.length === 101 ? 'De vakjes zijn geplaatst.' : 'De vakjes zijn nog niet geplaatst; de pionnen lopen nu over de standaardspiraal.'}</p>` : ''}`}
      </section>`;
    },

    /* ---- Onderdelen ---- */
    ronde(i) {
      const r = FQ.inh.rondes[i], p = `rondes.${i}`, s = r.inst;
      const types = Object.entries(FQ.TYPES).map(([k, v]) => [k, v.naam]);
      let html = `<section><h2>Onderdeel ${i + 1}</h2><div class="velden">${veld('Naam op het scherm', p + '.titel')}${keuze('Soort spel', p + '.type', types, true)}</div></section>`;
      const teamPools = (wat, nodig) => `<section><h2>${wat === 'woorden' ? 'Woorden' : 'Namen'}</h2>
        <p class="klein">Elk team heeft een eigen lijst. Laat iemand anders de ${wat} voor jouw team invullen: de lijsten staan standaard dicht, zodat je alleen ziet wat je zelf typt. Raakt een lijst op, dan worden ${wat} uit de reservelijst gebruikt.</p>
        <div class="pools">${FQ.inh.teams.map((t) => this.pool(`${p}.pools.${t.id}`, t.naam, nodig, t.kleur)).join('')}${this.pool(`${p}.pools.reserve`, 'Reserve (voor alle teams)', 0)}</div></section>`;
      if (r.type === 'dertig') {
        const nodig = Math.max(1, s.beurtenPerLid) * Math.min(...FQ.inh.teams.map((t) => Math.max(1, t.leden.length))) * s.woordenPerKaart;
        html += `<section><h2>Spelregels</h2><div class="velden">${veld('Seconden per beurt', p + '.inst.seconden', 'getal')}${veld('Woorden per kaart', p + '.inst.woordenPerKaart', 'getal')}${veld('Keer uitleggen per persoon (kleinste team telt)', p + '.inst.beurtenPerLid', 'getal')}${veld('Vakjes per goed woord', p + '.inst.puntPerWoord', 'getal')}</div>
          <p class="klein">Met deze instellingen heeft elk team ${nodig} woorden nodig.</p></section>` + teamPools('woorden', nodig);
      } else if (r.type === 'wieishet') {
        const nodig = Math.ceil((s.seconden / 180) * 18) * Math.max(1, s.beurtenPerTeam);
        html += `<section><h2>Spelregels</h2><div class="velden">${veld('Seconden per beurt', p + '.inst.seconden', 'getal')}${veld('Beurten per team', p + '.inst.beurtenPerTeam', 'getal')}${veld('Vakjes per geraden naam', p + '.inst.puntPerNaam', 'getal')}</div>
          <p class="klein">Reken op zo'n ${nodig} namen per team (inclusief overgeslagen namen).</p></section>` + teamPools('namen', nodig);
      } else if (r.type === 'foto') {
        html += `<section><h2>Spelregels</h2><div class="velden">${veld('Seconden uitzoomen', p + '.inst.zoomSeconden', 'getal')}${veld('Begin-zoom (×)', p + '.inst.startZoom', 'getal')}${veld('Punten aan het begin', p + '.inst.maxPunten', 'getal')}${veld('Punten aan het eind', p + '.inst.minPunten', 'getal')}${keuze('Wie mag raden', p + '.inst.wieSpeelt', [['alle', 'Alle teams, wie het eerst goed roept'], ['kiezer', 'Alleen het team dat de categorie koos']])}</div></section>
          <section><h2>Categorieën en foto's</h2><p class="klein">Maak evenveel categorieën als teams (nu ${FQ.inh.teams.length}). Klik op een foto om het punt te kiezen waar het spel inzoomt.</p>
          ${r.categorieen.map((c, ci) => `<div class="categorie"><div class="rij"><input type="text" class="catnaam" data-veld="${p}.categorieen.${ci}.naam" data-soort="tekst" value="${e(c.naam)}" placeholder="Naam van de categorie" aria-label="Naam van de categorie"><button class="knop stil klein" data-act="catWeg" data-i="${i}" data-c="${ci}">Categorie verwijderen</button></div>
            <div class="fotogrid">${c.fotos.map((f, fi) => `<div class="fotokaart"><div class="focus" data-act="focus" data-i="${i}" data-c="${ci}" data-f="${fi}"><img alt="" data-ref="${e(f.img)}"><span class="punt" style="left:${f.fx ?? 50}%;top:${f.fy ?? 50}%"></span></div>
              <input type="text" data-veld="${p}.categorieen.${ci}.fotos.${fi}.antwoord" data-soort="tekst" value="${e(f.antwoord)}" placeholder="Antwoord" aria-label="Antwoord">
              <button class="knop stil klein" data-act="fotoWeg" data-i="${i}" data-c="${ci}" data-f="${fi}">Verwijderen</button></div>`).join('')}
              <label class="fotokaart nieuw"><input type="file" accept="image/*" multiple data-fotos="${i}.${ci}" hidden><span>Foto's toevoegen</span></label></div></div>`).join('')}
          <button class="knop" data-act="catErbij" data-i="${i}">Categorie toevoegen</button></section>`;
      } else if (r.type === 'vrij') {
        html += `<section><h2>Uitleg</h2><p class="klein">Dit onderdeel bedenk je later. Tijdens het spel geef je hier handmatig punten per team. De uitleg hieronder komt op het scherm.</p>
          <textarea rows="6" data-veld="${p}.uitleg" data-soort="tekst">${e(r.uitleg)}</textarea></section>`;
      } else if (r.type === 'categorie') {
        html += `<section><h2>Spelregels</h2><div class="velden">${veld('Aantal categorieën', p + '.inst.aantal', 'getal')}${veld('Seconden om het waar te maken (0 = geen klok)', p + '.inst.seconden', 'getal')}${veld('Punten als het bod gehaald wordt', p + '.inst.puntenGehaald', 'getal')}${veld('Minpunten als het niet lukt', p + '.inst.puntenMis', 'getal')}</div></section>
          <section><h2>Categorieën</h2><p class="klein">Eén categorie per regel: eerst de naam, dan een streep en de antwoorden met puntkomma's ertussen: <code>Planeten | Mercurius; Venus; Aarde; …</code>. De antwoorden komen pas na afloop op de tv. De bovenste ${r.inst.aantal} worden gespeeld.</p>
          <div class="pools">${this.pool(`${p}.vragen`, 'Categorieën', r.inst.aantal, null, 'regel')}</div></section>`;
      } else if (r.type === 'imposter') {
        html += `<section><h2>Spelregels</h2><div class="velden">${veld('Spelers per potje (ongeveer)', p + '.inst.groep', 'getal')}${veld('Aantal keer iedereen spelen', p + '.inst.herhalen', 'getal')}${veld('Vragen vóór de eerste stemming', p + '.inst.eersteStemNa', 'getal')}${veld('Imposter wint bij nog … spelers over', p + '.inst.overblijvers', 'getal')}${veld('Punten als de imposter wint', p + '.inst.winst', 'getal')}${veld('Minpunten per stem op een onschuldige', p + '.inst.straf', 'getal')}</div>
          <p class="klein">Met meer spelers dan één potje worden de spelers door elkaar in groepjes verdeeld, die na elkaar spelen.</p></section>
          <section><h2>Vraagparen</h2><p class="klein">Eén paar per regel, met een streep ertussen: <code>Welk dier wil je als huisdier? | Welk dier zie je graag in de dierentuin?</code>. Welke van de twee de imposter krijgt, kiest het spel pas tijdens het spelen. Zo kun je zelf ook meedoen.</p>
          <div class="pools">${this.pool(`${p}.vragen`, 'Vraagparen', 0, null, 'regel')}</div></section>`;
      } else if (r.type === 'finale') {
        html += `<section><h2>Spelregels</h2><div class="velden">${veld('Seconden per ronde', p + '.inst.seconden', 'getal')}${veld('Spelers per team', p + '.inst.spelersPerTeam', 'getal')}${veld('Punten per eindplek (1e, 2e, …)', p + '.inst.punten')}
            ${keuze('Na een fout antwoord', p + '.inst.naFout', [['volgende', 'Door naar de volgende vraag'], ['opnieuw', 'Anderen mogen nog drukken']])}${veld('Klok stopt tijdens het antwoorden', p + '.inst.klokStopt', 'vink')}</div></section>
          <section><h2>Vragen</h2><p class="klein">Eén vraag per regel, met het antwoord na een streep: <code>Hoeveel kaarsen heeft een adventskrans? | 4</code>. De vragen komen in deze volgorde.</p>
          ${(() => { const n = r.vragen.length, v = n ? FQ.finaleVanaf() % n : 0; return v ? `<p class="waarsch-kort">De vragen 1 tot en met ${v} zijn in een vorige finale al geweest. De volgende finale begint bij <b>vraag ${v + 1}</b> (nog ${n - v} nieuwe vragen). <button class="knop stil klein" data-act="finaleVanafReset">Weer bij vraag 1 beginnen</button></p>` : ''; })()}
          <div class="pools">${this.pool(`${p}.vragen`, 'Vragen', 0, null, 'regel')}</div></section>`;
      }
      return html;
    },
    pool(pad, titel, nodig, kleur, scheiding = 'komma') {
      const lijst = haal(FQ.inh, pad) || [], open = this.zichtbaar.has(pad);
      return `<div class="pool" style="--k:${e(kleur || 'var(--accent)')}">
        <div class="pool-kop"><span class="stip"></span><b>${e(titel)}</b><span class="tel">${lijst.length}${nodig ? ` van ${nodig}` : ''}</span><button class="knop stil klein" data-act="poolToon" data-pad="${pad}">${open ? 'Lijst verbergen' : 'Lijst tonen'}</button></div>
        ${open
          ? `<textarea rows="10" data-veld="${pad}" data-soort="lijst">${e(lijst.join('\n'))}</textarea>`
          : `<div class="rij"><input type="text" data-toevoeg="${pad}" data-scheiding="${scheiding}" placeholder="${scheiding === 'regel' ? 'Eén regel, dan Enter' : "Typ en druk Enter (meerdere met komma's)"}" aria-label="Toevoegen aan ${e(titel)}"><button class="knop" data-act="poolVoeg" data-pad="${pad}">Toevoegen</button></div>
             ${this.laatst?.pad === pad ? `<p class="klein ok">${e(this.laatst.n)} toegevoegd</p>` : ''}`}
      </div>`;
    },

    /* ---- Back-up ---- */
    /* ---- Geluid: eigen muziek bij winst en verlies ---- */
    geluidTab() {
      const inst = FQ.geluid.muziekInst();
      const tijd = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
      const blok = (soort, titel, uitleg, metDuur = true) => {
        const lijst = inst[soort];
        return `<section><h2>${titel} <small class="klein">(${lijst.length} ${lijst.length === 1 ? 'nummer' : 'nummers'})</small></h2><p class="klein">${uitleg}</p>
          ${lijst.length ? `<div class="muzieklijst">${lijst.map((m, k) => `<div class="muziekrij"><b>${k + 1}. ${e(m.naam)}</b>
              <label class="veld"><span>Begin bij</span><input type="text" inputmode="numeric" data-muziek-start="${soort}.${k}" value="${tijd(m.start || 0)}" placeholder="0:45"></label>
              ${metDuur ? `<label class="veld"><span>Seconden</span><input type="number" inputmode="numeric" data-muziek-duur="${soort}.${k}" value="${m.duur || 15}"></label>` : '<span class="klein">speelt tot je de uitleg sluit</span>'}
              <button class="knop" data-act="muziekTest" data-soort="${soort}" data-k="${k}">Afspelen</button>
              <button class="knop stil" data-act="muziekWeg" data-soort="${soort}" data-k="${k}">Weghalen</button></div>`).join('')}</div>`
            : `<p>${metDuur ? 'Nog geen muziek gekozen: er klinkt nu een ingebouwd deuntje.' : 'Nog geen muziek gekozen: de uitleg is dan stil.'}</p>`}
          <div class="rij"><label class="knop primair">Nummers toevoegen<input type="file" accept="audio/*" multiple data-muziek="${soort}" hidden></label>
            ${lijst.length ? '<button class="knop stil" data-act="muziekStop">Stop</button>' : metDuur ? `<button class="knop stil" data-act="muziekTest" data-soort="${soort}">Ingebouwd deuntje afspelen</button>` : ''}</div>
        </section>`;
      };
      return `<section><h2>Geluid</h2><p>De klok tikt steeds sneller en harder naarmate de tijd opraakt, pionnen tokken over het bord en bij een opdracht gaat de sirene. Bij een overwinning en bij pech speelt je eigen muziek.</p>
        <p class="klein">Je kunt per soort meerdere nummers toevoegen (meerdere tegelijk selecteren mag). Ze komen <b>om de beurt</b> aan bod: 1, 2, 3, … en dan weer van voren af aan. Vul per nummer in waar het refrein begint en hoe lang het moet spelen. De muziek hoort bij dit spel: het andere spel heeft zijn eigen muziek. Bij <b>Back-up downloaden</b> gaat de muziek mee in het bestand.</p></section>
        ${blok('winst', 'Overwinning', 'Speelt bij iets goeds: een categorie gehaald, alle woorden geraden, de imposter ontmaskerd, de winnaar van een onderdeel.')}
        ${blok('intro', 'Uitleg aan het begin', 'Speelt zolang de uitleg en de teamonthulling op het scherm staan, en stopt zodra je naar het bord gaat. Is het nummer afgelopen, dan begint het opnieuw. Heb je meerdere nummers, dan komt elke keer het volgende.', false)}
        ${blok('verlies', 'Pech', 'Speelt bij iets slechts: een categorie niet gehaald, een onschuldige weggestemd, iemand valt af in de finale, een shotje geweigerd.')}`;
    },
    backup() {
      return `<section><h2>Back-up</h2>
        <p>Alles staat in deze browser. Een back-up is één bestand met alles van dit spel: teams, woorden, vragen, foto's, poppetjes, pionnen en muziek. Bewaar het op je harde schijf, en zet het terug met Back-up terugzetten (ook op een andere laptop of browser).</p>
        <p class="klein">De spelstand (punten) gaat niet mee: een teruggezette back-up begint bij nul.</p>
        <div class="rij"><button class="knop primair" data-act="export">Back-up downloaden</button><label class="knop">Back-up terugzetten<input type="file" accept="application/json,.json" data-import hidden></label></div></section>
      <section><h2>Online adres voor de buzzers</h2><p class="klein">Laat leeg als je het spel online opent; dan werkt het vanzelf. Alleen invullen als de telefoons een ander adres moeten openen, bijvoorbeeld <code>https://jouwsite.netlify.app/buzzer.html</code>.</p>
        <div class="velden">${veld('Adres van buzzer.html', 'buzzerUrl')}</div></section>
      <section><h2>Voorbereiden voor een nieuwe groep</h2>
        <p class="klein">Haalt alle poppetjes van spelers, alle eigen pionnen en alle muziek van dit spel weg. Teams, woorden en vragen blijven staan. Maak eerst een back-up als je ze wilt bewaren.</p>
        <div class="rij"><button class="knop" data-act="mediaWeg">Poppetjes, pionnen en muziek weghalen</button></div></section>
      <section><h2>Opnieuw beginnen</h2>
        <div class="rij"><button class="knop" data-act="resetStand">Spelstand op nul zetten</button><button class="knop stil" data-act="voorbeeld">Voorbeeldinhoud terugzetten</button></div>
        <p class="klein">Spelstand op nul zetten haalt alle punten weg en zet alle onderdelen op "nog spelen". Je inhoud blijft staan.</p></section>`;
    },

    /* ---- Invoer ---- */
    lees(el) {
      const s = el.dataset.soort;
      if (s === 'vink') return el.checked;
      if (s === 'getal') { const n = Number(el.value); return isNaN(n) ? null : n; }
      if (s === 'lijst') return el.value.split('\n').map((x) => x.trim()).filter(Boolean);
      return el.value;
    },
    invoer(ev) {
      const el = ev.target;
      if (!el.dataset?.veld || el.tagName === 'SELECT' || el.type === 'checkbox') return;
      const v = this.lees(el);
      if (v === null) return;
      zet(FQ.inh, el.dataset.veld, v);
      clearTimeout(this.tBewaar);
      this.tBewaar = setTimeout(() => FQ.bewaar(), 300);
      const tel = el.closest('.pool')?.querySelector('.tel');
      if (tel && Array.isArray(v)) tel.textContent = tel.textContent.replace(/^\d+/, v.length);
    },
    async wijzig(ev) {
      const el = ev.target;
      if (el.dataset?.muziekStart || el.dataset?.muziekDuur) {
        const inst = FQ.geluid.muziekInst(), [soort, k] = (el.dataset.muziekStart || el.dataset.muziekDuur).split('.'), m = inst[soort]?.[Number(k)];
        if (!m) return;
        if (el.dataset.muziekStart) {
          const d = String(el.value).trim().split(/[:.,]/).map(Number);
          const sec = d.length > 1 ? d[0] * 60 + (d[1] || 0) : d[0];
          if (!Number.isFinite(sec) || sec < 0) return FQ.melding('Vul de tijd in als minuten:seconden, bijvoorbeeld 0:45.');
          m.start = sec;
        } else m.duur = Math.max(2, Math.min(120, Number(el.value) || 15));
        FQ.geluid.bewaarMuziek(inst);
        return;
      }
      if (el.dataset?.muziek) {
        const soort = el.dataset.muziek, bestanden = [...el.files];
        if (!bestanden.length) return;
        const inst = FQ.geluid.muziekInst();
        let n = 0;
        for (const f of bestanden) {
          if (f.size > 30 * 1024 * 1024) { FQ.melding(`${f.name} is te groot (meer dan 30 MB).`); continue; }
          try {
            const id = FQ.uid();
            await FQ.img.zet('muziek:' + id, f);
            inst[soort].push({ id, naam: f.name.replace(/\.[^.]+$/, ''), start: 0, duur: 15 });
            n++;
          } catch (err) { FQ.melding(`${f.name} kon niet worden opgeslagen.`); }
        }
        FQ.geluid.bewaarMuziek(inst);
        this.render();
        if (n) FQ.melding(`${n === 1 ? 'Nummer' : n + ' nummers'} toegevoegd. Vul nog in waar het refrein begint.`);
        return;
      }
      if (el.dataset?.veld) {
        const v = this.lees(el);
        if (v === null) return;
        zet(FQ.inh, el.dataset.veld, v);
        if (el.dataset.veld.endsWith('.type')) {
          const i = Number(el.dataset.veld.split('.')[1]), r = FQ.inh.rondes[i];
          r.titel = FQ.TYPES[r.type].naam;
          FQ.normaliseer(FQ.inh, FQ.spel);
        }
        FQ.bewaar();
        if (el.dataset.herteken !== undefined || el.type === 'checkbox' || /\.(naam|leden|kleur)$|beurtenPerLid|woordenPerKaart|seconden|beurtenPerTeam|titel$/.test(el.dataset.veld)) {
          const f = document.activeElement?.dataset?.veld;
          this.render();
          if (f) document.querySelector(`[data-veld="${CSS.escape(f)}"]`)?.focus();
        }
        return;
      }
      try {
        if (el.matches('[data-pion]')) {
          const f = el.files[0];
          if (!f) return;
          FQ.inh.teams[Number(el.dataset.pion)].pion = await FQ.maakAvatar(f, 260);
          FQ.bewaar();
          this.render();
          FQ.melding('Pion toegevoegd.');
        } else if (el.matches('[data-avatar]')) {
          const f = el.files[0];
          if (!f) return;
          FQ.inh.avatars[el.dataset.avatar] = await FQ.maakAvatar(f);
          FQ.bewaar();
          this.render();
          FQ.melding('Poppetje toegevoegd.');
        } else if (el.matches('[data-fotos]')) {
          const [i, ci] = el.dataset.fotos.split('.').map(Number), c = FQ.inh.rondes[i].categorieen[ci];
          FQ.melding("Foto's worden toegevoegd…");
          for (const f of el.files) c.fotos.push({ img: await FQ.img.nieuw(f), antwoord: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '), fx: 50, fy: 50 });
          FQ.bewaar();
          this.render();
        } else if (el.matches('[data-bordfoto]')) {
          const f = el.files[0];
          if (!f) return;
          const ref = await FQ.img.nieuw(f, 2400), url = await FQ.img.url(ref);
          const im = new Image();
          im.onload = () => {
            FQ.inh.bord.afbeelding = ref;
            FQ.inh.bord.ratio = im.naturalWidth / im.naturalHeight;
            FQ.inh.bord.vakjes = null;
            FQ.bewaar();
            this.render();
            FQ.melding('Bord geplaatst. Klik nu de vakjes aan.');
          };
          im.src = url;
        } else if (el.matches('[data-import]')) {
          const f = el.files[0];
          if (!f) return;
          const obj = JSON.parse(await f.text());
          if (!(await FQ.vraag('De huidige inhoud van dit spel wordt vervangen door de back-up. Doorgaan?', { ja: 'Terugzetten', gevaar: true }))) return;
          await FQ.importeer(obj);
          this.render();
          FQ.melding('Back-up teruggezet.');
        }
      } catch (err) {
        FQ.melding('Dat lukte niet: ' + err.message);
      }
    },

    act: {
      tab(el) { this.plaatsen = null; this.laatst = null; this.render(el.dataset.tab); },
      teamErbij() {
        const n = FQ.inh.teams.length;
        FQ.inh.teams.push({ id: 't' + FQ.uid(), naam: 'Team ' + (n + 1), kleur: FQ.KLEUREN[n % FQ.KLEUREN.length], leden: [] });
        FQ.bewaar();
        this.render();
      },
      async teamWeg(el) {
        const t = FQ.inh.teams[Number(el.dataset.i)];
        if (FQ.inh.teams.length <= 2) return FQ.melding('Er zijn minstens twee teams nodig.');
        if (!(await FQ.vraag(`${t.naam} verwijderen? De woorden en namen van dit team gaan ook weg.`, { ja: 'Verwijderen', gevaar: true }))) return;
        FQ.inh.teams.splice(Number(el.dataset.i), 1);
        FQ.inh.rondes.forEach((r) => delete r.pools[t.id]);
        FQ.bewaar();
        this.render();
      },
      async husselen() {
        const alle = FQ.inh.teams.flatMap((t) => t.leden);
        if (!alle.length) return FQ.melding('Vul eerst namen in.');
        if (!(await FQ.vraag(`Alle ${alle.length} spelers willekeurig over de teams verdelen?`))) return;
        const s = FQ.schud(alle);
        FQ.inh.teams.forEach((t) => (t.leden = []));
        s.forEach((n, k) => FQ.inh.teams[k % FQ.inh.teams.length].leden.push(n));
        FQ.bewaar();
        this.render();
      },
      poolToon(el) {
        const p = el.dataset.pad;
        this.zichtbaar.has(p) ? this.zichtbaar.delete(p) : this.zichtbaar.add(p);
        this.laatst = null;
        this.render();
      },
      poolVoeg(el) {
        const pad = el.dataset.pad || el.dataset.toevoeg;
        const inp = el.matches('input') ? el : el.closest('.pool').querySelector('input[data-toevoeg]');
        const sep = inp.dataset.scheiding === 'regel' ? /\n/ : /[\n,]/;
        const nieuw = inp.value.split(sep).map((x) => x.trim()).filter(Boolean);
        if (!nieuw.length) return;
        const lijst = haal(FQ.inh, pad) || [];
        lijst.push(...nieuw);
        zet(FQ.inh, pad, lijst);
        FQ.bewaar();
        this.laatst = { pad, n: nieuw.length === 1 ? '1 regel' : nieuw.length + ' regels' };
        this.render();
        document.querySelector(`[data-toevoeg="${CSS.escape(pad)}"]`)?.focus();
      },
      catErbij(el) {
        FQ.inh.rondes[Number(el.dataset.i)].categorieen.push({ naam: '', fotos: [] });
        FQ.bewaar();
        this.render();
      },
      async catWeg(el) {
        const r = FQ.inh.rondes[Number(el.dataset.i)], c = r.categorieen[Number(el.dataset.c)];
        if (c.fotos.length && !(await FQ.vraag(`Categorie met ${c.fotos.length} foto's verwijderen?`, { ja: 'Verwijderen', gevaar: true }))) return;
        c.fotos.forEach((f) => f.img?.startsWith('idb:') && FQ.img.weg(f.img.slice(4)));
        r.categorieen.splice(Number(el.dataset.c), 1);
        FQ.bewaar();
        this.render();
      },
      fotoWeg(el) {
        const c = FQ.inh.rondes[Number(el.dataset.i)].categorieen[Number(el.dataset.c)];
        const [f] = c.fotos.splice(Number(el.dataset.f), 1);
        if (f?.img?.startsWith('idb:')) FQ.img.weg(f.img.slice(4));
        FQ.bewaar();
        this.render();
      },
      focus(el, ev) {
        const f = FQ.inh.rondes[Number(el.dataset.i)].categorieen[Number(el.dataset.c)].fotos[Number(el.dataset.f)];
        const im = el.querySelector('img').getBoundingClientRect();
        f.fx = Math.round(Math.max(0, Math.min(100, ((ev.clientX - im.left) / im.width) * 100)));
        f.fy = Math.round(Math.max(0, Math.min(100, ((ev.clientY - im.top) / im.height) * 100)));
        el.querySelector('.punt').style.left = f.fx + '%';
        el.querySelector('.punt').style.top = f.fy + '%';
        FQ.bewaar();
      },
      plaatsBegin() { this.plaatsen = []; this.render(); },
      plaatsKlik(el, ev) {
        if (!this.plaatsen || this.plaatsen.length >= 101) return;
        const r = el.getBoundingClientRect();
        this.plaatsen.push({ x: +(((ev.clientX - r.left) / r.width) * 100).toFixed(2), y: +(((ev.clientY - r.top) / r.height) * 100).toFixed(2) });
        this.render();
      },
      plaatsTerug() { this.plaatsen.pop(); this.render(); },
      plaatsStop() { this.plaatsen = null; this.render(); },
      plaatsKlaar() {
        FQ.inh.bord.vakjes = this.plaatsen;
        this.plaatsen = null;
        FQ.bewaar();
        this.render();
        FQ.melding('Vakjes opgeslagen.');
      },
      async bordStandaard() {
        if (!(await FQ.vraag('Je eigen bord weghalen en het standaardbord gebruiken?'))) return;
        FQ.inh.bord = { afbeelding: null, vakjes: null, toonVakjes: true, ratio: 16 / 9 };
        FQ.bewaar();
        this.render();
      },
      async export() {
        const data = await FQ.exporteer();
        const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `familiequiz-${FQ.spel}-${new Date().toLocaleDateString('nl-NL').replace(/\D+/g, '-')}.json`;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      },
      async muziekTest(el) {
        FQ.geluid.init();
        const soort = el.dataset.soort;
        if (el.dataset.k === undefined) return FQ.geluid[soort]();
        const nr = FQ.geluid.muziekInst()[soort][Number(el.dataset.k)];
        if (!(await FQ.geluid.speelNummer(nr))) FQ.melding('Afspelen lukte niet. Staat het geluid aan?');
      },
      muziekStop() { FQ.geluid.stopMuziek(); },
      finaleVanafReset() { FQ.zetFinaleVanaf(0); this.render(); },
      async muziekWeg(el) {
        const soort = el.dataset.soort, inst = FQ.geluid.muziekInst(), [m] = inst[soort].splice(Number(el.dataset.k), 1);
        if (!m) return;
        FQ.geluid.stopMuziek();
        FQ.geluid.bewaarMuziek(inst);
        await FQ.geluid.ruimMuziekOp(m.id);
        this.render();
      },
      async mediaWeg() {
        if (!(await FQ.vraag('Alle poppetjes, pionnen en muziek van dit spel weghalen? Teams, woorden en vragen blijven staan.', { ja: 'Weghalen', gevaar: true }))) return;
        FQ.geluid.stopMuziek();
        const oud = FQ.geluid.muziekInst();
        FQ.inh.avatars = {};
        FQ.inh.teams.forEach((t) => delete t.pion);
        FQ.geluid.bewaarMuziek({ winst: [], verlies: [], intro: [] });
        for (const l of Object.values(oud)) for (const nr of l) await FQ.geluid.ruimMuziekOp(nr.id);
        this.render();
        FQ.melding('Poppetjes, pionnen en muziek zijn weggehaald.');
      },
      pionWeg(el) {
        delete FQ.inh.teams[Number(el.dataset.i)].pion;
        FQ.bewaar();
        this.render();
      },
      avaWeg(el) {
        delete FQ.inh.avatars[el.dataset.naam];
        FQ.bewaar();
        this.render();
      },
      async resetStand() {
        if (!(await FQ.vraag('Alle punten weghalen en opnieuw beginnen met het spel?', { ja: 'Op nul zetten', gevaar: true }))) return;
        FQ.wisVoortgang();
        FQ.melding('De spelstand staat op nul.');
      },
      async voorbeeld() {
        if (!(await FQ.vraag('Alle inhoud van dit spel vervangen door de voorbeeldinhoud? Je eigen woorden, namen, foto’s en vragen gaan verloren (maak eerst een back-up).', { ja: 'Vervangen', gevaar: true }))) return;
        FQ.inh = FQ.normaliseer(FQ.voorbeeld(FQ.spel), FQ.spel);
        FQ.bewaar();
        this.render();
      },
    },
  };
})();
