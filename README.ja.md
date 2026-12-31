# Document to Markdown

[![GitHub Pages](https://github.com/ttomohisa/htmlapps-document-to-markdown/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/ttomohisa/htmlapps-document-to-markdown/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Single HTML](https://img.shields.io/badge/distribution-single%20HTML-0ea5e9)](https://ttomohisa.github.io/htmlapps-document-to-markdown/)

[English README](README.md)

DOCX・PPTX・XLSX・PDF・TXT・HTML・CSV・TSVの内容を、ファイルを外部へ送信せずブラウザ内でMarkdownへ変換する単一HTMLアプリです。

## 🚀 デモ

### [GitHub PagesでDocument to Markdownを開く](https://ttomohisa.github.io/htmlapps-document-to-markdown/)

GitHub Pagesから最初のHTMLを読み込んだ後、ファイル解析・Markdown生成・プレビュー・保存は端末内で処理されます。選択した文書や変換結果をアプリが外部サーバーへ送信することはありません。

![読書会のしおりをHTMLから変換し、Markdownとプレビューを並べた画面](assets/screenshot.png)

## 主な機能

- **再選択せず再試行** — 失敗・キャンセルした行を、出力ファイル名と一覧の位置を保ったまま再変換できます。

- **Office・PDF・テキストをMarkdownへ変換** — DOCX / PPTX / XLSX / PDF / TXT / HTML / CSV / TSVに対応します。
- **文書構造をできるだけ保持** — 見出し、段落、リスト、表、リンク、PowerPointのSpeaker Notes、Excelのシート構造などを再利用しやすいMarkdownへ変換します。
- **変換品質を確認できる** — 「変換済み / 確認推奨 / 変換対象外 / 一部失敗」を分けて表示し、スライド・シート・ページ位置も可能な範囲で示します。
- **埋め込み画像を扱える** — DOCX / PPTXの画像を相対パスで参照し、画像付きZIPとして保存できます。必要な場合は画像をBase64でMarkdownへ直接埋め込むこともできます。
- **複数ファイルをまとめて処理** — 最大20ファイル、合計300 MBまでキューへ追加し、ファイルごとの状態を確認できます。
- **安全なローカル処理** — PDF.jsを含む必要なランタイムをHTMLへ内包し、`connect-src 'none'` で実行時の外部通信を禁止しています。
- **日本語 / 英語・PC / スマートフォン対応** — 同じHTML内で言語を切り替え、スマートフォンではファイル / Markdown / プレビュー / 情報を下部タブで切り替えます。

## すぐに使う

### Webで使う

[デモを開く](https://ttomohisa.github.io/htmlapps-document-to-markdown/)だけで利用できます。インストールやアカウント登録は不要です。

### ダウンロードして使う

1. [GitHub Releases](https://github.com/ttomohisa/htmlapps-document-to-markdown/releases) またはビルド成果物から `index.html`（通常版）か `index.self-extract.html`（圧縮版）を入手します。
2. 最新のChromeまたはEdgeでHTMLを開きます。
3. 以降の文書変換はブラウザ内だけで処理されます。

通常版・圧縮版ともに、LinuxのChromium 159、Firefox 146、WebKit 26で8形式の変換とZIP保存を確認しました。スマホの実機と、macOS・iOSのSafariは未検証です。

### ビルドして使う（開発者向け）

1. このリポジトリをダウンロードまたはクローンします。
2. Windowsで `build-standalone.bat` を実行します。
3. 固定された依存パッケージから `dist/index.html` と `dist/index.self-extract.html` が生成されます。
4. 生成されたHTMLを任意の場所へコピーして利用します。

テンプレート標準のPowerShellビルドが、依存固定・単一HTML化・CSP・外部通信・未解決プレースホルダー・self-extract整合性を検証します。

## 使い方

1. **ファイルを選択** を押します。PCでは点線の枠にファイルをドロップすることもできます。
2. ファイルは順番に変換されます。**ファイルを追加** で後から追加できます。PCでは一覧にもドロップできます。
3. 失敗・キャンセルしたファイルを選んでいても、変換が終わったときに別の行へ移ることはありません。変換できた文書を選び、Markdownを編集したり、プレビューで仕上がりを確認したりします。スマホでは画面下のタブで切り替えます。
4. 保存ボタンの近くでファイル名を変更できます。文書から取り出した画像がある場合は保存形式も選べます。「コピー」は編集欄の内容をそのままコピーします。
5. **ZIPの内容を確認** で、保存するMarkdownと画像、変換できなかった箇所を確認してから保存します。一部だけ変換できた文書は含まれます。失敗・キャンセル・変換途中の文書は一覧に出ますが保存されません。

右上の **？** を開くと、末尾の **アプリ情報** でバージョン、生成日時（UTC）、MITライセンス、使用ライブラリのライセンスを確認できます。オフラインでも読めます。

### 編集できる作業スペースと変換設定

PCではファイル一覧と選択した文書を並べ、Markdown・プレビュー・分割表示・情報を切り替えられます。スマホでは、ファイル名・保存形式・保存とコピーを編集欄の上にまとめています。画面幅が601〜999pxのときは「結果へ」「ファイル一覧」で、選んだ文書の結果と一覧を行き来できます。Markdownの直接編集、Undo/Redo、変換直後への復元、文字列の検索・置換、目次からの移動に対応します。編集はファイルごとにセッション内で保持され、自動保存はしません。Markdownサイズは編集に応じて変わります。文書の内訳は変換時の統計です。

変換設定はファイル選択前、または選択済みファイルの再変換時に使えます。PDFのページ、PowerPointのスライド、Excelの表示シートを元の番号で指定できます（例：`1, 3-5`）。文字コードはテキスト系ファイルのみ、範囲は番号付きの対応形式のみ有効です。UTF-8、Shift_JIS、UTF-16LE/BE、EUC-JP、Windows-1252を指定できます。見出し、書式、リンク、Markdown表（オフ時はTSVのコードブロック）、画像、発表者ノートを設定できます。初期設定は従来の出力を維持します。番号指定の部分保存は変換直後の内容、編集後の部分保存は文章選択、全文は通常保存を利用します。結合では編集を反映し、元ファイル名、区切り線、画像埋め込みの有無を選べます。埋め込まない場合は画像参照の衝突を避けてZIP保存します。

### 保存形式

WordやPowerPointから取り出した画像への参照が編集欄にあると、保存形式を選べます。

- **Markdownのみ**：画像は保存しません。画像への相対パスは本文に残ります。
- **画像付きZIP**：Markdownと参照先の画像をまとめて保存します。
- **画像を埋め込む**：画像をBase64で埋め込んだ `-embedded.md` にまとめます。容量が増え、閲覧アプリによっては画像が表示されません。

どの形式でも、編集欄の内容やコピー、範囲指定の保存は変わりません。一括ZIPでは個別保存と同じ基準で出力名を整え、文書ごとのフォルダーにMarkdownと参照先の画像を保存します。確認画面を開いている間に内容が変わった場合は、更新後の一覧を確認してから保存します。

### 変換品質レポート

文書情報では、変換結果を次の4種類に分けて表示します。

- **変換済み** — 通常どおりMarkdown化できた内容
- **確認推奨** — 結合セルや複雑なPDFレイアウトなど、近似変換を含む内容
- **変換対象外** — SmartArt、動画、未対応の埋め込みオブジェクトなど
- **一部失敗** — 一部を読み取れなかったものの、残りの内容は利用できる状態

変換精度を根拠なくパーセント表示することはありません。

## GitHub Pagesで公開する

このリポジトリには、単一HTMLをビルドしてGitHub Pagesへ自動公開するワークフローが含まれています。

1. **Settings → Pages → Build and deployment → Source** で **GitHub Actions** を選択します。
2. `main` ブランチへプッシュするか、Actionsから **Deploy standalone app to GitHub Pages** を実行します。
3. ビルド成功後、`https://ttomohisa.github.io/htmlapps-document-to-markdown/` で公開されます。

`main` へのプッシュ時には、固定依存からstandalone HTMLを再生成し、テンプレート標準の検証を通してから公開します。

## 開発とビルド

```text
.
├─ src/index.template.html       # アプリ本体
├─ app.config.json               # アプリ名・版数・ビルド設定
├─ dependencies.json             # 内包依存の定義
├─ dependencies.lock.json        # 固定バージョンとハッシュ
├─ build-standalone.bat          # Windows用ビルド入口
├─ build-standalone.ps1          # 単一HTML生成
├─ scripts/                      # 検証・self-extract生成
├─ assets/                       # favicon / screenshots
└─ dist/
   ├─ index.html                 # readable standalone
   └─ index.self-extract.html    # gzip self-extract版
```

開発時は `src/index.template.html` を編集し、`dist/` を直接編集しないでください。

## プライバシーと通信防止

Document to Markdownは、選択した文書の内容を外部サーバーへ送信しません。

- Content Security Policyに `connect-src 'none'` を設定
- PDF.js本体・Worker・日本語CMapをビルド時にHTMLへ内包
- HTML入力内のスクリプトを実行しない
- 外部リンクや外部参照画像を自動取得しない
- 文書内容、変換Markdown、抽出画像を自動で永続保存しない

GitHub Pages版では最初のHTML配信だけが発生します。ネットワークを完全に切って利用する場合は、生成済みの `dist/index.html` をローカルで開いてください。

## 制限事項

- PDFは文字レイヤーを利用します。スキャンPDFや画像だけのPDFに対するOCRは現在は行いません。
- PDFの見出し・段落・読み順は配置から推定するため、複雑な段組み・表・縦書き・回転文字では確認が必要な場合があります。
- DOCX / PPTX / XLSXの暗号化・パスワード保護ファイルには対応していません。
- PPTXのグラフ、SmartArt、動画・音声、アニメーションなどは完全にはMarkdown化しません。
- XLSXの数式は実行しません。保存済み計算結果があればその値を使い、結果がない場合は数式文字列を残します。
- 旧Office形式（`.doc` / `.ppt` / `.xls`）、EPUB、OpenDocument、URLからの変換には対応していません。
- 1ファイル100 MB、最大20ファイル、合計300 MBが現在の入力上限です。
- Base64画像埋め込みMarkdownは、通常の画像付きZIPよりファイルサイズが大きくなります。

## 使用ライブラリ

| ライブラリ | バージョン | ライセンス | 用途 |
| --- | ---: | --- | --- |
| PDF.js / pdfjs-dist | 6.2.108 | Apache-2.0 | PDF解析、文字抽出、日本語CMap |

DOCX / PPTX / XLSXのOOXML解析、CSV / TSV、HTML、ZIP出力はブラウザ標準APIとアプリ内コードで処理しています。詳細は [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) を確認してください。

## コントリビューション

バグ報告や機能提案はIssueからお願いします。開発への参加方法は [CONTRIBUTING.md](CONTRIBUTING.md) を確認してください。

## ライセンス

Copyright © 2026 ttomohisa

このプロジェクトは [MIT License](LICENSE) で公開されています。

## PRプレビューと回帰テスト

同じリポジトリ内のPRでは、既存の `CLOUDFLARE_API_TOKEN` と `CLOUDFLARE_ACCOUNT_ID` が設定済みの場合にCloudflare Workers Previewを作成し、URLをコメントします。PRを閉じると別ワークフローで削除します。シークレット未設定時はプレビューをスキップするため、ビルド成功だけではプレビュー作成済みとは限りません。

Node.js 24とPowerShellを用意し、`scripts/check-powershell-syntax.ps1`、`scripts/check-repository.ps1` の順に実行します。チェックは `tests/` の固定バージョンの開発用依存を導入し、変換・キューの回帰テストと両HTMLのビルドを実行します。通常のビルドでは `document-to-markdown.html` も `dist/index.html` と完全一致するよう再生成します。直接編集しないでください。

### 変換時の安全対策

テキスト系ファイルはUTF-8、BOM付きUTF-16に対応し、UTF-8として不正な場合はShift_JISで読み込みます。文書情報で文字コードと変換結果を確認してください。展開後200万セルを超える表は端末のメモリを保護するため変換を中止します。長いプレビューは表示のみ省略し、保存するMarkdownは省略しません。Wordの未対応部分や文字を抽出できないPDFページは文書情報に表示します。CSV・TSVは解析中、PPTX・XLSXはスライド・シートの切り替え時にもキャンセルを確認します。DOCXは文書ブロック、HTMLは構造ブロックの区切りでも確認します。大きな単独の表やXML解析、深い入れ子の処理中は反映まで時間がかかる場合があります。

プレビューでは括弧を含むURLやPDFから抽出したリンクを開けます。WordやPowerPointに安全に開けないリンクがある場合は、表示文字だけを残します。対応する埋め込み画像は最大100種類・画像データ合計32 MiBまで表示します。それ以外は画像の参照先を表示します。バージョン更新時はmainの検証済みビルドからGitHub Releaseを作成します。

### 保存・再変換の制限

再変換中も直前のMarkdown・プレビュー・情報を確認できます。編集欄は一時的に読み取り専用になり、再変換に成功したときだけ編集内容と履歴が置き換わります。ZIP出力は512 MiBまで、画像埋め込み出力は概算6,400万文字までです。プレビューと保存内容の表示はMarkdown対応アプリによって異なる場合があります。外部リンクを自分で開くとブラウザが接続します。

## バージョンとライセンス

ヘルプの「アプリ情報」で、このファイルの版、生成日時（UTC）、本体のライセンス全文とソースコードの入手先を確認できます。画面幅が820px以下のときも同じ場所から開けます。「バージョン情報をコピー」には、アプリ名、バージョン、生成日時、配布形式（`readable` または `self-extract`）と、取得できた場合はソースのリビジョンが入ります。入力内容やファイル名は含みません。ブラウザーがコピーを許可しないときは、選択された文字列を手動でコピーできます。外部ライブラリの利用条件は「同梱ソフトウェアの原文と帰属表示」で確認できます。
