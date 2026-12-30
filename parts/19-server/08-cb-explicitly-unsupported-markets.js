/* PART of new-worker.js. */
var CB_EXPLICITLY_UNSUPPORTED_MARKETS = new Set([
  "basketball.1st_half_1x2",
  "basketball.1st_half_draw_no_bet",
  "basketball.1st_half_winning_margin",
  "basketball.1x2",
  "basketball.2nd_half_1x2",
  "basketball.2nd_half_1x2_incl_ot",
  "basketball.2nd_half_handicap",
  "basketball.any_team_to_lead_by_points",
  "basketball.any_team_total_maximum_consecutive_points",
  "basketball.anytime_exact_score",
  "basketball.assists_team_total_in_1h",
  "basketball.assists_team_total_in_quarter",
  "basketball.assists_team_total_incl_ot",
  "basketball.assists_total_in_1h",
  "basketball.assists_total_in_quarter",
  "basketball.assists_total_incl_ot",
  "basketball.blocks_team_total_in_1h",
  "basketball.blocks_team_total_in_quarter",
  "basketball.blocks_team_total_incl_ot",
  "basketball.blocks_total_in_1h",
  "basketball.blocks_total_in_quarter",
  "basketball.blocks_total_incl_ot",
  "basketball.defensive_rebounds_team_total_in_1h",
  "basketball.defensive_rebounds_team_total_in_quarter",
  "basketball.defensive_rebounds_team_total_incl_ot",
  "basketball.defensive_rebounds_total_in_1h",
  "basketball.defensive_rebounds_total_in_quarter",
  "basketball.defensive_rebounds_total_incl_ot",
  "basketball.freetext",
  "basketball.halftime_fulltime",
  "basketball.handicap_period_2h_incl_ot",
  "basketball.handicap_period_first_half",
  "basketball.handicap_period_second_half",
  "basketball.highest_scoring_quarter",
  "basketball.odd_even",
  "basketball.odd_even_period_first_half",
  "basketball.offensive_rebounds_team_total_in_1h",
  "basketball.offensive_rebounds_team_total_in_quarter",
  "basketball.offensive_rebounds_team_total_incl_ot",
  "basketball.offensive_rebounds_total_in_1h",
  "basketball.offensive_rebounds_total_in_quarter",
  "basketball.offensive_rebounds_total_incl_ot",
  "basketball.outright",
  "basketball.player_assists",
  "basketball.player_blocks",
  "basketball.player_double_double",
  "basketball.player_points",
  "basketball.player_points_rebounds_assists",
  "basketball.player_props_assists_and_rebounds_player_ou_in_1h",
  "basketball.player_props_assists_and_rebounds_player_ou_in_quarter",
  "basketball.player_props_assists_and_rebounds_player_ou_incl_ot",
  "basketball.player_props_assists_player_ou_in_1h",
  "basketball.player_props_assists_player_ou_in_quarter",
  "basketball.player_props_assists_player_ou_incl_ot",
  "basketball.player_props_blocks_player_ou_in_1h",
  "basketball.player_props_blocks_player_ou_in_quarter",
  "basketball.player_props_blocks_player_ou_incl_ot",
  "basketball.player_props_blocks_player_over_eq_incl_ot",
  "basketball.player_props_defensive_rebounds_player_ou_in_1h",
  "basketball.player_props_defensive_rebounds_player_ou_in_quarter",
  "basketball.player_props_defensive_rebounds_player_ou_incl_ot",
  "basketball.player_props_doubles_player_double_double_or_triple_double_incl_ot",
  "basketball.player_props_field_goals_player_ou_in_1h",
  "basketball.player_props_field_goals_player_ou_in_quarter",
  "basketball.player_props_field_goals_player_ou_incl_ot",
  "basketball.player_props_fouls_player_ou_in_1h",
  "basketball.player_props_fouls_player_ou_in_quarter",
  "basketball.player_props_fouls_player_ou_incl_ot",
  "basketball.player_props_free_throws_player_ou_in_1h",
  "basketball.player_props_free_throws_player_ou_in_quarter",
  "basketball.player_props_free_throws_player_ou_incl_ot",
  "basketball.player_props_free_throws_player_over_eq_incl_ot",
  "basketball.player_props_offensive_rebounds_player_ou_in_1h",
  "basketball.player_props_offensive_rebounds_player_ou_in_quarter",
  "basketball.player_props_offensive_rebounds_player_ou_incl_ot",
  "basketball.player_props_player_ou_blocks_incl_ot",
  "basketball.player_props_points_and_assists_and_rebounds_player_ou_in_quarter",
  "basketball.player_props_points_and_assists_and_rebounds_player_ou_incl_ot",
  "basketball.player_props_points_and_assists_and_rebounds_player_over_eq_incl_ot",
  "basketball.player_props_points_and_assists_player_ou_in_1h",
  "basketball.player_props_points_and_assists_player_ou_in_quarter",
  "basketball.player_props_points_and_assists_player_ou_incl_ot",
  "basketball.player_props_points_and_assists_player_over_eq_incl_ot",
  "basketball.player_props_points_and_rebounds_player_ou_in_1h",
  "basketball.player_props_points_and_rebounds_player_ou_in_quarter",
  "basketball.player_props_points_and_rebounds_player_ou_incl_ot",
  "basketball.player_props_points_and_rebounds_player_over_eq_incl_ot",
  "basketball.player_props_points_player_ou_in_1h",
  "basketball.player_props_points_player_ou_in_quarter",
  "basketball.player_props_points_player_ou_incl_ot",
  "basketball.player_props_points_player_over_eq_incl_ot",
  "basketball.player_props_rebounds_player_ou_in_1h",
  "basketball.player_props_rebounds_player_ou_in_quarter",
  "basketball.player_props_rebounds_player_ou_incl_ot",
  "basketball.player_props_rebounds_player_over_eq_incl_ot",
  "basketball.player_props_steals_and_blocks_player_ou_in_1h",
  "basketball.player_props_steals_and_blocks_player_ou_in_quarter",
  "basketball.player_props_steals_and_blocks_player_ou_incl_ot",
  "basketball.player_props_steals_and_blocks_player_over_eq_incl_ot",
  "basketball.player_props_steals_player_ou_in_1h",
  "basketball.player_props_steals_player_ou_in_quarter",
  "basketball.player_props_steals_player_ou_incl_ot",
  "basketball.player_props_steals_player_over_eq_incl_ot",
  "basketball.player_props_three_p",
  "basketball.player_props_three_pointers_player_ou_in_1h",
  "basketball.player_props_three_pointers_player_ou_in_quarter",
  "basketball.player_props_three_pointers_player_over_eq_incl_ot",
  "basketball.player_props_turnovers_player_ou_in_1h",
  "basketball.player_props_turnovers_player_ou_in_quarter",
  "basketball.player_props_turnovers_player_ou_incl_ot",
  "basketball.player_props_two_pointers_attempts_player_ou_in_1h",
  "basketball.player_props_two_pointers_attempts_player_ou_in_quarter",
  "basketball.player_props_two_pointers_attempts_player_ou_incl_ot",
  "basketball.player_props_two_pointers_player_ou_in_1h",
  "basketball.player_props_two_pointers_player_ou_in_quarter",
  "basketball.player_props_two_pointers_player_ou_incl_ot",
  "basketball.player_rebounds",
  "basketball.player_steals_blocks",
  "basketball.player_three_point_field_goals",
  "basketball.player_turnovers",
  "basketball.point_range",
  "basketball.points_draw_no_bet_in_quarter",
  "basketball.points_odd_even_in_quarter",
  "basketball.points_team_total_in_quarter",
  "basketball.quarter_1x2",
  "basketball.quarter_handicap",
  "basketball.team_to_lead_by_points",
  "basketball.team_total_maximum_consecutive_points",
  "basketball.winning_margin"
]);
/* LOCKED INPUT cbClassifyMarketKeys: owner order, do not change. */
function cbClassifyMarketKeys(ev) {
  const res = { supported: [], explicitlyUnsupported: [], unknown: [] };
  const markets = ev && ev.markets && typeof ev.markets === "object" ? ev.markets : {};
  Object.keys(markets).sort().forEach(function (mk) {
    if (Object.prototype.hasOwnProperty.call(CB_MARKET_MAP, mk)) res.supported.push(mk);
    else if (CB_EXPLICITLY_UNSUPPORTED_MARKETS.has(mk)) res.explicitlyUnsupported.push(mk);
    else res.unknown.push(mk);
  });
  return res;
}
/* END LOCKED INPUT */
__name(cbClassifyMarketKeys, "cbClassifyMarketKeys");
var CB_COMPETITION_ALIASES = {
  "international-euroleague": "basketball-international-euroleague"
};
/* LOCKED INPUT cbCanonicalComps: owner order, do not change. */
function cbCanonicalComps(comps) {
  const seen = Object.create(null);
  const out = [];
  (comps || []).forEach(function (c) {
    const raw = String(c || "").trim();
    if (!raw) return;
    const lower = raw.toLowerCase();
    const canon = Object.prototype.hasOwnProperty.call(CB_COMPETITION_ALIASES, lower) ? CB_COMPETITION_ALIASES[lower] : raw;
    const k = canon.toLowerCase();
    if (seen[k]) return;
    seen[k] = 1;
    out.push(canon);
  });
  return out;
}
/* END LOCKED INPUT */
__name(cbCanonicalComps, "cbCanonicalComps");
/* LOCKED INPUT cbLineNum: owner order, do not change. */
function cbLineNum(v) {
  if (v == null) return null;
  if (typeof v === "string" && v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
/* END LOCKED INPUT */
__name(cbLineNum, "cbLineNum");
/* LOCKED INPUT cbResolveTeamSide: owner order, do not change. */
function cbResolveTeamSide(team, homeKey, awayKey, homeNameKey, awayNameKey) {
  const t = String(team == null ? "" : team).trim().toLowerCase();
  if (!t) return null;
  if (t === "home") return true;
  if (t === "away") return false;
  const hk = String(homeKey || "").trim().toLowerCase();
  const ak = String(awayKey || "").trim().toLowerCase();
  const isH = (!!hk && t === hk) || (!!homeNameKey && t === homeNameKey);
  const isA = (!!ak && t === ak) || (!!awayNameKey && t === awayNameKey);
  if (isH && !isA) return true;
  if (isA && !isH) return false;
  return null;
}
/* END LOCKED INPUT */
__name(cbResolveTeamSide, "cbResolveTeamSide");
/* LOCKED INPUT cbOutcome: owner order, do not change. */
function cbOutcome(outcomeKey, group, homeName, awayName) {
  const k = String(outcomeKey == null ? "" : outcomeKey).trim().toLowerCase();
  if (group === "ml" || group === "hcp") {
    if (k === "home") return { id: "1", desc: homeName, side: "home" };
    if (k === "away") return { id: "2", desc: awayName, side: "away" };
    return null;
  }
  if (k === "over") return { id: "12", desc: "Over", side: "over" };
  if (k === "under") return { id: "13", desc: "Under", side: "under" };
  return null;
}
/* END LOCKED INPUT */
__name(cbOutcome, "cbOutcome");
/* LOCKED INPUT cbMapMarkets: owner order, do not change. */
function cbMapMarkets(ev) {
  const out = [];
  if (!ev || typeof ev !== "object") return out;
  const homeName = ev.home && ev.home.name || "Home";
  const awayName = ev.away && ev.away.name || "Away";
  const homeKey = ev.home && ev.home.key || "";
  const awayKey = ev.away && ev.away.key || "";
  const homeNameKey = String(homeName).toLowerCase();
  const awayNameKey = String(awayName).toLowerCase();
  const markets = ev.markets && typeof ev.markets === "object" ? ev.markets : {};
  Object.keys(markets).sort().forEach(function (mk) {
    const cfg = CB_MARKET_MAP[mk];
    if (!cfg) return;
    const submarkets = markets[mk] && markets[mk].submarkets || {};
    Object.keys(submarkets).forEach(function (sub) {
      const subParams = cbParseKv(sub);
      const period = subParams.period || "ft";
      if (cfg.group === "team_total") {
        const periods = String(sub || "").split("&").filter(function (x) { return x.indexOf("period=") === 0; }).map(function (x) { return x.slice(7); });
        const half = mk === "basketball.1st_half_team_total";
        /* the whole game says "ft"; a half or a quarter alone is no line of the whole game */
        if (periods.some(function (p) { return /^(?:q\d|1h|2h)$/i.test(p); }) && !periods.some(function (p) { return p === "ft" || half && p === "1h"; })) return;
      }
      let quarterNr = null;
      if (cfg.group === "quarter_total") {
        const qm = /^q([1-4])$/.exec(period);
        if (!qm) return;
        quarterNr = Number(qm[1]);
      }
      const subData = submarkets[sub] || {};
      const selections = Array.isArray(subData.selections) ? subData.selections : [];
      const anyEnabled = selections.some(function (s) { return s && (!s.status || s.status === "SELECTION_ENABLED"); });
/* LOCKED NOTE #42: chosen by the owner, see LOCKED-NOTES.md. */
      const useSuspended = !anyEnabled && selections.some(function (s) { return s && s.status === "SELECTION_DISABLED"; });
      const lines = {};
      selections.forEach(function (s) {
        if (!s) return;
        if (useSuspended ? s.status !== "SELECTION_DISABLED" : (s.status && s.status !== "SELECTION_ENABLED")) return;
        const price = cbNum(s.price);
        if (!useSuspended && !(price > 1)) return;
        const p = cbParseKv(s.params);
        let isHome = null;
        if (cfg.group === "team_total") {
          isHome = cbResolveTeamSide(p.team || subParams.team || "", homeKey, awayKey, homeNameKey, awayNameKey);
          if (isHome === null) return;
        }
        let lineKey;
        if (cfg.group === "ml") {
          lineKey = "ml";
        } else if (cfg.group === "hcp") {
          const h = cbLineNum(p.handicap);
          if (!Number.isFinite(h)) return;
          /* LOCKED NOTE #26: chosen by the owner, see LOCKED-NOTES.md. */
          lineKey = "hcp=" + h; /* 5.5 and 5.50 are one line */
        } else {
          const t = cbLineNum(p.total);
          if (!Number.isFinite(t)) return;
          lineKey = "total=" + t;
        }
        const key = (cfg.group === "team_total" ? (isHome ? "H|" : "A|") : "") + lineKey;
        const o = cbOutcome(s.outcome, cfg.group, homeName, awayName);
        if (!o) return;
        if (!lines[key]) lines[key] = { params: p, isHome: isHome, outcomes: [] };
        /* a side stands once in a line; when Cloudbet sends it twice, the better price counts */
        const twin = lines[key].outcomes.find(function (oc) { return oc.id === o.id; });
        if (twin) { if (!useSuspended && price > Number(twin.odds)) twin.odds = price; return; }
        lines[key].outcomes.push({ id: o.id, desc: o.desc, odds: useSuspended ? null : price, status: 0, isActive: 1 });
      });
      /* Design: the main line of a market is the pair closest to 50/50 while Cloudbet has it open, otherwise the line it lists first (the same rule in all five engines). */
      const mainOf = {};
      Object.keys(lines).forEach(function (lk) {
        const side = lk.indexOf("|") === 1 ? lk.slice(0, 2) : "";
        const L = lines[lk];
        const ids = {};
        L.outcomes.forEach(function (oc) { ids[oc.id] = oc.odds > 1 ? 1 / oc.odds : null; });
        if (L.outcomes.length < 2 || Object.keys(ids).length < 2) return;
        const q = Object.values(ids), gap = q.length === 2 && q[0] !== null && q[1] !== null ? Math.abs(q[0] - q[1]) : Infinity;
        if (!mainOf[side] || gap < mainOf[side].gap - 1e-9) mainOf[side] = { L: L, gap: gap };
      });
      Object.values(mainOf).forEach(function (x) { x.L.cbMain = true; });
      Object.keys(lines).forEach(function (lk) {
        const L = lines[lk];
        const distinctOutcomeIds = {};
        L.outcomes.forEach(function (oc) { distinctOutcomeIds[oc.id] = 1; });
        if (L.outcomes.length < 2 || Object.keys(distinctOutcomeIds).length < 2) return;
        let sbId = cfg.sbId;
        const specParts = [];
        if (cfg.group === "ml") {
          specParts.push("");
        } else if (cfg.group === "quarter_total") {
          if (!Number.isFinite(cbLineNum(L.params.total))) return;
          specParts.push("quarternr=" + quarterNr);
          specParts.push("total=" + L.params.total);
        } else if (cfg.group === "hcp") {
          if (!Number.isFinite(cbLineNum(L.params.handicap))) return;
          specParts.push("hcp=" + L.params.handicap);
        } else {
          if (!Number.isFinite(cbLineNum(L.params.total))) return;
          specParts.push("total=" + L.params.total);
        }
        if (cfg.group === "team_total") sbId = mk === "basketball.1st_half_team_total" ? (L.isHome ? "69" : "70") : (L.isHome ? "227" : "228");
        out.push({
          id: sbId,
          name: cfg.name,
          desc: cfg.group === "team_total" ? (L.isHome ? homeName : awayName) : cfg.name,
          specifier: specParts.join("&"),
          status: 0,
          group: cfg.group,
          suspended: useSuspended === true,
          cbMain: L.cbMain === true,
          cbKey: mk,
          providerStatus: useSuspended ? "SELECTION_DISABLED" : "SELECTION_ENABLED",
          outcomes: L.outcomes
        });
      });
    });
  });
  return out;
}
/* END LOCKED INPUT */
