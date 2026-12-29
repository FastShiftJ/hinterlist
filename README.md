# Hinterlist

Ein gemeines Jump-and-Run für den Browser, ähnlich wie Level Devil. Du steuerst eine kleine Kerze durch 100 Level in zehn Welten. Sie werden immer größer und schwerer, und jedes zehnte Level ist ein Bosskampf.

Bosse sind nur verwundbar, solange Sterne über ihnen kreisen: dann auf den Kopf springen. In großen Leveln speichern Laternen den Fortschritt.

## Spielen

`index.html` im Browser öffnen. Es gibt keinen Build-Schritt und keine Abhängigkeiten, nur die Schriften kommen von Google Fonts.

| Taste | Wirkung |
|---|---|
| Pfeiltasten oder A/D | laufen |
| Leertaste, W oder Pfeil hoch | springen |
| R | neu starten (ab der letzten Laterne) |
| M | Ton an oder aus |
| Esc | Levelauswahl |

Touch-Tasten erscheinen auf dem Handy automatisch, Gamepads werden ebenfalls abgefragt.

## Dateien

- `core.js`: Spiellogik und Bosse, ohne Grafik
- `levels.js`: alle Level, Fallen-Bausteine und Boss-Arenen
- `game.js`: Grafik, Ton, Eingabe und Ablauf
- `index.html`: Seite, Menü und Gestaltung
- `pruefen.js`: beweist für jedes Level, dass es zu schaffen ist

## Eigene Level

Die ersten 20 Räume sind einzeln gebaut (`ROOMS`). Die übrigen bestehen aus Bausteinen (`PARTS`), die in `PLANS` aneinandergereiht werden:

```js
['Pendelleuchte', 'Alles schwingt.', 'swing1 pops1 swing2 | crush1 end3']
```

Die Ziffer ist die Stufe (1 bis 3), `|` setzt eine Laterne, `end1` bis `end5` sind die Schlüsse mit Tür.

Level 32 prüfen:

```bash
node pruefen.js 32
```

Alle Level prüfen (etwa anderthalb Minuten auf vier Kernen):

```bash
node pruefen.js
```
