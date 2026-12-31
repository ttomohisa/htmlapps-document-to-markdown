'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { launch, fixture } = require('./app-harness.cjs');

test('preview consumes balanced destinations, including rejected links and remote images', t => {
  const { app, document } = launch(t);
  const preview = document.createElement('div');
  preview.innerHTML = app.markdownToSafeHtml(
    '[Wiki](https://example.test/Foo_(bar)) and [nested](./a(b(c)d)?x=1&y=2). ' +
    '[x](javascript:alert(1))![pic](https://example.test/pic_(1).png)'
  );
  assert.deepEqual([...preview.querySelectorAll('a')].map(a => a.getAttribute('href')),
    ['https://example.test/Foo_(bar)', './a(b(c)d)?x=1&y=2']);
  assert.equal(preview.querySelector('[data-preview-image]').dataset.previewImage, 'https://example.test/pic_(1).png');
  assert.equal(preview.querySelector('img'), null);
  assert.match(preview.textContent, /^Wiki and nested\. x/);
  assert.equal(app.markdownToSafeHtml('[x](javascript:alert(1))'), '<p><span>x</span></p>');
  assert.equal(app.markdownToSafeHtml('[unfinished](https://example.test/(open)'), '<p>[unfinished](https://example.test/(open)</p>');
});

test('preview understands the encoded closing parentheses emitted by document conversion', async t => {
  const { app, document } = launch(t);
  const result = await app.convertFile(new File(['<a href="https://example.test/a(b)/c(d)">Wiki</a>'], 'wiki.html'));
  const preview = document.createElement('div');
  preview.innerHTML = app.markdownToSafeHtml(result.markdown);
  assert.equal(preview.querySelector('a').getAttribute('href'), 'https://example.test/a(b%29/c(d%29');
  assert.equal(preview.textContent, 'Wiki');
});

test('preview limits angle autolinks to supported schemes and leaves code and HTML inert', t => {
  const { app, document } = launch(t);
  const preview = document.createElement('div');
  const urls = ['https://example.test/p(a)?q=A&B=2', 'http://example.test/', 'mailto:a@example.test'];
  preview.innerHTML = app.markdownToSafeHtml(
    urls.map(url => '- <' + url + '>').join('\n') +
    '\n\n<javascript:alert(1)> <file:///notes> <b>text</b> `<https://example.test/code>`\n\n```\n<https://example.test/pre>\n```'
  );
  assert.deepEqual([...preview.querySelectorAll('a')].map(a => a.getAttribute('href')), urls);
  for (const anchor of preview.querySelectorAll('a')) {
    assert.equal(anchor.textContent, anchor.getAttribute('href'));
    assert.equal(anchor.target, '_blank');
    assert.ok(anchor.relList.contains('noopener') && anchor.relList.contains('noreferrer'));
  }
  assert.equal(preview.querySelector('b, code a'), null);
  assert.match(preview.textContent, /<javascript:alert\(1\)> <file:\/\/\/notes> <b>text<\/b>/);
});

function officeFile(app, name, parts) {
  const entries = Object.entries(parts).map(([path, text]) => ({ path, bytes: new TextEncoder().encode(text) }));
  return new File([app.buildStoredZip(entries)], name);
}

