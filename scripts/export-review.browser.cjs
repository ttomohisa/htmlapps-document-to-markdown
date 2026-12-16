'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root=path.resolve(__dirname,'..');
const fixture=name=>({name,mimeType:'application/octet-stream',buffer:fs.readFileSync(path.join(root,'tests','fixtures',name))});
const textFile=(name,text)=>({name,mimeType:'text/plain',buffer:Buffer.from(text)});

async function captureDownload(page, selector, results, prefix) {
  const pending=page.waitForEvent('download',{timeout:12000});
  await page.locator(selector).click();
  const download=await pending, name=download.suggestedFilename();
  const target=path.join(results,prefix+'-'+name);
  await download.saveAs(target);
  return {name,bytes:fs.readFileSync(target)};
}

function readStoredEntries(bytes) {
  const results=new Map();
  let offset=0;
  while(bytes.readUInt32LE(offset)===0x04034b50){
    assert.equal(bytes.readUInt16LE(offset+8),0,'stored compression method');
    const entrySize=bytes.readUInt32LE(offset+18),nameSize=bytes.readUInt16LE(offset+26),extraSize=bytes.readUInt16LE(offset+28);
    const dataStart=offset+30+nameSize+extraSize;
    const name=bytes.subarray(offset+30,offset+30+nameSize).toString('utf8');
    assert.ok(!results.has(name),'unique archive path');
    results.set(name,bytes.subarray(dataStart,dataStart+entrySize));
    offset=dataStart+entrySize;
  }
  assert.equal(bytes.readUInt32LE(offset),0x02014b50,'archive has a central directory');
  return results;
}

async function mobileExportSmoke(page,results,prefix) {
 const loc=q=>page.locator(q);
 await loc('#fileInput').setInputFiles([fixture('sample.docx'),fixture('partial.pptx'),fixture('partial.xlsx'),textFile('No conversion.bin','unsupported')]);
 await page.waitForFunction(()=>{const states=[...document.querySelectorAll('.queue-state')];return states.length===4&&states.every(e=>!/processing|queued/.test(e.dataset.state))});
 await loc('#mobileMarkdown').tap();
 const boxes=await page.evaluate(()=>Object.fromEntries(['outputFilename','outputFormat','downloadButton','copyButton','markdownOutput'].map(id=>{
  const r=document.getElementById(id).getBoundingClientRect();
  return [id,{left:r.left,right:r.right,top:r.top,bottom:r.bottom,height:r.height}];
 })));
 for(const id of ['outputFilename','outputFormat','downloadButton','copyButton']){
  const box=boxes[id];assert.ok(box.height>=42&&box.left>=0&&box.right<=page.viewportSize().width,id+' fits narrow layout');
  assert.ok(box.bottom<boxes.markdownOutput.top,id+' is above the editor');
 }
 assert.ok(boxes.downloadButton.top-boxes.outputFilename.top<=155,'file name stays with save');
 assert.equal(await loc('#outputFormat').inputValue(),'markdown');
 await loc('#outputFilename').fill('field-notes');
 const original=await loc('#markdownOutput').inputValue();
 await loc('#markdownOutput').fill(original+'\nEdited before saving');
 let download=await captureDownload(page,'#downloadButton',results,prefix);
 assert.equal(download.name,'field-notes.md');
 assert.match(download.bytes.toString('utf8'),/\]\(images\/image-001\.png\)/);
 assert.match(download.bytes.toString('utf8'),/Edited before saving/);
 await loc('#outputFormat').selectOption('zip');
 assert.equal(await loc('#filenameExtension').innerText(),'.zip');
 download=await captureDownload(page,'#downloadButton',results,prefix);
 assert.equal(download.name,'field-notes.zip');
 const assetFiles=readStoredEntries(download.bytes);
 assert.deepEqual([...assetFiles.keys()],['field-notes.md','images/image-001.png']);
 assert.match(assetFiles.get('field-notes.md').toString('utf8'),/Edited before saving/);
 assert.ok(assetFiles.get('images/image-001.png').length>8);
 await loc('#outputFormat').selectOption('embed');
 assert.equal(await loc('#filenameExtension').innerText(),'-embedded.md');
 download=await captureDownload(page,'#downloadButton',results,prefix);
 assert.equal(download.name,'field-notes-embedded.md');
 assert.match(download.bytes.toString('utf8'),/data:image\/png;base64,/);
 assert.equal(await loc('#markdownOutput').inputValue(),original+'\nEdited before saving');
 await loc('#editUndo').click();
 assert.equal(await loc('#markdownOutput').inputValue(),original);
 await loc('#editRedo').click();
 assert.match(await loc('#markdownOutput').inputValue(),/Edited before saving/);
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.screenshot({path:path.join(results,prefix+'-save.png')});
 await loc('[data-mobile-key=file]').tap();
 let downloads=0;
 page.on('download',()=>downloads++);
 await loc('#downloadAllButton').tap();
 assert.equal(downloads,0);
 const dialog=loc('#batchReviewDialog');
 assert.ok(await dialog.isVisible());
 const review=await loc('#batchReviewRows').textContent();
 assert.match(review,/Slide\s*2|スライド\s*2/);
 assert.match(review,/Dates & Formulas/);
 assert.match(review,/No conversion\.bin/);
 assert.match(await loc('#batchReviewCount').innerText(),/3/);
 assert.ok(await loc('#saveBatchZip').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
 const listed=await dialog.locator('[data-zip-path]').allTextContents();
 await page.screenshot({path:path.join(results,prefix+'-batch.png')});
 await page.keyboard.press('Escape');
 assert.equal(await dialog.isVisible(),false);
 assert.equal(await page.evaluate(()=>document.activeElement.id),'downloadAllButton');
 assert.equal(downloads,0);
 await loc('#downloadAllButton').focus();await page.keyboard.press('Space');
 assert.ok(await dialog.isVisible());
 download=await captureDownload(page,'#saveBatchZip',results,prefix);
 assert.equal(download.name,'document-to-markdown.zip');
 const files=readStoredEntries(download.bytes);
 assert.deepEqual([...files.keys()],listed);
 assert.match(files.get('field-notes/field-notes.md').toString('utf8'),/Edited before saving/);
 assert.equal(await dialog.isVisible(),false);
 assert.equal(downloads,1);
}


