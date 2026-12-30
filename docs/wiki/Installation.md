# Installation

## Voraussetzungen

PHP 8.2 oder neuer auf 64-Bit, PDO MySQL, Sessions, MySQL/MariaDB mit InnoDB und utf8mb4, HTTPS und Schreibrechte im privaten Anwendungsverzeichnis während der Installation.

## Vorbereitung

Lokal `python3 tools/prepare_install.py` ausführen. Den Schlüssel privat aufbewahren. Das Skript überschreibt vorhandene Schlüssel und Konfigurationen nicht.

## Upload

Den Inhalt von `web/` inklusive `.htaccess` und des erzeugten `private/setup-key.php` hochladen. Nur diesen Ordner als Webroot bereitstellen. Auf Apache muss der Zugriffsschutz per .htaccess wirksam sein. Bei anderen Webservern den Zugriff auf `private/` serverseitig sperren.

## Einrichtung

`https://DEINE-DOMAIN/packbound/install.php` öffnen. Datenbankzugang, freien Präfix und Administrator festlegen. Der Installer erstellt die Tabellen in der vorhandenen Datenbank. Nach erfolgreicher Einrichtung liefert der Installer HTTP 410.

## Fehlerbehebung

Bei Schreibfehlern die PHP-Rechte für `private/` prüfen. Nach einem DDL-Fehler können einzelne Tabellen vorhanden sein. Erst ein Backup prüfen und nur Tabellen des fehlgeschlagenen Präfixes gezielt bereinigen oder einen neuen Präfix verwenden. Keine bestehende Datenbank pauschal löschen.

[Zur Übersicht](Home)
