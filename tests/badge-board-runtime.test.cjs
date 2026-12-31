'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const vm = require('node:vm');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
function fixture(id, home, away, more = {}) {
  return { id, home, away, time:'26/12 18:00', vh:'2', va:'1', vScorers:'', ch:'0', ca:'1', cScorers:'', rh:'2', ra:'1', rScorers:'', rOwnGoals:'', ...more };
}
function qaState() {
  return { md:17, md16:[fixture(1,'Lazio','Roma',{vScorers:'Rossi',rScorers:'Rossi'}),fixture(2,'Milan','Inter'),fixture(3,'Cagliari','Genoa',{vh:'0',va:'0',ch:'1',ca:'0',rh:'0',ra:''})], md16Prize:'', baseStandings:{valerioPts:0,clarissaPts:0,valerioWins:0,clarissaWins:0,playedDays:0}, albo:[], undo:null, supercoppaPrize:'', supercoppa:{esito90:{v:'',c:'',r:''},scarto90:{v:'',c:'',r:''},extra:{v:'',c:'',r:''},winner:{v:'',c:'',r:''},closedAt:null,champion:''} };
}
function stubNode(tag, text='') { return {tag,text,children:[],textContent:'',append(...kids){this.children.push(...kids);},replaceChildren(...kids){this.children=kids;}}; }
function words(n) { return [n.text,n.textContent,...n.children.flatMap(words)].filter(Boolean).join(' '); }
for (const scope of ['.', 'test']) test(`Bacheca runtime ${scope}: distacco >=10 non interrompe il rendering`,()=>{
  const dir=path.join(root,scope), R=require(path.join(dir,'rules.js')), state=qaState();
  const app=fs.readFileSync(path.join(dir,'app.js'),'utf8');
  const start=app.indexOf('  function renderBadgeBoard()'),end=app.indexOf('  function resolveChampionWelcome()',start);
  assert.ok(start>=0&&end>start);
  const board=stubNode('div'),day=stubNode('span');
  vm.runInNewContext(app.slice(start,end)+'\nrenderBadgeBoard();',{R,state,names:{v:'Valerio',c:'Clarissa',r:'Reale'},$:id=>({ 'badge-board':board,'badge-day':day })[id],node:stubNode});
  assert.equal(board.children.length,5);
  assert.match(words(board.children[3]), /Rimontone.*Bloccato/);
  assert.match(words(board.children[4]), /Derby King.*Bloccato/);
  state.md16 = [fixture(1,'Lazio','Roma',{time:'02/01 15:00',vh:'0',va:'1',ch:'2',ca:'1'}),
    fixture(2,'Milan','Inter',{time:'02/01 15:00',vh:'0',va:'1',ch:'2',ca:'1'}),
    fixture(3,'Cagliari','Genoa',{time:'02/01 18:00'}),fixture(4,'Parma','Napoli',{time:'02/01 18:00'})];
  vm.runInNewContext(app.slice(start,end)+'\nrenderBadgeBoard();',{R,state,names:{v:'Valerio',c:'Clarissa',r:'Reale'},$:id=>({ 'badge-board':board,'badge-day':day })[id],node:stubNode});
  assert.match(words(board.children[3]), /Rimontone.*Sbloccato.*Valerio.*10 pt/);

});
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
for (const entry of ['/','/test/index.html']) test(`Sessione nuova ${entry}: risultati, 0 manuale, cinque badge coerenti dopo nuovo login (Cloud simulato)`,{timeout:45000}, async()=>{
  let cloud=qaState(), loginCount=0, saveCount=0;
  const tokens=new Set();
  const server=http.createServer((request,response)=>{
    const pathname=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname);
    const target=pathname==='/'?path.join(root,'index.html'):path.resolve(root,'.'+pathname);
    if(!target.startsWith(root+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile()) return response.writeHead(404).end();
    response.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(target).pipe(response);
  });
  let browser;const pageErrors=[];
  try {
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const url=`http://127.0.0.1:${server.address().port}${entry}`;
    browser=await chromium.launch({headless:true});
    async function newSession(){
      const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
      const page=await context.newPage();page.on('pageerror',e=>pageErrors.push(e.message));
      await page.clock.setFixedTime(new Date('2026-12-31T12:00:00Z'));
      // All provider traffic is simulated; no real backend or user credential used.
      await context.route('https://**',route=>route.abort());
      const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
      await context.route('**/functions/v1/football-data',route=>route.fulfill({status:200,headers:cors,contentType:'application/json',body:JSON.stringify({data:{round:'Regular Season - 17',results:[]},cache:{hit:true,stale:false}})}));
      await context.route('**/functions/v1/derby-auth',async route=>{
        if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:cors});
        const body=route.request().postDataJSON();let status=200,payload;
        if(body.action==='login'){
          assert.equal(body.code,'qa-mocked-only');const token='qa-session-'+(++loginCount);tokens.add(token);payload={token,expires_in:3600};
        }else{
          const token=(route.request().headers().authorization||'').replace(/^Bearer /,'');
          assert.ok(tokens.has(token),'SESSION must use one of the mock login tokens');
          if(body.action==='get')payload={data:{data:cloud,updated_at:'2026-12-31T12:00:00.000Z'}};
          else if(body.action==='save'){saveCount++; cloud=structuredClone(body.data);payload={success:true};}
          else{status=400;payload={error:'Unrecognized mock action'};}
        }
        return route.fulfill({status,headers:cors,contentType:'application/json',body:JSON.stringify(payload)});
      });
      await page.goto(url,{waitUntil:'domcontentloaded'});
      await page.locator('#access-code').fill('qa-mocked-only');await page.locator('#login-submit').click();
      try{await page.locator('#app-shell:not(.hidden)').waitFor({timeout:10000});}
      catch(e){throw Error(`App startup failed: ${await page.locator('#login-message').textContent()}; ${pageErrors.join('; ')}`,{cause:e});}
      if(entry==='/'){await page.locator('#onboarding').waitFor({state:'visible'});await page.locator('#onboarding-skip').click();}
      return {page,context};
    }
    async function badge(page){
      await page.locator('button[data-tab="regole"]').evaluate(b=>b.click());
      await page.locator('#tab-regole button').filter({hasText:'Bacheca dei Badge'}).click();
      await page.locator('#tab-badge:not(.hidden)').waitFor();
      const cards=page.locator('#badge-board article');assert.equal(await cards.count(),5);
      return await cards.allTextContents();
    }
    const one=await newSession();const before=await badge(one.page);
    assert.match(before[0],/En Plein.*Sbloccato.*Valerio/s);assert.match(before[1],/Re dei Marcatori.*Sbloccato.*Valerio \+2 pt/s);
    assert.match(before[2],/Volante d’Oro.*Bloccato/s);assert.match(before[3],/Rimontone.*Bloccato/s);assert.match(before[4],/Derby King.*Bloccato/s);
    await one.page.locator('button[data-tab="schedina"]').evaluate(b=>b.click());
    const last=one.page.locator('#m-3');assert.equal(await last.locator('[data-score-for="r"]').textContent(),'0 : –');
    await last.locator('.match-real-details > summary').click();await last.locator('[data-field="ra"]').fill('0');
    await one.page.waitForFunction(()=>document.querySelector('#open-sync-btn')?.dataset.mode==='ok',{timeout:10000});
    assert.equal(cloud.md16[2].rh,'0');assert.equal(cloud.md16[2].ra,'0');assert.equal(cloud.md16[0].rScorers,'Rossi');assert.equal(cloud.md16[2].vh,'0');assert.ok(saveCount>=1);
    const after=await badge(one.page);assert.match(after[4],/Derby King.*Sbloccato.*Valerio/s);
    await one.page.locator('#open-sync-btn').click();await one.page.locator('#settings details > summary').click();await one.page.locator('#logout').click();await one.page.locator('#login-screen:not(.hidden)').waitFor();await one.context.close();
    const two=await newSession();assert.equal(loginCount,2);
    await two.page.locator('button[data-tab="schedina"]').evaluate(b=>b.click());assert.equal(await two.page.locator('#m-3 [data-score-for="r"]').textContent(),'0 : 0');
    assert.deepEqual(await badge(two.page),after);await two.context.close();assert.deepEqual(pageErrors,[]);
  }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
});
