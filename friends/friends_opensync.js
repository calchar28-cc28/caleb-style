function openSync() {
  const f = $("sheetForm"); $("sheet").classList.remove("compact");
  const signedIn = !!SYNC;
  f.innerHTML = `<h3>Your account</h3>
    ${signedIn ? `<p class="note" id="sWho">Signed in. Your setup and picks are saved to your account, so if you ever delete the app, just sign back in.</p>
      ${syncErr ? `<p class="note err">Last try: ${esc(syncErr)}</p>` : ""}
      <div class="btns"><button type="button" class="soft" id="sOut">Sign out</button><button type="button" class="solid" id="sNow">Sync now</button></div>`
    : `<p class="note">Your picks are only on this phone right now. Make an account (or sign in) to save everything, so you can get it back if the app is ever deleted.</p>
      <button type="button" class="solid" id="sAcct">Create account or sign in</button>`}
    <h3>Backup file</h3><p class="note">A file copy of your picks you can keep anywhere.</p>
    <div class="btns"><button type="button" class="soft" id="sSave">Save backup file</button><button type="button" class="soft" id="sRestore">Restore backup</button></div>
    <h3>Your profile</h3><p class="note">Redo your selfie, colors and favorites. Your saved picks stay, but their scores were made with your old profile.</p>
    <div class="btns"><button type="button" class="soft" id="sRedo">Redo my setup</button>${signedIn ? `<button type="button" class="soft rm" id="sDel">Delete my account</button>` : ""}</div>
    <div class="btns foot"><span></span><button type="button" class="solid" id="sClose">Close</button></div>`;
  $("sClose").onclick = () => $("sheet").close();
  $("sSave").onclick = () => $("saveFileBtn").click();
  $("sRestore").onclick = () => { $("sheet").close(); $("restoreBtn").click(); };
  $("sRedo").onclick = (e) => { if (e.target.dataset.sure !== "1") { e.target.dataset.sure = "1"; e.target.textContent = "Tap again to redo"; return; } window.FriendSetup.redo(); };
  if (signedIn) {
    window.StyleCloud.email().then((m) => { if (m && $("sWho")) $("sWho").textContent = `Signed in as ${m}. Your setup and picks are saved to your account, so if you ever delete the app, just sign back in.`; });
    $("sNow").onclick = async () => { $("sNow").textContent = "Syncing…"; await syncNow(); openSync(); };
    $("sOut").onclick = async (e) => { if (e.target.dataset.sure !== "1") { e.target.dataset.sure = "1"; e.target.textContent = "Tap again"; return; } await window.StyleCloud.signOut(); SYNC = null; known.clear(); dirty.clear(); removed.clear(); photoUp.clear(); keepSyncState(); render(); openSync(); };
    $("sDel").onclick = async (e) => {
      const b = e.target; if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Deletes everything. Tap again"; return; }
      b.textContent = "Deleting…"; try { await window.StyleCloud.deleteEverything(); location.reload(); } catch (err) { b.textContent = "Couldn't delete: " + (err.message || err); }
    };
  } else $("sAcct").onclick = () => { $("sheet").close(); window.FriendSetup.account(); };
  if (!$("sheet").open) $("sheet").showModal();
}
