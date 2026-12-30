/* === LOOK BEGIN === */
/* the same text in all six engines: shared/look.js */
/* Design (owner's order of 29 Dec 2026, pictures 1 to 9): one look for the six engines. Five tabs at the bottom, today's games on the home page, the picks and the results as cards,
   one green button in Auto Parlay, a match page with the best pick on top, a More page, a dark look by a switch, big keys for the PIN, and the ball in the header that opens the other sports.
   This part only dresses the pages: every tap goes to the engine's own button, and nothing is worked out a second time. The robots that open the page do not get it. */
(function (root) {
  "use strict";
  var doc = root.document; if (!doc || root.Look) return;
  var html = doc.documentElement, KEY = (doc.currentScript && doc.currentScript.getAttribute("data-engine")) || "bb", robot = root.__bbShadowRun === true || root.IH_SHADOW === true;
  /* key, name in the address, ball, name, short name, its server */
  var ALL = [["bb", "basketball", "🏀", "Basketball", "Basket", "thebetceo-engine.ridwantunde636"], ["ih", "ice-hockey", "🏒", "Ice hockey", "Hockey", "thebetceo-icehockey.dianatiaseca06"], ["af", "american-football", "🏈", "American football", "Am. foot", "thebetceo-tabletennis.dianatiaseca06"], ["tn", "tennis", "🎾", "Tennis", "Tennis", "thebetceo-tennis.dianatiaseca6"], ["bz", "baseball", "⚾", "Baseball", "Baseball", "thebetceo-baseball.dianatiaseca6"], ["fb", "football", "⚽", "Football", "Football", "thebetceo-football.thebetceo-football"]];
  var ME = ALL.filter(function (e) { return e[0] === KEY; })[0] || ALL[0];
  function $(id) { return doc.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function get(k) { try { return root.localStorage.getItem(k); } catch (_e) { return null; } }
  function put(k, v) { try { if (v == null) root.localStorage.removeItem(k); else root.localStorage.setItem(k, v); } catch (_e) {} }

  /* 7. the dark look: the engine asks the phone whether it is dark; a choice made with the switch answers in its place. Without a choice the phone decides, as before. */
  var DARK = "LOOK_DARK", ears = [], real = root.matchMedia ? root.matchMedia.bind(root) : null;
  function chosen() { var v = get(DARK); return v === "1" ? true : v === "0" ? false : null; }
  function phoneDark() { try { return !!(real && real("(prefers-color-scheme: dark)").matches); } catch (_e) { return false; } }
  function isDark() { var c = chosen(); return c == null ? phoneDark() : c; }
  function mark() { html.classList.toggle("force-light", chosen() === false); html.classList.toggle("lk-dark", isDark()); }
  if (real && !robot) {
    root.matchMedia = function (q) {
      var m = real(q), k = /prefers-color-scheme:\s*(dark|light)/.exec(String(q)); if (!k) return m;
      var on = function () { return isDark() === (k[1] === "dark"); };
      return { get matches() { return on(); }, media: String(q), onchange: null, addEventListener: function (n, f) { if (n === "change") ears.push([f, on]); }, removeEventListener: function (n, f) { ears = ears.filter(function (e) { return e[0] !== f; }); }, addListener: function (f) { ears.push([f, on]); }, removeListener: function (f) { ears = ears.filter(function (e) { return e[0] !== f; }); }, dispatchEvent: function () { return true; } };
    };
    try { real("(prefers-color-scheme: dark)").addEventListener("change", function () { tell(); }); } catch (_e) {}
  }
  function tell() { mark(); ears.slice().forEach(function (e) { try { (e[0].handleEvent || e[0]).call(e[0], { matches: e[1](), media: "" }); } catch (_x) {} }); more(); }
  function setDark(v) { put(DARK, v == null ? null : v ? "1" : "0"); tell(); }

  /* 9. one address: on basketball's own address the six stand side by side, so a tap stays inside the app and the app always starts with basketball. Opened from another address, an engine goes to the engines' own addresses. */
  var HOST = "thebetceo-basketball.pages.dev", shared = root.location && (root.location.hostname === HOST || /\.thebetceo-basketball\.pages\.dev$/.test(root.location.hostname));
  function addressOf(e) { return shared ? (e[0] === "bb" ? "/" : "/" + e[1] + "/") : "https://thebetceo-" + e[1] + ".pages.dev/"; }
  function goTo(e) { if (e[0] === ME[0]) return sheet(false); var b = $("lkGo"); if (b) { b.innerHTML = "<span>" + e[2] + "</span><b>" + esc(e[3]) + "</b>"; b.classList.add("on"); } root.setTimeout(function () { root.location.href = addressOf(e); }, 30); }

  /* one PIN opens all six: after an unlock on the shared address the other five are unlocked too, each at its own server. A server that says no is asked only once; there the PIN is asked when you open that sport. */
  function unlockOf(e) { return e[0].toUpperCase() + "_LOCK_TOKEN_V" + (e[0] === "bb" ? 2 : 3); } /* where this engine keeps its unlock */
  function held(e) { try { var t = JSON.parse(get(unlockOf(e)) || "null"); return !!(t && t.token && Number(t.exp) > Date.now() + 36e5); } catch (_e) { return false; } }
  function openRest(pin) {
    if (!shared || !/^\d{4,8}$/.test(pin)) return Promise.resolve(0);
    return Promise.all(ALL.filter(function (e) { return e[0] !== ME[0] && !held(e); }).map(function (e) {
      return root.fetch("https://" + e[5] + ".workers.dev/lock/v1/unlock", { method: "POST", cache: "no-store", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ pin: pin }) }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.ok || !j.token) return 0; var left = Number(j.exp) - Date.now(); put(unlockOf(e), JSON.stringify({ token: String(j.token), exp: left > 6e4 && left < 4326e4 ? Number(j.exp) : Date.now() + 432e5 })); put(unlockOf(e) + "_LEN", String(pin.length)); return 1;
      }).catch(function () { return 0; });
    })).then(function (l) { return l.reduce(function (a, b) { return a + b; }, 0); });
  }
  /* the other five are laid ready on this phone, one after the other, while nothing else happens: then a tap opens them at once, also without a connection */
  function layReady() {
    var sw = root.navigator.serviceWorker; if (!shared || !sw || !sw.getRegistrations || (root.navigator.connection || {}).saveData) return; 
    sw.getRegistrations().then(function (rs) {
      var have = rs.map(function (x) { return new URL(x.scope).pathname; }), rest = ALL.filter(function (e) { return e[0] !== ME[0] && have.indexOf(addressOf(e)) < 0; });
      (function next() { var e = rest.shift(); if (!e) return; if (doc.hidden) { rest.unshift(e); return root.setTimeout(next, 20000); } sw.register(addressOf(e) + "sw-app.js?v=" + (e[0] === "fb" ? "20261228" : "20261221b"), { scope: addressOf(e) }).catch(function () {}).then(function () { root.setTimeout(next, 6000); }); })();
    }).catch(function () {});
  }

  if (robot) { root.Look = { robot: true, paint: function () {}, go: function () {}, all: ALL, addressOf: addressOf }; return; }
  mark(); html.classList.add("lk"); html.setAttribute("data-lk", "home");

  var S = function (d, w) { return '<svg viewBox="0 0 24 24" width="' + (w || 23) + '" height="' + (w || 23) + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"; };
  var I = { home: S('<path d="M4 11.2 12 4l8 7.2V20h-5.4v-5.2H9.4V20H4z"/>'), parlay: S('<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4.2"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>'), picks: S('<path d="M8.5 6H20M8.5 12H20M8.5 18H20"/><path d="m3.4 6 .9.9L6 5.2M3.4 12l.9.9L6 11.2M3.4 18l.9.9L6 17.2"/>'),
    results: S('<path d="M7.5 4h9v5a4.500 4.500 0 0 1-9 0zM7.500 5.500H4.200c0 3 1.300 4.700 3.600 5M16.500 5.500h3.300c0 3-1.300 4.700-3.600 5M12 13.600V17M8.500 20h7M9.800 20c0-1.800.8-3 2.200-3s2.200 1.200 2.200 3"/>'), more: S('<circle cx="5" cy="12" r="1.300" fill="currentColor"/><circle cx="12" cy="12" r="1.300" fill="currentColor"/><circle cx="19" cy="12" r="1.300" fill="currentColor"/>'),
    search: S('<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4 4"/>'), chev: S('<path d="m9 5 7 7-7 7"/>', 16), down: S('<path d="m5 9 7 7 7-7"/>', 16), back: S('<path d="m15 5-7 7 7 7"/>', 20), refresh: S('<path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.600 4v4h-4"/>', 21), lock: S('<rect x="5" y="10.500" width="14" height="9.500" rx="2.500"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>'),
    scope: S('<path d="M9 4h4v8H9zM11 12v3M6 20h12M13 7c3.500.6 5 3 5 5.500 0 2.200-1.400 4-3.500 4.500H8"/>'), siren: S('<path d="M7 17v-5a5 5 0 0 1 10 0v5M5 20.500h14M5.500 17h13M12 3.200v1.600M4.500 6.500l1.200 1M19.500 6.500l-1.200 1"/>'), copy: S('<rect x="8.500" y="8.500" width="11" height="11" rx="2.500"/><path d="M15.500 8.500V7A2.500 2.500 0 0 0 13 4.500H7A2.500 2.500 0 0 0 4.500 7v6A2.500 2.500 0 0 0 7 15.500h1.500"/>'),
    moon: S('<path d="M19.500 14.200A8 8 0 0 1 9.800 4.500a8 8 0 1 0 9.700 9.700z"/>'), save: S('<path d="M12 4v10.500M7.800 10.800 12 15l4.200-4.200M5 19.500h14"/>'), chart: S('<path d="M5 20V11M12 20V4M19 20v-6"/>'), brain: S('<path d="M12 5.500a3 3 0 0 0-5.700 1A3.200 3.200 0 0 0 4.600 12a3.300 3.300 0 0 0 2 5.300A3 3 0 0 0 12 18.500zM12 5.500a3 3 0 0 1 5.700 1A3.200 3.200 0 0 1 19.400 12a3.300 3.300 0 0 1-2 5.300A3 3 0 0 1 12 18.500z"/>'), bell: S('<path d="M6.500 16.500V11a5.500 5.500 0 0 1 11 0v5.500l1.500 1.500H5zM10 20.500h4"/>') };
  var TABS = [["home", "Home"], ["parlay", "Parlay"], ["picks", "Picks"], ["results", "Results"], ["more", "More"]];
  /* the flags of the countries that the leagues are named after */
  var FLAGS = {}; "Argentina AR,Australia AU,Austria AT,Belarus BY,Belgium BE,Bolivia BO,Bosnia and Herzegovina BA,Brazil BR,Bulgaria BG,Canada CA,Chile CL,China CN,Chinese Taipei TW,Colombia CO,Croatia HR,Cyprus CY,Czechia CZ,Czech Republic CZ,Denmark DK,Dominican Republic DO,Egypt EG,Estonia EE,Finland FI,France FR,Georgia GE,Germany DE,Greece GR,Hungary HU,Iceland IS,India IN,Indonesia ID,Iran IR,Ireland IE,Israel IL,Italy IT,Japan JP,Kazakhstan KZ,Kosovo XK,Latvia LV,Lebanon LB,Lithuania LT,Luxembourg LU,Mexico MX,Montenegro ME,Netherlands NL,New Zealand NZ,North Macedonia MK,Norway NO,Panama PA,Paraguay PY,Peru PE,Philippines PH,Poland PL,Portugal PT,Puerto Rico PR,Qatar QA,Republic of Korea KR,Romania RO,Russia RU,Saudi Arabia SA,Serbia RS,Singapore SG,Slovakia SK,Slovenia SI,South Africa ZA,South Korea KR,Spain ES,Sweden SE,Switzerland CH,Thailand TH,Tunisia TN,Turkiye TR,Turkey TR,Ukraine UA,United Kingdom GB,Uruguay UY,USA US,Venezuela VE,Vietnam VN"
    .split(",").forEach(function (x) { var i = x.lastIndexOf(" "); FLAGS[x.slice(0, i).toLowerCase()] = x.slice(i + 1); }); /* England, Scotland and Wales have no letters of their own */
  function flag(label) {
    var c = String(label || "").split(/\s[-–]\s|,/)[0].trim().toLowerCase(), k = FLAGS[c]; if (k) return String.fromCodePoint(127397 + k.charCodeAt(0), 127397 + k.charCodeAt(1)) + " ";
    return c === "england" ? "🏴󠁧󠁢󠁥󠁮󠁧󠁿 " : c === "scotland" ? "🏴󠁧󠁢󠁳󠁣󠁴󠁿 " : c === "wales" ? "🏴󠁧󠁢󠁷󠁬󠁳󠁿 " : /^(international|europe|world|champions|asia|africa|america)/.test(c) ? "🌍 " : "";
  }
  function league(label) { return flag(label) + esc(String(label || "NaN").replace(/\s[-–]\s/, " · ")); }
  function clock(t) { try { return new Date(t).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }); } catch (_e) { return "NaN"; } }
  function dayNo(t) { var a = new Date(), b = new Date(t); a.setHours(12, 0, 0, 0); b.setHours(12, 0, 0, 0); return Math.round((b - a) / 864e5); }
  function dayWord(t) { var n = dayNo(t); return n === 0 ? "today" : n === 1 ? "tomorrow" : new Date(t).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }); }
  function grade(g) { var t = String(g == null ? "" : g).replace(/grade/i, "").trim().toUpperCase().slice(0, 2); return t && t !== "NA" ? t : "NaN"; }
  function chip(g) { var t = grade(g); return '<span class="lk-g' + (t === "NaN" ? " no" : t.charAt(0) === "A" ? " a" : t.charAt(0) === "C" ? " c" : "") + '">' + t + "</span>"; }

  /* ---- 2. the home page ---- */
  var H = { day: 0, find: "", leagues: false, shown: 30, drawn: "", first: 0 };
  /* a league's name is remembered: until the list of leagues is there (or when it does not load) the engine only knows its number */
  var LG = null, NOLG = "League name not loaded yet"; function kept() { if (!LG) try { LG = JSON.parse(root.localStorage.getItem("LOOK_LEAGUES")) || {}; } catch (_e) { LG = {}; } return LG; }
  function told(label) { var k = String(label || "").trim().toLowerCase().replace(/ /g, "_"); if (!/^[a-z]+_\d{2,}$/.test(k)) return label; var n = kept()[k]; return typeof n === "string" ? n : NOLG; }
  function named(all) {
    if (!all) return all; var m = kept(), more1 = false; all.forEach(function (g) { var k = String(g.league || "").toLowerCase(), l = String(g.leagueLabel || k); if (!/^[a-z]+_\d{2,}$/.test(k)) return; g.leagueLabel = told(l); if (g.leagueLabel === l && m[k] !== l) { m[k] = l; more1 = true; } });
    if (more1) try { root.localStorage.setItem("LOOK_LEAGUES", JSON.stringify(m)); } catch (_e) { /* a full phone: the name is asked again next time */ } return all;
  }
  function games() { try { return root.ResultsView ? named(root.ResultsView._build(new Date().setHours(0, 0, 0, 0))) : null; } catch (_e) { return null; } }
  function card(g) {
    var p = g.picks[0] || {}, cut = String(p.pick || "").lastIndexOf(" · "), mk = cut > 0 ? p.pick.slice(0, cut) : "Pick", tx = cut > 0 ? p.pick.slice(cut + 3) : p.pick, names = String(g.match).split(" vs "), x = { league: String(g.league || ""), id: String(g.key || ""), home: names[0] || "", away: names.slice(1).join(" vs "), start: g.t }, st = p.status, more1 = g.picks.length - 1;
    var tag = st === "live" ? '<span class="lk-x a">LIVE</span>' : st === "win" ? '<span class="lk-x w">WON</span>' : st === "loss" ? '<span class="lk-x l">LOST</span>' : /^(push|void)$/.test(st) ? '<span class="lk-x n">' + st.toUpperCase() + "</span>" : '<span class="lk-x n">' + (H.day === 2 ? esc(dayWord(g.t)) + " " : "") + esc(clock(g.t)) + "</span>";
    var open = g.t > Date.now() && x.league ? (root.MatchOpen ? "data-match-open='" + esc(JSON.stringify(x)) + "'" : 'data-open="' + esc(x.id) + '"') : "";
    return '<div class="lk-c lk-game"' + (open ? ' role="button" tabindex="0" ' + open : "") + '><div class="lk-fl"><span class="lk-lea">' + league(g.leagueLabel) + "</span>" + tag + '</div><div class="lk-tm">' + esc(names[0]) + "<br>" + esc(names.slice(1).join(" vs ")) + '</div><div class="lk-lp"><span class="lk-mk">' + (p.isLock || !more1 ? "Best pick" : "Pick") + " · " + esc(mk) + '</span><span class="lk-pk">' + esc(tx) + "</span>" + chip(p.grade) + "</div>" + (st === "live" && p.actual ? '<div class="lk-note">' + esc(p.actual) + "</div>" : "") + "</div>";
  }
  function home(force) {
    var box = $("lkGames"); if (!box || html.getAttribute("data-lk") !== "home" && !force) return; if (doc.hidden && !force) return;
    var all = games(); if (!H.first) H.first = Date.now(); if (!all || !all.length && Date.now() - H.first < 5000) { if (!H.drawn) { box.innerHTML = skeleton(); } return; }
    var now = Date.now(), q = H.find.trim().toLowerCase(), list = all.filter(function (g) { var d = g.t > 0 ? dayNo(g.t) : -9, st = (g.picks[0] || {}).status; if (d === -1 && now - g.t < 216e5) d = 0; /* it started before midnight and may still run */ return d >= 0 && (H.day === 2 || d === H.day) && (st === "live" || st === "pending"); });
    var lgs = {}; list.forEach(function (g) { lgs[g.leagueLabel] = (lgs[g.leagueLabel] || 0) + 1; });
    if (q) list = list.filter(function (g) { return (g.leagueLabel + " " + g.match).toLowerCase().indexOf(q) >= 0; });
    /* the games that still have to start come first, in the order of the clock */
    list.sort(function (a, b) { return (a.t <= now) - (b.t <= now) || a.t - b.t; });
    var names = Object.keys(lgs).sort(), out = H.leagues ? '<div class="lk-c lk-lgs">' + (names.length ? names.map(function (n) { return '<button type="button" class="lk-p' + (n.toLowerCase() === q ? " on" : "") + '" data-lk-lg="' + esc(n) + '">' + league(n) + " (" + lgs[n] + ")</button>"; }).join("") : "No leagues on this day yet.") + "</div>" : "";
    out += list.slice(0, H.shown).map(card).join("");
    if (!list.length) out += '<div class="lk-c lk-none"><b>' + (q ? "Nothing found" : H.day === 0 ? "No more games today" : H.day === 1 ? "No picks for tomorrow yet" : "No picks waiting") + "</b><span>" + (q ? "Try another name, or look at all days." : "A game stands here as soon as the engine has a pick for it.") + "</span></div>";
    if (list.length > H.shown) out += '<button type="button" class="lk-btn soft" data-lk-act="moregames">Show more (' + (list.length - H.shown) + ")</button>";
    if (out === H.drawn) return; H.drawn = out; box.innerHTML = out;
  }
  function skeleton() { var one = '<div class="lk-c lk-skel"><i style="width:36%;height:13px"></i><i style="width:62%;height:17px"></i><i style="width:50%;height:17px"></i><i style="width:100%;height:24px;margin-top:15px"></i></div>'; return one + one + one + one; }

  /* ---- 6. the match page ---- */
  var M = null; /* the match that was tapped: { home, away, league, start } */
  function matchHead() {
    var h = $("lkMatchHead"); if (!h) return; var x = M || {}, sel = $("leagueSelect"), lg = x.label || "";
    if (!lg && sel && x.league) for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value === x.league) lg = sel.options[i].textContent;
    h.innerHTML = '<div class="lk-mt">' + esc(String(lg || "").replace(/\s[-–]\s/, " · ")) + (x.start > 0 ? (lg ? " · " : "") + esc(dayWord(x.start) + " " + clock(x.start)) : "") + '</div><div class="lk-vs"><span>' + esc(x.home || "NaN") + "</span><i>VS</i><span>" + esc(x.away || "NaN") + "</span></div>";
  }
  function best() {
    var t = $("results"), b = $("lkBest"); if (!t || !b) return; var pick = null, first = null, rows = t.rows || [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i], c = r.cells; if (!c || c.length < 5 || c[0].tagName !== "TD") continue;
      var why = r.querySelector("details"), own = c[4].cloneNode(true); Array.prototype.forEach.call(own.querySelectorAll("details"), function (d) { d.remove(); }); Array.prototype.forEach.call(own.querySelectorAll("span,small,div"), function (d) { d.insertAdjacentText("beforebegin", " "); });
      var said = why ? why.textContent : "", w = /this pick ([\d.]+)\s*%/i.exec(said) || /(?:win chance|chance to win|win probability|chance)[^0-9%]{0,24}([\d.]+)\s*%/i.exec(said.replace(/Required:[^\n]*/, "")), /* the chance of the pick itself, never the one that is asked for */ text = own.textContent.replace(/\s+/g, " ").trim(), g = grade(c[3].textContent), n = w ? Number(w[1]) : NaN;
      r.style.setProperty("--w", (n >= 0 && n <= 100 ? n : 0) + "%"); r.classList.toggle("lk-bar", n >= 0 && n <= 100); r.classList.toggle("lk-play", g !== "NaN" && !/NO PLAY/i.test(text));
      if (g === "NaN" || /NO PLAY/i.test(text)) continue;
      var o = { mk: c[0].textContent.replace(/\s+/g, " ").trim(), tx: text.replace(/[🔒ⓘ]/gu, "").replace(/\s*\bSHADOW\b\s*/, " ").trim(), g: g, w: n, sh: /\bSHADOW\b/.test(text) }; if (!first || first.sh && !o.sh) first = o; if (/🔒/.test(text)) pick = o;
    }
    pick = pick || first; var any = rows.length > 1 && !!t.querySelector("td:nth-child(5)"), out = "", own1 = null;
    if (!pick && any && M && M.id) { var own = (games() || []).filter(function (g) { return String(g.key) === String(M.id); })[0]; own1 = own && own.picks[0]; }
    if (pick) out = '<div class="lk-lea">' + (pick.sh ? "ONLY A TEST (SHADOW)" : "BEST PICK") + '</div><div class="lk-fl"><span class="lk-big">' + esc(pick.tx) + "</span>" + chip(pick.g) + '</div><div class="lk-note">' + esc(pick.mk) + (pick.w >= 0 ? " · win chance " + (Math.round(pick.w * 10) / 10) + "%" : "") + (pick.sh ? ". This market is not proven yet, so the engine does not play it." : "") + "</div>";
    else if (own1) { var cut = String(own1.pick).lastIndexOf(" · "); out = '<div class="lk-lea">THE PICK THAT WAS KEPT</div><div class="lk-fl"><span class="lk-big">' + esc(cut > 0 ? own1.pick.slice(cut + 3) : own1.pick) + "</span>" + chip(own1.grade) + '</div><div class="lk-note">' + (cut > 0 ? esc(own1.pick.slice(0, cut)) + ". " : "") + "The look of this moment plays nothing: the reason stands at each market.</div>"; pick = own1; }
    else if (any) out = '<div class="lk-lea">NO PICK</div><div class="lk-note">The engine plays nothing in this match. Every market and its reason stand below.</div>';
    b.className = "lk-c lk-best" + (pick && !pick.sh ? "" : " none"); if (b.innerHTML !== out) b.innerHTML = out; b.hidden = !out; html.classList.toggle("lk-has", any);
  }
  function openMatch(x) { M = x || {}; if (!M.start || !M.label) { var g = (games() || []).filter(function (q) { return M.id ? String(q.key).split(/[:|]/).pop() === String(M.id).split(/[:|]/).pop() || String(q.key) === String(M.id) : q.match === M.home + " vs " + M.away; })[0]; if (g) { M.start = M.start || g.t; var d = doc.createElement("i"); d.innerHTML = league(g.leagueLabel); M.label = M.label || d.textContent; } } matchHead(); view("match"); waiting(""); listen(); root.setTimeout(function () { fold(""); tabs(); }, 0); try { root.scrollTo(0, 0); } catch (_e) {} }
  /* while the match is worked out its shape stands there; when the engine says why it can not, that stands there, with a way to try again */
  var hear = 0; function waiting(t) { var w = $("lkWait"); if (w) w.innerHTML = t ? '<div class="lk-c lk-none"><b>Not ready yet</b><span>' + esc(t) + '</span></div><button type="button" class="lk-btn" data-lk-act="again">Try again</button>' : skeleton(); }
  function listen() { root.clearInterval(hear); var n = 0; hear = root.setInterval(function () { var e = $("matchOpenNote") || $("fbToast"), t = e && (e.offsetHeight ? e.textContent.trim() : ""); if (html.getAttribute("data-lk") !== "match" || html.classList.contains("lk-has") || ++n > 200) return root.clearInterval(hear); if (t && !/^Opening/.test(t)) { root.clearInterval(hear); waiting(t); } }, 400); }

  /* ---- 6. the More page ---- */
  function row(act, icon, a, b, right) { return '<button type="button" class="lk-li" data-lk-act="' + act + '"><span class="lk-ic">' + I[icon] + "</span><span>" + a + "<small>" + b + "</small></span>" + (right || '<em>' + I.chev + "</em>") + "</button>"; }
  function balls(cls) { return '<div class="lk-six ' + cls + '">' + ALL.map(function (e) { return '<button type="button" data-lk-engine="' + e[0] + '"' + (e[0] === ME[0] ? ' class="on" aria-current="page"' : "") + ' aria-label="' + e[3] + '"><i>' + e[2] + "</i>" + e[4] + "</button>"; }).join("") + "</div>"; }
  function more() {
    var m = $("lkMore"); if (!m) return;
    m.innerHTML = '<div class="lk-c"><div class="lk-lea" style="margin-bottom:11px">MY ENGINES</div>' + balls("") + '</div><div class="lk-c lk-list">' + row("raid", "siren", "Military Raid", "Free what is stuck, read everything new") + row("debug", "scope", "Debug page", "Warnings and what the engine loaded") + row("copy", "copy", "Copy inputs and lines", "The notepad button") + row("backup", "save", "Backup", "Save or restore everything") +
      '</div><div class="lk-c lk-list">' + row("report", "chart", "Engine report", "Wins and losses by league, market and grade") + row("learn", "brain", "Learning page", "What the engine learned") + row("bell", "bell", "Notifications", "When a pick is settled or a slip is ready") +
      '</div><div class="lk-c lk-list">' + row("dark", "moon", "Dark look", "Easy on the eyes at night", '<i class="lk-sw' + (isDark() ? " on" : "") + '" role="switch" aria-checked="' + isDark() + '"></i>') + row("lock", "lock", "Lock now", "Ask for the PIN again") + "</div>";
  }

  /* ---- the way between the pages: always the engine's own buttons ---- */
  function click(id) { var b = $(id); if (b) b.click(); return !!b; }
  function open(id) { var m = $(id); return !!m && (m.classList.contains("open") || id === "afdbOverlay" && root.getComputedStyle(m).display !== "none"); }
  function fold(keep) {
    if (keep !== "results" && open("rvOverlay") && root.ResultsView) root.ResultsView.close();
    if (keep !== "parlay" && open("apModal")) click("apClose");
    if (keep !== "picks" && open("trackerModal")) click("trackerCloseBtn");
    var a = root.AFDB || root.BZDB; if (open("afdbOverlay") && a && a.close) a.close();
  }
  function view(v) { html.setAttribute("data-lk", v); if (v !== "match") html.classList.remove("lk-nums"); if (v === "home") home(); if (v === "more") more(); tabs(); }
  function picksView() { var t = $("trackerHeadTitle"); return !t || /^Tracked Picks/i.test(t.textContent.trim()); }
  function go(tab) {
    sheet(false); if (busyGo) return; busyGo = true; root.setTimeout(function () { busyGo = false; }, 250);
    if (tab === "home" || tab === "more" || tab === "hand") { var was = html.getAttribute("data-lk"), under = open("rvOverlay") || open("apModal") || open("trackerModal"); fold(""); view(tab); if (!under || was !== tab) top(); else if (under) root.setTimeout(top, 60); return; }
    if (tab === "picks") { if (open("trackerModal") && picksView()) { fold("picks"); return top(); } if (open("trackerModal")) click("trackerCloseBtn"); fold("picks"); click("trackerToggleBtn"); }
    if (tab === "parlay") { if (open("apModal")) return top(); fold("parlay"); click("trackerAutoParlayBtn"); }
    if (tab === "results") { if (open("rvOverlay")) return top(); fold("results"); if (root.ResultsView) root.ResultsView.open(); }
    tabs();
  }
  var busyGo = false; function top() { try { root.scrollTo({ top: 0, behavior: "smooth" }); } catch (_e) {} }
  function now() { return open("rvOverlay") ? "results" : open("apModal") ? "parlay" : open("trackerModal") ? (picksView() ? "picks" : "more") : html.getAttribute("data-lk") === "more" ? "more" : "home"; }
  function tabs() {
    var on = now(), b = $("lkTabs"); if (!b) return; Array.prototype.forEach.call(b.children, function (x) { var y = x.getAttribute("data-lk-tab") === on; if (x.classList.contains("on") !== y) x.classList.toggle("on", y); if (y) x.setAttribute("aria-current", "page"); else x.removeAttribute("aria-current"); });
    var t = $("trackerModal"); if (t) t.classList.toggle("lk-sub", !picksView());
  }
  var ACT = {
    raid: function () { go("picks"); root.setTimeout(function () { click("trackerMilitaryRaidBtn"); }, 400); },
    debug: function () { click("afdbBtn"); }, copy: function () { click("inputsCopyBtn"); }, bell: function () { if (root.appNotifyPanel) root.appNotifyPanel(); },
    lock: function () { if (shared) ALL.forEach(function (e) { if (e[0] !== ME[0]) put(unlockOf(e), null); }); click("engineRelockBtn"); }, dark: function () { setDark(!isDark()); },
    report: function () { go("picks"); root.setTimeout(function () { click("trackerHeadTitle"); }, 400); },
    learn: function () { go("picks"); root.setTimeout(function () { click("trackerHeadTitle"); root.setTimeout(function () { click("trackerConfigBtn"); }, 150); }, 400); },
    backup: function () { ACT.learn(); var n = 0, t = root.setInterval(function () { var d = Array.prototype.filter.call(doc.querySelectorAll("#trackerModal details, #view details"), function (x) { var s = x.querySelector("summary"); return s && /data safety|backup/i.test(s.textContent); })[0]; if (d) { d.open = true; d.scrollIntoView({ block: "center" }); } if (d || ++n > 25) root.clearInterval(t); }, 200); },
    moregames: function () { H.shown += 30; home(); }, leagues: function () { H.leagues = !H.leagues; home(); }, hand: function () { view("hand"); root.scrollTo(0, 0); }, back: function () { var h = html.getAttribute("data-lk"); view(h === "more" ? "more" : "home"); root.scrollTo(0, 0); },
    nums: function () { if (html.classList.toggle("lk-nums")) { var w = doc.querySelector("body>.wrapper"); if (w) Element.prototype.scrollIntoView.call(w, { block: "start", behavior: "smooth" }); } }, again: function () { if (!M) return; waiting(""); listen(); if (root.MatchOpen) root.MatchOpen.open(M); else { var g = doc.querySelector('#lkGames [data-open="' + M.id + '"]'); if (g) g.click(); } }, sport: function () { sheet(!$("lkSheet").classList.contains("on")); }, refresh: function (b) { b.classList.add("spin"); fresh(); var f = doc.querySelector('button[id$="RefreshFab"]'), t = root.setInterval(function () { if (f && f.disabled) return; root.clearInterval(t); b.classList.remove("spin"); }, 250); }
  };
  function fresh() { var f = doc.querySelector('button[id$="RefreshFab"]'); if (f) { f.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" })); } else root.location.reload(); }
  function sheet(on) { var s = $("lkSheet"); if (!s) return; s.classList.toggle("on", !!on); var b = $("lkSport"); if (b) b.setAttribute("aria-expanded", on ? "true" : "false"); }

  /* ---- 3. a card of Tracked Picks opens with a tap; only then its settle and delete words can be used ---- */
  /* the engine writes the league in capitals there; its own list holds the real name */
  var NAMES = null; function nameOf(t) {
    t = String(t || "").replace(/\s+/g, " ").trim(); if (!t || t === "NaN") return t; if (!NAMES || !NAMES[""]) { NAMES = {}; Array.prototype.forEach.call(doc.querySelectorAll("#leagueSelect option"), function (o) { var x = o.textContent.replace(/\s+/g, " ").trim(); if (x) { NAMES[x.toUpperCase()] = x; NAMES[""] = 1; } }); }
    return NAMES[t.toUpperCase()] || t.replace(/[A-ZÀ-Þ]{4,}/g, function (w) { return w.charAt(0) + w.slice(1).toLowerCase(); });
  }
  /* the pick that was tapped stays open when the list is drawn again (each tap on a settle button and each live score draws it anew) */
  var openPick = ""; function pickKey(r) { return [0, 2, 3].map(function (i) { return r.cells[i].textContent; }).join("|"); }
  function rowsOf(body) {
    var last = ""; Array.prototype.forEach.call(body.rows, function (r) { if (r.cells.length < 8) { last = ""; return; } var k = r.cells[0].textContent + "|" + r.cells[2].textContent; r.classList.toggle("lk-next", k === last); last = k; r.classList.toggle("lk-on", !!openPick && pickKey(r) === openPick); if (!r.hasAttribute("data-lk-in")) { r.setAttribute("data-lk-in", "1"); var c = r.cells[1], nm = told(nameOf(c.textContent)); if (nm === NOLG) r.removeAttribute("data-lk-in"); if (nm) c.setAttribute("data-lg", flag(nm) + nm.replace(/\s[-–]\s/, " · ")); r.classList.toggle("lk-wait", /^\s*(pending|upcoming)?\s*$/i.test((r.cells[7].querySelector(".tracker-disp-toggle") || r.cells[7]).textContent.split("\n")[0].trim())); r.cells[6].setAttribute("data-g", grade(r.cells[6].firstChild && r.cells[6].firstChild.nodeValue)); } });
  }
  function counts() {
    var s = $("trackerSummaryCounts"), o = $("lkCounts"); if (!s || !s.parentNode) return; if (!o || o.parentNode !== s.parentNode) { o = doc.createElement("div"); o.id = "lkCounts"; s.parentNode.insertBefore(o, s); }
    var t = s.textContent, n = function (w) { var m = new RegExp("([\\d.,]+)\\s*" + w, "i").exec(t); return m ? m[1] : "0"; }, big = function (v) { return Number(String(v).replace(/,/g, "")).toLocaleString("en-US"); };
    var h = '<div class="lk-k"><b>' + big(n("live")) + '</b>Live</div><div class="lk-k"><b>' + big(n("pending")) + '</b>Pending</div><div class="lk-k w"><b>' + big(n("win")) + '</b>Won</div><div class="lk-k l"><b>' + big(n("loss")) + "</b>Lost</div>", rest = t.split("•").map(function (x) { return x.trim(); }).filter(function (x) { return x && !/^[\d.,]+\s*(live|pending|wins?|loss(es)?)$/i.test(x); }).join(" · ");
    h += rest ? '<div class="lk-rest">' + esc(rest) + "</div>" : ""; if (o.innerHTML !== h) o.innerHTML = h;
  }

  /* ---- 4. Results: the flag, the match without its number, and how much of the settled ones came in ---- */
  function results() {
    var b = $("rvBody"); if (!b) return; var cards = b.querySelector(".rv-cards"), sub = b.querySelector(".rv-sub"), m = sub && /(\d+)% won/.exec(sub.textContent);
    if (cards && !cards.querySelector(".lk-pct")) cards.insertAdjacentHTML("beforeend", '<div class="rv-card lk-pct"><span>Won today</span><strong>' + (m ? m[1] + "%" : "NaN") + "</strong></div>");
    Array.prototype.forEach.call(b.querySelectorAll("tbody tr"), function (r) { if (r.hasAttribute("data-lk-in")) return; r.setAttribute("data-lk-in", "1"); var n = r.cells[0] && r.cells[0].firstChild, l = r.querySelector(".rv-lg"); if (n && n.nodeType === 3) n.nodeValue = n.nodeValue.replace(/^#\d+ /, ""); if (l) { l.setAttribute("title", l.textContent); var lt = told(l.textContent); l.textContent = (flag(lt) + lt).replace(/\s[-–]\s/, " · "); } });
  }

  /* ---- 5. the picks of Auto Parlay as cards: each cell is named after the head of its column ---- */
  function slips() {
    Array.prototype.forEach.call(doc.querySelectorAll("#apBody table"), function (t) {
      if (t.hasAttribute("data-lk-in") || !t.tHead || !t.tHead.rows[0]) return; t.setAttribute("data-lk-in", "1"); var names = Array.prototype.map.call(t.tHead.rows[0].cells, function (c) { return c.textContent.trim().toLowerCase().replace(/[^a-z]/g, ""); }); if (names.indexOf("match") < 0 || names.indexOf("pick") < 0) return; t.classList.add("lk-slips");
      Array.prototype.forEach.call(t.tBodies[0] ? t.tBodies[0].rows : [], function (r) {
        var o = {}, i = 0; Array.prototype.forEach.call(r.cells, function (c) { var n = names[i] || "x"; if (c.colSpan > 1) n = "said"; c.setAttribute("data-c", n); o[n] = c; i += c.colSpan; }); if (!o.match) return;
        var tx = function (c) { return c ? c.textContent.replace(/\s+/g, " ").trim() : ""; }, sub = r.classList.contains("apSub"), when = o.time ? Array.prototype.map.call(o.time.childNodes, function (n) { return n.nodeName === "B" ? "" : n.textContent; }).join(" ").replace(/↳|Backup/g, "").replace(/\s+/g, " ").trim() : "", lg = tx(o.league), at = [sub ? "" : when, sub ? "" : (flag(told(lg)) + told(lg)).replace(/\s[-–]\s/, " · "), tx(o.market)].filter(Boolean).join(" · ");
        o.match.setAttribute("data-at", at); if (o.grade) o.grade.setAttribute("data-g", grade(o.grade.firstChild && o.grade.firstChild.nodeType === 3 ? o.grade.firstChild.nodeValue : tx(o.grade)));
      });
    });
    var lb = $("apLegs"), bx = lb && lb.closest("#apToolsB label"); if (bx) { bx.classList.add("apLegsBox"); $("apToolbar").appendChild(bx); }
    var w = doc.querySelector(".apFooter"); if (w) { w.classList.remove("lk-empty"); if (!w.innerText.trim()) w.classList.add("lk-empty"); }
  }

  /* ---- 5. Auto Parlay: two words for the day, and what is seldom used stands in Settings ---- */
  function parlay() {
    var m = $("apModal"), bar = $("apToolbar"); if (!m || !bar || $("lkDays")) return;
    var h = m.querySelector("#apHead span"); if (h) h.textContent = "Auto Parlay";
    var d = doc.createElement("div"); d.id = "lkDays"; d.innerHTML = '<button type="button" class="lk-p" data-lk-day="0">Today</button><button type="button" class="lk-p" data-lk-day="1">Tomorrow</button>'; bar.insertBefore(d, bar.firstChild); days();
    var set = $("apSettings"); if (!set) { /* football has no settings of its own there: the same button opens the few that it has */
      var sb = doc.createElement("button"); sb.type = "button"; sb.className = "apTool"; sb.id = "apSettingsBtn"; sb.textContent = "⚙ Settings"; sb.setAttribute("aria-expanded", "false"); sb.addEventListener("click", function () { sb.setAttribute("aria-expanded", m.classList.toggle("lk-set") ? "true" : "false"); }); bar.appendChild(sb);
    } var line = doc.createElement("div"); line.className = "apSetRow lk-tools"; ["apSortTime", "engineMode", "apClear", "apForget"].forEach(function (id) { var b = $(id); if (b) line.appendChild(b); }); if (set) set.appendChild(line); else { line.classList.add("solo"); $("apStatusRow").after(line); } slips();
  }
  function days() { var b = $("apDayBtn"), t = b ? b.textContent : ""; Array.prototype.forEach.call(doc.querySelectorAll("#lkDays [data-lk-day]"), function (x) { x.classList.toggle("on", (x.getAttribute("data-lk-day") === "0" ? /^\s*today/i : /^\s*tomorrow/i).test(t)); }); if (b) b.classList.toggle("on", !/^\s*(today|tomorrow)/i.test(t)); }
  function setDay(n) { var b = $("apDayBtn"); if (!b) return; b.click(); var i = doc.querySelector('#apDayMenu [data-d="' + n + '"], #dayMenu [data-day="' + n + '"]'); if (i) i.click(); days(); }

  /* ---- 8. the PIN: big keys that type into the engine's own box ---- */
  function keys() {
    var box = doc.querySelector("#engineLockInput, .engine-lock-input"); if (!box || box.__lk) return; var c = box.closest(".engine-lock-card") || box.parentNode; box.__lk = true; box.setAttribute("inputmode", "none");
    var d = doc.createElement("div"); d.className = "lk-pin"; d.innerHTML = '<div class="lk-ball">' + ME[2] + '</div><div class="lk-logo">TheBetCeo</div><div class="lk-ask">Enter your PIN</div><div class="lk-dots" aria-hidden="true"></div>'; c.insertBefore(d, c.firstChild);
    var k = doc.createElement("div"); k.className = "lk-keys"; k.innerHTML = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "✓"].map(function (x) { return '<button type="button" data-lk-key="' + x + '" aria-label="' + (x === "⌫" ? "Delete" : x === "✓" ? "Unlock" : x) + '"' + (x === "✓" ? ' class="ok"' : x === "⌫" ? ' class="del"' : "") + ">" + x + "</button>"; }).join(""); c.appendChild(k);
    var dots = function () { var n = Math.max(4, box.value.length), h = ""; for (var i = 0; i < n; i++) h += '<i class="' + (i < box.value.length ? "on" : "") + '"></i>'; d.lastChild.innerHTML = h; }; dots(); box.addEventListener("input", dots); var typedPin = "", was = false, first = d.querySelector(".lk-ask"), line = c.querySelector(".engine-lock-sub");
    root.setInterval(function () {
      var on = !!c.offsetParent || c.getClientRects().length > 0, t = line ? line.textContent.trim() : ""; if (/^enter pin to unlock$/i.test(t) || !t) t = "Enter your PIN"; if (on && first.textContent !== t) first.textContent = t; if (on && d.lastChild.querySelectorAll(".on").length !== box.value.length) dots();
      if (was && !on && typedPin && held(ME)) openRest(typedPin); if (!on) typedPin = ""; was = on;
    }, 400); box.addEventListener("input", function () { if (box.value.trim().length >= 4) typedPin = box.value.trim(); });
    k.addEventListener("click", function (e) { var b = e.target.closest("[data-lk-key]"); if (!b) return; e.preventDefault(); var x = b.getAttribute("data-lk-key"); if (x === "✓") { var u = c.querySelector(".engine-lock-btn, #engineLockBtn"); if (u) u.click(); return; } if (x === "⌫") box.value = box.value.slice(0, -1); else if (box.value.length < 8) box.value += x; box.dispatchEvent(new Event("input", { bubbles: true })); dots(); });
  }

  /* ---- taps ---- */
  doc.addEventListener("click", function (e) {
    var t = e.target; if (!t || !t.closest) return; var a;
    if ((a = t.closest("[data-lk-tab]"))) { e.preventDefault(); return go(a.getAttribute("data-lk-tab")); }
    if ((a = t.closest("[data-lk-engine]"))) { e.preventDefault(); return goTo(ALL.filter(function (x) { return x[0] === a.getAttribute("data-lk-engine"); })[0]); }
    if ((a = t.closest("[data-lk-act]"))) { e.preventDefault(); return ACT[a.getAttribute("data-lk-act")](a); }
    if ((a = t.closest("[data-lk-home]"))) { H.day = Number(a.getAttribute("data-lk-home")); H.shown = 30; Array.prototype.forEach.call(a.parentNode.children, function (x) { x.classList.toggle("on", x === a); }); return home(); }
    if ((a = t.closest("[data-lk-lg]"))) { var f = $("lkFind"), v = a.getAttribute("data-lk-lg"); H.find = H.find.toLowerCase() === v.toLowerCase() ? "" : v; if (f) f.value = H.find; H.leagues = false; return home(); }
    if ((a = t.closest("[data-lk-day]"))) return setDay(Number(a.getAttribute("data-lk-day")));
    if (t.id === "lkSheet") return sheet(false);
    a = t.closest(".lk-slips tbody > tr"); if (a && !t.closest("a,button,[data-match-open],[data-open]")) a.classList.toggle("lk-on");
    /* a closed card: the first tap only opens it, whatever word stands under the finger; the name of the match still opens the match */
    a = t.closest("#trackedPicksBody > tr"); if (a && a.cells.length >= 8 && !t.closest("[data-match-open],[data-open]")) { if (!a.classList.contains("lk-on")) { if (e.isTrusted) { e.preventDefault(); e.stopImmediatePropagation(); } openPick = pickKey(a); Array.prototype.forEach.call(a.parentNode.children, function (x) { x.classList.toggle("lk-on", x === a); }); } else if (!t.closest("button,[role=button],[data-settle],.tracker-disp-toggle,.tracker-delete-pick-btn,input,a")) { openPick = ""; a.classList.remove("lk-on"); } return; }
    a = t.closest("[data-match-open],[data-open]"); if (!a || !/\S/.test(a.getAttribute("data-match-open") || a.getAttribute("data-open") || "")) return;
    var x = null; try { x = JSON.parse(a.getAttribute("data-match-open")); } catch (_j) {} if (!x) { var n = (a.classList.contains("lk-game") ? a.querySelector(".lk-tm").innerText.replace(/\n/, " vs ") : a.textContent).split(" vs "); x = { id: a.getAttribute("data-open") || "", home: n[0], away: n.slice(1).join(" vs "), start: 0 }; }
    if (x.start > 0 && x.start <= Date.now()) return; x.start = Number(x.start) || 0; var c = a.closest(".lk-game"); if (c) x.label = c.querySelector(".lk-lea").textContent; openMatch(x);
  }, true);
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape") sheet(false); if (e.key === "Enter" && e.target && e.target.closest && e.target.closest(".lk-game") && !e.target.closest("[data-match-open]")) e.target.click(); }, true);

  /* ---- the pieces on the page: as soon as the header stands, so that nothing jumps ---- */
  function paint() {
    if ($("lkTabs") || !doc.body) return; var head = doc.querySelector(".app-header"); if (!head) return;
    if (html.classList.contains("lk-dark") !== isDark()) tell(); /* on a full phone the choice comes from the large storage, a moment after the first line */
    var brand = head.querySelector(".brand-name"); if (brand) brand.textContent = "TheBetCeo";
    var sp = doc.createElement("button"); sp.type = "button"; sp.id = "lkSport"; sp.setAttribute("data-lk-act", "sport"); sp.setAttribute("aria-haspopup", "true"); sp.setAttribute("aria-expanded", "false"); sp.setAttribute("aria-label", ME[3] + ". Tap for the other sports"); sp.innerHTML = "<i>" + ME[2] + "</i>" + I.down; if (brand) brand.after(sp); else head.prepend(sp);
    head.insertAdjacentHTML("afterbegin", '<button type="button" class="lk-hb lk-back" data-lk-act="back" aria-label="Back">' + I.back + '</button><span class="lk-ti"></span>'); head.insertAdjacentHTML("beforeend", '<button type="button" class="lk-hb lk-fresh" data-lk-act="refresh" aria-label="Refresh to the newest version">' + I.refresh + '</button><button type="button" class="lk-hb lk-lockb" data-lk-act="lock" aria-label="Lock now">' + I.lock + '</button><button type="button" class="lk-hb lk-copyb" data-lk-act="copy" aria-label="Copy inputs and lines">' + I.copy + '</button><div id="lkMatchHead"></div>');
    var pg = doc.createElement("main"); pg.id = "lkPages"; pg.innerHTML = '<div id="lkHome"><div class="lk-sg">' + ["Today", "Tomorrow", "All days"].map(function (x, i) { return '<button type="button" class="lk-p' + (i ? "" : " on") + '" data-lk-home="' + i + '">' + x + "</button>"; }).join("") + '</div><div class="lk-c lk-find">' + I.search + '<input id="lkFind" type="search" placeholder="Find a league or a team" aria-label="Find a league or a team" autocomplete="off" autocorrect="off" spellcheck="false"><button type="button" data-lk-act="leagues" aria-label="Show the leagues">' + I.down + '</button></div><div id="lkGames">' + skeleton() + '</div><button type="button" class="lk-c lk-hand" data-lk-act="hand"><b>Predict by hand</b>' + I.chev + '</button></div><div id="lkMore"></div><div id="lkMatch"><div id="lkBest" class="lk-c lk-best" hidden></div><div id="lkWait">' + skeleton() + "</div></div>";
    head.after(pg); more();
    var tb = doc.createElement("nav"); tb.id = "lkTabs"; tb.setAttribute("aria-label", "Pages"); tb.setAttribute("data-v4-skip", ""); tb.innerHTML = TABS.map(function (t) { return '<button type="button" data-lk-tab="' + t[0] + '"' + (t[0] === "home" ? ' class="on"' : "") + "><i>" + I[t[0]] + "</i>" + t[1] + "</button>"; }).join(""); doc.body.appendChild(tb);
    var sh = doc.createElement("div"); sh.id = "lkSheet"; sh.setAttribute("data-v4-skip", ""); sh.innerHTML = '<div role="dialog" aria-label="My engines"><b>My engines</b>' + balls("big") + "</div>"; doc.body.appendChild(sh);
    var gb = doc.createElement("div"); gb.id = "lkGo"; gb.setAttribute("data-v4-skip", ""); doc.body.appendChild(gb);
    $("lkFind").addEventListener("input", function () { H.find = this.value; H.shown = 30; home(); }); keys();
  }
  function ready() {
    paint(); keys(); parlay(); root.setTimeout(parlay, 1500);
    var eye = function (el, opt, f) { if (el && root.MutationObserver) new MutationObserver(f).observe(el, opt); }, cls = { attributes: true, attributeFilter: ["class"] }, soon = null, later = function (f) { return function () { if (f.q) return; f.q = true; (root.requestAnimationFrame || root.setTimeout)(function () { f.q = false; f(); }); }; };
    ["trackerModal", "apModal", "rvOverlay"].forEach(function (id) { eye($(id), cls, later(tabs)); }); eye($("trackerHeadTitle"), { childList: true, characterData: true, subtree: true }, later(tabs));
    var body = $("trackedPicksBody"); if (body) { eye(body, { childList: true }, later(function a() { rowsOf(body); })); rowsOf(body); } eye($("trackerSummary"), { childList: true, characterData: true, subtree: true }, later(counts)); counts();
    eye($("results"), { childList: true, subtree: true }, later(best)); best(); eye($("apDayBtn"), { childList: true, characterData: true, subtree: true }, later(days)); eye(doc.body, { childList: true }, later(keys)); eye($("apBody"), { childList: true, subtree: true }, slips); slips(); eye($("rvBody"), { childList: true }, results); results();
    /* the picture of the match page never jumps to the middle of the table */
    var res = $("results"), wrap = doc.querySelector("body>.table-wrap"), jump = Element.prototype.scrollIntoView; [res, wrap].forEach(function (x) { if (x) x.scrollIntoView = function (o) { if (html.getAttribute("data-lk") !== "match") jump.call(x, o); }; });
    if (wrap && !$("lkNums")) wrap.insertAdjacentHTML("afterend", '<div id="lkNums"><button type="button" class="lk-c lk-list" data-lk-act="nums"><span class="lk-li"><span><b>Numbers of both teams</b><small>Form, meetings, missing players, market lines</small></span><em>' + I.chev + "</em></span></button></div>");
    ["#apHead", ".tracker-head", "#rvOverlay .rv-head"].forEach(function (q) { var h = doc.querySelector(q); if (h && !h.querySelector(".lk-fresh")) h.insertAdjacentHTML("beforeend", '<button type="button" class="lk-hb lk-fresh" data-lk-act="refresh" aria-label="Refresh to the newest version">' + I.refresh + "</button>"); });
    root.setTimeout(layReady, 15000); root.addEventListener("pageshow", function () { var g = $("lkGo"); if (g) g.classList.remove("on"); });
    var tick = function () { home(); }; [300, 1200, 2500, 4500, 7000, 9500].forEach(function (ms) { root.setTimeout(tick, ms); }); root.setInterval(function () { if (html.getAttribute("data-lk") === "home" && !open("trackerModal") && !open("apModal") && !open("rvOverlay")) tick(); }, 30000);
    doc.addEventListener("visibilitychange", function () { if (!doc.hidden) root.setTimeout(tick, 400); }); doc.addEventListener("engine-mode", function () { root.setTimeout(tick, 500); }); tabs();
  }
  root.Look = { paint: paint, go: go, view: view, home: home, setDark: setDark, isDark: isDark, addressOf: addressOf, all: ALL, me: ME, sheet: sheet, now: now, openRest: openRest };
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", ready); else ready();
})(typeof window !== "undefined" ? window : globalThis);
/* === LOOK END === */
