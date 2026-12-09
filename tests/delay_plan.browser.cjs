// Start the viewer on tests/test_delay_plans.py's write_fixture() output first.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const output=process.env.AFM_TEST_OUTPUT || '/tmp/afm-delay-browser';
(async()=>{
  await fs.mkdir(output,{recursive:true});
  const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(process.env.AFM_TEST_URL || 'http://127.0.0.1:8129');
    await page.waitForFunction(()=>state.summary?.runs.length);
    await page.evaluate(async()=>{state.selectedRunId=state.summary.runs.find(r=>r.delay_plans?.length).id;setTab('hyper');await renderAll();});
    await page.waitForFunction(()=>document.getElementById('dp-processing')?.textContent.includes('4 usable curves'));
    assert.match(await page.locator('#dp-slice-title').innerText(),/Grid 3 × 2/);
    assert.match(await page.locator('#dp-status').innerText(),/stopped.*5\/6/);
    assert.equal(await page.locator('#dp-window').inputValue(),'2');
    assert.equal(await page.locator('#dp-smooth').count(),0);
    await page.locator('#dp-window').fill('0');await page.locator('#dp-window').dispatchEvent('change');
    await page.locator('#dp-slider').fill('1');await page.locator('#dp-slider').dispatchEvent('input');
    assert.match(await page.locator('#dp-delay-label').innerText(),/1\.0000 ps/);
    await page.locator('#dp-all').click();
    const save=async(id,name)=>{const promise=page.waitForEvent('download');await page.locator(id).click();const file=await promise;const dest=path.join(output,name);await file.saveAs(dest);return dest;};
    const curve=await fs.readFile(await save('#dp-csv','curves.csv'),'utf8');
    const rows=curve.trim().split('\n').filter(s=>!s.startsWith('#'));
    assert.equal(rows[1],'0,1,2,3,4');assert.equal(rows[2],'1,3,4,,6');
    const matrix=await fs.readFile(await save('#dp-slice-csv','slice.csv'),'utf8');
    assert.deepEqual(matrix.trim().split('\n').filter(s=>!s.startsWith('#')),['y_grid / x_grid,0,1,2','0,3,4,','1,,,6']);
    const png=await fs.readFile(await save('#dp-png','plan.png'));assert.equal(png.toString('ascii',1,4),'PNG');
    await page.locator('#dp-incomplete').check();assert.match(await page.locator('#dp-processing').textContent(),/5 usable/);
    await page.locator('#dp-window').fill('5');await page.locator('#dp-window').dispatchEvent('change');assert.match(await page.locator('#dp-processing').textContent(),/SavGol/);
    await page.locator('#dp-window').fill('3');await page.locator('#dp-window').dispatchEvent('change');
    await page.locator('#dp-poly').fill('3');await page.locator('#dp-poly').dispatchEvent('change');
    assert.match(await page.locator('#dp-processing').textContent(),/requires/);assert.equal(await page.locator('#dp-csv').isDisabled(),true);
    await page.locator('#dp-poly').fill('1');await page.locator('#dp-poly').dispatchEvent('change');
    await page.locator('#dp-window').fill('0');await page.locator('#dp-window').dispatchEvent('change');
    await page.screenshot({path:path.join(output,'grid-1440.png'),fullPage:true});
    await page.setViewportSize({width:1024,height:900});await page.waitForTimeout(200);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await page.screenshot({path:path.join(output,'grid-1024.png'),fullPage:true});
    await page.locator('#dp-spectra').click();
    await page.waitForFunction(()=>state.selectedTab==='spectra' && state.currentSpectraPayloads.size>0);
    assert.match(await page.locator('#spectrum-list').innerText(),/Point 1/);
    if(process.env.AFM_TEST_REAL_URL){
      await page.goto(process.env.AFM_TEST_REAL_URL);await page.waitForFunction(()=>state.summary?.runs.length);
      await page.evaluate(async()=>{state.selectedRunId=state.summary.runs.find(r=>r.delay_plans?.some(p=>p.groups.some(g=>g.kind==='line')&&p.saved_count)).id;setTab('hyper');await renderAll();});
      await page.waitForSelector('#dp-plan');
      const line=await page.evaluate(()=>getSelectedRun().delay_plans.find(p=>p.groups.some(g=>g.kind==='line')&&p.saved_count).path);
      await page.locator('#dp-plan').selectOption(line);
      await page.waitForFunction(()=>document.getElementById('dp-slice-title')?.textContent==='Line: distance × delay');
      assert.ok(await page.locator('#dp-points input').count()>1);
      await page.locator('#dp-channel').selectOption({index:1});
      const channel=await page.locator('#dp-channel').inputValue();
      assert.match(await page.locator('#dp-processing').textContent(),/usable curves/);
      await page.setViewportSize({width:1440,height:1000});await page.waitForTimeout(200);
      assert.equal(await page.locator('#dp-channel').inputValue(),channel);
      await page.screenshot({path:path.join(output,'real-line.png'),fullPage:true});
    }
    assert.deepEqual(errors,[]);
    console.log('PASS: browser grid, delay slider, incomplete toggle, smoothing validation, CSV reread, PNG, 1440/1024 layout, Spectra navigation'+(process.env.AFM_TEST_REAL_URL?', real Line + channels':''));
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
