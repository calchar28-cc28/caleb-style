// Friend Style themes: each friend's palette is picked from their own coloring (undertone, depth, contrast), and the app restyles itself in it.
// Runs in <head> before anything paints, so the app opens in the friend's colors.
(function () {
  "use strict";
  // roles used by the background clouds: mist, sage, accentLight, teal, green, accent, warm, deep (rgb strings)
  const THEMES = {
    "deep-warm": {
      label: "Deep, warm-neutral", why: "Dark hair against lighter skin gives you strong contrast, and your undertone leans warm. Rich, deep colors suit you.",
      core: [["True navy", "#1F2A44"], ["Sapphire", "#1F4E8C"], ["Forest green", "#2F4A35"], ["Espresso", "#3A2A22"]],
      support: [["Emerald", "#146B4F"], ["Oxblood", "#5A1F2B"], ["Deep teal", "#1F5E63"], ["Soft white", "#EFE9DC"], ["Olive", "#6B6A3A"], ["Black", "#1C1C1C"]],
      easy: "Pastels, and tan or beige right at your face",
      t: { cream: "#F3EEE3", plum: "#1F2A44", ink: "#1A2234", muted: "#5B6474", coral: "#5D86BF", dusk: "#1F4E8C", good: "#2F4A35", bad: "#9A4A3A", intro: "#1F4E8C", glow: "93,134,191", line: "31,42,68" },
      roles: { mist: "159,182,178", sage: "159,190,178", accentLight: "61,107,179", teal: "31,94,99", green: "47,74,53", accent: "43,92,153", warm: "154,74,58", deep: "31,78,140" },
      base: ["#F3EEE3", "#E4E6DD", "#A9BEB8", "#2E5059", "#1A2B3A", "#121A2C"] },
    "deep-cool": {
      label: "Deep, cool", why: "Dark hair against lighter skin gives you strong contrast, and your undertone leans cool. Crisp, deep jewel tones suit you.",
      core: [["Navy", "#1C2238"], ["Royal sapphire", "#1F3F8F"], ["Emerald", "#146B4F"], ["Burgundy", "#6A2433"]],
      support: [["Black", "#1C1C1C"], ["Charcoal", "#3A3D42"], ["Icy white", "#F2F2F0"], ["Deep teal", "#145A64"], ["Plum", "#4E2A4F"], ["Cobalt", "#2C4FA3"]],
      easy: "Warm earth tones like camel, rust and mustard near your face",
      t: { cream: "#F2F2F0", plum: "#1C2238", ink: "#181D2E", muted: "#596173", coral: "#4F6FC4", dusk: "#1F3F8F", good: "#146B4F", bad: "#7A2638", intro: "#1F3F8F", glow: "79,111,196", line: "28,34,56" },
      roles: { mist: "170,182,196", sage: "160,180,190", accentLight: "79,111,196", teal: "20,90,100", green: "20,107,79", accent: "31,63,143", warm: "122,38,56", deep: "28,40,90" },
      base: ["#F2F2F0", "#E3E6EC", "#AEB9CB", "#2B3A5E", "#1A2140", "#11152A"] },
    "warm-medium": {
      label: "Warm and rich", why: "Your skin and hair lean warm, with medium contrast. Earthy, golden colors bring you to life.",
      core: [["Olive", "#5C6B2E"], ["Rust", "#A0522D"], ["Camel", "#B98A56"], ["Chocolate", "#4E3527"]],
      support: [["Deep teal", "#2F5A57"], ["Mustard", "#C9A13B"], ["Cream", "#EFE6D2"], ["Brick", "#9A4A3A"], ["Forest green", "#2F4A35"], ["Terracotta", "#B86A4B"]],
      easy: "Icy pastels and stark black or white near your face",
      t: { cream: "#F4EDE2", plum: "#33261E", ink: "#2A2019", muted: "#6B5E52", coral: "#D08A5A", dusk: "#A0522D", good: "#5C6B2E", bad: "#8C2F2A", intro: "#A0522D", glow: "208,138,90", line: "51,38,30" },
      roles: { mist: "214,196,170", sage: "170,165,120", accentLight: "208,138,90", teal: "47,90,87", green: "92,107,46", accent: "176,86,47", warm: "140,47,42", deep: "74,52,38" },
      base: ["#F4EDE2", "#EDE1CF", "#CDB79A", "#6B5038", "#3E2C22", "#261B16"] },
    "light-warm": {
      label: "Light and warm", why: "Your skin and hair are light, with a warm undertone. Clear, warm, fresh colors suit you best.",
      core: [["Warm turquoise", "#1F8A80"], ["Coral", "#E07A5F"], ["Camel", "#C8A27A"], ["Warm navy", "#2B3A55"]],
      support: [["Ivory", "#FBF5EC"], ["Peach", "#F4B89A"], ["Leaf green", "#5E9C4A"], ["Golden yellow", "#E9B949"], ["Aqua", "#6CC2B6"], ["Tan", "#C8A27A"]],
      easy: "Black and very dark, heavy colors near your face",
      t: { cream: "#FBF5EC", plum: "#2B3A3A", ink: "#22302F", muted: "#5F6B68", coral: "#5CC2B5", dusk: "#1F8A80", good: "#3E8E41", bad: "#C9523E", intro: "#1F8A80", glow: "92,194,181", line: "43,58,58" },
      roles: { mist: "250,214,190", sage: "180,214,190", accentLight: "92,194,181", teal: "31,138,128", green: "100,160,90", accent: "31,138,128", warm: "232,130,100", deep: "40,90,100" },
      base: ["#FBF5EC", "#F6E7D8", "#CFE3D9", "#5FA79C", "#2F6E6E", "#1E4447"] },
    "light-cool": {
      label: "Light and cool", why: "Your skin, hair and eyes are soft and cool. Gentle, cool colors like dusty blue and rose suit you best.",
      core: [["Dusty blue", "#5B7BAA"], ["Soft navy", "#2E3A5C"], ["Rose", "#C48CA0"], ["Cool grey", "#8C93A0"]],
      support: [["Lavender", "#B8A9CF"], ["Seafoam", "#9CC9BA"], ["Soft white", "#F5F4F7"], ["Raspberry", "#A0566A"], ["Slate", "#5B6478"], ["Powder blue", "#B7CBE0"]],
      easy: "Orange, mustard and heavy browns near your face",
      t: { cream: "#F5F4F7", plum: "#2E3448", ink: "#252A3B", muted: "#646A7C", coral: "#8FA9CF", dusk: "#5B7BAA", good: "#5E8C7E", bad: "#A0566A", intro: "#5B7BAA", glow: "143,169,207", line: "46,52,72" },
      roles: { mist: "200,204,222", sage: "180,200,200", accentLight: "143,169,207", teal: "94,140,126", green: "120,150,140", accent: "91,123,170", warm: "196,140,160", deep: "60,72,110" },
      base: ["#F5F4F7", "#E8E6EE", "#C3C8DA", "#6C7FA6", "#3D4768", "#262B42"] },
    "soft-neutral": {
      label: "Soft and muted", why: "Your skin, hair and eyes blend softly together. Soft, slightly greyed colors look the most natural on you.",
      core: [["Slate blue", "#5E7A8A"], ["Sage", "#9AA88A"], ["Taupe", "#8B7D70"], ["Mauve", "#9C7A8A"]],
      support: [["Stone", "#BDB39E"], ["Soft white", "#F2EFEA"], ["Moss", "#6E7F5C"], ["Dusty rose", "#C99A9E"], ["Charcoal brown", "#4A4440"], ["Denim", "#4A6A8F"]],
      easy: "Neon brights and stark black near your face",
      t: { cream: "#F2EFEA", plum: "#33363A", ink: "#2B2E31", muted: "#676A6E", coral: "#93A8B1", dusk: "#5E7A8A", good: "#6E7F5C", bad: "#94605A", intro: "#5E7A8A", glow: "147,168,177", line: "51,54,58" },
      roles: { mist: "205,200,190", sage: "170,180,160", accentLight: "147,168,177", teal: "94,122,138", green: "110,127,92", accent: "94,122,138", warm: "160,120,110", deep: "70,80,90" },
      base: ["#F2EFEA", "#E7E3DB", "#C4C3B8", "#6F7B7E", "#3E4547", "#272C2E"] },
  };
  // Pick a palette from the face colors (OpenCV 8-bit Lab: L 0-255, a and b offset by 128).
  function pickTheme(c) {
    const lab = (v) => ({ L: v[0] * 100 / 255, a: v[1] - 128, b: v[2] - 128 });
    const skin = lab(c.skin), hair = lab(c.hair), eye = lab(c.eye);
    const hue = Math.atan2(skin.b, skin.a) * 180 / Math.PI, contrast = skin.L - hair.L;
    const chroma = (p) => Math.hypot(p.a, p.b), warm = hue >= 49;
    let key;
    if (hair.L < 25 && contrast >= 40) key = warm ? "deep-warm" : "deep-cool";
    else if (hair.L >= 42 || contrast < 25) key = hue >= 52 ? "light-warm" : "light-cool";
    else if (chroma(eye) < 8 && chroma(hair) < 10) key = "soft-neutral";
    else key = hue >= 52 ? "warm-medium" : "light-cool";
    return { key, hue: Math.round(hue * 10) / 10, contrast: Math.round(contrast), depth: Math.round(hair.L) };
  }
  const initials = (name) => { const n = String(name || "").trim(); return n ? n[0].toUpperCase() : "S"; };
  function apply(theme, name) {
    const T = (theme && typeof theme === "object" && theme.t) ? theme : (THEMES[theme] || THEMES["deep-warm"]), r = document.documentElement.style, t = T.t;
    r.setProperty("--cream", t.cream); r.setProperty("--plum", t.plum); r.setProperty("--ink", t.ink); r.setProperty("--muted", t.muted);
    r.setProperty("--coral", t.coral); r.setProperty("--dusk", t.dusk); r.setProperty("--good", t.good); r.setProperty("--bad", t.bad);
    r.setProperty("--intro", t.intro); r.setProperty("--gc", t.glow); r.setProperty("--line", `rgba(${t.line},.16)`);
    window.THEME = T; window.THEME_KEY = typeof theme === "string" ? theme : (T.exact ? "exact" : "deep-warm");
    if (name) {
      document.title = `${name} Style`;
      const m = document.querySelector('meta[name="apple-mobile-web-app-title"]'); if (m) m.content = `${name} Style`;
    }
    window.FRIEND_INITIAL = initials(name);
  }
  // boot: name from the link (#n=Name) or this phone's saved setup
  let name = "", profile = null;
  try { profile = JSON.parse(localStorage.getItem("friendstyle.profile") || "null"); } catch {}
  try { const h = new URLSearchParams(location.hash.slice(1)); name = (h.get("n") || "").slice(0, 30); } catch {}
  if (profile && profile.name) name = profile.name;
  try { if (!profile && !name) name = localStorage.getItem("friendstyle.name") || ""; } catch {}
  window.FRIEND = { name, profile };
  apply(profile ? (profile.palette || profile.theme) : "deep-warm", name);
  window.FriendThemes = { THEMES, pickTheme, apply, initials };
})();
