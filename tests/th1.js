const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
for(const [w,h,m] of [[1366,768,false],[844,390,true]]){const p=await b.newPage({viewport:{width:w,height:h},isMobile:m,hasTouch:m});p.on('pageerror',e=>errs.push(e.message));p.on('console',e=>{if(e.type()==='error')errs.push(e.text())});
await p.goto('file://'+require('path').resolve(__dirname,'../index.html'));await p.evaluate(()=>{localStorage.setItem('neft-tut','1');localStorage.removeItem('neft-meta')});await p.reload();await p.waitForTimeout(900);
await p.click('#tapStart');await p.waitForTimeout(800);await p.screenshot({path:`shots/h_menu_${w}.png`});
await p.click('#bTroops');await p.waitForTimeout(300);await p.screenshot({path:`shots/h_troops_${w}.png`});
await p.click('#trGrid .ucard');await p.waitForTimeout(300);await p.screenshot({path:`shots/h_unit_${w}.png`});
await p.click('.mdlg [data-x="close"]');await p.click('#trBack');
await p.click('#bShop');await p.waitForTimeout(300);await p.screenshot({path:`shots/h_shop_${w}.png`});
await p.click('[data-b="free"]');await p.waitForTimeout(300);await p.mouse.click(w/2,h/2);await p.waitForTimeout(600);for(let i=0;i<4;i++){await p.mouse.click(w/2,h/2);await p.waitForTimeout(200)}await p.waitForTimeout(500);await p.screenshot({path:`shots/h_chest_${w}.png`});
await p.mouse.click(w/2,h/2);await p.waitForTimeout(200);await p.click('#shBack');await p.waitForTimeout(300);
console.log(w,await p.evaluate(()=>JSON.stringify(Meta._s())));await p.close()}
console.log('errors',errs);await b.close()})();
