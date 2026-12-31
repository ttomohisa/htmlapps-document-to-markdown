'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { launch, fixture, until } = require('./app-harness.cjs');

function setup(t) {
  const {window, document, app} = launch(t);
  const downloads = [];
  let blob;
  window.URL.createObjectURL = value => { blob = value; return 'blob:local-test'; };
  window.HTMLAnchorElement.prototype.click = function () { downloads.push({name: this.download, blob}); };
  const $ = id => document.getElementById(id);
  const dispatch = (element, event = 'input') => element.dispatchEvent(new window.Event(event, {bubbles:true}));
  return {app, window, document, downloads, $, dispatch};
}
function click($, id) { assert.ok($(id), 'Missing #' + id); $(id).click(); }

test('filename and export format share one save control; output extensions and bytes reflect the selected option', async t => {
  const {$, app, dispatch, downloads} = setup(t);
  await app.addFiles([fixture('sample.docx'), new File(['Note'], 'note.txt')]);
  await until(() => !app.busy);
  assert.equal($('assetExportOptions').hidden, false);
  const original = $('markdownOutput').value;
  const name = $('outputFilename'), mode = $('outputFormat');
  assert.ok(mode && $('downloadButton'));
  assert.equal(mode.value, 'markdown');
  assert.equal(mode.options.length,3);
  const edited = original + '\nEdited locally';
  $('markdownOutput').value = edited;
  dispatch($('markdownOutput'));
  name.value = 'handout.md';
  dispatch(name);
  click($, 'downloadButton');
  assert.match(await downloads[0].blob.text(), /\]\(images\/image-001\.png\)/);
  assert.equal(await downloads[0].blob.text(), edited);
  assert.equal(downloads[0].name, 'handout.md');
  assert.match($('assetExportNote').textContent, /references/i);
  mode.value = 'zip';
  dispatch(mode,'change');
  assert.equal($('filenameExtension').textContent, '.zip');
  click($, 'downloadButton');
  assert.equal(downloads[1].name, 'handout.zip');
  const zip = await app.openZip(await downloads[1].blob.arrayBuffer());
  assert.deepEqual([...zip.entries.keys()], ['handout.md','images/image-001.png']);
  assert.equal(await zip.read('handout.md'), edited);
  mode.value = 'embed';
  dispatch(mode,'change');
  assert.equal($('filenameExtension').textContent, '-embedded.md');
  click($, 'downloadButton');
  assert.equal(downloads[2].name, 'handout-embedded.md');
  assert.match(await downloads[2].blob.text(), /data:image\/png;base64,/);
  app.showSelectedItem(app.items[1]);
  assert.equal($('assetExportOptions').hidden, true);
  assert.equal(mode.value, 'markdown');
  assert.equal(name.value, 'note');
  app.showSelectedItem(app.items[0]);
  assert.equal(mode.value, 'embed');
  assert.equal(name.value, 'handout');
  $('markdownOutput').value = 'No image references';
  dispatch($('markdownOutput'));
  const attempts=downloads.length;
  click($,'downloadButton');
  assert.equal(downloads.length,attempts);
  assert.match($('appToastMessage').textContent,/no extracted images/i);
  await until(() => $('assetExportOptions').hidden);
  assert.equal($('assetExportOptions').hidden, true);
  assert.equal(mode.value, 'markdown');
  click($, 'downloadButton');
  assert.equal(downloads[3].name, 'handout.md');
  assert.equal(await downloads[3].blob.text(), 'No image references');
});

test('ZIP preview lists real paths, named omissions and every excluded source, and export matches it', async t => {
  const {app, $, document, downloads} = setup(t);
  await app.addFiles([fixture('sample.docx'),fixture('partial.pptx'),fixture('partial.xlsx'),new File(['first'],'same.txt'),new File(['second'],'same.txt'),new File(['not supported'],'skip.bin')]);
  await until(() => !app.busy);
  app.items[0].outputBase = 'same';
  app.items[1].outputBase = 'same';
  click($,'downloadAllButton');
  assert.ok($('batchReviewDialog').open);
  assert.equal(downloads.length,0);
  assert.match($('batchReviewCount').textContent, /5/);
  assert.match($('batchReviewCount').textContent, /2 partial/i);
  assert.match($('batchReviewCount').textContent, /1 excluded/i);
  assert.match($('batchReviewRows').textContent, /Slide\s+2/);
  assert.match($('batchReviewRows').textContent, /Dates & Formulas/);
  assert.match($('batchReviewRows').textContent, /Hidden/);
  assert.match($('batchReviewRows').textContent, /skip\.bin.*Failed/s);
  const paths = [...document.querySelectorAll('#batchReviewRows [data-zip-path]')].map(node => node.textContent);
  assert.deepEqual(paths.slice(0,4),[
    'same/same.md','same/images/image-001.png','same-2/same.md','same-2/images/image-001.png'
  ]);
  click($,'saveBatchZip');
  assert.equal($('batchReviewDialog').open,false);
  const zip = await app.openZip(await downloads[0].blob.arrayBuffer());
  assert.deepEqual([...zip.entries.keys()],paths);
  assert.ok(paths.includes('same-4/same.md'));
  assert.ok(!paths.some(path=>path.includes('skip')));
});

