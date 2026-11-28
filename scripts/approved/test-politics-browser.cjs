
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),dist=path.join(root,'dist');
const server=http.createServer((q,res)=>{const f=path.resolve(dist,'.'+new URL(q.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));if(!f.startsWith(dist+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>{if(e)return res.writeHead(404).end();res.setHeader('Content-Type',({'.json':'application/json','.js':'text/javascript','.css':'text/css','.html':'text/html','.pdf':'application/pdf'})[path.extname(f)]||'application/octet-stream');res.end(b);});});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const{chromium}=require('C:/Users/hyun0/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install({time:new Date('2026-11-28T09:00:00+08:00')});
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.locator('[data-task-id="xb28:memory-1-0"]').waitFor();
  const politics=await page.locator('[data-course="政治"]').innerText();
  assert(politics.includes('第一套重点第1—10页'));
  assert(!politics.includes('【选择题】1000题'));
  assert(!await page.evaluate(()=>state.records['xb28:memory-1-0']?.done));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.locator('[data-detail="xb28:memory-1-0"]').click();
  const pdf=page.locator('[data-politics-pdf] a');
  assert((await pdf.getAttribute('href')).endsWith('xiaoba-1.pdf'));
  const response=await page.request.get(new URL(await pdf.getAttribute('href'),page.url()).href);
  assert.equal(response.status(),200);assert((await response.body()).subarray(0,4).toString()==='%PDF');
  await page.locator('#task-dialog').evaluate(e=>e.close());
  await page.locator('[data-check="xb28:memory-1-0"]').click();
  assert(await page.evaluate(()=>state.records['xb28:memory-1-0'].done));
  assert.deepEqual(await page.evaluate(()=>allTasks().filter(t=>t.sourceTask==='xb28:memory-1-0').map(t=>t.interval)),[1,3,7]);
  await page.reload();await page.locator('[data-task-id="xb28:memory-1-0"]').waitFor();
  assert(await page.evaluate(()=>state.records['xb28:memory-1-0'].done));
  await page.locator('[data-check="xb28:memory-1-0"]').click();
  assert(!await page.evaluate(()=>allTasks().some(t=>t.sourceTask==='xb28:memory-1-0')));
  await page.evaluate(()=>{selected='2026-11-29';render();});
  assert((await page.locator('[data-course="政治"]').innerText()).includes('第五套：做题与初步订正'));
  assert(!await page.locator('[data-task-id="xb28:memory-1-0"]').count());
  for(const [date,n] of [['2026-12-01',6],['2026-12-02',7],['2026-12-03',8]]){
   await page.evaluate(date=>{selected=date;render();},date);
   assert(await page.locator('[data-task-id="xb28:paper-'+n+'"]').count());
  }
  await page.evaluate(()=>openTask('xb28:memory-5-0'));
  assert((await page.locator('#task-content').innerText()).includes('页码待整理后确定'));
  assert.equal(await page.evaluate(()=>progressToggle('xb28:memory-5-0')),false);
  assert(!await page.evaluate(()=>state.records['xb28:memory-5-0']?.done));
  await page.locator('#task-dialog').evaluate(e=>e.close());
  await page.evaluate(()=>{selected='2026-11-28';render();});
  const out='F:/chatgpt/现当代考研/output/政治肖八计划上线-2026-11-28';
  await page.screenshot({path:path.join(out,'手机任务预览.png'),fullPage:false});
  assert.deepEqual(errors,[]);
  console.log('PASS: phone page, explicit dates/pages, PDF download, no automatic completion, actual-date recall/undo/persistence, waiting-material completion gate.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
