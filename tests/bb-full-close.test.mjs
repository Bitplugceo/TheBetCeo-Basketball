// LOCKED #101
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert';
let pass=0;const t=(n,f)=>{try{f();pass++;console.log('ok',n)}catch(e){console.log('FAIL',n,e.message);process.exitCode=1}};
const src=fs.readFileSync(new URL('../parts/08-engine/37-bb-full-close.js',import.meta.url),'utf8');
const ctx={window:{},console};vm.createContext(ctx);vm.runInContext(src,ctx);const B=ctx.window.BBFullClose;
t('module',()=>assert.ok(B));
t('sporty listed only',()=>{assert.equal(B.legState({sporty:true,checkedAt:Date.now()},Date.now()),true);assert.equal(B.legState({sporty:false},Date.now()),false);assert.equal(B.legState({},Date.now()),null);assert.equal(B.legState({sportyListed:false},Date.now()),false);assert.equal(B.legState({sporty:true,checkedAt:Date.now()-91*60000},Date.now()),true);assert.equal(B.legState({sporty:true,checkedAt:Date.now()-481*60000},Date.now()),false)});
t('winner no play interval lower',()=>{const p={marketKey:'winner',pick:'HOME',winProbability:.7};B.apply([p],Date.now());assert.equal(p.pick,'NO PLAY');const q={marketKey:'ft',pick:'OVER',winProbability:.7,sporty:true,checkedAt:Date.now()};B.apply([q],Date.now());assert.ok(q.qLo<.7&&q.qHi>.7&&q.bookable)});
t('devig calibration ev',()=>{assert.ok(Math.abs(B.devig([2,2])[0]-.5)<1e-9);assert.equal(B.calibrate(.6,null),.6);assert.equal(B.evMargin([]),0)});
t('parlay joint internal',()=>assert.ok(B.joint([.8,.8])<.64));
t('guard backoff',()=>{const g=B.guard({budget:2});assert.ok(g.allow(0));g.refuse(0);assert.equal(g.allow(1000),false)});
t('honesty kill',()=>{assert.equal(B.honesty([{name:'a',live:true}],true).live,0)});
t('evidence no price',()=>{const r=B.evidence({marketKey:'ft',price:1.9,winProbability:.6});assert.ok(!JSON.stringify(r).includes('1.9'))});
t('fix-for-all deleted',()=>{for(const f of ['AGENTS.md','CLAUDE.md','AUDIT-PROMPT.md']){const s=fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');assert.ok(!/fix for one is a fix for all/i.test(s),f)}});
console.log(pass+' passed');
