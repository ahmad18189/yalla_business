#!/usr/bin/env python3
"""Build the dot swarm for the home page (showcase2).

The engine lives in Yalla UI (apps/yalla_ui/vue/src/components/yalla/particleSwarm.ts). This compiles it with esbuild
into yalla_business/public/js/yalla-swarm.js and bumps the ?v= of that script in www/showcase2.html (and the
showcase3 preview), so Cloudflare
serves the new file. Run it after changing the engine:

    python3 apps/yalla_business/scripts/build_swarm.py
"""
import hashlib
import pathlib
import re
import subprocess
import sys

APP = pathlib.Path(__file__).resolve().parents[1]
UI = APP.parent / "yalla_ui" / "vue"
ENGINE = UI / "src" / "components" / "yalla" / "particleSwarm.ts"
ESBUILD = UI / "node_modules" / ".bin" / "esbuild"
OUT = APP / "yalla_business" / "public" / "js" / "yalla-swarm.js"
PAGES = [APP / "yalla_business" / "www" / name for name in ("showcase2.html", "showcase3.html")]


def main() -> int:
	bundle = subprocess.run(
		[str(ESBUILD), str(ENGINE), "--bundle", "--format=iife", "--global-name=YallaSwarm", "--minify",
		 "--target=es2019", "--log-level=warning"],
		check=True, capture_output=True, text=True,
	).stdout.strip()
	OUT.write_text(
		"/* Dot swarm engine, built from Yalla UI particleSwarm.ts by scripts/build_swarm.py. Do not edit here. */\n"
		+ bundle + "\n",
		encoding="utf-8",
	)
	version = hashlib.sha1(bundle.encode()).hexdigest()[:10]
	for page in PAGES:
		if not page.exists():
			continue
		html = page.read_text(encoding="utf-8")
		html, n = re.subn(r"(/assets/yalla_business/js/yalla-swarm\.js)\?v=[\w-]+", rf"\1?v={version}", html)
		if n != 1:
			print(f"yalla-swarm.js script tag not found in {page.name}", file=sys.stderr)
			return 1
		page.write_text(html, encoding="utf-8")
	print(f"swarm: {len(bundle)} bytes, v={version}")
	return 0


if __name__ == "__main__":
	sys.exit(main())