test('Word block wrappers preserve order and emit only one alternate representation', async t => {
  const { app } = launch(t);
  const paragraph = text => '<w:p><w:r><w:t>' + text + '</w:t></w:r></w:p>';
  const body = '<w:body xmlns:w="urn:word" xmlns:mc="urn:compatibility">' +
    '<w:smartTag>' + paragraph('First') + '</w:smartTag>' +
    '<mc:AlternateContent><mc:Choice Requires="unsupported">' + paragraph('Duplicate') + '</mc:Choice>' +
    '<mc:Fallback><w:sdt><w:sdtContent>' + paragraph('Second') + '</w:sdtContent></w:sdt></mc:Fallback></mc:AlternateContent>' +
    '<mc:AlternateContent><mc:Choice>' + paragraph('Third') + '</mc:Choice><mc:Choice>' + paragraph('Duplicate') + '</mc:Choice></mc:AlternateContent>' +
    '<mc:AlternateContent><mc:Choice>' + paragraph('Fourth') + '</mc:Choice><mc:Fallback/></mc:AlternateContent>' +
    '</w:body>';
  const stats = { paragraphs: 0 };
  const expected = 'First\n\nSecond\n\nThird\n\nFourth';
  assert.equal(app.renderDocxBlocks(app.parseXml(body).documentElement, { stats, warnings: [] }).trim(), expected);
  assert.equal(stats.paragraphs, 4);
  const result = await app.convertFile(officeFile(app, 'wrappers.docx', { 'word/document.xml': body }));
  assert.equal(result.markdown.trim(), expected);
  assert.equal(result.stats.paragraphs, 4);
});

test('unsupported Word blocks are reported without dropping surrounding content', async t => {
  const { app } = launch(t);
  const body = '<w:body xmlns:w="urn:word"><w:p><w:r><w:t>Body</w:t></w:r></w:p>' +
    '<w:unknown><w:p><w:r><w:t>Unsupported</w:t></w:r></w:p></w:unknown><w:sectPr/></w:body>';
  const result = await app.convertFile(officeFile(app, 'unknown.docx', { 'word/document.xml': body }));
  assert.equal(result.markdown.trim(), 'Body');
  assert.ok(result.quality.entries.some(e => e.severity === 'omitted' && e.key === 'warnDocxBlocks'));
});

for (const [name, relationships] of [
  ['sample.docx', 'word/_rels/document.xml.rels'],
  ['sample.pptx', 'ppt/slides/_rels/slide1.xml.rels']
]) {
  test(name + ' retains the label but omits unsafe targets from Markdown and link counts', async t => {
    const { app } = launch(t);
    const original = await app.openZip(await fixture(name).arrayBuffer());
    const entries = [];
    for (const path of original.entries.keys()) {
      if (path.endsWith('/')) continue;
      let bytes = await original.read(path, false);
      if (path === relationships) {
        const xml = new TextDecoder().decode(bytes).replace('https://example.com/', 'JavaScript:alert(1)');
        bytes = new TextEncoder().encode(xml);
      }
      entries.push({ path, bytes });
    }
    const result = await app.convertFile(new File([app.buildStoredZip(entries)], name));
    assert.match(result.markdown, /^Example$/m);
    assert.doesNotMatch(result.markdown, /javascript:/i);
    assert.equal(result.stats.links, 0);
    assert.ok(result.quality.entries.some(e => e.severity === 'omitted' && e.key === 'warnUnsafeLink'));
  });
}

test('Word preserves bookmarks and mailto links while filtering unsafe external images', async t => {
  const { app } = launch(t);
  const file = officeFile(app, 'links.docx', {
    'word/document.xml': '<w:body xmlns:w="urn:word" xmlns:r="urn:relationships"><w:p>' +
      '<w:hyperlink w:anchor="Chapter"><w:r><w:t>Top</w:t></w:r></w:hyperlink>' +
      '<w:hyperlink r:id="mail"><w:r><w:t>Mail</w:t></w:r></w:hyperlink>' +
      '<w:r><w:drawing><w:docPr descr="Photo"/><w:blip r:link="photo"/></w:drawing></w:r>' +
      '</w:p></w:body>',
    'word/_rels/document.xml.rels': '<Relationships>' +
      '<Relationship Id="mail" Type="rel/hyperlink" Target="mailto:user@example.test" TargetMode="External"/>' +
      '<Relationship Id="photo" Type="rel/image" Target="file:///local.png" TargetMode="External"/>' +
      '</Relationships>'
  });
  const result = await app.convertFile(file);
  assert.equal(result.markdown.trim(), '[Top](#Chapter)[Mail](mailto:user@example.test)Photo');
  assert.equal(result.stats.links, 2);
  assert.ok(result.warnings.includes('warnUnsafeLink'));
});
