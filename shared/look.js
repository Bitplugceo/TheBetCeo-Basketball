/* === LOOK BEGIN === */
/* the same text in all six engines: shared/look.js */
/* Design (owner's orders of 29 and 30 Dec 2026): one frame for the six engines. Five tabs at the bottom, one header, Results as cards, a More page, a dark look by a switch, big keys for the PIN,
   and the ball in the header that opens the other sports. Home, Tracked Picks and Auto Parlay are the engine's own pages.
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
        if (!j || !j.ok || !j.token) return 0; var left = Number(j.exp) - Date.now(); put(unlockOf(e), JSON.stringify({ token: String(j.token), exp: left > 6e4 && left < 4326e4 ? Number(j.exp) : Date.now() + 432e5 })); return 1;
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
  mark(); html.classList.add("lk"); if (root.navigator.standalone === true) html.classList.add("lk-app"); html.setAttribute("data-lk", "home");

  var S = function (d, w) { return '<svg viewBox="0 0 24 24" width="' + (w || 23) + '" height="' + (w || 23) + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"; };
  var I = { home: S('<path d="M4 11.2 12 4l8 7.2V20h-5.4v-5.2H9.4V20H4z"/>'), parlay: S('<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4.2"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>'), picks: S('<path d="M8.5 6H20M8.5 12H20M8.5 18H20"/><path d="m3.4 6 .9.9L6 5.2M3.4 12l.9.9L6 11.2M3.4 18l.9.9L6 17.2"/>'),
    results: S('<path d="M7.5 4h9v5a4.500 4.500 0 0 1-9 0zM7.500 5.500H4.200c0 3 1.300 4.700 3.600 5M16.500 5.500h3.300c0 3-1.300 4.700-3.600 5M12 13.600V17M8.500 20h7M9.800 20c0-1.800.8-3 2.200-3s2.200 1.200 2.200 3"/>'), more: S('<circle cx="5" cy="12" r="1.300" fill="currentColor"/><circle cx="12" cy="12" r="1.300" fill="currentColor"/><circle cx="19" cy="12" r="1.300" fill="currentColor"/>'),
    chev: S('<path d="m9 5 7 7-7 7"/>', 16), down: S('<path d="m5 9 7 7 7-7"/>', 16), refresh: S('<path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.600 4v4h-4"/>', 21), lock: S('<rect x="5" y="10.500" width="14" height="9.500" rx="2.500"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>'),
        moon: S('<path d="M19.500 14.200A8 8 0 0 1 9.800 4.500a8 8 0 1 0 9.700 9.700z"/>'), save: S('<path d="M12 4v10.500M7.800 10.800 12 15l4.200-4.200M5 19.500h14"/>'), chart: S('<path d="M5 20V11M12 20V4M19 20v-6"/>'), brain: S('<path d="M12 5.500a3 3 0 0 0-5.700 1A3.200 3.200 0 0 0 4.600 12a3.300 3.300 0 0 0 2 5.300A3 3 0 0 0 12 18.500zM12 5.500a3 3 0 0 1 5.700 1A3.200 3.200 0 0 1 19.400 12a3.300 3.300 0 0 1-2 5.300A3 3 0 0 1 12 18.500z"/>'), bell: S('<path d="M6.500 16.500V11a5.500 5.500 0 0 1 11 0v5.500l1.500 1.500H5zM10 20.500h4"/>') };
  var TABS = [["home", "Home"], ["parlay", "Parlay"], ["picks", "Picks"], ["results", "Results"], ["more", "More"]];
  /* the flags of the countries that the leagues are named after */
  var FLAGS = {}; "Argentina AR,Australia AU,Austria AT,Belarus BY,Belgium BE,Bolivia BO,Bosnia and Herzegovina BA,Brazil BR,Bulgaria BG,Canada CA,Chile CL,China CN,Chinese Taipei TW,Colombia CO,Croatia HR,Cyprus CY,Czechia CZ,Czech Republic CZ,Denmark DK,Dominican Republic DO,Egypt EG,Estonia EE,Finland FI,France FR,Georgia GE,Germany DE,Greece GR,Hungary HU,Iceland IS,India IN,Indonesia ID,Iran IR,Ireland IE,Israel IL,Italy IT,Japan JP,Kazakhstan KZ,Kosovo XK,Latvia LV,Lebanon LB,Lithuania LT,Luxembourg LU,Mexico MX,Montenegro ME,Netherlands NL,New Zealand NZ,North Macedonia MK,Norway NO,Panama PA,Paraguay PY,Peru PE,Philippines PH,Poland PL,Portugal PT,Puerto Rico PR,Qatar QA,Republic of Korea KR,Romania RO,Russia RU,Saudi Arabia SA,Serbia RS,Singapore SG,Slovakia SK,Slovenia SI,South Africa ZA,South Korea KR,Spain ES,Sweden SE,Switzerland CH,Thailand TH,Tunisia TN,Turkiye TR,Turkey TR,Ukraine UA,United Kingdom GB,Uruguay UY,USA US,Venezuela VE,Vietnam VN"
    .split(",").forEach(function (x) { var i = x.lastIndexOf(" "); FLAGS[x.slice(0, i).toLowerCase()] = x.slice(i + 1); }); /* England, Scotland and Wales have no letters of their own */
  function flag(label) {
    var c = String(label || "").split(/\s[-–]\s|,/)[0].trim().toLowerCase(), k = FLAGS[c]; if (k) return String.fromCodePoint(127397 + k.charCodeAt(0), 127397 + k.charCodeAt(1)) + " ";
    return c === "england" ? "🏴󠁧󠁢󠁥󠁮󠁧󠁿 " : c === "scotland" ? "🏴󠁧󠁢󠁳󠁣󠁴󠁿 " : c === "wales" ? "🏴󠁧󠁢󠁷󠁬󠁳󠁿 " : /^(international|europe|world|champions|asia|africa|america)/.test(c) ? "🌍 " : "";
  }

  /* a league's name is remembered: until the list of leagues is there (or when it does not load) the engine only knows its number */
  var LG = null, NOLG = "League name not loaded yet"; function kept() { if (!LG) try { LG = JSON.parse(root.localStorage.getItem("LOOK_LEAGUES")) || {}; } catch (_e) { LG = {}; } return LG; }
  function told(label) { var k = String(label || "").trim().toLowerCase().replace(/ /g, "_"); if (!/^[a-z]+_\d{2,}$/.test(k)) return label; var n = kept()[k]; return typeof n === "string" ? n : NOLG; }
  function named(all) {
    if (!all) return all; var m = kept(), more1 = false; all.forEach(function (g) { var k = String(g.league || "").toLowerCase(), l = String(g.leagueLabel || k); if (!/^[a-z]+_\d{2,}$/.test(k)) return; g.leagueLabel = told(l); if (g.leagueLabel === l && m[k] !== l) { m[k] = l; more1 = true; } });
    if (more1) try { root.localStorage.setItem("LOOK_LEAGUES", JSON.stringify(m)); } catch (_e) { /* a full phone: the name is asked again next time */ } return all;
  }
  /* the engine's own list says which name belongs to which league */
  function learnNames() { try { if (root.ResultsView) named(root.ResultsView._build(new Date().setHours(0, 0, 0, 0))); } catch (_e) { /* no list yet: the page says that the name is not loaded */ } }

  /* ---- 6. the More page ---- */
  function row(act, icon, a, b, right) { return '<button type="button" class="lk-li" data-lk-act="' + act + '"><span class="lk-ic">' + I[icon] + "</span><span>" + a + "<small>" + b + "</small></span>" + (right || '<em>' + I.chev + "</em>") + "</button>"; }
  function balls(cls) { return '<div class="lk-six ' + cls + '">' + ALL.map(function (e) { return '<button type="button" data-lk-engine="' + e[0] + '"' + (e[0] === ME[0] ? ' class="on" aria-current="page"' : "") + ' aria-label="' + e[3] + '"><i>' + e[2] + "</i>" + e[4] + "</button>"; }).join("") + "</div>"; }
  function more() {
    var m = $("lkMore"); if (!m) return;
    m.innerHTML = '<div class="lk-c"><div class="lk-lea" style="margin-bottom:11px">MY ENGINES</div>' + balls("") + '</div><div class="lk-c lk-list">' + row("report", "chart", "Engine report", "Wins and losses by league, market and grade") + row("learn", "brain", "Learning page", "What the engine learned") + row("backup", "save", "Backup", "Save or restore everything") + row("bell", "bell", "Notifications", "When a pick is settled or a slip is ready") +
      '</div><div class="lk-c lk-list">' + row("dark", "moon", "Dark look", "Easy on the eyes at night", '<i class="lk-sw' + (isDark() ? " on" : "") + '" role="switch" aria-checked="' + isDark() + '"></i>') + row("lock", "lock", "Lock now", "Two quick taps on the refresh button do the same") + "</div>";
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
  function view(v) { html.setAttribute("data-lk", v); if (v === "more") more(); tabs(); edge(); }
  function picksView() { var t = $("trackerHeadTitle"); return !t || /^Tracked Picks/i.test(t.textContent.trim()); }
  function go(tab) {
    sheet(false); if (busyGo) return; busyGo = true; root.setTimeout(function () { busyGo = false; }, 250);
    if (tab === "home" || tab === "more") { var was = html.getAttribute("data-lk"), under = open("rvOverlay") || open("apModal") || open("trackerModal"); fold(""); view(tab); if (!under || was !== tab) top(); else if (under) root.setTimeout(top, 60); return; }
    if (tab === "picks") { if (open("trackerModal") && picksView()) { fold("picks"); return top(); } if (open("trackerModal")) click("trackerCloseBtn"); fold("picks"); click("trackerToggleBtn"); }
    if (tab === "parlay") { if (open("apModal")) return top(); fold("parlay"); click("trackerAutoParlayBtn"); }
    if (tab === "results") { if (open("rvOverlay")) return top(); fold("results"); if (root.ResultsView) root.ResultsView.open(); }
    tabs();
  }
  var busyGo = false; function top() { try { root.scrollTo({ top: 0, behavior: "smooth" }); } catch (_e) {} }
  function now() { return open("rvOverlay") ? "results" : open("apModal") ? "parlay" : open("trackerModal") ? (picksView() ? "picks" : "more") : html.getAttribute("data-lk") === "more" ? "more" : "home"; }
  function tabs() {
    var on = now(), b = $("lkTabs"); if (!b) return; Array.prototype.forEach.call(b.children, function (x) { var y = x.getAttribute("data-lk-tab") === on; if (x.classList.contains("on") !== y) x.classList.toggle("on", y); if (y) x.setAttribute("aria-current", "page"); else x.removeAttribute("aria-current"); });
    var t = $("trackerModal"); if (t) t.classList.toggle("lk-sub", !picksView()); if (fitted !== root.innerWidth) fit();
  }
  var ACT = {
    bell: function () { if (root.appNotifyPanel) root.appNotifyPanel(); },
    lock: function () { if (shared) ALL.forEach(function (e) { if (e[0] !== ME[0]) put(unlockOf(e), null); }); click("engineRelockBtn"); }, dark: function () { setDark(!isDark()); },
    report: function () { go("picks"); root.setTimeout(function () { click("trackerHeadTitle"); }, 400); },
    learn: function () { go("picks"); root.setTimeout(function () { click("trackerHeadTitle"); root.setTimeout(function () { click("trackerConfigBtn"); }, 150); }, 400); },
    backup: function () { ACT.learn(); var n = 0, t = root.setInterval(function () { var d = Array.prototype.filter.call(doc.querySelectorAll("#trackerModal details, #view details"), function (x) { var s = x.querySelector("summary"); return s && /data safety|backup/i.test(s.textContent); })[0]; if (d) { d.open = true; d.scrollIntoView({ block: "center" }); } if (d || ++n > 25) root.clearInterval(t); }, 200); },
    sport: function () { sheet(!$("lkSheet").classList.contains("on")); },
    /* Owner's order (30 Dec 2026): one tap refreshes, two quick taps lock all at once. So the refresh waits a third of a second for the second tap. */
    refresh: function (b) {
      if (tapped) { root.clearTimeout(tapped); tapped = 0; b.classList.remove("spin"); return ACT.lock(); } if (b.classList.contains("spin")) return; b.classList.add("spin");
      tapped = root.setTimeout(function () { tapped = 0; fresh(); var f = doc.querySelector('button[id$="RefreshFab"]'), t = root.setInterval(function () { if (f && f.disabled) return; root.clearInterval(t); b.classList.remove("spin"); }, 250); }, 350);
    }
  };
  var tapped = 0; function fresh() { var f = doc.querySelector('button[id$="RefreshFab"]'); if (f) { f.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" })); } else root.location.reload(); }
  function sheet(on) { var s = $("lkSheet"); if (!s) return; s.classList.toggle("on", !!on); var b = $("lkSport"); if (b) b.setAttribute("aria-expanded", on ? "true" : "false"); }

  /* ---- 4. Results: the flag, the match without its number, and how much of the settled ones came in ---- */
  var learnt = 0; function results() {
    var b = $("rvBody"); if (!b) return; if (Date.now() - learnt > 6e4) { learnt = Date.now(); learnNames(); } var cards = b.querySelector(".rv-cards"), sub = b.querySelector(".rv-sub"), m = sub && /(\d+)% won/.exec(sub.textContent);
    if (cards && !cards.querySelector(".lk-pct")) cards.insertAdjacentHTML("beforeend", '<div class="rv-card lk-pct"><span>Won today</span><strong>' + (m ? m[1] + "%" : "NaN") + "</strong></div>");
    Array.prototype.forEach.call(b.querySelectorAll("tbody tr"), function (r) { if (r.hasAttribute("data-lk-in")) return; r.setAttribute("data-lk-in", "1"); var n = r.cells[0] && r.cells[0].firstChild, l = r.querySelector(".rv-lg"); if (n && n.nodeType === 3) n.nodeValue = n.nodeValue.replace(/^#\d+ /, ""); if (l) { l.setAttribute("title", l.textContent); var lt = told(l.textContent); l.textContent = (flag(lt) + lt).replace(/\s[-–]\s/, " · "); } });
  }

  /* An iPhone can give an app from the home screen a page that is as much too short as its status bar is high. What is fixed to the bottom then ends above the edge, with a strip under it.
     The piece that is missing is measured, and the tabs and the PIN screen reach over it. */
  function edge() {
    var n = root.navigator, s = root.screen, g = 0, m = $("lkTall"); if (!m || n.standalone !== true || !s) return;
    /* the phone counts its screen in its own points, the page in points that are bigger or smaller when the letters of Safari are set to another size */
    var tall = root.innerHeight > root.innerWidth, one = root.innerWidth / (tall ? Math.min(s.width, s.height) : Math.max(s.width, s.height));
    if (tall && one > 0) g = Math.max(s.width, s.height) * one - m.getBoundingClientRect().height; g = g > 1 && g <= 70 * one ? Math.ceil(g) + "px" : "0px"; if (html.style.getPropertyValue("--lk-gap") !== g) html.style.setProperty("--lk-gap", g);
  }

  /* the warning sign stands exactly in the middle of the header. A phone that shows the name in a wider font would push the ball under it: then the name gets a little smaller */
  var fitted = 0; function fit() {
    var n = doc.querySelector(".app-header .brand-name"), b = $("lkSport"); if (!n || !b || !b.getBoundingClientRect().width) return; fitted = root.innerWidth; n.style.removeProperty("font-size");
    for (var z = parseFloat(root.getComputedStyle(n).fontSize); z > 10 && b.getBoundingClientRect().right > root.innerWidth / 2 - 14; ) { z -= 0.5; n.style.setProperty("font-size", z + "px", "important"); }
  }

  /* ---- 8. the PIN: big keys that type into the engine's own box ---- */
  function keys() {
    var box = doc.querySelector("#engineLockInput, .engine-lock-input"); if (!box || box.__lk) return; var c = box.closest(".engine-lock-card") || box.parentNode; box.__lk = true; box.setAttribute("inputmode", "none");
    var d = doc.createElement("div"); d.className = "lk-pin"; d.innerHTML = '<div class="lk-ball">' + ME[2] + '</div><div class="lk-logo">TheBetCeo</div><div class="lk-ask">Enter your PIN</div><div class="lk-dots" aria-hidden="true"></div>'; c.insertBefore(d, c.firstChild);
    var k = doc.createElement("div"); k.className = "lk-keys"; k.innerHTML = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "✓"].map(function (x) { return '<button type="button" data-lk-key="' + x + '" aria-label="' + (x === "⌫" ? "Delete" : x === "✓" ? "Unlock" : x) + '"' + (x === "✓" ? ' class="ok"' : x === "⌫" ? ' class="del"' : "") + ">" + x + "</button>"; }).join(""); c.appendChild(k);
    var dots = function () { var n = Math.max(6, box.value.length), h = ""; for (var i = 0; i < n; i++) h += '<i class="' + (i < box.value.length ? "on" : "") + '"></i>'; d.lastChild.innerHTML = h; }; dots(); box.addEventListener("input", dots); var typedPin = "", was = false, first = d.querySelector(".lk-ask"), line = c.querySelector(".engine-lock-sub");
    /* the keys come only when a PIN is really needed: not while the server is asked about an unlock that this phone still holds. After ten seconds they come in any case */
    var since = Date.now(), wait = function () { c.classList.toggle("lk-wait", !!line && /^checking your unlock/i.test(line.textContent.trim()) && Date.now() - since < 1e4); if (line && c.classList.contains("lk-wait")) first.textContent = line.textContent.trim(); };
    wait(); if (line && root.MutationObserver) new MutationObserver(wait).observe(line, { childList: true, characterData: true, subtree: true }); root.setTimeout(wait, 10050);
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
    if (t.id === "lkSheet") return sheet(false);
    /* a match that is tapped anywhere is opened by the engine itself, on Home */
    if (html.getAttribute("data-lk") === "more" && t.closest("[data-match-open],[data-open]")) view("home");
  }, true);
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape") sheet(false); }, true);

  /* ---- the pieces on the page: as soon as the header stands, so that nothing jumps ---- */
  var freshBtn = '<button type="button" class="lk-hb lk-fresh" data-lk-act="refresh" aria-label="Refresh to the newest version. Two quick taps lock the app">' + I.refresh + "</button>";
  function paint() {
    if ($("lkTabs") || !doc.body) return; var head = doc.querySelector(".app-header"); if (!head) return;
    if (html.classList.contains("lk-dark") !== isDark()) tell(); /* on a full phone the choice comes from the large storage, a moment after the first line */
    var brand = head.querySelector(".brand-name"); if (brand) brand.textContent = "TheBetCeo";
    var sp = doc.createElement("button"); sp.type = "button"; sp.id = "lkSport"; sp.setAttribute("data-lk-act", "sport"); sp.setAttribute("aria-haspopup", "true"); sp.setAttribute("aria-expanded", "false"); sp.setAttribute("aria-label", ME[3] + ". Tap for the other sports"); sp.innerHTML = "<i>" + ME[2] + "</i>" + I.down; if (brand) brand.after(sp); else head.prepend(sp);
    head.insertAdjacentHTML("afterbegin", '<span class="lk-ti"></span>'); head.insertAdjacentHTML("beforeend", freshBtn);
    var pg = doc.createElement("main"); pg.id = "lkPages"; pg.innerHTML = '<div id="lkMore"></div>'; head.after(pg); more();
    var tb = doc.createElement("nav"); tb.id = "lkTabs"; tb.setAttribute("aria-label", "Pages"); tb.setAttribute("data-v4-skip", ""); tb.innerHTML = TABS.map(function (t) { return '<button type="button" data-lk-tab="' + t[0] + '"' + (t[0] === "home" ? ' class="on"' : "") + "><i>" + I[t[0]] + "</i>" + t[1] + "</button>"; }).join(""); doc.body.appendChild(tb);
    var sh = doc.createElement("div"); sh.id = "lkSheet"; sh.setAttribute("data-v4-skip", ""); sh.innerHTML = '<div role="dialog" aria-label="My engines"><b>My engines</b>' + balls("big") + "</div>"; doc.body.appendChild(sh);
    var gb = doc.createElement("div"); gb.id = "lkGo"; gb.setAttribute("data-v4-skip", ""); doc.body.appendChild(gb);
    var tl = doc.createElement("div"); tl.id = "lkTall"; tl.setAttribute("data-v4-skip", ""); tl.style.cssText = "position:fixed;top:0;left:0;width:0;height:100%;visibility:hidden;pointer-events:none"; doc.body.appendChild(tl); edge(); keys();
  }
  function ready() {
    paint(); keys();
    var eye = function (el, opt, f) { if (el && root.MutationObserver) new MutationObserver(f).observe(el, opt); }, later = function (f) { return function () { if (f.q) return; f.q = true; (root.requestAnimationFrame || root.setTimeout)(function () { f.q = false; f(); }); }; };
    ["trackerModal", "apModal", "rvOverlay"].forEach(function (id) { eye($(id), { attributes: true, attributeFilter: ["class"] }, later(tabs)); }); eye($("trackerHeadTitle"), { childList: true, characterData: true, subtree: true }, later(tabs));
    eye(doc.body, { childList: true }, later(keys)); eye($("rvBody"), { childList: true }, results); results();
    ["#apHead", ".tracker-head", "#rvOverlay .rv-head"].forEach(function (q) { var h = doc.querySelector(q); if (h && !h.querySelector(".lk-fresh")) h.insertAdjacentHTML("beforeend", freshBtn); });
    var ap = doc.querySelector("#apHead span"); if (ap) ap.textContent = "Auto Parlay";
    root.setTimeout(layReady, 15000); root.addEventListener("pageshow", function () { var g = $("lkGo"); if (g) g.classList.remove("on"); edge(); });
    ["resize", "orientationchange", "focus"].forEach(function (n) { root.addEventListener(n, function () { edge(); fit(); root.setTimeout(edge, 400); }); }); if (root.navigator.standalone === true) root.setInterval(function () { if (!doc.hidden) edge(); }, 1000); tabs(); edge(); fit();
  }
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(fit, fit);
  root.Look = { paint: paint, go: go, view: view, setDark: setDark, isDark: isDark, addressOf: addressOf, all: ALL, me: ME, sheet: sheet, now: now, openRest: openRest, edge: edge };
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", ready); else ready();
})(typeof window !== "undefined" ? window : globalThis);
/* === LOOK END === */
