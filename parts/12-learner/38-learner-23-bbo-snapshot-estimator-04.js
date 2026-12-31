/* PART of index.html. Inside installBBAutonomousLearner, piece 23 of 26. */
const sd = Math.sqrt(p * (1 - p) / (lv.c[1] + K + 1));
return {
p: p,
ne: lv.c[1],
n: lv.c[2],
w: lv.c[3],
sd: sd,
pGood: 1 - bboCdf((be - p) / sd),
pBad: bboCdf((be - p) / sd),
clearsLow: p - .84 * sd > be
};
};
}
function bboVerdict(e, isPlay) {
if (isPlay && e.ne >= BBO.DOWN_MIN_N && e.pBad >= BBO.DOWN_P) return "DOWNGRADE";
if (!isPlay && e.ne >= BBO.UP_MIN_N && e.pGood >= BBO.UP_P && e.clearsLow) return "PROMOTE";
return isPlay ? "KEEP" : "STAY_OUT";
}
