# Packbound v0.5.1

Ein Browser-Autobattler mit Rucksack-Inventar, Crafting und einer eigenständig spielbaren Offline-Kampagne. Das Online-Spiel verwendet PHP und MySQL/MariaDB und ist für kleine Gruppen auf Webhosting wie STRATO ausgelegt.

## Funktionen

- Passend zugeordnete SVG-Motive, farbige Item-Varianten und Klassenporträts
- Credits im Spiel mit Urhebern, Quellen und Lizenz
- Klassen, Items mit Qualität, platzierbare Formen, Taschen und Synergien
- Live-Charakterstatus mit effektiven Item-Werten und Aufschlüsselung aktiver Boni
- Shop, Crafting, automatische Kämpfe und Kampfprotokolle
- Offline-Kampagne mit mehreren Modi und KI-Schwierigkeiten
- Adminverwaltete Accounts, Online-Spielstände und serverseitige Regeln
- Arena gegen gespeicherte Builds, Live-Zufallssuche und Herausforderungen
- Rangliste, Belohnungen, Replays und zeitlich begrenzte Warteschlangen
- Beute bei KI- und ungewerteten PvP-Siegen; PvP-Beute ist eine Kopie

## Schnellstart für Offline-Spiel

`web/Offline_Kampagne.html` im Browser öffnen. Die Kampagne läuft ohne Server. Spielstände liegen im Browser und werden nicht in die Online-Rangliste übernommen.

## Installation auf einem Webserver

Voraussetzungen sind PHP 8.2+ (64 Bit) mit PDO MySQL und Sessions, eine vorhandene MySQL-/MariaDB-Datenbank mit InnoDB und utf8mb4, HTTPS und Schreibrechte für PHP im Ordner `private/` während der Installation.

1. Repository lokal auschecken.
2. Im Projektordner `python3 tools/prepare_install.py` ausführen und den ausgegebenen Installationsschlüssel sicher aufbewahren.
3. Den **Inhalt von `web/`** einschließlich versteckter `.htaccess`-Dateien hochladen. Der lokal erzeugte Schlüssel muss als `private/setup-key.php` mitkommen.
4. Über HTTPS `install.php` öffnen. Schlüssel, Datenbankzugang, freies Tabellenpräfix und ersten Administrator eingeben.
5. Nach Abschluss das Spielverzeichnis öffnen und als Administrator Spieler anlegen.

Der Installer legt Tabellen in der bestehenden Datenbank an und deaktiviert sich nach Erstellung von `private/config.php`. Niemals diese Datei oder den Installationsschlüssel einchecken. Prüfe nach der Installation, dass `private/` nicht öffentlich lesbar ist und `install.php` HTTP 410 liefert. Mehr Details und Fehlerbehebung stehen in [der Installationsanleitung](docs/wiki/Installation.md).

## Projektstruktur

| Pfad | Inhalt |
| --- | --- |
| `web/` | Vollständige Webanwendung für den Upload |
| `web/assets/` | Browseroberfläche und lokale Spielregeln |
| `web/private/` | PHP-Regeln, Katalog, Datenbankschema und Serverlogik |
| `tools/` | Lokale Vorbereitung der Installation |
| `tests/` | Regel-, Beute- und Statustests |
| `docs/wiki/` | Versionierte Wiki-Seiten und Betriebsdokumentation |

## Tests

`php tests/rules.php` und `php tests/loot.php` führen Datenbank-unabhängige PHP-Tests aus. Für einen vollständigen Online-Test wird eine separate Testdatenbank benötigt. `node tests/status.cjs` und `node tests/art.cjs` prüft die Statusberechnung. Nach Änderungen an Browserdateien erzeugt `python3 tools/build_offline.py` die eigenständige Offline-Datei neu.

## Sicherheit und Betrieb

Datenbank und `web/private/config.php` regelmäßig außerhalb des Webroots sichern. PHP-Konfiguration, Schlüssel und Zugangsdaten gehören nicht ins Repository. Für öffentlich erreichbare Installationen HTTPS und funktionierenden Zugriffsschutz für `private/` prüfen. Bei MySQL-DDL können nach einem Installationsfehler einzelne Tabellen zurückbleiben. Vor dem Entfernen immer Präfix und Backup prüfen.

[GitHub-Wiki](https://github.com/TheTrueDon/packbound/wiki) · [Architektur](docs/wiki/Architektur.md) · [Spielregeln](docs/wiki/Spielregeln.md) · [Betrieb](docs/wiki/Betrieb.md) · [Änderungen](CHANGELOG.md)

## Lizenz

Für dieses Projekt wurde bisher keine Lizenz festgelegt. Eine Veröffentlichung des Codes allein erteilt keine allgemeine Nutzungslizenz.

## Grafiknachweise

Icons made by Lorc, Delapouite, DarkZaitzev and Cathelineau, [Game-icons.net](https://game-icons.net/), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Die SVG-Hintergründe wurden entfernt und die Vordergründe eingefärbt. Einzelne Motive und Quellen stehen im Credits-Dialog und in `web/assets/ART-LICENSES.txt`.
