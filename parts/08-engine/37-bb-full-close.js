/* PART of index.html. Basketball full-close layer. */
/* Basketball full-close layer (owner 31 Dec 2026): SportyBet-listed only,
   intervals lower-end, calibration/de-vig, EV margin, learner honesty,
   evidence/closing, parlay joint internal, free adapters. Placeholders labelled. */
(function(){
"use strict";
var Z=1.2816, STALE=8*3600000; /* catalogue keep window, not line freshness */
function clamp(x,a,b){return Math.min(b,Math.max(a,x));}
function legState(p,now){
  if(!p) return null;
  if(p.sporty===false||p.sportyListed===false) return false; /* kill only explicit not-listed */
  if(p.sporty===true||p.sportyListed===true){
    var at=Number(p.sportyAt||p.checkedAt||p.fetchedAt);
    if(Number.isFinite(at)&&now-at>STALE){ p.sportyStale=true; return false; }
    return true;
  }
  return null; /* not stamped yet: bbPricePass stamps sportyListed from the stash and is the gate;
                  killing unknown here made every pick "Not offered on SportyBet" (1 Jan 2027) */
}
function interval(p){
  var q=Number(p.winProbability!=null?p.winProbability:p.q);
  if(!(q>=0&&q<=1)) return null;
  var n=Number(p.nEff||p.probabilityFittedN||25); if(!(n>0)) n=25;
  var sig=Math.sqrt(Math.max(q*(1-q),0.01)/n)+0.02; /* placeholder thin widening */
  return {q:q,qLo:clamp(q-Z*sig,0,1),qHi:clamp(q+Z*sig,0,1),nEff:n};
}
function apply(picks,now){
  now=now||Date.now();
  (picks||[]).forEach(function(p){
    if(!p) return;
    var iv=interval(p);
    if(iv){p.q=iv.q;p.qLo=iv.qLo;p.qHi=iv.qHi;p.nEff=iv.nEff;
      p.chanceLabel=Math.round(iv.q*100)+"% ("+Math.round(iv.qLo*100)+"–"+Math.round(iv.qHi*100)+"%)";
      p.gradeBasis="lower-end"; p.lockStrength=iv.qLo;}
    var st=legState(p,now);
    p.bookable=st===true;
    p.bookableLabel=st===true?"Bookable on SportyBet":st===false?(p.sportyStale?"SportyBet catalogue stale":"Not offered on SportyBet"):"SportyBet offer not verified";
    if(String(p.marketKey||"")==="winner"&&p.pick&&p.pick!=="NO PLAY"){
      p.blockedPick=p.pick;p.pick="NO PLAY";p.noPlayReason="Winner market is never played";
    } else if(st===false&&p.pick&&p.pick!=="NO PLAY"){
      p.blockedPick=p.pick;p.pick="NO PLAY";p.noPlayReason=p.sportyMarketListed?"Line not available on SportyBet for this market":p.sportyStale?"SportyBet catalogue is stale or missing, so this market was not checked":"Not offered on SportyBet";
    }
    /* price never shown: strip display fields, keep engine-only price */
    delete p.priceShown; delete p.displayPrice;
  });
  return picks;
}
function devig(prices){ /* power de-vig */
  var raw=prices.map(function(x){return 1/Number(x);});
  var s=raw.reduce(function(a,b){return a+b;},0);
  if(!(s>0)) return prices.map(function(){return null;});
  var lo=0,hi=3;
  for(var i=0;i<60;i++){var k=(lo+hi)/2,t=raw.reduce(function(a,r){return a+Math.pow(r,k);},0);if(t>1)lo=k;else hi=k;}
  var k2=(lo+hi)/2;return raw.map(function(r){return Math.pow(r,k2);});
}
function calibrate(q,coeffs){ /* identity until settled evidence; bounded */
  if(!coeffs||!(q>0&&q<1)) return q;
  var a=clamp(Number(coeffs.a||0),-0.08,0.08),b=clamp(Number(coeffs.b==null?1:coeffs.b),0.8,1.25);
  var l=a+b*Math.log(q/(1-q));return 1/(1+Math.exp(-l));
}
function evMargin(rows){ /* zero start; proven losing band only */
  if(!rows||rows.length<300) return 0;
  var ret=rows.reduce(function(a,r){return a+Number(r.ret||0);},0)/rows.length;
  return ret<0?clamp(-ret,0.01,0.05):0;
}
function joint(ps,rho){ /* one-factor copula approx, internal ranking only */
  rho=rho==null?0.05:rho;
  var prod=ps.reduce(function(a,p){return a*p;},1);
  return clamp(prod*(1-rho*0.5),0,1); /* placeholder correlation haircut */
}
function guard(o){
  o=o||{};var budget=o.budget||150,used=0,until=0,back=15*60000,last=0,spacing=o.spacing||600000;
  return {
    allow:function(now){return now>=until&&used<budget&&(now-last>=spacing||last===0);},
    used:function(now){used++;last=now;},
    refuse:function(now){until=now+back;back=Math.min(back*2,6*3600000);},
    state:function(){return {used:used,budget:budget,until:until};}
  };
}
function honesty(learners,kill){
  var live=kill?0:(learners||[]).filter(function(l){return l.live;}).length;
  return {live:live,kill:!!kill,label:kill?"Learners OFF (kill switch)":"Learners LIVE: "+live};
}
function evidence(p){ /* immutable-shaped record, no price value */
  var r={market:p.marketKey||null,league:p.league||null,q:p.q||p.winProbability||null,
    qLo:p.qLo||null,qHi:p.qHi||null,bookable:!!p.bookable,at:Date.now(),retentionDays:730};
  r.hash=String(JSON.stringify(r)).split("").reduce(function(a,c){return ((a<<5)-a+c.charCodeAt(0))|0;},0).toString(16);
  return r;
}
function closing(now,start){ /* T-60/T-15/last, missed never backfilled */
  var mins=(start-now)/60000;
  return mins<=0?"last":mins<=15?"T-15":mins<=60?"T-60":null;
}
function settlement(p,result){ /* void != push, per-book basis stored */
  if(!result||result.void) return "void";
  if(result.push) return "push";
  return result.win?"win":"loss";
}
var adapters={ /* free only, no key invented */
  oddsApi:{status:"no_key",budget:"500 credits/month design"},
  nbaStats:{status:"terms_unverified",budget:"cached design"},
  metNorway:{status:"free_cc_by",budget:"<20 req/s identifying UA"}
};
window.BBFullClose={legState:legState,interval:interval,apply:apply,devig:devig,
  calibrate:calibrate,evMargin:evMargin,joint:joint,guard:guard,honesty:honesty,
  evidence:evidence,closing:closing,settlement:settlement,adapters:adapters};
})();
