'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { launch, until } = require('./app-harness.cjs');

test('finishing the queue keeps the initially selected failure and its explanation', async t => {
  const { app, document } = launch(t);
  await app.addFiles([new File(['bad'], 'bad.exe'), new File(['good'], 'good.txt')]);
  await until(() => !app.busy);
  assert.equal(app.items[1].status, 'done');
  assert.equal(document.querySelector('.is-selected .file-name').textContent, 'bad.exe');
  assert.equal(document.querySelector('#errorBox').classList.contains('hidden'), false);
  assert.equal(document.querySelector('#mobilePreview').disabled, true);
  assert.match(document.querySelector('#errorBox').textContent, /not supported/);
  document.querySelector('#languageButton').click();
  assert.match(document.querySelector('#errorBox').textContent, /対応していません/);
  assert.equal(app.result, null);
  document.querySelectorAll('.queue-main')[1].click();
  assert.equal(app.result.markdown.trim(), 'good');
});

test('a selected cancellation stays selected when a different file finishes', async t => {
  const { app, document } = launch(t);
  const pending = Promise.withResolvers();
  await app.addFiles([{ name:'first.txt', size:2, text:()=>pending.promise }, new File(['skip'], 'second.txt')]);
  document.querySelectorAll('.queue-main')[1].click();
  app.cancelItem(app.items[1].id);
  pending.resolve('OK');
  await until(() => !app.busy);
  assert.equal(document.querySelector('.is-selected .queue-state').dataset.state, 'cancelled');
  assert.equal(app.result, null);
  assert.ok(document.querySelector('.is-selected [data-retry-item]'));
});

for (const outcome of ['success', 'failure', 'cancellation']) {
  test('reconversion keeps the previous views and history until ' + outcome, async t => {
    const { app, document, window } = launch(t);
    const $ = id => document.getElementById(id);
    const pending = Promise.withResolvers();
    let reads = 0;
    await app.addFiles([{ name:'memo.txt', size:6, text:async()=>++reads===1?'Before':pending.promise }, new File(['Other'], 'other.txt')]);
    await until(() => !app.busy);
    const item = app.items[0], before = item.result, editor = $('markdownOutput');
    for (const text of ['Edited once', 'Edited twice']) {
      editor.value = text;
      editor.dispatchEvent(new window.Event('input'));
    }
    $('editUndo').click();
    $('findText').value = 'Edited';
    $('applyConversion').click();
    assert.equal($('appConfirmDialog').open, true);
    $('appConfirmOk').click();
    await until(() => reads === 2);
    assert.equal(item.status, 'processing');
    assert.equal(app.result, before);
    assert.equal(editor.value, 'Edited once');
    assert.equal(editor.readOnly, true);
    assert.equal($('previewSurface').textContent, 'Edited once');
    assert.match($('infoContent').textContent, /memo\.txt/);
    for (const id of ['mobileMarkdown','mobilePreview','mobileInfo']) assert.equal($(id).disabled, false, id);
    for (const id of ['replaceOne','replaceAll','editReset','editUndo','editRedo','combineButton']) assert.equal($(id).disabled, true, id);
    editor.dispatchEvent(new window.KeyboardEvent('keydown', {ctrlKey:true, key:'z'}));
    assert.deepEqual([...item.undoStack], ['Before\n']);
    assert.deepEqual([...item.redoStack], ['Edited twice']);
    $('downloadAllButton').click();
    assert.match($('batchExcludedCounts').textContent, /1 unfinished/);
    assert.deepEqual([...document.querySelectorAll('[data-zip-path]')].map(el=>el.textContent), ['other/other.md']);
    $('cancelBatchReview').click();
    app.showSelectedItem(app.items[1]);
    assert.equal(editor.readOnly, false);
    app.showSelectedItem(item);
    assert.equal(editor.readOnly, true);
    if (outcome === 'cancellation') app.cancelItem(item.id);
    pending.resolve(outcome === 'failure' ? '' : 'Converted');
    await until(() => !app.busy);
    assert.equal(editor.readOnly, false);
    assert.equal(item.status, 'done');
    assert.equal($('combineButton').disabled, false);
    if (outcome === 'success') {
      assert.equal(app.result.markdown, 'Converted\n');
      assert.equal(item.originalMarkdown, 'Converted\n');
      assert.equal(item.undoStack.length + item.redoStack.length, 0);
    } else {
      assert.equal(!!item.error, outcome === 'failure');
      assert.equal(app.result, before);
      assert.equal(editor.value, 'Edited once');
      $('editRedo').click();
      assert.equal(editor.value, 'Edited twice');
      $('editUndo').click();
      $('editUndo').click();
      assert.equal(editor.value, 'Before\n');
    }
  });
}

test('cancelling a queued reconversion immediately restores editing without waiting for another file', async t => {
  const { app, document } = launch(t);
  const pending = Promise.withResolvers();
  await app.addFiles([new File(['Ready'], 'ready.txt')]);
  await until(() => !app.busy);
  await app.addFiles([{ name:'slow.txt', size:2, text:()=>pending.promise }]);
  const item = app.items[0], result = item.result;
  document.querySelector('#applyConversion').click();
  assert.equal(item.status, 'queued');
  assert.equal(app.result, result);
  assert.equal(document.querySelector('#markdownOutput').readOnly, true);
  app.cancelItem(item.id);
  assert.equal(item.status, 'done');
  assert.equal(document.querySelector('#markdownOutput').readOnly, false);
  pending.resolve('OK');
  await until(() => !app.busy);
  assert.equal(app.result, result);
});
