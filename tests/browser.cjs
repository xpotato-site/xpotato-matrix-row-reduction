const assert=require('node:assert/strict');const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const staticPath=path.resolve(__dirname,'../dist/matrix-row-reduction');
 const server=http.createServer((req,res)=>{const k=({'/':'index.html','/model.mjs':'model.mjs','/app.mjs':'app.mjs','/style.css':'style.css'})[req.url];if(!k){res.writeHead(404);res.end();return}res.setHeader('Content-Type',k.endsWith('.mjs')?'text/javascript':k.endsWith('.css')?'text/css':'text/html; charset=utf-8');res.end(fs.readFileSync(path.join(staticPath,k)))});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true});
 try{
  const url='http://127.0.0.1:'+server.address().port+'/';
  for(const width of [320,390,1024]){
   const ctx=await browser.newContext({viewport:{width,height:840},permissions:['clipboard-read','clipboard-write']});
   const page=await ctx.newPage(),errors=[],external=[];
   page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(!r.url().startsWith(url))external.push(r.url())});
   await page.goto(url);await page.locator('#solutions li').first().waitFor();
   assert.deepEqual(await page.locator('#solutions li').allTextContents(),['x₁ = 2','x₂ = 1']);
   assert.equal(await page.locator('#previous').isEnabled(),false);
   await page.getByRole('button',{name:'次の行操作'}).click();
   assert.equal(await page.locator('#counter').innerText(),'1 / 4');
   assert.ok(await page.locator('td.changed').count());await page.getByRole('button',{name:'前の行操作'}).click();
   assert.equal(await page.locator('td.changed').count(),0);
   await page.locator('#example').selectOption('none');assert.equal(await page.locator('#kind').innerText(),'解なし');assert.match(await page.locator('#why').innerText(),/0 = 1/);
   await page.locator('#example').selectOption('infinite');assert.equal(await page.locator('#kind').innerText(),'解は無数');
   assert.deepEqual(await page.locator('#solutions li').allTextContents(),['x₁ = 3 − 2t₁ + t₂','x₂ = t₁','x₃ = t₂']);
   await page.locator('#export summary').click();await page.getByRole('button',{name:'コピー',exact:true}).click();
   assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),await page.locator('#tex').inputValue());
   await page.locator('#system').fill('1 | 1/0');assert.equal(await page.locator('#result').isVisible(),false);
   await page.locator('#system').press('Control+Enter');assert.match(await page.locator('#notice').innerText(),/1行2列/);assert.equal(await page.locator('#system').getAttribute('aria-invalid'),'true');
   const long=Array(8).fill('999999999999999999999999').join(' ')+' | 999999999999999999999998';
   await page.locator('#system').fill(long);await page.locator('.primary').click();assert.equal(await page.locator('#kind').innerText(),'解は無数');
   const win=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,view:innerWidth,overflow:document.querySelector('#scroll').scrollWidth>document.querySelector('#scroll').clientWidth}));
   assert.equal(win.scroll,win.view);assert.equal(win.overflow,true);assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
   await ctx.close();console.log(width+'px passed: exact solutions, visual step/reverse, contradiction/parameters, clipboard, invalidation, 24-digit × 8 columns isolated scroll');
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
