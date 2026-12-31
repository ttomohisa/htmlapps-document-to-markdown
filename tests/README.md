# Test fixtures

`fixtures/sample.docx` is a deterministic local DOCX fixture for v0.2.0 conversion checks. It covers:

- Japanese Heading 1
- normal, bold, and italic runs
- unordered and nested ordered numbering
- an external hyperlink
- a two-column table with a merge marker for warning coverage
- one embedded PNG under `word/media/`, referenced from the main document with a DrawingML relationship

`fixtures/sample.expected.md` records the intended Markdown shape. The expected Markdown includes `![docx-sample-image.png](images/image-001.png)`. The extracted PNG must match the embedded package bytes exactly. The fixture intentionally triggers merged-cell and external-link warnings.

`fixtures/sample.pptx` is a deterministic PowerPoint fixture for v0.3.0 conversion checks. It covers:

- two slides in presentation order
- slide titles and content-placeholder text
- inherited bullet levels
- an external hyperlink
- a two-column table
- Speaker Notes on both slides
- one embedded PNG under `ppt/media/`
- one chart under `ppt/charts/` for warning coverage

`fixtures/sample.pptx.expected.md` records the intended Markdown shape. The expected Markdown includes `![pptx-sample-image.png](images/image-001.png)`. The extracted PNG must match the embedded package bytes exactly. The fixture intentionally triggers chart and external-link warnings.


`fixtures/sample.xlsx` is a deterministic Excel fixture for v0.4.0 conversion checks. It covers:

- two visible worksheets in workbook order
- one hidden worksheet
- shared strings, numbers, booleans, and Excel serial dates
- one cached formula result and one formula without a cached result
- merged cells
- drawing/image, comment, and external-link entries for warning coverage

`fixtures/sample.xlsx.expected.md` records the intended Markdown shape. The fixture intentionally triggers hidden-sheet, merged-cell, drawing, comment, external-link, and uncached-formula warnings.


`fixtures/sample.pdf` is the deterministic v0.5.0 text-PDF fixture (retained for v0.8.0 regression). It covers:

- three pages in source order
- large-font heading inference
- paragraphs and list prefixes
- table-like positioned text
- an external link annotation
- rotated text
- a two-column test page
- Japanese CID text for the embedded Japanese CMap path

`fixtures/sample.pdf.expected.md` records the current intended Markdown output.

`fixtures/scanned.pdf` is an image-only PDF and must fail with the explicit OCR-not-supported message rather than producing an empty successful conversion.

## v0.6.0 partial-conversion fixtures

`fixtures/partial.pptx` is derived from the deterministic PPTX fixture with slide 2 deliberately removed from the package. The converter must keep slide 1, return a partial result, and identify **Slide 2** in the Partial failure section.

`fixtures/partial.xlsx` is derived from the deterministic XLSX fixture with the visible `Dates & Formulas` worksheet deliberately removed. The converter must keep the readable worksheet, return a partial result, and identify **Sheet “Dates & Formulas”** in the Partial failure section.

The PDF.js tests compare the standard text API with reader-only streams, preserve the XFA path, check reader cleanup and distinguish a read error from a page containing no text.

## Automated app regressions (v1.0.1)

Run `npm ci --ignore-scripts` then `npm test` in this directory with Node.js 24. The repository check runs both commands too. The harness evaluates the inline app and version-copy scripts in jsdom, with native Node File/Blob/decompression APIs. Most tests use the source template. The offline metadata and license checks use the generated root HTML, so rebuild after changing the template or build inputs. The harness does not execute imported document scripts or load external assets. Browser-native PDF, picker, download and layout behavior require the separate browser acceptance pass.

`fixtures/style-lists.docx` is a synthetic Word document using the built-in ListBullet style. It reproduces the previously flattened style-inherited bullets. The suite also covers basedOn inheritance, direct overrides and numId zero, existing DOCX/PPTX/XLSX fixtures, text formats, invalid files, partial conversions, cancellation/retry, stale-work reset, byte-preserved images, exact Markdown saves, duplicate-name batch ZIPs, and localized headers.

## v1.1.0 regressions

The Node.js 24 suite covers source ranges, text encoding override, edit history, search/replace, partial and combined exports, range pickers, accessible SVG controls, reconversion rollback, malformed CSV and ZIP integrity/export bounds. The PR Chromium workflow checks both generated variants at multiple desktop/mobile sizes in Japanese and English, including offline Office/PDF fixtures, mobile editing and saving, PDF ranges and combined export. The README screenshots use synthetic book club notes in the current interface.

The shell checks cover the localized title, native picker keyboard path, a single queue total, focus on file changes, Help reopening and offline notices. After building, run `node --test tests/icon-brand.test.mjs` to check the shipped artwork, including the viewBox from PR #8, against both the source SVG and embedded copies. Run `node scripts/mobile-help.browser.cjs` with Playwright and Chromium installed to exercise the generated HTML and root copy.

## v1.1.1 save and batch checks

The export review unit tests compare the visible planned ZIP paths with actual entries and bytes. They check duplicate names, partial and hidden Office units, excluded states, snapshot refresh, filename and format persistence and image references that disappear after editing. `scripts/export-review.browser.cjs` runs via `scripts/mobile-help.browser.cjs`; it checks all three export modes, modal cancel and save, and file/result navigation on the 601–999px layout.
