'use strict';
/* Voorbeeldinhoud om het spel mee uit te proberen. Vervang alles via Voorbereiden. */
(function () {
  const svg = (s) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 400 300">${s}</svg>`);
  const F = {
    boom: svg('<rect width="400" height="300" fill="#1b3a5c"/><circle cx="60" cy="50" r="3" fill="#fff"/><circle cx="330" cy="80" r="2" fill="#fff"/><circle cx="280" cy="30" r="2.5" fill="#fff"/><rect y="250" width="400" height="50" fill="#eef4fb"/><rect x="185" y="225" width="30" height="40" fill="#6b4226"/><polygon points="200,40 120,150 280,150" fill="#1e7a45"/><polygon points="200,90 100,200 300,200" fill="#1e7a45"/><polygon points="200,140 85,240 315,240" fill="#17633a"/><polygon points="200,18 207,38 228,38 211,50 218,70 200,58 182,70 189,50 172,38 193,38" fill="#f4c247"/><circle cx="170" cy="130" r="9" fill="#d7263d"/><circle cx="235" cy="175" r="9" fill="#f4c247"/><circle cx="150" cy="215" r="10" fill="#3a86ff"/><circle cx="255" cy="222" r="10" fill="#d7263d"/><circle cx="205" cy="195" r="8" fill="#fff"/>'),
    sneeuwpop: svg('<rect width="400" height="300" fill="#6fa8dc"/><rect y="240" width="400" height="60" fill="#fff"/><circle cx="200" cy="215" r="62" fill="#fff" stroke="#cfe0f0" stroke-width="3"/><circle cx="200" cy="130" r="44" fill="#fff" stroke="#cfe0f0" stroke-width="3"/><circle cx="185" cy="122" r="5" fill="#222"/><circle cx="215" cy="122" r="5" fill="#222"/><polygon points="200,132 240,140 200,144" fill="#f28c28"/><rect x="160" y="160" width="80" height="16" rx="6" fill="#d7263d"/><rect x="222" y="168" width="16" height="45" rx="5" fill="#d7263d"/><rect x="168" y="62" width="64" height="45" fill="#222"/><rect x="152" y="100" width="96" height="10" fill="#222"/><circle cx="200" cy="200" r="5" fill="#222"/><circle cx="200" cy="225" r="5" fill="#222"/>'),
    cadeau: svg('<rect width="400" height="300" fill="#7a1022"/><rect x="110" y="120" width="180" height="140" fill="#2a9d8f"/><rect x="95" y="95" width="210" height="40" fill="#238579"/><rect x="185" y="95" width="30" height="165" fill="#f4c247"/><path d="M200 95 C150 40 120 80 160 95 Z" fill="#f4c247"/><path d="M200 95 C250 40 280 80 240 95 Z" fill="#f4c247"/><circle cx="200" cy="95" r="12" fill="#e0a92e"/>'),
    kaars: svg('<rect width="400" height="300" fill="#2b1b3d"/><circle cx="200" cy="95" r="70" fill="#f4c247" opacity=".15"/><rect x="170" y="120" width="60" height="140" rx="6" fill="#fff4dc"/><path d="M180 120 q10 25 0 40" stroke="#efe0bd" stroke-width="8" fill="none"/><line x1="200" y1="120" x2="200" y2="104" stroke="#333" stroke-width="3"/><path d="M200 60 C220 85 215 105 200 108 C185 105 180 85 200 60 Z" fill="#ffb627"/><path d="M200 78 C208 92 206 102 200 104 C194 102 192 92 200 78 Z" fill="#fff3b0"/><ellipse cx="200" cy="262" rx="80" ry="14" fill="#b08d57"/>'),
    huisje: svg('<rect width="400" height="300" fill="#22344f"/><circle cx="330" cy="60" r="26" fill="#f6f1d5"/><rect y="230" width="400" height="70" fill="#f2f6fb"/><rect x="120" y="140" width="160" height="100" fill="#a34a28"/><polygon points="100,145 200,70 300,145" fill="#5a2e1c"/><path d="M100 145 L200 70 L300 145 L285 150 L200 88 L115 150 Z" fill="#fff"/><rect x="240" y="80" width="22" height="45" fill="#5a2e1c"/><rect x="236" y="76" width="30" height="8" fill="#fff"/><rect x="140" y="165" width="40" height="35" fill="#ffd86b"/><rect x="215" y="180" width="36" height="60" fill="#3b1f12"/><circle cx="160" cy="50" r="2" fill="#fff"/><circle cx="60" cy="90" r="2" fill="#fff"/>'),
    muts: svg('<rect width="400" height="300" fill="#e9eef5"/><path d="M110 210 C110 110 290 110 290 210 Z" fill="#d7263d"/><rect x="100" y="200" width="200" height="45" rx="12" fill="#f4f4f4"/><path d="M125 175 h150 M120 192 h160" stroke="#fff" stroke-width="9"/><circle cx="200" cy="105" r="26" fill="#f4f4f4"/><path d="M130 225 l20 -12 l20 12 l20 -12 l20 12 l20 -12 l20 12 l20 -12 l20 12" stroke="#d7263d" stroke-width="5" fill="none"/>'),
  };
  const foto = (k, antwoord, fx, fy) => ({ img: F[k], antwoord, fx, fy });

  const woorden = ['Kerstboom', 'Oliebol', 'Gourmetten', 'Sneeuwpop', 'Rendier', 'Kerstman', 'Cadeau', 'Open haard', 'Chocolademelk', 'Schaatsen', 'Glühwein', 'Kerstkrans', 'Maretak', 'Engel', 'Kaars', 'Kerststal', 'Kerststol', 'Kerstpakket', 'Sneeuwbal', 'Wanten', 'Sjaal', 'Slee', 'IJspegel', 'Vuurwerk', 'Champagne', 'Kalkoen', 'Tafelkleed', 'Bonbon', 'Kerstmarkt', 'Winterjas', 'Dennenappel', 'Zuurstok', 'Kerstbal', 'Lichtjes', 'Kerstlied', 'Herder', 'Wierook', 'Sneeuwvlok', 'IJsbeer', 'Pinguïn', 'Noorderlicht', 'Lapland', 'Schoorsteen', 'Sok', 'Verlanglijstje', 'Inpakpapier', 'Plakband', 'Strik', 'Kerstvakantie', 'Puzzel', 'Fondue', 'Rollade', 'Stoofpeertjes', 'Appelmoes', 'IJstaart', 'Tiramisu', 'Speculaas', 'Deken', 'Kersttrui', 'Familiefoto', 'Selfie', 'Schoonmoeder', 'Kerstkaart', 'Postbode', 'Verlengsnoer', 'Stofzuiger', 'Nieuwjaarsduik', 'Goede voornemens', 'Sportschool', 'Aftellen', 'Carbid', 'Oud en nieuw', 'Appelflap', 'Sneeuwschuiver', 'Strooizout', 'Kerstmuts', 'Elf', 'Piek', 'Slinger', 'Kerstdiner', 'Toetje', 'Afwassen', 'Gezelschapsspel', 'Kaarsvet', 'Haardhout', 'Kerstconcert', 'Nachtmis', 'Sterrenhemel', 'Wensboom', 'Pakjesavond', 'Dennennaald', 'Ski', 'Après-ski', 'Gondel', 'Berghut', 'Wintersport', 'Thermoskan', 'Kruidnoot', 'Bisschopswijn', 'Erwtensoep'];
  const namen = ['André Hazes', 'Marco Borsato', 'Koningin Máxima', 'Koning Willem-Alexander', 'Prinses Amalia', 'Johan Cruijff', 'Max Verstappen', 'Sven Kramer', 'Ireen Wüst', 'Linda de Mol', 'Beyoncé', 'Taylor Swift', 'Barack Obama', 'Albert Einstein', 'Vincent van Gogh', 'Rembrandt', 'Anne Frank', 'Michael Jackson', 'Elvis Presley', 'Madonna', 'Lionel Messi', 'Cristiano Ronaldo', 'Roger Federer', 'Serena Williams', 'Frans Bauer', 'Guus Meeuwis', 'Paul de Leeuw', 'Arjen Robben', 'Virgil van Dijk', 'Femke Bol', 'Epke Zonderland', 'Tiësto', 'Martin Garrix', 'Armin van Buuren', 'Doutzen Kroes', 'Carice van Houten', 'Herman Finkers', 'Youp van \'t Hek', 'Arjen Lubach', 'Eva Jinek', 'Chantal Janzen', 'Davina Michelle', 'Duncan Laurence', 'Emma Watson', 'Leonardo DiCaprio', 'Brad Pitt', 'Oprah Winfrey', 'Freddie Mercury', 'Koningin Elizabeth', 'Napoleon', 'Julius Caesar', 'Cleopatra', 'Mozart', 'Beethoven', 'Willem van Oranje', 'Michiel de Ruyter', 'Dick Bruna', 'Annie M.G. Schmidt', 'Mark Rutte', 'Elon Musk', 'Mariah Carey', 'Rihanna', 'Adele', 'Ed Sheeran', 'Usain Bolt', 'Dafne Schippers', 'Gordon', 'Sylvana Simons', 'Humberto Tan', 'Matthijs van Nieuwkerk'];
  const vragen = [
    'Hoeveel rendieren trekken de slee van de kerstman, Rudolph niet meegeteld? | 8',
    'Wat is de hoofdstad van Noorwegen? | Oslo',
    'In welk land is de traditie van de kerstboom ontstaan? | Duitsland',
    'Hoeveel dagen telt een schrikkeljaar? | 366',
    'Welk dier staat in de kerststal naast de os? | De ezel',
    'Hoeveel spelers staan er per team op het veld bij voetbal? | 11',
    'Wie zong oorspronkelijk "Last Christmas"? | Wham! (George Michael)',
    'Welke kleur krijg je als je blauw en geel mengt? | Groen',
    'Hoeveel poten heeft een spin? | 8',
    'In welke stad staat de Eiffeltoren? | Parijs',
    'Wat is het grootste land ter wereld? | Rusland',
    'Welke planeet staat het dichtst bij de zon? | Mercurius',
    'Hoe heet het rendier met de rode neus? | Rudolph',
    'Wat is 7 keer 8? | 56',
    'In welk jaar zette de eerste mens voet op de maan? | 1969',
    'Hoe heet de munteenheid van Japan? | Yen',
    'Hoeveel provincies heeft Nederland? | 12',
    'Wat is de hoofdstad van Australië? | Canberra',
    'Wie zingt "All I Want for Christmas Is You"? | Mariah Carey',
    'Hoeveel snaren heeft een gewone gitaar? | 6',
    'Op welke datum is het Driekoningen? | 6 januari',
    'Hoeveel kaarsen heeft een adventskrans? | 4',
    'Uit welk land komt de pizza? | Italië',
    'Wat is het snelste landdier? | Jachtluipaard',
    'Hoeveel hoeken heeft een zeshoek? | 6',
    'Hoe heet de grootste oceaan? | Stille Oceaan',
    'Hoeveel weken heeft een jaar? | 52',
    'Wie is de koning van Nederland? | Willem-Alexander',
    'Hoeveel uur zitten er in twee dagen? | 48',
    'Welke vogel kan niet vliegen en woont op Antarctica? | Pinguïn',
    'Wat is de wortel van 81? | 9',
    'Hoeveel spelers staan er per team op het veld bij volleybal? | 6',
    'Welk gas hebben wij nodig om te ademen? | Zuurstof',
    'In welk land ligt de stad Barcelona? | Spanje',
    'Hoeveel minuten duurt een voetbalwedstrijd zonder blessuretijd? | 90',
    'Welke rivier stroomt door Londen? | Theems',
    'Hoeveel tanden heeft een volwassen mens normaal? | 32',
    'Welk metaal is vloeibaar bij kamertemperatuur? | Kwik',
    'Hoe heet het hoogste gebergte ter wereld? | Himalaya',
    'Hoeveel nullen heeft een miljoen? | 6',
  ];

  const pools = (ids) => Object.fromEntries([...ids.map((id) => [id, []]), ['reserve', []]]);
  const maak = (spel) => {
    const kerst = spel === 'kerst';
    const teams = kerst
      ? [
          { id: 't1', naam: 'Team Rendier', kleur: '#d7263d', leden: ['Anne', 'Bas', 'Carmen'] },
          { id: 't2', naam: 'Team Sneeuwpop', kleur: '#2a9d8f', leden: ['Daan', 'Eva', 'Floor'] },
        ]
      : [
          { id: 't1', naam: 'Team IJsbeer', kleur: '#3a86ff', leden: ['Anne', 'Bas', 'Carmen', 'Daan', 'Eva', 'Fleur'] },
          { id: 't2', naam: 'Team Eekhoorn', kleur: '#f4a261', leden: ['Gijs', 'Hanna', 'Ivo', 'Jet', 'Koen', 'Lotte'] },
          { id: 't3', naam: 'Team Uil', kleur: '#7b5cd6', leden: ['Mila', 'Noah', 'Olga', 'Pim', 'Roos', 'Sem'] },
          { id: 't4', naam: 'Team Vos', kleur: '#d7263d', leden: ['Tess', 'Ugo', 'Vera', 'Wout', 'Yara'] },
        ];
    const ids = teams.map((t) => t.id);
    const p1 = pools(ids), p2 = pools(ids);
    p1.reserve = [...woorden];
    p2.reserve = [...namen];
    const cats = kerst
      ? [
          { naam: 'Kerst', fotos: [foto('boom', 'Kerstboom', 50, 8), foto('cadeau', 'Cadeau', 50, 32), foto('kaars', 'Kaars', 50, 28)] },
          { naam: 'Winter', fotos: [foto('sneeuwpop', 'Sneeuwpop', 55, 46), foto('huisje', 'Huisje in de sneeuw', 63, 32), foto('muts', 'Wintermuts', 50, 35)] },
        ]
      : [
          { naam: 'Kerst', fotos: [foto('boom', 'Kerstboom', 50, 8), foto('cadeau', 'Cadeau', 50, 32)] },
          { naam: 'Winter', fotos: [foto('sneeuwpop', 'Sneeuwpop', 55, 46), foto('muts', 'Wintermuts', 50, 35)] },
          { naam: 'Thuis', fotos: [foto('huisje', 'Huisje', 63, 32), foto('kaars', 'Kaars', 50, 28)] },
          { naam: 'Feest', fotos: [foto('cadeau', 'Strik', 50, 30), foto('boom', 'Piek', 50, 10)] },
        ];
    return {
      titel: kerst ? 'Het Kerstbord' : 'Het Winterbord',
      teams,
      bord: { afbeelding: null, vakjes: null, toonVakjes: true, ratio: 16 / 9 },
      buzzerUrl: '',
      rondes: [
        { type: 'dertig', titel: '30 Seconds', inst: { seconden: 30, woordenPerKaart: 5, beurtenPerLid: kerst ? 3 : 1, puntPerWoord: kerst ? 1 : 2 }, pools: p1, categorieen: [], vragen: [], uitleg: '' },
        { type: 'wieishet', titel: 'Wie is het?', inst: { seconden: 180, beurtenPerTeam: kerst ? 2 : 1, puntPerNaam: kerst ? 1 : 2 }, pools: p2, categorieen: [], vragen: [], uitleg: '' },
        { type: 'foto', titel: 'Ingezoomd', inst: { zoomSeconden: 25, startZoom: 10, maxPunten: 5, minPunten: 1, wieSpeelt: 'alle' }, pools: { reserve: [] }, categorieen: cats, vragen: [], uitleg: '' },
        { type: 'vrij', titel: 'Onderdeel 4', inst: {}, pools: { reserve: [] }, categorieen: [], vragen: [], uitleg: 'Dit onderdeel volgt nog. Geef hier de punten per team.' },
        { type: 'finale', titel: 'Snelheidsfinale', inst: { seconden: 120, spelersPerTeam: kerst ? 2 : 1, punten: kerst ? '25, 15, 8, 0' : '30, 20, 10, 0', klokStopt: false, naFout: 'volgende' }, pools: { reserve: [] }, categorieen: [], vragen: [...vragen], uitleg: '' },
      ],
    };
  };
  window.FQ_VOORBEELD = { kerst: maak('kerst'), familie: maak('familie') };
})();
