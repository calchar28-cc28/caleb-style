import re, sys
src = open("index.html").read(); s = src
def rep(a, b, n=1):
    global s
    c = s.count(a); assert c == n, (a[:80], c); s = s.replace(a, b)
# ---- head ----
rep('<html lang="en" style="background:#1F4E8C">', '<html lang="en">')
rep('<title>Caleb Style</title>', '<title>Style</title>')
rep('<link rel="apple-touch-icon" href="icon-180.png?v=3">\n<link rel="icon" href="icon-192.png?v=3">\n<link rel="manifest" href="manifest.webmanifest">\n',
    '<link rel="apple-touch-icon" href="icon-180.png">\n<link rel="icon" href="icon-192.png">\n')
rep('<meta name="apple-mobile-web-app-title" content="Caleb Style">', '<meta name="apple-mobile-web-app-title" content="Style">')
rep('<meta name="theme-color" content="#1F4E8C">', '''<meta name="theme-color" content="#1F4E8C">
<script src="themes.js?v=3"></script>
<script src="looks.js?v=15"></script>
<script src="prior.js?v=1"></script>
<script>(() => { const t = window.THEME.t; document.documentElement.style.background = t.intro; const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = t.intro; })();</script>''')
s = s.replace('url(fonts/', 'url(../fonts/').replace('href="fonts/', 'href="../fonts/')
# ---- theme colors instead of Caleb's fixed ones ----
rep('.why.good li::before{content:"+";color:#2F4A35}', '.why.good li::before{content:"+";color:var(--good)}')
s = s.replace('#9A4A3A', 'var(--bad)')
rep('z-index:50;display:grid;place-items:center;background:#1F4E8C;', 'z-index:50;display:grid;place-items:center;background:var(--intro);')
s = s.replace('rgba(93,134,191,', 'rgba(var(--gc),').replace('var(--gc,93,134,191)', 'var(--gc)')
# ---- names ----
rep('<h1>Caleb <em>Style</em></h1>', '<h1><span id="who"></span> <em>Style</em></h1>')
rep('<div class="m1">C<em>s</em></div>', '<div class="m1"><span id="introL">S</span><em>s</em></div>')
# ---- storage: separate from Caleb's app, so testing it on his phone can never touch his picks ----
s = s.replace('"calebstyle.', '"friendstyle.').replace('indexedDB.open("calebstyle", 1)', 'indexedDB.open("friendstyle", 1)')
assert 'calebstyle' not in s, [m.start() for m in re.finditer('calebstyle', s)]
# ---- scorer: friends' own worker, sent their profile; nothing starts until setup is done ----
rep('  worker = new Worker("worker.js?v=6");', '  if (!window.FRIEND.profile) throw new Error("setup first");\n  worker = new Worker("worker.js?v=4");')
rep('if (m.kind === "ready") { ready = true;', 'if (m.kind === "ready") { worker.postMessage({ kind: "profile", profile: window.FRIEND.profile }); ready = true;')
rep('} catch (e) { say("The scorer couldn\'t start on this device."); }', '} catch (e) { if (window.FRIEND.profile) say("The scorer couldn\'t start on this device."); }')
# ---- no reference catalog for friends, so no "top %" ----
rep('let REF = null; fetch("profile.json").then((r) => r.json()).then((p) => { REF = p.ref_scores; render(); }).catch(() => {});', 'let REF = null;')
rep('  $("topline").textContent = `Top ${r.top}%`;', '  $("topline").textContent = r.top ? `Top ${r.top}%` + (window.friendEarly && window.friendEarly() ? " · early read, sharpens as you score more" : "") : "";')
rep('    const why = reasons(r);', '    const why = reasons(r);\n    if (window.friendTop) { r.top = window.friendTop(r.s); window.friendRecord(r.s); }   // top %: against everything they have scored')
rep('favorites ${Math.round(g.v)} · top ${esc(g.top)}%</div>', 'favorites ${Math.round(g.v)}${g.top ? " · top " + esc(g.top) + "%" : ""}</div>')
rep('${verdict(g.s)} · top ${esc(g.top)}%', '${verdict(g.s)}${g.top ? " · top " + esc(g.top) + "%" : ""}')
# ---- backups named for the friend ----
s = s.replace('"Caleb Style backup"', '`${window.FRIEND.name || "My"} Style backup`').replace('`Caleb Style backup ${', '`${window.FRIEND.name || "My"} Style backup ${')
rep('app: "Caleb Style", kind: "my-picks"', 'app: "Friend Style", kind: "my-picks"')
rep('throw new Error("not a Caleb Style backup")', 'throw new Error("not a Style backup")')
# ---- sync panel: no Google Sheet for friends; backup file plus redo setup ----
i = s.index('function openSync() {'); j = s.index('$("sync").onclick = openSync;')
s = s[:i] + '''function openSync() {
  const f = $("sheetForm"); $("sheet").classList.remove("compact");
  f.innerHTML = `<h3>Backup file</h3><p class="note">Your picks live on this phone. Save a backup file now and then, so you can bring them back if the app is ever removed.</p>
    <div class="btns"><button type="button" class="soft" id="sSave">Save backup file</button><button type="button" class="soft" id="sRestore">Restore backup</button></div>
    <h3>Your profile</h3><p class="note">Redo your selfie, colors and favorites. Your saved picks stay, but their scores were made with your old profile.</p>
    <div class="btns foot"><button type="button" class="soft" id="sRedo">Redo my setup</button><button type="button" class="solid" id="sClose">Close</button></div>`;
  $("sClose").onclick = () => $("sheet").close();
  $("sSave").onclick = () => $("saveFileBtn").click();
  $("sRestore").onclick = () => { $("sheet").close(); $("restoreBtn").click(); };
  $("sRedo").onclick = (e) => { if (e.target.dataset.sure !== "1") { e.target.dataset.sure = "1"; e.target.textContent = "Tap again to redo"; return; } window.FriendSetup.redo(); };
  if (!$("sheet").open) $("sheet").showModal();
}
''' + s[j:]
# ---- background: the friend's colors, ovals at their own face's length-to-width ratio ----
i = s.index('// Paint the background:'); j = s.index('// Scroll the palette:')
bg = s[i:j]
roles = {'"159,182,178"': 'T.mist', '"159,190,178"': 'T.sage', '"61,107,179"': 'T.accentLight', '"31,94,99"': 'T.teal', '"47,74,53"': 'T.green', '"43,92,153"': 'T.accent', '"154,74,58"': 'T.warm', '"31,78,140"': 'T.deep'}
for a, b in roles.items(): bg = bg.replace(a, b)
bg = bg.replace('const c = document.getElementById("bgc"), R = 1.65;', 'const c = document.getElementById("bgc"), T = window.THEME.roles, FP = window.FRIEND.profile, R = (FP && FP.measures && FP.measures.length_to_width) || 1.45;')
bg = bg.replace('[[0, "#F3EEE3"], [.16, "#E4E6DD"], [.34, "#A9BEB8"], [.54, "#2E5059"], [.74, "#1A2B3A"], [1, "#121A2C"]]', '[0, .16, .34, .54, .74, 1].map((o, i) => [o, window.THEME.base[i]])')
bg = bg.replace("Shapes keep Caleb's face proportions", "Shapes keep the friend's face proportions").replace("(upright ovals at his 1.65 length-to-width ratio, his brow-and-nose T)", "(upright ovals at their own length-to-width ratio, a brow-and-nose T)")
assert '"159,182,178"' not in bg and 'T.mist' in bg
s = s[:i] + bg + s[j:]
s = s.replace("/* soft color clouds shaped from Caleb's face (upright ovals at his 1.65 length-to-width ratio, his brow-and-nose T)", "/* soft color clouds shaped from the friend's face (upright ovals at their length-to-width ratio, a brow-and-nose T)")
s = s.replace("// The welcome screen is solid sapphire. The page starts sapphire too", "// The welcome screen is the friend's signature color. The page starts in it too")
# ---- setup screen ----
rep('<div id="intro" aria-hidden="true">', '''<style>
#setup{min-height:100vh;padding:calc(env(safe-area-inset-top) + 40px) 20px calc(env(safe-area-inset-bottom) + 40px)}
body.setting-up main{display:none}
#setup .su{max-width:560px;margin:0 auto;display:grid;gap:16px}
#setup h1{font-size:56px}#setup h2{font-size:44px}#setup h3{font-family:var(--serif);font-weight:400;font-size:26px;margin:0;color:var(--plum)}
#setup .lead{margin:0;font-size:19px;color:var(--ink)}#setup .note{margin:0;font-size:16px;color:var(--muted)}#setup .err{margin:0;color:var(--bad);font-size:16px;min-height:0}
#setup .kick{margin:0;font-size:14px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
#setup label{font-size:15px;color:var(--muted);margin-bottom:-8px}
#setup input{width:100%;min-height:52px;border:0;box-shadow:inset 0 0 0 1px var(--line);border-radius:16px;padding:0 16px;background:rgba(255,255,255,.75);color:var(--ink);font-size:18px}
#setup .steps,#setup .tips{margin:0;padding-left:1.2em;display:grid;gap:8px;font-size:17px;color:var(--ink)}
#setup .link{background:none;color:var(--muted);text-decoration:underline;text-underline-offset:3px;font-weight:400;font-size:16px}
#setup .row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#setup .row2 button{white-space:nowrap}
#setup .seg{display:grid;grid-template-columns:1fr 1fr;gap:6px;background:rgba(255,255,255,.5);padding:4px;border-radius:999px;box-shadow:inset 0 0 0 1px var(--line)}
#setup .seg button{min-height:40px;font-size:16px;background:transparent;color:var(--plum)}
#setup .seg button[aria-pressed=true]{background:var(--plum);color:var(--cream)}
.tapbox{position:relative;border-radius:20px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.15);touch-action:manipulation}
.tapbox img{display:block;width:100%;max-height:62vh;object-fit:contain;background:#fff}
.tapbox .dot{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 2px var(--plum),0 2px 8px rgba(0,0,0,.4);pointer-events:none}
.favs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.favs figure{margin:0;position:relative}.favs img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px;display:block}
.favs button{position:absolute;top:-6px;right:-6px;min-height:0;width:26px;height:26px;padding:0;border-radius:50%;background:#fff;color:var(--bad);box-shadow:0 1px 4px rgba(0,0,0,.25)}
.su-card{display:grid;gap:10px}.sws{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.sw{display:flex;align-items:center;gap:10px;font-size:16px}.sw span{width:30px;height:30px;border-radius:8px;flex:none;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}
#setup .lab{margin:4px 0 0}
.spin{width:44px;height:44px;border-radius:50%;border:4px solid var(--line);border-top-color:var(--dusk);animation:spin 1s linear infinite;margin:10px auto}
@keyframes spin{to{transform:rotate(360deg)}}
</style>
<div id="setup" hidden></div>
<div id="intro" aria-hidden="true">''')
# fill in names, and start setup if there's no profile yet
rep('<script>\n// The welcome screen', '''<script>
document.getElementById("who").textContent = window.FRIEND.name || "Your";
document.getElementById("introL").textContent = window.FRIEND_INITIAL || "S";
</script>
<script src="palette.js?v=5"></script>
<script src="colors.js?v=10"></script>
<script src="story.js?v=5"></script>
<script src="setup.js?v=23"></script>
<script>if (!window.FRIEND.profile) window.FriendSetup.start();</script>
<script>
// The welcome screen''')
exec(open('/home/claude/fa/friends_cloud_patch.py').read())
s = s.replace('#F7F3EA', 'var(--cream)').replace('rgba(247,243,234,0)', 'transparent')
open("friends/index.html", "w").write(s)
print("ok", len(s))
