/* LOCKED #102. Owner decision 1 Jan 2027 option 3: soften centre/value door so engine predicts again. */
import { createRequire } from "module"; import fs from "fs";
const require = createRequire(import.meta.url), E = require("../shared/bb-evidence-engine.js");
let pass=0, fail=0; const ok=(c,m,x)=>{ if(c)pass++; else {fail++; console.log("FAIL:",m,x??"");} };
const C={v:E.CENTRE_VERSION,hold:null,params:{v:E.CENTRE_VERSION,trust:{"*":0.05,ft:0.05},se:{ft:0.03},spread:{ft:17.6},level:{}}};
const par=E.centreParams(C,null,false);
ok(par && par.trust.ft>=0.55, "serving trust floored at 0.55, engine chance dominant", par&&par.trust);
const held=E.centreParams({...C,hold:1},null,false);
ok(held && held.trust.ft>=0.35 && held.trust.ft<0.55, "hold still softened to 0.35 floor, not zero", held&&held.trust);
const c=E.centreChance(par,{league:"x",market:"ft",side:1,main:220.5,line:220.5,edge:10,games:40});
ok(c && c.chance>0.57, "10pt edge now says >57% not ~51%", c&&c.chance);
const src=fs.readFileSync(new URL("../parts/05-games-and-lines/17-apply-main-lines-03.js",import.meta.url),"utf8");
ok(/BB_VALUE_FLOOR\s*=\s*0\.92/.test(src), "value door lowered to chance*price>0.92");
ok(/PriceRule\.price\(paid\) === null\) return PriceRule\.NO_PRICE/.test(src), "no price still NO PLAY");

// All paths (normal, shadow, auto parlay) share centreChance + bbValueStops: simulate a 12-game slate, edge 4-10pts, price 1.85
let plays=0; for(let i=0;i<12;i++){ const edge=4+i*0.55, cc=E.centreChance(par,{league:"ncaa",market:"ft",side:1,main:145.5,line:145.5,edge,games:20}); if(cc && cc.chance*1.85>0.92 && edge>=Math.min(6.5,145.5*0.035)) plays++; }
ok(plays>=8, "simulation: most of 12-game slate now plays (was 0)", plays);
ok(Math.min(6.5,130*0.035)<5 && Math.min(6.5,230*0.035)===6.5, "percentage edge: low total bar drops, high total unchanged");
const gp=fs.readFileSync(new URL("../parts/08-engine/26-get-pick-02.js",import.meta.url),"utf8");
ok(/BB_EDGE_PCT/.test(gp) && /edgePctOfLine/.test(gp), "getPick uses percentage-of-line edge, points shown");
const mm=fs.readFileSync(new URL("../parts/08-engine/36-more-markets.js",import.meta.url),"utf8");
ok(/bbValueStops\(chance, paid\)/.test(mm), "more-markets path uses softened value door");
console.log((fail?"FAIL":"PASS")+" bb-option3-soften: "+pass+" passed, "+fail+" failed"); process.exit(fail?1:0);
