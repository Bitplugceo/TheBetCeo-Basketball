/* PART of index.html. */
const TRACKER_SOFT_EFFECTS = {
enabled: true,
minSettled: 100,
minSettledFull: 200,
weakEdgeNoPlayPct: .055
};
const PHASE2_CONTROL = {
trackerFeedbackLive: true,
teamMemoryLive: false
};
const PHASE2_ACTIVATION_RULES = {
trackerFeedback: {
minSettled: 150,
minMarketSideSignals: 2,
minProfileSignals: 1
},
teamMemory: {
minSettled: 150,
minTeamSignals: 2,
minMatchupSignals: 1
}
};
function getPhase2ActivationState() {
const derived = AppState.tracker.derived || defaultTrackerDerivedState();
const settled = Number(derived?.settledPicks || 0);
const marketSideSignals = Array.isArray(derived?.signalBoards?.marketSides) ? derived.signalBoards.marketSides : [];
const profileSignals = Array.isArray(derived?.signalBoards?.profiles) ? derived.signalBoards.profiles : [];
const learningEnabled = !!TRACKER_LEARNING_ENABLED;
const trackerReady = settled >= PHASE2_ACTIVATION_RULES.trackerFeedback.minSettled && marketSideSignals.length >= PHASE2_ACTIVATION_RULES.trackerFeedback.minMarketSideSignals && profileSignals.length >= PHASE2_ACTIVATION_RULES.trackerFeedback.minProfileSignals;
const trackerFeedbackLive = learningEnabled && !!PHASE2_CONTROL.trackerFeedbackLive;
const teamSignals = Array.isArray(derived?.signalBoards?.teams) ? derived.signalBoards.teams : [], matchupSignals = Array.isArray(derived?.signalBoards?.matchups) ? derived.signalBoards.matchups : [], teamRules = PHASE2_ACTIVATION_RULES.teamMemory;
const teamMemoryLive = learningEnabled && !!PHASE2_CONTROL.teamMemoryLive;
const teamReady = settled >= teamRules.minSettled && teamSignals.length >= teamRules.minTeamSignals && matchupSignals.length >= teamRules.minMatchupSignals;
return {
phase2Mode: learningEnabled ? "live" : "frozen",
settled: settled,
reviewCheckpointSettled: Number(TRACKER_POLICY.reviewCheckpointSettled || PHASE2_ACTIVATION_RULES.trackerFeedback.minSettled || 20),
trackerReady: trackerReady,
teamReady: teamReady,
trackerCheckpointReady: trackerReady,
teamCheckpointReady: teamReady,
trackerFeedbackLive: trackerFeedbackLive,
teamMemoryLive: teamMemoryLive,
trackerReasons: [ `settled:${settled}/${PHASE2_ACTIVATION_RULES.trackerFeedback.minSettled}`, `marketSideSignals:${marketSideSignals.length}/${PHASE2_ACTIVATION_RULES.trackerFeedback.minMarketSideSignals}`, `profileSignals:${profileSignals.length}/${PHASE2_ACTIVATION_RULES.trackerFeedback.minProfileSignals}` ],
teamReasons: teamMemoryLive ? [ "settled:" + settled + "/" + teamRules.minSettled, "teamSignals:" + teamSignals.length + "/" + teamRules.minTeamSignals, "matchupSignals:" + matchupSignals.length + "/" + teamRules.minMatchupSignals ] : [ "disabled_by_configuration" ]
};
}
