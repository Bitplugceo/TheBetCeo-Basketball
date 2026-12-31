/* PART of index.html. Inside bbBuildUnifiedFullMarketSimulation, piece 3 of 3. */
return {
ok: samples.ft.length >= BB_UNIFIED_SIM_CONFIG.minValid,
reason: samples.ft.length >= BB_UNIFIED_SIM_CONFIG.minValid ? "" : "insufficient simulation output",
version: BB_UNIFIED_SIM_CONFIG.version,
simulations: n,
samples: samples,
marketSamples: marketSamples,
markets: markets,
meta: meta
};
}
