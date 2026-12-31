/* Not a test: gives the made-up games of the page tests a price beside every line, the way the page keeps the lines it read. A pick without a price is NO PLAY since the owner's order of
   31 December 2026. pricedLines runs on the page: it leaves window.__priceLines(league, lines) there; price: the price of every side (1.95 when not given). */
export const pricedLines = () => {
  window.__priceLines = (league, lines, price) => { const fv = String(document.getElementById("fixtureSelect").value || ""), id = "t-" + fv, e = { at: Date.now(), eventId: id, fixture: fv, provider: "sportybet", lines: {}, prices: {}, more: [], swapped: false }, K = PriceRule.price(price || 1.95), M = [];
    Object.keys(lines).forEach((k) => { const ln = Number(lines[k]); if (k === "hcpMarket") { e.hcp = { line: ln, a: K, b: K }; return; } const sp = "total=" + ln; e.lines[k] = { line: ln, marketId: k, specifier: sp, ladder: [{ line: ln, specifier: sp }] }; M.push({ id: k, specifier: sp, status: 0, outcomes: [{ id: "12", isActive: 1, paid: K }, { id: "13", isActive: 1, paid: K }] }); });
    e.prices = PriceRule.list(M); window.__bbLineStash = { [id]: e }; window.__bbSportyVerifiedEvent = { eventId: id, fixture: fv, league: String(league || "") }; };
};
