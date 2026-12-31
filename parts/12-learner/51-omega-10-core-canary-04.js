/* PART of index.html. Inside installBBOmega, piece 10 of 19. */
function calibrate(pRaw, push) {
const f = S.calibFit;
if (!f || !f.active || S.level < 2 || !fin(pRaw)) return null;
const ps = fin(push) ? Number(push) : 0, cond = Number(pRaw) / (1 - ps);
if (!(ps >= 0 && ps < 1 && Number(pRaw) > 0 && Number(pRaw) <= 1)) return null;
if (!(cond > .5 && cond < 1)) return null;
const q = calApply(f, cond);
return {
p: +(Math.max(.45, q) * (1 - ps)).toFixed(4),
raw: Number(pRaw)
};
}
let settleBusy = false;
