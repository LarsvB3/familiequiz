# Familiequiz

Een bordspel-quiz voor op de tv: twee spellen (Kerstdiner en Familieweekend), elk met vijf onderdelen en een digitaal bord van 100 vakjes. Elk punt is één vakje vooruit. Wie na vijf onderdelen het verst staat, wint.

## De vijf onderdelen

| # | Onderdeel | Hoe het werkt | Bediening |
|---|---|---|---|
| 1 | **30 Seconds** | De uitlegger ziet 5 woorden op de tv, de raders zitten met hun rug naar de tv. Elk team heeft een eigen woordenlijst. | `spatie` start, `1`–`5` vinkt woorden aan, `enter` geeft de punten |
| 2 | **Wie is het?** | De rader staat met de rug naar de tv, het team legt bekende namen uit. 3 minuten. | `→`/`spatie` = geraden, `←` = overslaan |
| 3 | **Ingezoomd** | De foto zoomt langzaam uit; hoe eerder goed, hoe meer punten. Het team dat achteraan staat, kiest de categorie. | `1`–`4` = dit team roept, `G` goed, `F` fout, `N` niemand |
| 4 | **Vrij onderdeel** | Nog te bedenken. Je geeft hier handmatig punten. | knoppen op het scherm |
| 5 | **Snelheidsfinale** | Finalisten buzzen met hun telefoon. Goed = plek omhoog, fout = plek omlaag. Na 2 minuten valt de onderste af. | `G` goed, `F` fout, `A` toon antwoord, `spatie` verder. Zonder telefoon: cijfertoetsen als buzzer |

Je kunt bij elk onderdeel kiezen welk soort spel het is. Een spelstand wordt automatisch bewaard, ook als de browser per ongeluk dichtgaat.

## Voorbereiden

Open het spel, kies **Voorbereiden** bij het juiste spel en loop de tabbladen langs:

1. **Teams**: namen, kleuren en teamleden (één per regel). De volgorde bepaalt wie wanneer uitlegt.
2. **Bord**: standaard een spiraal. Upload je eigen ontwerp als afbeelding en klik de vakjes aan (start, dan 1 t/m 100).
3. **Onderdelen**: woorden, namen, foto's en vragen. De lijsten per team staan dicht, zodat iemand anders de woorden voor jouw team kan invullen zonder dat jij ze ziet.
4. **Back-up**: download een kopie. Zet hem terug als je op een andere laptop of browser speelt.

Er staat voorbeeldinhoud in, zodat je alles kunt uitproberen. Vervang die door je eigen inhoud.

**Hoeveel heb je nodig?**
- Kerstdiner, 30 Seconds: 3 keer uitleggen × 3 personen × 5 woorden = **45 woorden per team**.
- Familieweekend, 30 Seconds: 5 beurten × 5 woorden = **25 woorden per team**.
- Wie is het?: zo'n 18 namen per beurt van 3 minuten.
- Finale: zo'n 8 vragen per minuut, dus voor 4 finalisten (3 rondes van 2 minuten) ongeveer **50 vragen**.

## Online zetten (nodig voor de telefoonbuzzers)

De onderdelen 1 t/m 4 werken ook als je `index.html` gewoon opent. Voor de finale moeten telefoons de buzzerpagina kunnen openen; daarvoor moet de map online staan. Gratis opties:

- **Netlify Drop**: ga naar app.netlify.com/drop, sleep de hele map `familiequiz` erin en maak een gratis account zodat de site blijft staan. Je krijgt een adres als `https://iets.netlify.app`.
- **GitHub Pages**: zet de map in een GitHub-repository en zet Pages aan.

Open het spel daarna altijd via dat online adres op de laptop. Let op: wat je hebt voorbereid, staat in de browser per adres. Heb je eerst lokaal voorbereid? Maak een back-up en zet die terug op het online adres.

De buzzers verbinden via WebRTC met de gratis openbare PeerJS-server. Laptop en telefoons hoeven niet per se op hetzelfde wifi, maar dat werkt het betrouwbaarst. **Test het een keer op de locatie zelf.** Werkt het niet (bijvoorbeeld een gastnetwerk dat apparaten van elkaar afschermt), dan drukken de finalisten op de cijfertoetsen van de laptop.

## Op de avond zelf

- Laptop via HDMI aan de tv, knop **Volledig scherm**.
- Geluid gaat via de laptop of tv; zet het uit met **Geluid aan/uit**.
- Ging er iets mis met de punten? **Punten aanpassen** op het bordscherm. Elke wijziging is terug te draaien.
- Na elk onderdeel loopt de pion vanzelf over het bord.

## Bestanden

```
index.html          het spel (voor de tv)
buzzer.html         de buzzer (voor telefoons)
css/stijl.css       vormgeving
js/                 de code (opslag, bord, onderdelen, voorbereiden, netwerk)
inhoud/voorbeeld.js voorbeeldinhoud
lib/                PeerJS (buzzers) en qrcode-generator
```
