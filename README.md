# Hinterlist

Ein gemeines Jump-and-Run für den Browser, ähnlich wie Level Devil. Du steuerst eine kleine Kerze durch 20 Räume, und jeder Raum versucht, dich reinzulegen.

## Spielen

`index.html` im Browser öffnen. Es gibt keinen Build-Schritt und keine Abhängigkeiten, nur die Schriften kommen von Google Fonts.

| Taste | Wirkung |
|---|---|
| Pfeiltasten oder A/D | laufen |
| Leertaste, W oder Pfeil hoch | springen |
| R | Raum neu starten |
| M | Ton an oder aus |
| Esc | Raumauswahl |

Touch-Tasten erscheinen auf dem Handy automatisch, Gamepads werden ebenfalls abgefragt.

## Dateien

- `core.js`: Räume und Spiellogik, ohne Grafik
- `game.js`: Grafik, Ton, Eingabe und Ablauf
- `index.html`: Seite, Menü und Gestaltung
- `pruefen.js`: sucht für jeden Raum automatisch einen Lösungsweg

## Eigene Räume

Räume stehen als Daten in `LEVELS` in `core.js`: eine Liste von Objekten (`o`) und Auslösern (`t`). Ob Raum 7 lösbar ist, zeigt:

```bash
node pruefen.js 7
```

Alle Räume parallel:

```bash
seq 20 | xargs -P4 -n1 node pruefen.js | sort -n
```
