'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { launch, config, until } = require('./app-harness.cjs');
const { dependencies } = require('../dependencies.json');
const manifest = { generatedAtUtc: '2026-02-03T04:05:06.1234567Z', dependencies };

test('About is last in Help and reflects the actual build and dependencies in either language', t => {
  const { document } = launch(t, 'ja', manifest);
  const about = document.querySelector('#helpDialog .dialog-body').lastElementChild;
  assert.equal(about.localName, 'details');
  assert.equal(about.open, false);
  for (const title of ['アプリ情報', 'About this app', 'アプリ情報']) {
    assert.equal(about.querySelector('summary').textContent.trim(), title);
    assert.ok(about.querySelector('summary svg.about-icon'));
    for (const [id, value] of Object.entries({
      buildVersion: config.version, builtAt: '2026-02-03 04:05 UTC', dependencyCount: String(dependencies.length)
    })) {
      assert.equal(document.querySelectorAll('#' + id).length, 1);
      assert.equal(about.querySelector('#' + id).textContent, value);
    }
    assert.match(about.querySelector('dl').textContent, /MIT License/);
    for (const dependency of dependencies) {
      for (const key of ['package', 'version', 'license']) assert.ok(about.textContent.includes(dependency[key]));
    }
    document.querySelector('#languageButton').click();
  }
});

test('license texts stay available offline and separate app and third-party terms', t => {
  const { document } = launch(t, 'en', manifest);
  const about = document.querySelector('#helpDialog .build-details');
  const license = fs.readFileSync(path.join(__dirname, '..', 'LICENSE'), 'utf8').trim();
  assert.equal(about.querySelector('.license-text')?.textContent.trim(), license);
  assert.match(about.textContent, /Mozilla Foundation/);
  assert.match(about.textContent, /END OF TERMS AND CONDITIONS/);
  assert.match(about.textContent, /Adobe Systems Incorporated/);
});

test('absent or invalid build time never fabricates a date or prevents initialization', t => {
  for (const generatedAtUtc of [undefined, 'bad date']) {
    const { document } = launch(t, 'en', { generatedAtUtc, dependencies: [] });
    assert.equal(document.querySelector('#builtAt').textContent, '—');
    assert.equal(document.querySelector('#dependencyCount').textContent, '0');
  }
});

test('Help resets its scroll and disclosures on reopen, ignoring clicks on inner controls', t => {
  const { document, window } = launch(t);
  const dialog = document.querySelector('#helpDialog');
  const body = dialog.querySelector('.dialog-body');
  const about = body.lastElementChild;
  document.querySelector('#helpButton').click();
  about.querySelector('summary').click();
  assert.equal(dialog.open, true);
  assert.equal(about.open, true);
  body.scrollTop = 500;
  dialog.dispatchEvent(new window.MouseEvent('click', { clientX: 10, clientY: 10 }));
  assert.equal(dialog.open, false);
  document.querySelector('#helpButton').click();
  assert.equal(body.scrollTop, 0);
  assert.equal(about.open, false);
});

test('file selection has one visible keyboard entry and the queue reports its size only once', async t => {
  const { document, app } = launch(t);
  const picker = document.querySelector('#fileInput');
  assert.ok(picker.hidden || picker.tabIndex < 0);
  assert.ok(picker.multiple && picker.accept.includes('.docx') && picker.accept.includes('.tsv'));
  await app.addFiles([new File(['note'], 'note.txt')]);
  await until(() => !app.busy);
  const filePage = document.querySelector('#filePage');
  const status = filePage.querySelector('#statusPill');
  assert.match(status.textContent, /^1 file · /);
  assert.equal(filePage.textContent.split(status.textContent).length - 1, 1);
  await app.addFiles([new File(['more'], 'more.txt')]);
  await until(() => !app.busy);
  assert.match(status.textContent, /^2 files · /);
});

test('editing an export name does not replace the next file button during the click', async t => {
  const { app, document } = launch(t);
  await app.addFiles([new File(['alpha'], 'first.txt'), new File(['beta'], 'second.txt')]);
  await until(() => !app.busy);
  const name = document.querySelector('#outputFilename');
  name.focus();
  name.value = 'report.md';
  const next = document.querySelectorAll('.queue-main')[1];
  next.focus();
  assert.equal(next.isConnected, true);
  next.click();
  assert.equal(app.result.markdown.trim(), 'beta');
  assert.equal(app.items[0].outputBase, 'report');
});

test('keyboard focus follows the selected file across queue updates and removals', async t => {
  const { app, document } = launch(t);
  await app.addFiles([new File(['alpha'], 'first.txt'), new File(['beta'], 'second.txt')]);
  await until(() => !app.busy);
  const next = document.querySelectorAll('.queue-main')[1];
  next.focus();
  next.click();
  assert.equal(document.activeElement, document.querySelector('.is-selected .queue-main'));
  const remove = document.querySelector('.is-selected [data-remove-item]');
  remove.focus();
  remove.click();
  assert.equal(document.activeElement, document.querySelector('.queue-main'));
  const last = document.querySelector('[data-remove-item]');
  last.focus();
  last.click();
  assert.equal(document.activeElement, document.querySelector('#chooseButton'));
});
