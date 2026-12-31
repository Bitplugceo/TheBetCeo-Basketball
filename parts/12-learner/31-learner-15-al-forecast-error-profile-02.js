/* PART of index.html. Inside installBBAutonomousLearner, piece 15 of 26. */
function bbALForecastErrorStats(rows) {
const validRows = (Array.isArray(rows) ? rows : []).filter(r => bbALNum(r && r.error) != null);
const errors = validRows.map(r => bbALNum(r.error));
const n = errors.length;
if (!n) return {
n: 0,
bias: null,
mae: null,
rmse: null,
sd: null,
featureDependence: {
pace: {
n: 0,
correlation: null,
status: "NO_ROWS"
},
net: {
n: 0,
correlation: null,
status: "NO_ROWS"
},
ortg: {
n: 0,
correlation: null,
status: "NO_ROWS"
},
drtg: {
n: 0,
correlation: null,
status: "NO_ROWS"
}
}
};
const bias = errors.reduce((a, b) => a + b, 0) / n;
const mae = errors.reduce((a, b) => a + Math.abs(b), 0) / n;
const rmse = Math.sqrt(errors.reduce((a, b) => a + b * b, 0) / n);
const sd = n >= 2 ? Math.sqrt(errors.reduce((a, b) => a + (b - bias) * (b - bias), 0) / (n - 1)) : null;
const featureDependence = {
pace: bbALForecastFeatureCorrelation(validRows, "pace"),
net: bbALForecastFeatureCorrelation(validRows, "net"),
ortg: bbALForecastFeatureCorrelation(validRows, "ortg"),
drtg: bbALForecastFeatureCorrelation(validRows, "drtg")
};
return {
n: n,
bias: bias,
mae: mae,
rmse: rmse,
sd: sd,
featureDependence: featureDependence
};
}
