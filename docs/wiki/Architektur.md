# Architektur

## Browser

`assets/game.js` enthält grundlegende Spieldaten und Regeln, `v2.js` erweitert sie. `ui.js` rendert die Oberfläche. `online.js` verbindet sie mit den PHP-Endpunkten. Die Offline-Datei enthält die Browserbestandteile eingebettet.

## Server

`auth.php` verwaltet Anmeldung und Sitzung. `api.php` verarbeitet authentifizierte Aktionen. `private/rules.php` prüft Aktionen und berechnet Kämpfe. `private/matches.php` verwaltet Matchmaking und Belohnungen. `private/bootstrap.php` enthält Datenbank- und Sitzungsfunktionen.

## Datenhaltung

Online-Spielstände werden mit Revisionen gespeichert. Kämpfe und Belohnungen werden innerhalb einer Datenbanktransaktion verarbeitet. Offline-Spielstände verbleiben im Browser und können nicht in Online-Wertungen importiert werden.

[Zur Übersicht](Home)

## Statusvorschau

`assets/status.js` verwendet dieselbe `modifiers`-Funktion wie die lokale Kampfsimulation. `assets/ui.js` rendert die Vorschau bei Änderungen am Rucksack. `tools/build_offline.py` bündelt die Browserdateien für die Offline-Kampagne. Die serverseitige Kampfsimulation bleibt maßgeblich für Online-Kämpfe.

## Grafiken

`assets/icons-data.js` enthält die adaptierten SVG-Pfade. `assets/art.js` ordnet Motive den Items und Klassen zu und erzeugt die Credits. Farbvarianten werden im Browser gerendert. Lizenzhinweise stehen in `assets/ART-LICENSES.txt`.
