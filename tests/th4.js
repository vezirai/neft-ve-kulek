const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
const p=await b.newPage({viewport:{width:1366,height:768}});p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../index.html'));await p.evaluate(()=>{localStorage.setItem('neft-tut','1')});await p.reload();await p.waitForTimeout(700);
for(const m of ['adalar','seher']){
await p.evaluate(m=>{Game.start(2,1,m)},m);await p.waitForTimeout(300);
const r=await p.evaluate(()=>{const G=Game._dbg;const out=[];for(let s=0;s<14;s++){for(let i=0;i<60*60;i++)G.update(1/60);const c={};G.ents.filter(e=>e.team===1&&e.cat==='u').forEach(e=>c[e.type]=(c[e.type]||0)+1);out.push((s+1)+'m t'+G.P[1].tier+' pop'+G.ents.filter(e=>e.team===1&&e.cat==='u').length+' plB'+G.ents.filter(e=>e.team===0&&e.cat==='b').length+' '+JSON.stringify(c))}return out});console.log(m,r.join('\n'));}
await p.evaluate(()=>{Game.stop();Game.startMission(2,'green')});await p.waitForTimeout(2000);await p.evaluate(()=>{const G=Game._dbg;for(let i=0;i<60*60;i++)G.update(1/60)});
console.log('campaign pop hidden',await p.evaluate(()=>document.getElementById('popBox').hidden));
console.log('errors',errs);await b.close()})();
