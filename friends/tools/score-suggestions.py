# Weekly finds: score candidate photos on Caleb's profile exactly the way the app does.
# Usage (from the repo root):  python3 friends/tools/score-suggestions.py 'cand/*.jpg'
#   - paths are relative to friends/; put candidate photos in friends/cand/ (not committed)
#   - name files top_*, bottoms_*, shoes_* so photos of a model score the right piece
#   - prints "score  face  favorites  path  reason" per photo and writes /tmp/scores.json
# Needs playwright (pip install playwright) and Chrome at /usr/bin/google-chrome.
import json, asyncio, sys, glob, os, threading, http.server, socketserver, functools
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
FR = os.path.join(ROOT, "friends")
prof = json.load(open(os.path.join(ROOT, "profile.json")))
prof = {k: v for k, v in prof.items() if k != "ref_scores"}
prof.update({"name": "Caleb", "method": "desktop", "theme": "deep-warm"})   # deep-warm is Caleb's palette
files = sorted(glob.glob(os.path.join(FR, sys.argv[1] if len(sys.argv) > 1 else "cand/*.jpg")))

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{srv.server_address[1]}/friends/index.html"

async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        pg = await b.new_page(viewport={"width": 400, "height": 860})
        await pg.goto(base)
        await pg.evaluate("p => localStorage.setItem('friendstyle.profile', JSON.stringify(p))", prof)
        await pg.reload()
        await pg.wait_for_function("() => window.StyleSuggest && window.StyleSuggest.ready()", timeout=180000)
        out = {}
        for f in files:
            rel = os.path.relpath(f, FR); n = os.path.basename(f).lower()
            piece = "Bottoms" if n.startswith("bottoms") else "Shoes" if n.startswith("shoes") else "Top"
            r = await pg.evaluate("([i, pc]) => window.FriendSuggest.scoreOne(i, pc)", [rel, piece])
            out[rel] = r
            print(f"{r.get('s', 0):5.1f}  f{r.get('f', 0):4.0f} v{r.get('v', 0):4.0f}  {rel}  {r.get('why') or r.get('error', '')}", flush=True)
        json.dump(out, open("/tmp/scores.json", "w"), indent=1)
        await b.close()
asyncio.run(main()); srv.shutdown()
