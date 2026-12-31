'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'src/index.template.html'), 'utf8');
const config = JSON.parse(fs.readFileSync(path.join(root, 'app.config.json'), 'utf8'));
function launch(t, language = 'en', manifest = { dependencies: [] }, source = html) {
  const messages = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', error => messages.push(error));
  const dom = new JSDOM(source, { url: 'https://local.test/', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole });
  const { window } = dom;
  Object.assign(window, { Blob, File, Response, TextEncoder, TextDecoder, DecompressionStream });
  window.URL.createObjectURL = URL.createObjectURL;
  window.URL.revokeObjectURL = URL.revokeObjectURL;
  window.matchMedia = () => ({ matches: false, addEventListener() {} });
  window.HTMLElement.prototype.scrollIntoView = function () {};
  window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  window.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new window.Event('close')); };
  Object.defineProperty(window.navigator, 'language', { value: language });
  let script = window.document.querySelector('script:not([src])').textContent
    .replace('__APP_CONFIG_JSON__', JSON.stringify(config))
    .replace('__BUILD_MANIFEST_JSON__', JSON.stringify(manifest))
    .replace('__EMBEDDED_ASSET_BUNDLE_JSON__', '{}');
  script = script.replace(/\}\)\(\);\s*$/, `window.testApp = { setPdfModule(module) { pdfjsModulePromise = Promise.resolve(module); }, convertFile, decodeTextFile, parseUnitRange, transformOutput, buildStoredZip, checkEmbeddedLimit, selectPartialOutput, combineResults, xlsxSerialDate, xlsxCellValue, renderXlsxWorksheet, docxToMarkdown, parseXml, parseDocxStyles, parseDocxNumbering, docxParagraphInfo, renderDocxBlocks, addFiles, cancelItem, resetSession, removeItem, processQueue, showSelectedItem, normalizedFilenameBase, markdownToSafeHtml, openZip, downloadAllResults, downloadMarkdown, get items() { return batchItems; }, get result() { return currentResult; }, get busy() { return processingQueue; } }; })();`);
  window.eval(script);
  window.eval(window.document.querySelector('script[data-bk-info-actions]').textContent);
  if (t) t.after(() => window.close());
  return { window, document: window.document, app: window.testApp, messages };
}
// The committed root copy works in a fresh checkout and is rebuilt by check-repository.
function launchBuilt(t, language) {
  const source = fs.readFileSync(path.join(root, 'document-to-markdown.html'), 'utf8');
  return launch(t, language, undefined, source);
}
function fixture(name) { return new File([fs.readFileSync(path.join(__dirname, 'fixtures', name))], name); }
async function until(predicate) {
  const deadline = Date.now() + 5000;
  while (!predicate()) { if (Date.now() > deadline) throw new Error('Timed out waiting for app state'); await new Promise(resolve => setTimeout(resolve, 10)); }
}
const plain = value => JSON.parse(JSON.stringify(value));
module.exports = { launch, launchBuilt, fixture, until, plain, html, config };
