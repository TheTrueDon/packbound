# Betrieb

## Accounts

Der Administrator erstellt und verwaltet Accounts im Spiel. Eine öffentliche Registrierung gibt es nicht.

## Backups

Datenbank und `private/config.php` getrennt vom Webroot sichern. Zugangsdaten und Installationsschlüssel nicht in Git einchecken.

## Wartung

Die Administration kann alte Replays, Anfragen und Snapshots bereinigen. Vor Updates zuerst sichern. Bei Regeländerungen die Kompatibilität laufender Spielstände und gespeicherter Builds prüfen.

## Sicherheit

HTTPS aktivieren, Verzeichnisauflistung deaktivieren und den Zugriff auf `private/` sperren. Direkte Aufrufe von Katalog und Konfiguration prüfen. Die Anwendung ist für kleine Gruppen ausgelegt.

[Zur Übersicht](Home)