async function tabletSmoke(page, width) {
 const files = Array.from({length:18},(_,n)=>({
   name:'notes-'+(n+1)+'.txt',mimeType:'text/plain',buffer:Buffer.from('Text '+(n+1))
 }));
 await page.locator('#fileInput').setInputFiles(files);
 await page.waitForFunction(()=>document.querySelectorAll('.queue-state[data-state=done]').length===18);
 const go = page.locator('#goToResult'), back = page.locator('#backToFiles');
 const tablet=width>=601&&width<1000;
 assert.equal(await go.isVisible(),tablet,'Go to result only between the phone and sidebar layouts');
 assert.equal(await back.isVisible(),tablet,'Back to files only between the phone and sidebar layouts');
 if(!tablet)return;
 const list=page.locator('#fileQueue'), row=list.locator('.queue-main').last();
 assert.ok(await list.evaluate(el=>el.scrollHeight>el.clientHeight));
 await row.focus();await page.keyboard.press('Enter');
 assert.match(await page.locator('#markdownOutput').inputValue(),/Text 18/);
 await go.focus();await page.keyboard.press('Enter');
 assert.ok(await page.locator('#resultWorkspace').evaluate(el=>el===document.activeElement));
 assert.ok(await page.locator('#desktopViews').evaluate(el=>el.getBoundingClientRect().top>=document.querySelector('.app-header').getBoundingClientRect().bottom-1&&el.getBoundingClientRect().top<innerHeight/2));
 assert.ok(await back.evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight}));
 await page.locator('[data-workspace-view=preview]').click();
 await page.evaluate(()=>window.scrollTo({top:document.querySelector('#resultWorkspace').offsetTop+250,behavior:'instant'}));
 await back.focus();await page.keyboard.press('Enter');
 assert.ok(await row.evaluate(el=>el===document.activeElement), 'Back returns focus to the selected file');
 assert.ok(await list.evaluate(el=>el.scrollTop>0), 'Selected row is visible inside the scrolled queue');
 assert.ok(await go.evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight}));
}


async function verifyExportAndTablet(browser,results, options={}) {
 const paths=options.paths||['dist/index.html','dist/index.self-extract.html'];
 for(const [index,file] of paths.entries()){
  for(const [width,height,language,type] of options.cases||[[320,568,'ja','mobile'],[393,852,'en','mobile'],[601,568,'en','tablet'],[768,720,'ja','tablet'],[999,620,'en','tablet'],[1000,720,'en','tablet']]){
   const url=/^https:/.test(file)?file:pathToFileURL(path.resolve(root,file)).href;
   const prefix=(options.prefix||'release')+'-'+index+'-'+width+'-'+language;
   const context=await browser.newContext({viewport:{width,height},hasTouch:type==='mobile'||width===820,locale:language,reducedMotion:'reduce'});
   const page=await context.newPage(),requests=[],errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
   page.on('request',request=>{if(/^https?:/.test(request.url())&&request.isNavigationRequest()===false)requests.push(request.url());});
   try{
    if(options.blockHttp)await context.route(/^https?:/,route=>route.request().isNavigationRequest()&&options.allowPageRequest?route.continue():route.abort());
    else if(!options.allowPageRequest)await context.setOffline(true);
    await page.goto(url);
    await page.locator('#helpButton').waitFor();
    if(await page.locator('html').getAttribute('lang')!==language)await page.locator('#languageButton').click();
    if(type==='mobile')await mobileExportSmoke(page,results,prefix);
    else await tabletSmoke(page,width);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(requests,[]);
    assert.deepEqual(errors,[]);
    console.log('PASS save & tablet '+prefix);
   }catch(error){
    await page.screenshot({path:path.join(results,prefix+'-failure.png')}).catch(()=>{});
    const status=await page.evaluate(()=>({focus:document.activeElement?.id,open:document.querySelector('#batchReviewDialog')?.open,
      toast:document.querySelector('#appToastMessage')?.textContent,notice:document.querySelector('#batchReviewNotice')?.textContent,
      activation:navigator.userActivation?.isActive})).catch(()=>null);
    console.error(prefix,status);
    throw error;
   }finally{await context.close()}
  }
 }
}
module.exports={verifyExportAndTablet};
