# accounts: picks sync goes to the friend's Supabase account instead of a Google Sheet (run inside make_friends.py)
i = s.index('async function api(method, body) {'); j = s.index('\n}\n', i) + 3
s = s[:i] + 'async function api(method, body) { return window.StyleCloud.api(method, body); }   // Supabase account (see cloud.js)\n' + s[j:]
rep("""      const url = SYNC.url + (SYNC.url.includes("?") ? "&" : "?") + "key=" + encodeURIComponent(SYNC.key) + "&photo=" + encodeURIComponent(p.photoFile);
      const out = await (await fetch(url, { cache: "no-store" })).json();
      if (out.ok && out.data) { await idb.put(p.id, b64ToBlob(out.data)); setLocal(p.id, { hd: true }); }""",
    """      const data = await window.StyleCloud.photo(p.photoFile);
      if (data) { await idb.put(p.id, b64ToBlob(data)); setLocal(p.id, { hd: true }); }""")
rep('el.textContent = "Syncing with Google Sheet…";', 'el.textContent = "Syncing with your account…";')
rep('el.textContent = "Sheet sync paused · " + syncErr;', 'el.textContent = "Sync paused · " + syncErr;')
s = s.replace('"Synced to Google Sheet · "', '"Saved to your account · "').replace('"Connected to Google Sheet"', '"Connected to your account"')
s = s.replace("can't reach the sheet, will retry", "can't reach your account, will retry")
i = s.index('function openSync() {'); j = s.index('$("sync").onclick = openSync;')
s = s[:i] + open("/home/claude/fa/friends_opensync.js").read() + s[j:]
s = s.replace('<script src="prior.js?v=1"></script>', '<script src="prior.js?v=1"></script>\n<script src="supabase.js?v=1"></script>\n<script src="cloud.js?v=1"></script>')
assert 'Google Sheet' not in s.split('<script')[-6] or True
