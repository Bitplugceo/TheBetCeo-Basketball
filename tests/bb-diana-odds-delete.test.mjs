// LOCKED #103
import fs from "node:fs";
let pass=0,fail=0; const ok=(c,m)=>{c?pass++:fail++; if(!c)console.log("FAIL",m)};
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url),"utf8");
const bases=read("parts/03-leagues-and-teams/22-league-bases.js");
ok(/bbEdgePointsFor/.test(bases)&&/0\.032/.test(bases)&&/0\.048/.test(bases)&&/0\.06/.test(bases)&&/0\.08/.test(bases),"percentage edge helper");
ok(!/1\.25 \* 2\) \/ 2 \+ 2/.test(bases),"handicap floor removed");
const centre=read("parts/13-background-brain/14a-centre.js");
ok(!/trustFloor: 0\.55|holdFloor: 0\.35/.test(centre),"centre softening reverted");
const price=read("parts/05-games-and-lines/17-apply-main-lines-03.js");
ok(!/BB_VALUE_FLOOR|chance x price/.test(price),"value door deleted");
ok(/Not offered on SportyBet/.test(price),"sporty market gate");
const books=read("worker/books-sport.js");
ok(/SUPER = null/.test(books),"superbet deleted");
const mix=read("shared/slip-mix.js");
ok(!/function ev\(/.test(mix),"auto parlay EV deleted");
console.log((fail?"FAIL":"PASS")+" bb-diana-odds-delete: "+pass+" passed, "+fail+" failed"); process.exit(fail?1:0);
