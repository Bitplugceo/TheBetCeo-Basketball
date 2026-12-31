/* PART of index.html. */
function bbUnifiedWilsonLowerBound(probability, sampleSize) {
const n = Number(sampleSize), p = Number(probability), z = 1.96;
if (!(Number.isFinite(n) && n >= 1 && Number.isFinite(p) && p >= 0 && p <= 1)) return NaN;
const den = 1 + z * z / n, mid = (p + z * z / (2 * n)) / den;
const half = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / den;
return Math.max(0, mid - half);
}
function bbVerifyUnifiedSimulationProvenance(p) {
try {
const cfg = BB_UNIFIED_SIM_CONFIG;
const s = p && p.fullMarketSimulation;
const finite = v => typeof bbStrictFinite === "function" ? bbStrictFinite(v) : v !== null && v !== "" && Number.isFinite(Number(v));
const close = (a, b, tol) => finite(a) && finite(b) && Math.abs(Number(a) - Number(b)) <= tol;
const key = String(p && p.marketKey || "").toLowerCase();
if (!cfg || !s || !key) return {
ok: false,
reason: "missing_simulation_metadata"
};
if (String(p.modelType || "") !== "unified_full_market_simulation" || String(p.probabilityModel || "") !== "unified_full_market_simulation") {
return {
ok: false,
reason: "simulation_model_label_mismatch"
};
}
if (s.version !== cfg.version || p.simulationVersion !== cfg.version) return {
ok: false,
reason: "simulation_version_mismatch"
};
if (String(s.marketKey || "").toLowerCase() !== key) return {
ok: false,
reason: "simulation_market_mismatch"
};
const n = Number(s.simulations), validN = Number(s.validSimulations);
if (!Number.isInteger(n) || n !== Number(cfg.simulations) || !Number.isInteger(validN) || validN < Number(cfg.minValid) || validN > n || Number(p.simulationN) !== n) {
return {
ok: false,
reason: "simulation_sample_count_invalid"
};
}
if (typeof s.source !== "string" || !s.source.trim() || p.simulationSource !== s.source || p.probabilitySource !== s.source || typeof s.uncertaintySource !== "string" || !s.uncertaintySource.trim()) {
return {
ok: false,
reason: "simulation_source_provenance_missing"
};
}
if (!finite(p.winProbability) || !finite(p.pushProbability) || !finite(p.lossProbability) || Number(p.winProbability) < 0 || Number(p.winProbability) > 1 || Number(p.pushProbability) < 0 || Number(p.pushProbability) > 1 || Number(p.lossProbability) < 0 || Number(p.lossProbability) > 1 || !close(Number(p.winProbability) + Number(p.pushProbability) + Number(p.lossProbability), 1, 1e-8)) {
return {
ok: false,
reason: "simulation_probability_mass_invalid"
};
}
if (!close(s.selectedWin, p.winProbability, 1e-10) || !close(s.selectedConditionalWin, p.decisiveWinProbability, 1e-10)) {
return {
ok: false,
reason: "simulation_probability_handoff_mismatch"
};
}
if ("line" in s && "way" in s) {
const way = (/^(OVER|UNDER)\b/.exec(String(p.pick || "").toUpperCase()) || [ "" ])[0];
if ((s.line == null ? finite(p.line) : !close(s.line, p.line, 1e-9)) || s.side && p.side && String(s.side) !== String(p.side) || String(s.direction || "") !== String(p.wouDir || "") || s.way && way && s.way !== way) return { ok: false, reason: "simulation_line_mismatch" };
}
return {
ok: true,
reason: "verified_unified_full_market_simulation"
};
} catch (e) {
return {
ok: false,
reason: "simulation_provenance_check_failed:" + String(e && e.message || e)
};
}
}
