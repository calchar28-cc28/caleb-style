// Friend Style accounts: each friend's profile, picks and sharp photos are saved to Caleb's Supabase project,
// so deleting and re-adding the app just means signing back in. Row-level security means each person can only read or change their own data.
(function () {
  "use strict";
  const CFG = { url: "https://pjpkdwpwhigvcmmdwagj.supabase.co", key: "sb_publishable_omwtF8lz2wjuPJ8EvFVQlg_7GW3aozT" };
  const ready = !!(CFG.url && CFG.key && window.supabase);
  const sb = ready ? window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: "friendstyle.auth", detectSessionInUrl: false } }) : null;
  const need = () => { if (!sb) throw new Error("accounts aren't set up yet"); };
  const uid = async () => { need(); const { data } = await sb.auth.getSession(); const u = data && data.session && data.session.user; if (!u) throw new Error("not signed in"); return u.id; };
  const friendly = (e) => {
    const m = String((e && e.message) || e || "");
    if (/invalid login credentials/i.test(m)) return "That email and password don't match. Check them and try again.";
    if (/already registered|already exists/i.test(m)) return "There's already an account with that email. Sign in instead.";
    if (/password should be at least/i.test(m)) return "Use a password with at least 6 characters.";
    if (/fetch|network|load failed/i.test(m)) return "Can't reach the server. Check your connection and try again.";
    if (/friend_cards|follows|search_people|my_people|username/i.test(m) && /does not exist|not find|schema cache/i.test(m)) return "Following isn't switched on in the database yet.";
    if (/friend_cards_username_key/i.test(m)) return "That username's taken. Try another.";
    if (/friend_cards_username_format/i.test(m)) return "Use 3 to 20 letters, numbers, periods or underscores.";
    return m;
  };
  const b64ToBlob = (b64) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: "image/jpeg" }); };
  const blobToB64 = (b) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
  const SYNC_KEY = "friendstyle.sync";
  const markSynced = (on) => { try { on ? localStorage.setItem(SYNC_KEY, JSON.stringify({ cloud: true })) : localStorage.removeItem(SYNC_KEY); } catch {} };

  window.StyleCloud = {
    ready,
    async email() { if (!sb) return ""; const { data } = await sb.auth.getSession(); return (data && data.session && data.session.user.email) || ""; },
    async signedIn() { if (!sb) return false; const { data } = await sb.auth.getSession(); return !!(data && data.session); },
    async signUp(email, password) {
      need(); const { data, error } = await sb.auth.signUp({ email, password });
      if (error) throw new Error(friendly(error));
      if (!data.session) { const r = await sb.auth.signInWithPassword({ email, password }); if (r.error) throw new Error(friendly(r.error)); }
      markSynced(true);
    },
    async signIn(email, password) { need(); const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw new Error(friendly(error)); markSynced(true); },
    // password reset: the email link opens this page in Safari with a one-time sign-in in the address, then they pick a new password
    async resetPassword(email) {
      need(); const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      if (error) throw new Error(/rate limit|security purposes/i.test(error.message) ? "Too many tries. Wait a few minutes and try again." : friendly(error));
    },
    recoveryLink() {
      const h = new URLSearchParams(location.hash.slice(1));
      if (h.get("type") === "recovery" && h.get("access_token")) return { access_token: h.get("access_token"), refresh_token: h.get("refresh_token") || "" };
      if (h.get("error_code") || (h.get("error") && h.get("error_description"))) return { error: /expired/i.test(h.get("error_code") + h.get("error_description")) ? "That link expired." : "That link didn't work." };
      return null;
    },
    async setNewPassword(link, password) {
      need(); const r = await sb.auth.setSession(link); if (r.error) throw new Error(/expired|invalid/i.test(r.error.message) ? "That link expired. Ask for a new one." : friendly(r.error));
      const { error } = await sb.auth.updateUser({ password }); if (error) throw new Error(/different from the old/i.test(error.message) ? "Pick a password you haven't used here before." : friendly(error));
      markSynced(true);
    },
    // Agree / Off answers on scores (table and rules in supabase-feedback.sql)
    async feedback(rows) {
      const id = await uid();
      const { error } = await sb.from("feedback").upsert(rows.map((r) => ({ ...r, user_id: id })));
      if (error) throw new Error(friendly(error));
    },
    async signOut() { if (sb) await sb.auth.signOut(); markSynced(false); },
    async loadProfile() { const id = await uid(); const { data, error } = await sb.from("profiles").select("profile").eq("user_id", id).maybeSingle(); if (error) throw new Error(friendly(error)); return data ? data.profile : null; },
    async saveProfile(profile) {
      const id = await uid(); const body = { ...profile, scored: window.friendScored ? window.friendScored() : [] };
      const { error } = await sb.from("profiles").upsert({ user_id: id, profile: body, updated_at: new Date().toISOString() }); if (error) throw new Error(friendly(error));
    },
    // the shape the picks sync expects: GET returns {picks}; POST takes {upsert, remove} or {photo}
    async api(method, body) {
      const id = await uid();
      if (method === "GET") { const { data, error } = await sb.from("picks").select("data").eq("user_id", id); if (error) throw new Error(friendly(error)); return { ok: true, picks: (data || []).map((r) => r.data) }; }
      if (body.photo) {
        const path = `${id}/${body.photo.id}.jpg`;
        const { error } = await sb.storage.from("photos").upload(path, b64ToBlob(body.photo.data), { upsert: true, contentType: "image/jpeg" }); if (error) throw new Error(friendly(error));
        return { ok: true, file: path };
      }
      const up = (body.upsert || []).map((p) => ({ user_id: id, id: p.id, data: p, updated_at: new Date().toISOString() }));
      if (up.length) { const { error } = await sb.from("picks").upsert(up); if (error) throw new Error(friendly(error)); }
      if ((body.remove || []).length) {
        const { error } = await sb.from("picks").delete().eq("user_id", id).in("id", body.remove); if (error) throw new Error(friendly(error));
        await sb.storage.from("photos").remove(body.remove.map((r) => `${id}/${r}.jpg`)).catch(() => {});
      }
      return { ok: true };
    },
    async photo(path) { need(); const { data, error } = await sb.storage.from("photos").download(path); if (error || !data) return null; return blobToB64(data); },
    // ---------- follows (tables and rules in supabase-friends.sql and supabase-follows.sql) ----------
    friends: {
      async myCard() { const id = await uid(); const { data, error } = await sb.from("friend_cards").select("username,name,shares,card").eq("user_id", id).maybeSingle(); if (error) throw new Error(friendly(error)); return data; },
      // writes only what you've switched on
      async publish(name, shares, card) {
        const id = await uid();
        const { error } = await sb.from("friend_cards").upsert({ user_id: id, name, shares, card, updated_at: new Date().toISOString() }); if (error) throw new Error(friendly(error));
      },
      async setUsername(u, name) {
        const id = await uid(), username = String(u || "").trim().replace(/^@/, "").toLowerCase();
        if (!/^[a-z0-9._]{3,20}$/.test(username)) throw new Error("Use 3 to 20 letters, numbers, periods or underscores.");
        const row = { user_id: id, username, updated_at: new Date().toISOString() }; if (name) row.name = name;
        const { error } = await sb.from("friend_cards").upsert(row); if (error) throw new Error(friendly(error)); return username;
      },
      async available(u) { if (!sb) return true; const { data, error } = await sb.rpc("username_available", { u: String(u || "").trim().replace(/^@/, "").toLowerCase() }); if (error) return true; return !!data; },
      async search(q) { need(); const { data, error } = await sb.rpc("search_people", { q }); if (error) throw new Error(friendly(error)); return data || []; },
      async people() { need(); const { data, error } = await sb.rpc("my_people"); if (error) throw new Error(friendly(error)); return data || []; },
      async cards(ids) { if (!ids.length) return []; need(); const { data, error } = await sb.from("friend_cards").select("user_id,username,name,card,updated_at").in("user_id", ids); if (error) throw new Error(friendly(error)); return data || []; },
      async follow(otherId) { const id = await uid(); const { error } = await sb.from("follows").insert({ follower: id, followee: otherId }); if (error && !/duplicate key/i.test(error.message)) throw new Error(friendly(error)); },
      async approve(otherId) { const id = await uid(); const { error } = await sb.from("follows").update({ status: "accepted" }).eq("follower", otherId).eq("followee", id); if (error) throw new Error(friendly(error)); },
      async unfollow(otherId) { const id = await uid(); const { error } = await sb.from("follows").delete().eq("follower", id).eq("followee", otherId); if (error) throw new Error(friendly(error)); },
      async removeFollower(otherId) { const id = await uid(); const { error } = await sb.from("follows").delete().eq("follower", otherId).eq("followee", id); if (error) throw new Error(friendly(error)); },
      // notes on a friend's top pick: sent only to people who approved you, read only by them (see supabase-notes.sql)
      async sendNote(to, pickName, preset, message) {
        const id = await uid();
        const { error } = await sb.from("notes").insert({ sender: id, recipient: to, pick_name: String(pickName || "").slice(0, 120), preset, message: String(message || "").trim().slice(0, 140) });
        if (error) throw new Error(friendly(error));
      },
      async notes() { need(); const { data, error } = await sb.rpc("my_notes"); if (error) { if (/my_notes|does not exist|schema cache/i.test(error.message)) return []; throw new Error(friendly(error)); } return data || []; },
      async seenNotes() { const id = await uid(); await sb.from("notes").update({ seen: true }).eq("recipient", id).eq("seen", false); },
      async removeNote(noteId) { need(); const { error } = await sb.from("notes").delete().eq("id", noteId); if (error) throw new Error(friendly(error)); },
    },
    async deleteEverything() {
      const id = await uid();
      try { await sb.from("notes").delete().or(`sender.eq.${id},recipient.eq.${id}`); } catch {}
      try { await sb.from("follows").delete().or(`follower.eq.${id},followee.eq.${id}`); await sb.from("friend_cards").delete().eq("user_id", id); } catch {}
      const { data } = await sb.storage.from("photos").list(id, { limit: 1000 });
      if (data && data.length) await sb.storage.from("photos").remove(data.map((f) => `${id}/${f.name}`));
      await sb.from("feedback").delete().eq("user_id", id).then(() => {}, () => {});
      await sb.from("picks").delete().eq("user_id", id); await sb.from("profiles").delete().eq("user_id", id);
      const { error } = await sb.rpc("delete_my_account"); if (error) throw new Error(friendly(error));
      await sb.auth.signOut(); markSynced(false);
      for (const k of Object.keys(localStorage)) if (k.startsWith("friendstyle.")) localStorage.removeItem(k);
      try { indexedDB.deleteDatabase("friendstyle"); } catch {}
    },
  };
  // keep the cloud copy of the profile (and score history, which sharpens top %) up to date
  let t = null;
  window.addEventListener("scoredchanged", () => { clearTimeout(t); t = setTimeout(async () => { try { const p = JSON.parse(localStorage.getItem("friendstyle.profile") || "null"); if (p && await window.StyleCloud.signedIn()) await window.StyleCloud.saveProfile(p); } catch {} }, 4000); });
})();
