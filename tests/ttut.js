const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];const p=await b.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true});p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../index.html'));await p.waitForTimeout(900);await p.tap('#tapStart');await p.waitForTimeout(500);await p.screenshot({path:'shots/t_ask.png'});
await p.tap('#taGo');await p.waitForTimeout(1200);await p.screenshot({path:'shots/t_0.png'});
const step=()=>p.evaluate(()=>document.getElementById('coachStep').textContent);
const ff=s=>p.evaluate(s=>{const G=Game._dbg;for(let i=0;i<60*s;i++)G.update(1/60)},s);
const tapHand=async()=>{await p.waitForTimeout(400);const h=await p.evaluate(()=>{const e=document.getElementById('hand');return e.hidden?null:[parseFloat(e.style.left),parseFloat(e.style.top)]});if(!h){console.log('  no hand');return false}await p.touchscreen.tap(h[0],h[1]);await p.waitForTimeout(250);return true};
await p.tap('#coachNext');await p.waitForTimeout(500);console.log(await step());await p.screenshot({path:'shots/t_1.png'});
await tapHand();await p.waitForTimeout(400);console.log(await step());await p.screenshot({path:'shots/t_2.png'});
await p.waitForTimeout(300);await tapHand();await ff(15);await p.waitForTimeout(400);console.log(await step());
await ff(15);await p.waitForTimeout(400);console.log(await step());await p.screenshot({path:'shots/t_4.png'});
for(const k of ['power','refinery','barracks']){await tapHand();await ff(30);await p.waitForTimeout(300);await p.screenshot({path:'shots/t_b_'+k+'.png'});await tapHand();await p.waitForTimeout(300);await p.screenshot({path:'shots/t_p_'+k+'.png'});await tapHand();await ff(3);await p.waitForTimeout(400);console.log(k,await step())}
await tapHand();await p.waitForTimeout(300);for(let i=0;i<3;i++)await tapHand();await ff(25);await p.waitForTimeout(400);console.log('train',await step());await p.screenshot({path:'shots/t_8.png'});
await tapHand();await p.waitForTimeout(300);await tapHand();await p.waitForTimeout(300);await p.screenshot({path:'shots/t_9.png'});await ff(90);await p.waitForTimeout(2500);
console.log('end visible',await p.isVisible('#endScr'),await p.evaluate(()=>document.querySelector('#endScr h2')&&document.querySelector('#endScr h2').textContent));await p.screenshot({path:'shots/t_end.png'});
console.log('errors',errs);await b.close()})();
