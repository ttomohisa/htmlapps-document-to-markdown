'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const importMetaDir = __dirname;

const root = path.resolve(importMetaDir, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const dependencies = JSON.parse(read('dependencies.json'));
const worker = dependencies.dependencies.find(dependency => dependency.id === 'pdfjs').assets.find(asset => asset.key === 'worker');

test('PDF.js worker-named module declares its actual main-thread execution context', () => {
  assert.equal(worker.executionContext, 'main-thread');
  const schema = JSON.parse(read('schemas/dependencies.schema.json'));
  assert.deepEqual(schema.properties.dependencies.items.properties.assets.items.properties.executionContext.enum, ['main-thread', 'worker']);
});

test('PDF.js initialization imports WorkerMessageHandler in-thread without creating a Worker', async () => {
  const source = read('src/index.template.html');
  const initializer = source.match(/async function ensurePdfJs\(\)\{[^\n]+/)[0];
  const calls = [];
  const handler = {};
  const pdfjs = { GlobalWorkerOptions: { workerPort: 'unset' } };
  const context = vm.createContext({
    Worker: function () { throw new Error('A real Worker is incompatible with the main-thread declaration'); },
    StandaloneAssets: {
      has: () => true,
      async importModule(id, key) {
        calls.push([id, key]);
        if (key === 'worker') return { WorkerMessageHandler: handler };
        assert.equal(context.pdfjsWorker.WorkerMessageHandler, handler);
        return pdfjs;
      }
    }
  });
  vm.runInContext(`let pdfjsModule=null;let pdfjsModulePromise=null;${initializer};globalThis.initialize=ensurePdfJs;`, context);
  assert.equal(await context.initialize(), pdfjs);
  assert.equal(pdfjs.GlobalWorkerOptions.workerPort, null);
  assert.deepEqual(calls, [['pdfjs', 'worker'], ['pdfjs', 'main']]);
});

const { launch, fixture } = require('./app-harness.cjs');

function pdfReader(t, options = {}) {
  const { window, app } = launch(t);
  const calls = [];
  const items = ['First line', 'Second line'].map((str, index) => ({
    str, transform: [12, 0, 0, 12, 20, 200 - index * 20], width: 30, height: 12
  }));
  window.ReadableStream = options.asyncIterator ? ReadableStream : class ReaderOnlyStream {};
  const page = {
    isPureXfa: options.xfa,
    getViewport: () => ({ width: 600 }),
    getAnnotations: async () => options.annotations || [],
    async getTextContent() {
      calls.push('normal');
      if (options.fail || !(options.asyncIterator || options.xfa)) throw new TypeError('Cannot read text');
      return { items };
    },
    streamTextContent() {
      calls.push('stream');
      const chunks = options.empty ? [] : items.map(item => ({ items: [item] }));
      return { getReader: () => ({
        async read() {
          if (options.fail) throw new Error('Cannot read page');
          return chunks.length ? { done: false, value: chunks.shift() } : { done: true };
        },
        releaseLock() { calls.push('release'); }
      }) };
    }
  };
  app.setPdfModule({ getDocument: () => ({
    promise: Promise.resolve({ numPages: 1, getPage: async () => page }),
    async destroy() { calls.push('destroy'); }
  }) });
  return { calls, app, window, convert: () => app.convertFile(fixture('sample.pdf')) };
}

test('PDF streams without async iteration preserve the usual text across chunks and release the reader', async t => {
  const regular = pdfReader(t, { asyncIterator: true });
  const fallback = pdfReader(t);
  const result = await fallback.convert();
  assert.match(result.markdown, /First line[\s\S]*Second line/);
  assert.equal(result.markdown, (await regular.convert()).markdown);
  assert.deepEqual(regular.calls, ['normal', 'destroy']);
  assert.deepEqual(fallback.calls, ['stream', 'release', 'destroy']);
});

test('the XFA path uses the built-in text API even without stream iteration', async t => {
  const xfa = pdfReader(t, { xfa: true });
  assert.match((await xfa.convert()).markdown, /First line/);
  assert.deepEqual(xfa.calls, ['normal', 'destroy']);
});

test('a failed PDF reader is not reported as a scan or retried; only a readable empty page has no text', async t => {
  for (const asyncIterator of [false, true]) {
    const broken = pdfReader(t, { asyncIterator, fail: true });
    await assert.rejects(broken.convert, /PDF_INVALID/);
    assert.deepEqual(broken.calls, asyncIterator ? ['normal', 'destroy'] : ['stream', 'release', 'destroy']);
  }
  const scan = pdfReader(t, { empty: true });
  await assert.rejects(scan.convert, /PDF_NO_TEXT/);
  assert.deepEqual(scan.calls, ['stream', 'release', 'destroy']);
});

test('PDF link annotations become preview links and page progress is announced', async t => {
  const url = 'https://example.test/help_(reference)';
  const reader = pdfReader(t, { annotations: [{subtype:'Link', url}] });
  const { document } = reader.window;
  assert.ok(document.querySelector('#processingText').closest('[aria-live="polite"]'));
  const result = await reader.convert();
  assert.ok(result.markdown.includes('- <' + url + '>'));
  const preview = document.createElement('div');
  preview.innerHTML = reader.app.markdownToSafeHtml(result.markdown);
  assert.equal(preview.querySelector('li a').getAttribute('href'), url);
});