test('confirmation refreshes if queued states, output names or edited text change; cancelling does not download', async t => {
  const {app, $, downloads, document} = setup(t);
  await app.addFiles([new File(['ready'],'ready.txt')]);
  await until(() => !app.busy);
  let finish;
  await app.addFiles([{name:'slow.txt',size:5,text:()=>new Promise(resolve=>{finish=resolve})},new File(['later'],'cancel.txt')]);
  app.cancelItem(app.items[2].id);
  await until(() => finish);
  $('downloadAllButton').focus();
  click($,'downloadAllButton');
  assert.match($('batchReviewRows').textContent, /Cancelled/);
  assert.match($('batchExcludedCounts').textContent,/1 cancelled.*1 unfinished/i);
  assert.match($('batchReviewRows').textContent, /Converting/);
  finish('newly ready');
  await until(() => !app.busy);
  click($,'saveBatchZip');
  assert.equal(downloads.length,0);
  assert.equal($('batchReviewDialog').open,true);
  assert.match($('batchReviewNotice').textContent,/updated/i);
  app.items[0].outputBase='renamed';
  app.items[0].result.markdown='revised';
  click($,'saveBatchZip');
  assert.equal(downloads.length,0);
  assert.match($('batchReviewRows').textContent,/renamed\/renamed\.md/);
  click($,'closeBatchReview');
  assert.equal($('batchReviewDialog').open,false);
  assert.equal(document.activeElement.id,'downloadAllButton');
  click($,'downloadAllButton');
  click($,'saveBatchZip');
  assert.equal(downloads.length,1);
  const zip=await app.openZip(await downloads[0].blob.arrayBuffer());
  assert.equal(await zip.read('renamed/renamed.md'),'revised');
  assert.equal((await zip.read('slow/slow.md')).trim(),'newly ready');
  assert.ok(![...zip.entries.keys()].some(path=>path.includes('cancel')));
});

test('ZIP review separates a deliberate slide range from partial conversion', async t => {
  const {app,$,dispatch,downloads}=setup(t);
  await app.addFiles([fixture('sample.pptx')]);
  await until(()=>!app.busy);
  $('sourceRange').value='1';
  dispatch($('sourceRange'),'change');
  click($,'applyConversion');
  await until(()=>!app.busy&&app.result?.settings?.range==='1');
  click($,'downloadAllButton');
  const details=$('batchReviewRows').textContent;
  assert.match(details,/Outside selected range: Slides 2/);
  assert.doesNotMatch(details,/Not in the result: Slides 2/);
  assert.match($('batchReviewCount').textContent,/1 to save \(0 partial\)/);
  click($,'saveBatchZip');
  const zip=await app.openZip(await downloads[0].blob.arrayBuffer());
  const md=await zip.read('sample/sample.md');
  assert.match(md,/<!-- Slide 1 -->/);
  assert.doesNotMatch(md,/<!-- Slide 2 -->/);
});


test('a delayed close event cannot discard a batch review that was opened again', async t => {
  const {app,$,window,downloads}=setup(t);
  const delayed=[];
  window.HTMLDialogElement.prototype.close=function(){
    this.open=false;
    delayed.push(()=>this.dispatchEvent(new window.Event('close')));
  };
  await app.addFiles([new File(['ready'],'ready.txt')]);
  await until(()=>!app.busy);
  click($,'downloadAllButton');
  click($,'closeBatchReview');
  click($,'downloadAllButton');
  assert.ok($('batchReviewDialog').open);
  delayed.shift()();
  click($,'saveBatchZip');
  assert.equal(downloads.length,1);
  assert.equal($('batchReviewDialog').open,false);
});

test('batch ZIP normalizes each pending filename before blur and resolves collisions after normalization', async t => {
  const {app, $, dispatch, document, downloads} = setup(t);
  await app.addFiles([new File(['text'], 'one.txt'), fixture('sample.docx'), fixture('sample.pptx')]);
  await until(() => !app.busy);
  const inputs = [['markdown','handout.md'], ['zip','handout.zip'], ['embed','handout-embedded.md']];
  for (const [i,[mode,value]] of inputs.entries()) {
    app.showSelectedItem(app.items[i]);
    $('outputFormat').value = mode;
    dispatch($('outputFormat'), 'change');
    $('outputFilename').value = value;
    dispatch($('outputFilename'));
  }
  click($, 'downloadAllButton');
  const paths = [...document.querySelectorAll('[data-zip-path]')].map(el=>el.textContent);
  assert.deepEqual(paths.filter(name=>name.endsWith('.md')), ['handout/handout.md','handout-2/handout.md','handout-3/handout.md']);
  click($, 'saveBatchZip');
  const zip = await app.openZip(await downloads[0].blob.arrayBuffer());
  assert.deepEqual([...zip.entries.keys()], paths);
  assert.equal(await zip.read(paths[0]), 'text\n');
});
