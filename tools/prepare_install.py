#!/usr/bin/env python3
"""Create a one-time installer key locally. Never commit the generated file."""
from pathlib import Path
import secrets

private = Path(__file__).resolve().parents[1] / "web" / "private"
key_file = private / "setup-key.php"
if (private / "config.php").exists():
    raise SystemExit("Abbruch: config.php existiert bereits.")
key = secrets.token_urlsafe(32)
try:
    with key_file.open("x", encoding="utf-8") as f:
        f.write("<?php\nif (!defined('PB_INSTALL')) { http_response_code(404); exit; }\n")
        f.write(f"return '{key}';\n")
except FileExistsError:
    raise SystemExit("Abbruch: setup-key.php existiert bereits. Vorhandenen Schlüssel verwenden.")
key_file.chmod(0o600)
print("Installationsschlüssel (sicher aufbewahren):", key)
print("Jetzt den Inhalt von web/ inklusive setup-key.php per HTTPS-geschütztem Webspace bereitstellen.")
