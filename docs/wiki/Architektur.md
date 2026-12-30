# Architektur

## Browser

`assets/game.js` enthält grundlegende Spieldaten und Regeln, `v2.js` erweitert sie. `ui.js` rendert die Oberfläche. `online.js` verbindet sie mit den PHP-Endpunkten. Die Offline-Datei enthält die Browserbestandteile eingebettet.

## Server

`auth.php` verwaltet Anmeldung und Sitzung. `api.php` verarbeitet authentifizierte Aktionen. `private/rules.php` prüft Aktionen und berechnet Kämpfe. `private/matches.php` verwaltet Matchmaking und Belohnungen. `private/bootstrap.php` enthält Datenbank- und Sitzungsfunktionen.

## Datenhaltung

Online-Spielstände werden mit Revisionen gespeichert. Kämpfe und Belohnungen werden innerhalb einer Datenbanktransaktion verarbeitet. Offline-Spielstände verbleiben im Browser und können nicht in Online-Wertungen importiert werden.

[Zur Übersicht](Home)
