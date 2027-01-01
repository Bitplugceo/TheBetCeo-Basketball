// LOCKED #94 (superseded by LOCKED #103)
/* LOCKED #103: rank by chance, max 50, no EV/odds. */
import fs from "fs"; const M={exports:{}}; new Function("module",fs.readFileSync(new URL("../shared/slip-mix.js",import.meta.url),"utf8"))(M); const S=M.exports;
let pass=0,fail=0; const ok=(n,c)=>{c?pass++:fail++; if(!c)console.log("FAIL",n)};
ok("max50",S.MAX===50); ok("allows chance",S.allows({p:.6})&&!S.allows({p:0}));
const P=Array.from({length:60},(_,i)=>({game:i,league:"l"+i%5,market:"m"+i%3,p:.5+i/1000}));
ok("cap50 pick",S.pick(P,S.keep({legs:999})).length===50);
ok("best chance first",S.pick(P,1)[0]===59);
console.log("slip mix: "+pass+" passed, "+fail+" failed"); process.exit(fail?1:0);
