// LOCKED #92 price receipt deleted
import fs from 'node:fs';let f=0;const ok=(c,m)=>{console.log((c?'ok ':'FAIL ')+m);if(!c)f++};
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const ui=read('parts/10-tracked-picks/20-tracker-look-02.js');
ok(!/priced receipts|priceReceipts/.test(ui),'no priced-receipt count in tracker UI');
const keys=read('parts/10-tracked-picks/08-ensure-tracked-pick-keys.js');
ok(!/bbPriceReceiptSummary|bbShadowMeasurementReport/.test(keys),'no receipt summary/report functions');
const payload=read('parts/10-tracked-picks/33-build-tracked-pick-payload-2-payload-02.js');
ok(!/priceReceipt:|closingReceipt:|shadowPrice:|paidAtPick:/.test(payload),'payload writes no receipt fields');
const maker=read('parts/05-games-and-lines/17-apply-main-lines-04.js');
ok(!/bbMakePriceReceipt|bbAttachMissingReceipt/.test(maker),'no receipt maker');
const cal=read('parts/12-learner/65-edge-lab-3-calibration-04.js');
ok(!/closingReceipt|closingPrice|priceClvPct/.test(cal)&&/closingLine/.test(cal),'closing line kept, receipt gone');
process.exit(f?1:0);
const picker=read('parts/03-leagues-and-teams/35-league-picker-04.js');
ok(/day-leagues/.test(picker)&&/o\.hidden = !have\[o\.value\]/.test(picker),'league list only leagues with matches selected day');
const slip=read('shared/slip-book.js');
ok(!/does not pay|chance.*price.*more than 1/.test(slip)&&/price never decide booking/.test(slip),'booking price gate deleted');
