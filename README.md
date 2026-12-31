# Document to Markdown

[![GitHub Pages](https://github.com/ttomohisa/htmlapps-document-to-markdown/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/ttomohisa/htmlapps-document-to-markdown/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Single HTML](https://img.shields.io/badge/distribution-single%20HTML-0ea5e9)](https://ttomohisa.github.io/htmlapps-document-to-markdown/)

[日本語版 README](README.ja.md)

A single-HTML app that converts DOCX, PPTX, XLSX, PDF, TXT, HTML, CSV, and TSV content to Markdown without uploading selected files to a server.

## 🚀 Live demo

### [Open Document to Markdown on GitHub Pages](https://ttomohisa.github.io/htmlapps-document-to-markdown/)

GitHub Pages delivers the initial HTML. After it loads, document parsing, Markdown generation, preview, and export are processed on your device. The selected documents and generated results are not uploaded by the app.

![Book club notes converted from HTML, with the Markdown editor and preview side by side](assets/screenshot-en.png)

## Features

- **Retry without reselecting** — Retry a failed or cancelled row while keeping its filename and place in the queue.

- **Convert common document formats to Markdown** — Supports DOCX, PPTX, XLSX, PDF, TXT, HTML, CSV, and TSV.
- **Preserve useful document structure** — Extract headings, paragraphs, lists, tables, links, PowerPoint speaker notes, worksheet structure, and other reusable content.
- **See what converted and what did not** — The quality report separates Converted, Check recommended, Not converted, and Partial failure items, with slide, sheet, or page locations where available.
- **Keep embedded images** — DOCX / PPTX images can be exported with relative Markdown paths in a ZIP, or optionally embedded directly into one Markdown file as Base64 data.
- **Process multiple files** — Add up to 20 files with a 300 MB total batch limit and review per-file states.
- **Local runtime with no document upload** — PDF.js and required support assets are embedded in the HTML, and the app uses `connect-src 'none'` at runtime.
- **Japanese / English and mobile-friendly UI** — The same HTML supports both languages and provides File / Markdown / Preview / Info tabs on small screens.

## Quick start

### Use the web demo

Just [open the demo](https://ttomohisa.github.io/htmlapps-document-to-markdown/). No installation or account is required.

### Use a downloaded file

1. Get `index.html` (readable) or `index.self-extract.html` (compressed) from [GitHub Releases](https://github.com/ttomohisa/htmlapps-document-to-markdown/releases) or a build artifact.
2. Open the HTML in a current version of Chrome or Edge.
3. Document conversion runs locally in the browser.

Both HTML variants were tested on Linux with Chromium 159, Firefox 146 and WebKit 26. The checks covered all eight input formats and ZIP export. They did not cover physical phones or Safari on macOS or iOS.

### Build it locally (advanced)

1. Download or clone this repository.
2. Run `build-standalone.bat` on Windows.
3. The pinned dependencies are embedded into `dist/index.html` and `dist/index.self-extract.html`.
4. Copy either generated HTML file wherever you need it.

The template build validates pinned dependencies, single-file output, CSP, runtime network restrictions, unresolved placeholders, and the self-extract payload.

## Usage

1. Select **Choose files**. On a computer you can also drop documents in the dashed area.
2. Files convert in order. Use **Add files** or drop more files on the list.
3. Your selection stays the same when the queue finishes, even if the selected file failed or was cancelled. Select a converted file to edit its Markdown, preview it or check **Info** for missing content. On phones, switch views with the bottom tabs.
4. Edit the output name beside the save controls. If the Markdown references images extracted from the document, choose how to save them. **Copy** always copies the editor text.
5. Use **Review batch ZIP** to check which Markdown and image files will be saved. Partial results are included; failed, cancelled and unfinished files are listed but not saved. Available page, slide and sheet details show what was left out.

Open **? → About this app** at the end of Help for the version, UTC build time, MIT license and third-party notices. This also works offline.

### Editable workspace and conversion settings

The desktop workspace shows the file queue and selected result, with Markdown, Preview, Split and Info views. On phones, the file name, format, Save and Copy stay above the editor and the bottom tabs remain available. At widths from 601 to 999 px, use **Go to result** and **File list** to move between the selected result and file list. Edit Markdown locally, undo/redo recent changes, restore the conversion result, search/replace literal text, and navigate via the outline. Edits are kept separately for each file during the session and are not persisted. The Markdown size follows your edits. Source statistics describe the document at conversion time.

Conversion settings apply to the next files before loading, or to a selected file when you choose Convert again. PDF pages, PowerPoint slides and visible Excel sheets can be selected by original number (for example `1, 3-5`). Non-text files ignore text encoding; formats without numbered units ignore ranges. Explicit text encodings include UTF-8, Shift_JIS, UTF-16LE/BE, EUC-JP and Windows-1252. Options control headings, inline formatting, links, Markdown tables (otherwise TSV code blocks), image references and speaker notes. Default settings preserve previous output. Range saving uses the converted source units; to export edited text, select the text or save the full Markdown. Combined output includes edits and can use source filenames, separators and embedded images; without embedding, images are included in a ZIP with unique paths.

### Save options

Normal output is saved as a `.md` file.

The format selector appears when the edited Markdown references images extracted from a DOCX or PPTX.

- **Markdown only** — Saves only the `.md`. Relative image paths stay in the text; the image files are not saved.
- **ZIP with images** — Saves the Markdown and its referenced images together. Choose this if the destination does not display embedded images.
- **Embed images** — Saves one `-embedded.md` file with Base64 images. The file is larger, and some Markdown readers may not display the embedded images.

These choices do not change the editor text, Copy or range exports. Batch ZIP uses the same base filename as an individual save. Each included document has its own folder with its Markdown and referenced images. If the batch changes while the review is open, the list is updated and you confirm it again.

### Conversion quality report

Document information separates conversion results into four groups:

- **Converted** — Content converted normally.
- **Check recommended** — Approximate or layout-sensitive conversion such as merged cells or complex PDF layout.
- **Not converted** — Detected content such as SmartArt, video, or unsupported embedded objects.
- **Partial failure** — Some content could not be read, while usable content was still preserved.

The app does not present an invented accuracy percentage.

## Publish with GitHub Pages

The repository includes a workflow that builds the standalone HTML and deploys it to GitHub Pages.

1. Open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
2. Push to `main`, or manually run **Deploy standalone app to GitHub Pages** from Actions.
3. After a successful deployment, the app is available at `https://ttomohisa.github.io/htmlapps-document-to-markdown/`.

Each push to `main` rebuilds the standalone artifacts from pinned dependencies and runs the template verification before deployment.

## Development and build layout

```text
.
├─ src/index.template.html       # Application source template
├─ app.config.json               # App metadata and build settings
├─ dependencies.json             # Embedded dependency definitions
├─ dependencies.lock.json        # Pinned versions and hashes
├─ build-standalone.bat          # Windows build entry point
├─ build-standalone.ps1          # Standalone builder
├─ scripts/                      # Validation and self-extract scripts
├─ assets/                       # Favicon and screenshots
└─ dist/
   ├─ index.html                 # Readable standalone build
   └─ index.self-extract.html    # Gzip self-extracting build
```

Edit `src/index.template.html`, not generated files in `dist/`.

## Privacy and runtime network protection

Document to Markdown does not upload selected document content.

- Content Security Policy includes `connect-src 'none'`.
- PDF.js, its worker, and required Japanese CMaps are embedded at build time.
- Scripts inside imported HTML are not executed.
- External links and externally referenced images are not fetched automatically. Preview supports URLs with parentheses and angle-bracket links such as PDF annotations. Word and PowerPoint links with unsafe targets keep their labels.
- Source documents, generated Markdown, and extracted images are not automatically persisted.

The GitHub Pages version requires the initial HTML request. For use with the network fully disconnected, open the generated `dist/index.html` locally.

## Limitations

- PDF conversion uses the extractable text layer. OCR for scanned or image-only PDFs is not supported.
- PDF headings, paragraphs, and reading order are inferred from layout, so complex columns, tables, vertical text, or rotated text may need review.
- Encrypted or password-protected DOCX / PPTX / XLSX files are not supported.
- PPTX charts, SmartArt, video/audio, animations, and some embedded objects are not reconstructed as Markdown.
- XLSX formulas are never executed. Cached results are used when available; otherwise the formula text is preserved.
- Legacy Office formats (`.doc`, `.ppt`, `.xls`), EPUB, OpenDocument formats, and remote URL conversion are not supported.
- Input limits are 100 MB per file, up to 20 files, and 300 MB total.
- Base64-embedded Markdown is larger than the normal Markdown + images ZIP output.

## Dependencies

| Library | Version | License | Purpose |
| --- | ---: | --- | --- |
| PDF.js / pdfjs-dist | 6.2.108 | Apache-2.0 | PDF parsing, text extraction, Japanese CMaps |

DOCX / PPTX / XLSX OOXML parsing, CSV / TSV, HTML conversion, and ZIP export are implemented with browser APIs and application code. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for details.

## Contributing

Bug reports and feature proposals are welcome through GitHub Issues. See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidance.

## License

Copyright © 2026 ttomohisa

Licensed under the [MIT License](LICENSE).

## PR previews and regression checks

Same-repository PRs build a Cloudflare Workers Preview and post its URL when the existing `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets are configured. A separate workflow removes the preview when the PR closes. Missing secrets skip preview creation; a green build alone does not prove a preview exists.

Use Node.js 24 and PowerShell to run `scripts/check-powershell-syntax.ps1` followed by `scripts/check-repository.ps1`. The check installs the locked development-only dependencies under `tests/`, tests conversion and queue behavior, and builds both variants. Normal builds also regenerate the committed `document-to-markdown.html` as an exact copy of `dist/index.html`; never edit it directly.

### Conversion safety

Text input recognizes UTF-8, BOM-marked UTF-16 and falls back to Shift_JIS when UTF-8 is invalid; verify the detected encoding in Document information. Tables exceeding two million expanded cells are rejected to protect device memory. Very long previews are shortened without shortening the saved Markdown. Unsupported Word parts and PDF pages without extractable text are reported. CSV/TSV checks cancellation during parsing and row conversion; PPTX and XLSX check between slides and sheets. DOCX checks between document blocks; HTML checks between structural blocks. Individual large tables, XML parsing and deeply nested inline elements can still take time.

Local previews show supported embedded raster images (up to 100 unique images and 32 MiB of source image bytes); other images remain placeholders. Releases are created from verified main-branch builds when the version changes.

### Export and reconversion limits

During reconversion you can read the previous result in Markdown, Preview and Info. Your edits and history are replaced only when reconversion succeeds. ZIP exports are capped at 512 MiB and embedded Markdown at an estimated 64 million UTF-16 code units. Markdown rendering varies across readers. Opening an external link manually initiates a browser request.

## Version and licensing

In Help, open **About this app** for the version, UTC build time, full app license and source address. This works even in a saved HTML file with no connection. **Copy version info** includes the app name, version, build time, build type (`readable` or `self-extract`) and source revision when available. It excludes filenames and document content. If the browser blocks clipboard access, copy the selected text manually. Open **Bundled licenses and credits** for the original third-party terms.
