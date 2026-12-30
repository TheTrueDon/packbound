"""Build the standalone offline page from the current browser sources."""
from pathlib import Path
import re

web = Path(__file__).resolve().parents[1] / "web"
page = (web / "index.html").read_text(encoding="utf-8")
css = (web / "assets/style.css").read_text(encoding="utf-8")
page = page.replace('<link rel="stylesheet" href="assets/style.css">', '<style>\n' + css + '\n</style>')
def inline_script(match):
    source = (web / match.group(1)).read_text(encoding="utf-8")
    if "</script" in source.lower():
        raise ValueError("Script contains an HTML closing tag")
    return "<script>\n" + source + "\n</script>"
page = re.sub(r'<script src="(assets/[^"]+\.js)"></script>', inline_script, page)
(web / "Offline_Kampagne.html").write_text(page, encoding="utf-8")
