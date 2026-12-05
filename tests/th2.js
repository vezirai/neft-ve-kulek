const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
for(const [w,h,m] of [[1366,768,false],[844,390,true]]){const p=await b.newPage({viewport:{width:w,height:h},isMobile:m,hasTouch:m});p.on('pageerror',e=>errs.push(e.message));p.on('console',e=>{if(e.type()==='error')errs.push(e.text())});
await p.goto('file://'+require('path').resolve(__dirname,'../index.html'));await p.evaluate(()=>{localStorage.setItem('neft-tut','1');localStorage.removeItem('neft-meta')});await p.reload();await p.waitForTimeout(900);
await p.click('#tapStart');await p.waitForTimeout(800);await p.screenshot({path:`shots/h_menu_${w}.png`});
await p.evaluate(()=>Meta.openChest('gold'));await p.waitForTimeout(1300);await p.screenshot({path:`shots/h_ch0_${w}.png`});
for(let i=0;i<4;i++){await p.mouse.click(w/2,h/2);await p.waitForTimeout(250)}await p.waitForTimeout(500);await p.screenshot({path:`shots/h_ch1_${w}.png`});
for(let i=0;i<4;i++){await p.mouse.click(w/2,h/2);await p.waitForTimeout(150)}await p.evaluate(()=>document.querySelectorAll('.mdlg,#chOpen').forEach(e=>e.remove()));
// start battle
await p.click('#bSk');await p.waitForTimeout(300);await p.click('.mcard[data-m="abseron"]');await p.click('#bStart');await p.waitForTimeout(800);
const r=await p.evaluate(()=>{const G=Game._dbg;for(let i=0;i<60*60;i++)G.update(1/60);const btns=[...document.querySelectorAll('#bb .bbtn')].filter(x=>true).map(x=>x.querySelector('.nm').textContent);
 const P=G.P;P[0].credits=9000;const hq=G.ents.find(e=>e.team===0&&e.type==='hq');G.sel=[hq];return {btns,pop:document.getElementById('popTxt').textContent,tier:document.getElementById('tierTxt').textContent}});
console.log(w,JSON.stringify(r));await p.waitForTimeout(400);await p.screenshot({path:`shots/h_hq_${w}.png`});
await p.click('#selBtns [data-sa="up"]');await p.waitForTimeout(200);
const r2=await p.evaluate(()=>{const G=Game._dbg;for(let i=0;i<60*31;i++)G.update(1/60);return {tier:G.P[0].tier,ai:G.P[1].tier,cred:Math.round(G.P[0].credits)}});console.log(JSON.stringify(r2));
await p.waitForTimeout(400);await p.screenshot({path:`shots/h_hq2_${w}.png`});
const r3=await p.evaluate(()=>{const G=Game._dbg;G.kill&&G.ents.filter(e=>e.team===1).forEach(e=>G.kill(e));for(let i=0;i<60*3;i++)G.update(1/60);return 1});
await p.waitForTimeout(2400);await p.screenshot({path:`shots/h_end_${w}.png`});
console.log(await p.evaluate(()=>JSON.stringify(Meta._s())));
await p.click('#endScr [data-a="menu"]');await p.waitForTimeout(800);await p.screenshot({path:`shots/h_menu2_${w}.png`});
await p.close()}
console.log('errors',errs);await b.close()})();
