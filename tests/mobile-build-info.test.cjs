'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { launch, launchBuilt, config, until, html } = require('./app-harness.cjs');
const { dependencies } = require('../dependencies.json');
const { bundled } = require('../src/app-info.json');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8').replace(/\r\n/g, '\n').trim();
const builtAt = window => window.StandaloneAssets.manifest.generatedAtUtc.slice(0, 16).replace('T', ' ') + ' UTC';

test('About is last in Help and reflects the actual build and dependencies in either language', t => {
  const { document, window } = launchBuilt(t, 'ja');
  const about = document.querySelector('#helpDialog .dialog-body').lastElementChild;
  assert.equal(about.localName, 'details');
  assert.equal(about.open, false);
  for (const title of ['アプリ情報', 'About this app', 'アプリ情報']) {
    assert.equal(about.querySelector('summary').textContent.trim(), title);
    assert.ok(about.querySelector('summary svg.about-icon'));
    for (const [id, value] of Object.entries({
      buildVersion: config.version, builtAt: builtAt(window), dependencyCount: String(dependencies.length)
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

test('built Help contains each canonical license exactly once with no unresolved build markers', t => {
  const { document } = launchBuilt(t);
  assert.doesNotMatch(read('document-to-markdown.html'), /<!--BK:/);
  const about = document.querySelector('[data-bk-about]');
  const license = read('LICENSE');
  assert.ok(html.includes('<!--BK:ORIGINAL-->') && html.includes('<!--BK:NOTICES-->'));
  assert.equal(about.querySelector('[data-bk-license] pre').textContent, license);
  assert.equal(about.querySelector('[data-bk-notices] > pre').textContent, read('THIRD_PARTY_NOTICES.md'));
  assert.match(about.textContent, /Copyright 2024 Mozilla Foundation/);
  const originals = [...about.querySelectorAll('[data-bk-notices] details pre')];
  assert.deepEqual(originals.map(pre => pre.textContent), bundled.map(entry => read(entry.file)));
  assert.equal(about.querySelectorAll('pre').length, bundled.length + 2);
  for (const text of [license, ...bundled.map(entry => read(entry.file))]) {
    assert.equal(about.textContent.split(text).length, 2);
    assert.ok(!html.includes(text));
  }
});

test('version copy uses only public build fields, even with private input and edited filenames', async t => {
  const { document, window, app } = launchBuilt(t, 'en');
  const writes = [];
  window.navigator.clipboard = { async writeText(value) { writes.push(value); } };
  await app.addFiles([new File(['Private body'], 'Private document.txt')]);
  await until(() => !app.busy);
  document.querySelector('#outputFilename').value = 'private-name';
  document.querySelector('#helpButton').click();
  document.querySelector('[data-bk-about] > summary').click();
  const info = document.querySelector('[data-bk-info]');
  assert.equal(info.dataset.variant, 'readable');
  assert.match(info.dataset.revision, /^(?:[a-f0-9]{40})?$/);
  const expected = [config.name, 'v' + config.version, builtAt(window), 'readable'];
  for (const revision of ['a'.repeat(40), '']) {
    info.dataset.revision = revision;
    info.querySelector('[data-bk-copy]').click();
    await until(() => info.querySelector('[role="status"]').textContent === 'Copied');
    assert.equal(writes.shift(), [...expected, revision].filter(Boolean).join(' / '));
    assert.ok(info.querySelector('[data-bk-select]').hidden);
  }
});

test('clipboard rejection offers the same selected text for manual copy and clears it on close', async t => {
  const { document, window } = launchBuilt(t, 'ja');
  let attempted;
  window.navigator.clipboard = { async writeText(value) { attempted = value; throw new Error('denied'); } };
  document.querySelector('#helpButton').click();
  document.querySelector('[data-bk-about] > summary').click();
  const info = document.querySelector('[data-bk-info]');
  const manual = info.querySelector('[data-bk-select]');
  info.querySelector('[data-bk-copy]').click();
  await until(() => !manual.hidden);
  assert.equal(attempted, [config.name, 'v' + config.version, builtAt(window), 'readable', info.dataset.revision].filter(Boolean).join(' / '));
  assert.equal(manual.value, attempted);
  assert.ok(manual.readOnly);
  assert.equal(manual.getAttribute('aria-label'), 'バージョン情報');
  assert.equal(document.activeElement, manual);
  assert.deepEqual([manual.selectionStart,manual.selectionEnd], [0, attempted.length]);
  document.querySelector('#closeHelpButton').click();
  assert.ok(manual.hidden);
  assert.equal(manual.value, '');
  assert.equal(info.querySelector('[role="status"]').textContent, '');
});
