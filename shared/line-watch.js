/* === LINE-WATCH BEGIN === */
/* Design: the bookmaker moves its line during the day. A game and market has ONE pick, the one that was published first; it is never rewritten and it is what the record counts.
   This part only says what a new bet should do now: is the pick still good at the line of this hour, up to which line may it be taken, or is it too late. The same text is used
   in all four engines. A handicap line is always the home side's line. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(); else root.LineWatch = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var num = function (v) { return v === null || v === undefined || v === "" || !isFinite(Number(v)) ? null : Number(v); }, EPS = 1e-6;
  /* +1: a higher number is harder for this side (OVER, away side of a handicap); -1: a higher number is easier (UNDER, home side) */
  function hard(side) { side = String(side || "").toLowerCase(); return side === "over" || side === "away" ? 1 : side === "under" || side === "home" ? -1 : 0; }
  /* the last line in steps of a half that is not beyond the limit */
  function half(v, h) { return h > 0 ? Math.floor(v * 2 + EPS) / 2 : Math.ceil(v * 2 - EPS) / 2; }
  /* whole numbers can end level, so the limit is one with a half */
  function noWhole(v, h) { return Math.abs(v - Math.round(v)) < EPS ? v - h * 0.5 : v; }
  /* x = { side, first: line of the pick, now: the bookmaker's line now or null, step: from here a move counts, big: from here a move against us is a warning,
       ref: { line, edge } the newest number of the engine: how far it stands on the side of the pick at that line (negative = other side), need: the edge that is asked for,
       plays: the newest check still plays this side at its own line (true / false / null = not checked) }
     Returns { state, moved, limit, now }: state is
       "same"   nothing worth telling, "ok" the line went our way and may still be taken, "late" it went too far: only the first line, up to the limit,
       "better" it moved against us a little: easier now, "hold" it moved against us a lot: somebody knows something, no new bet, "off" the newest check does not play it any more */
  function judge(x) {
    var h = hard(x && x.side), first = num(x && x.first); if (!h || first === null) return null;
    var now = num(x.now), step = num(x.step) || 0.5, big = num(x.big) || step * 4, ref = x.ref || {}, rl = num(ref.line), re = num(ref.edge), need = num(x.need), limit = null;
    if (rl !== null && re !== null && need !== null && need > 0) limit = noWhole(half(rl + h * (re - need), h), h);
    var moved = now === null ? 0 : h * (now - first), state = "same";
    if (now === null || Math.abs(moved) < EPS) state = x.plays === false ? "off" : "same";
    else if (moved > 0) state = limit !== null && h * (now - limit) <= EPS && x.plays !== false ? (moved + EPS >= step ? "ok" : "same") : moved + EPS >= step ? "late" : "same";
    else state = -moved + EPS >= big ? "hold" : x.plays === false ? "off" : -moved + EPS >= step ? "better" : "same";
    /* the line of the pick itself was good when it was published; the limit is never told as worse than that */
    if (limit !== null && h * (limit - first) < 0) limit = first;
    if (state === "hold" || state === "off") limit = null;
    return { state: state, moved: moved, limit: limit, now: now, first: first, side: String(x.side).toLowerCase() };
  }
  /* may a new bet be made on it? */
  function open(w) { return !w || (w.state !== "hold" && w.state !== "off"); }
  /* the one short line under a pick. say(line) writes a line the way the engine writes it (a handicap with the sign of the picked side) */
  function text(w, say) {
    if (!w) return ""; say = say || String;
    var way = w.side === "over" ? "up to " : "down to ", up = w.limit === null || Math.abs(w.limit - w.first) < EPS ? "" : "take it " + way + say(w.limit), only = "take only " + say(w.first) + (up ? " to " + say(w.limit) : "");
    if (w.state === "hold") return "Line now " + say(w.now) + ": big move against us, no new bet";
    if (w.state === "off") return "Newest check: no new bet" + (w.now !== null && Math.abs(w.now - w.first) > EPS ? " at " + say(w.now) : "");
    if (w.state === "late") return "Line now " + say(w.now) + ": too late, " + only;
    if (w.state === "ok") return "Line now " + say(w.now) + ": still good, " + (up || "but no further");
    if (w.state === "better") return "Line now " + say(w.now) + ": better for you" + (up ? ", " + up : "");
    return up ? up.charAt(0).toUpperCase() + up.slice(1) : "";
  }
  /* the same in a few words, for the narrow columns of a table */
  function short(w, say) {
    if (!w) return ""; say = say || String;
    var up = w.limit === null || Math.abs(w.limit - w.first) < EPS ? "" : (w.side === "over" ? "max " : "min ") + say(w.limit), now = w.now === null || w.state === "same" ? "" : "now " + say(w.now);
    if (w.state === "hold" || w.state === "off") return (now && w.now !== w.first ? now + " · " : "") + "no new bet";
    if (w.state === "late") return now + " · too late";
    return [now, up].filter(Boolean).join(" · ");
  }
  /* the pick that counts for a game and market: the one made first among those still open. list: [{ at, … }] */
  function firstOf(list) { return (list || []).reduce(function (a, b) { return !a || (num(b.at) || Infinity) < (num(a.at) || Infinity) ? b : a; }, null); }
  return { judge: judge, open: open, text: text, short: short, firstOf: firstOf, hard: hard };
});
/* === LINE-WATCH END === */
