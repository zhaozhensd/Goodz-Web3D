<div align="center">

# ✨ GoodZ Web3D

**手の中で傾けるように、グッズやコレクションカードをブラウザーで楽しめるオープンソースの WebGL レンダリングエンジンです。**

**▶ [ブラウザーで試す（日本語）](https://web3d.goodz.ai/ja/)**

[English](./README.md) | [简体中文](./README.zh-CN.md) | **日本語**

[Apache-2.0](./LICENSE) ・ [Babylon.js](https://www.babylonjs.com/) ・ [TypeScript](https://www.typescriptlang.org/) ・ [Vite](https://vite.dev/) ・ [Node.js](https://nodejs.org/)

</div>

---

## 3D デモ

[缶バッジのフィルム全11種を同じ絵柄で見比べる](./docs/badge-films.md)

デモでグッズをドラッグすると、傾きに合わせて光が動きます。缶バッジならピンが落とす影、アクリルなら縁からのぞく裏面の絵柄にも注目してください。各カテゴリの見どころは[対応カテゴリ](#対応カテゴリ)にまとめました。

## GoodZ Web3D の特徴

印刷面を傾けると、箔だけが光ったり、絵柄の奥から模様が浮かんだりします。GoodZ Web3D は Babylon.js、TypeScript、独自の GLSL シェーダーを使い、こうした加工の違いをリニア色空間で再現します。

- **カード**ではホログラム、部分ニス、箔押し、透明コート、微細なプリズムによる屈折、二重のフレネル反射を重ねます。
- **缶バッジ**では表のラメや箔と、裏の金属のヘアラインやピンの影を描き分けます。
- **フォト風カード**では紙の細かな凹凸に金箔や銀箔が映えます。
- **アクリルグッズ**では透明な板の厚み、面取りした縁の輝き、両面印刷の重なりが見えます。

閲覧者はパソコンやスマートフォンのブラウザーでそのまま操作できます。

## ダウンロードと起動

### 必要なもの

Node.js 22.12.0 以上（CI は 24）と同梱の npm を使います。ZIP で取得する場合は Git がなくても始められます。

### 1. ソースを取得する

```bash
git clone https://github.com/Goodz-Team/Goodz-Web3D.git
cd Goodz-Web3D
```

[GitHub](https://github.com/Goodz-Team/Goodz-Web3D) の **Code → Download ZIP** から取得した場合は、展開したフォルダーでターミナルを開きます。

### 2. 依存パッケージを準備する

```bash
npm ci
```

### 3. 開発サーバーを起動する

```bash
npm run dev
```

- `http://localhost:5173/` でデモを開きます。英語は `?lang=en`、中国語は `?lang=zh` で指定できます。
- `http://localhost:5173/embed-demo.html` では、バックエンドを用意せずにプリセットを選び、`cardDetail` の JSON を編集できます。回転や背景の透過を試したり、PNG 画像やアルファマスクを書き出したりできます。
- [リキッドグリッター（流麻）のデモ](http://localhost:5173/liquid-glitter.html?lang=ja)で動きを確認し、[SDK のコード例](#リキッドグリッター流麻)で自分の画像を試せます。

### 4. ビルドと動作確認

```bash
npm run build             # デモと埋め込み用の ES モジュールを生成
npm run preview           # http://localhost:4173/ でビルド結果を確認
npm run typecheck         # TypeScript の型検査
npm run lint              # ESLint
npm run check             # 型検査と ESLint
npm test                  # src/ の単体テスト
npm run ci                # 検査、テスト、ビルド
npm run docs:debug:check  # デバッグ用 URL パラメーターの記載を確認
```

どちらのサーバーも初期設定ではローカル接続のみを受け付けます。信頼できるネットワーク内でスマートフォンから確認する場合に限り、`npm run dev -- --host` またはビルド後に `npm run preview -- --host` を実行し、Vite が表示するネットワーク用 URL を開きます。

静的サイトとして配信する場合は、素材の利用条件を確認してから `dist/` の内容を配置します。

## 対応カテゴリ

カタログを先に読み込み、選んだカテゴリの描画処理を `import()` で読み込みます。

| カテゴリ | ID | 見どころ | シェーダー |
| --- | --- | --- | --- |
| 缶バッジ | `batchi` | 金属の光沢、ラメ、部分箔、ピンの影 | `CardBag` |
| オリジナル缶バッジ | `ugc-badge` | 自分の絵柄とフィルムの組み合わせ | `CardBag` |
| フォト風カード | `instant_film` | 紙の質感と金・銀の箔押し | `CardBag` |
| アクリルチャーム | `acrylic` | 屈折、両面印刷、金属リング | `Glass`、`Sticker`、`CardBag` |
| アクリルスタンド | `acrylic_stand` | 切り抜いた本体と台座への映り込み | `Glass`、`Sticker` |
| アクリルブロック | `acrylic_block` | 厚みのある板の側面を通る光（縦型・横型） | `Glass`、`Sticker` |
| リキッドグリッター（流麻） | `liquid_glitter` | 長方形の「桜のきらめき」と二層の円盤「雨の庭」は、上下を反転したり振ったりできます。ブロックはラメの形とオイルの色を変更できます。 | `glitter`、`rain-lens`、`glitter-foil`、`glitter-oil` |
| コレクションカード | `card` | ニス、箔、屈折などを重ねる24段階の処理 | `Card`、`CardBag` |
| オリジナルカード | `ugc-card` | 表裏の絵柄と加工マスク | `CardBag`、`Card_Lit` |
| ブラインドパック | `physical` | 表裏の金属光沢と貼り替えられるシール | `CardBag` |

全10カテゴリのサンプルは `public/assets/demo/` にあります。[デモ素材の利用条件](#ライセンスとデモ素材)もご確認ください。

### リキッドグリッター（流麻）

`npm run dev` を実行して、単体デモの[桜のきらめき](http://localhost:5173/liquid-glitter.html?lang=ja)または[雨の庭](http://localhost:5173/liquid-glitter.html?lang=ja&style=rain)（[ソース](./liquid-glitter.html)）を開きます。「上下反転」と「振る」は、SDK の `viewer.invertLiquidGlitter()` と `viewer.shakeLiquidGlitter()` でも操作できます。単体デモと SDK の編集画面では、スライダーでオイルの速度、ラメの数、大きさ、舞い上がる強さを調整できます。

表のリンクから各プリセットの JSON を確認できます。`liquid_style` を指定するときは、`main_texture` と `main_texture_back` に `./assets/demo/liquid-glitter/` 内の対応する画像を指定します。`liquid_style` を省略すると、下のコード例のブロックになります。

| SDK の編集画面 | `liquid_style` | 表の画像 / 裏の画像 | ラメの数（初期値） |
| --- | --- | --- | --- |
| [桜のきらめき](http://localhost:5173/embed-demo.html?lang=en&preset=liquid-glitter) | `sakura` | `portrait.webp` / `sakura.webp` | 50–15000（10500） |
| [雨の庭](http://localhost:5173/embed-demo.html?lang=en&preset=liquid-glitter-rain) | `rain` | `rain-portrait.webp` / `rain-garden.webp` | 前層 0–256（50）・後層 0–10000（7200） |
| [透明なブロック](http://localhost:5173/embed-demo.html?lang=en&preset=liquid-glitter-clear) · [色付きのブロック](http://localhost:5173/embed-demo.html?lang=en&preset=liquid-glitter-moon) | 省略 | 下のコード例を参照 | 50–1000（400） |

バックエンドは不要です。`npm run build` の実行後に以下を `dist/try.html` として保存し、`npm run preview` を実行して [try.html](http://localhost:4173/try.html) を開きます。公開時は `embed/` と `assets/` を同じ階層に置いてください。

```html
<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Liquid Glitter · 流麻</title>
<div id="viewer" style="position: fixed; inset: 0"></div>
<script type="module">
  import { mountGoodzViewer } from "./embed/goodz-viewer.es.js";

  const front = "./assets/demo/acrylic/wts1-3/front.webp";
  const card = {
    id: 14,
    name: "九尾 · 碧月",
    type: "liquid_glitter",
    base_img_ui: front,
    main_texture: front,
    main_texture_back: "./assets/demo/card/thbh1-56/front.webp",
    glitter_texture: "./assets/demo/liquid-glitter/shapes.svg",
    glitter_count: 400,
    glitter_size: 1,
    glitter_lift: 1,
    liquid_color: "#349FC745",
    liquid_speed: 0.5,
    settle_seconds: 8
  };

  const viewer = await mountGoodzViewer({
    container: document.getElementById("viewer"),
    cardDetail: { card }
  });
  viewer.setRotation(25, -8);
</script>
```

- 表と裏の画像を**各1枚**用意し、絵柄の位置を合わせます。表の画像には透明な部分を残し、長辺は 2048 ピクセル以内にしてください。「桜のきらめき」とブロックには 1200 × 1800 ピクセルの縦長画像がおすすめです。「雨の庭」は正方形の画像を円形に切り抜きます。
- ラメの数は整数で指定します。「桜のきらめき」とブロックでは `glitter_count` を使います。大きさ `glitter_size` は 0.5〜2 倍で、初期値は 1 倍です。舞い上がる強さ `glitter_lift` は 0〜2 倍で、初期値は「雨の庭」の両層が 0.2 倍、「桜のきらめき」とブロックが 1 倍です。
- `liquid_speed`（任意）はオイルの速度倍率です。0.25 から 2 までの数値を指定します。「桜のきらめき」とブロックでは、省略した場合や無効な場合は 1 になります。`viewer.setLiquidSpeed(0.5)` を呼ぶと、シーンを再構築せずに表示中の流麻の速度をすぐに変更できます。

`viewer.setGlitterOptions({ count: 600, size: 1.2, lift: 0.8 })` には変更したい項目だけを指定できます。数と大きさはすぐに反映され、舞い上がる強さは次の回転から変わります。

**「雨の庭」**では単体デモと SDK の編集画面で、前層の箔と後層の細かなラメを切り替えて調整できます。スライダーは選択した層にだけ効きます。上下反転と振る操作は円盤全体に作用します。`card` の `rain_front` と `rain_rear` にそれぞれ `speed`、`count`、`size`、`lift` を設定します。オイルの速度は各層の有効な `speed` を優先し、次に明示された有効な `liquid_speed` を使います。どちらも使えない場合は初期値（前層 0.5、後層 1.2）になります。数を 0 にするとその層のラメだけが非表示になります。

各層の流れは実時間で計算し、実測した粘度による校正はしていません。`speed` を上げるとオイルが流れやすく、ラメが速く沈み、手を離しても流れが長く残ります。下げると抵抗が増し、ラメが流れに追従しやすくなり、流れは早く収まります。`lift` は回転や振動で生じる流れの強さです。0 でも重力と残った流れは作用します。`size` は抵抗と沈み方に影響し、`count` を増やすとラメ同士の接触が増えて動きが鈍り、積もり方も変わります。

`viewer.setRainChamber("front", { speed: 0.5 })` で前層の速度を初期値に戻し、`viewer.setRainChamber("rear", { count: 0 })` で後層のラメを非表示にできます。JSON で省略した項目は `card` 直下の設定を引き継ぎます。直下の `glitter_count`（50〜10000）は前後に 50∶7200 の比率で配分されます。`setLiquidSpeed` と `setGlitterOptions` は指定した項目を両層で同時に変更します。

**以下の設定はブロック専用です**。両プリセットともオイルの速度は初期設定で 0.5 倍です。標準の設定ではラメが沈むまでに 0.5 倍速で約 16 秒、1 倍速で約 8 秒かかります。

- `glitter_texture`（任意）には背景を透過した画像を使います。形は1つでも、正方形の枠に1つずつ横に並べても構いません。[サンプル画像](./public/assets/demo/liquid-glitter/shapes.svg)は 1024 × 256 ピクセルです。未指定、読み込み失敗、長辺が 1024 ピクセルを超える場合は丸と星が使われます。
- `liquid_color`（任意）は `#RRGGBB` で不透明度が 28% になり、`#RRGGBBAA` で不透明度も指定できます。省略するとオイルは無色透明になります。
- `settle_seconds`（任意）は1倍速でラメが沈むまでの基準時間です。1 から 60 までの数値を秒単位で指定します。省略した場合や無効な値の場合は 8 秒です。強く回した後にラメが沈むまでの時間は、およそ `settle_seconds / liquid_speed` 秒です。

ファイル名には半角英数字を使い、別のオリジンから画像を読み込む場合は CORS を許可してください。デモ素材はこのリポジトリ内での試用に限ります。公開前に自分の画像に差し替えてください。詳しくは[流麻のガイド](./src/categories/liquid-glitter/README.md)をご覧ください。

## 描画と実装のポイント

### 1. リニア色空間で描画

テクスチャのデコードから箔の反射光の合成、環境反射、トーンマッピングまでをリニア色空間で処理します。EXR 反射プローブの先読みと段階的なフィルタリング、リアルタイムの影、ブルームや色調の調整にも対応します。

### 2. 4系統の GLSL シェーダー

- `CardBag`（`src/cardbag/`）は金属、ラメ、箔押し、キューブマップを使った反射を担当します。
- `Card`（`src/card/`）はライトに依存せず、箔やニス、コート、屈折を重ねます。
- `Card_Lit`（`src/categories/ugc-card/cardLit/`）は複数の加工マップを `sampler2DArray` にまとめ、WebGL 2 のテクスチャユニットを節約します。
- `Glass` と `Sticker`（`src/categories/acrylic/`）は奥の印刷面を `RenderTargetTexture` に描き、透明な板ごしの屈折を表現します。

### 3. 埋め込み用 SDK

ES モジュールと iframe を利用できます。画像 URL を含む `cardDetail` を直接渡すか、`/api/card-detail` や `/api/ugc-detail` に接続します。`preload()` と2枚のキャンバスで切り替えを滑らかにし、`setDisplayRegion()` で表示領域を指定できます。モバイル向けにピクセル比の制限、WebGL コンテキストの復旧、iOS WebKit 向けのバッファーやテクスチャの保護処理を備えています。

## 埋め込みの例

ビルド後の `dist/` 直下に HTML ファイルを作り、自分で用意した正方形の画像を同じ階層に `badge-front.webp` として置きます。

```html
<div id="viewer" style="width: 480px; height: 480px;"></div>
<script type="module">
  import { mountGoodzViewer } from "./embed/goodz-viewer.es.js";

  const front = new URL("./badge-front.webp", location.href).href;
  const viewer = await mountGoodzViewer({
    container: document.getElementById("viewer"),
    cardDetail: {
      card: {
        id: 1,
        type: "ugc-badge",
        name: "オリジナル缶バッジ",
        base_img_ui: front,
        main_texture: front,
        main_texture_back: null
      },
      materials: {
        id: "badge-001",
        Front: ["Mat_BadgeLaserFilm_001"],
        Middle: [],
        Back: [],
        Main: [],
        Front_DisplayCase: [],
        Middle_DisplayCase: [],
        Back_DisplayCase: []
      }
    },
    transparentBackground: true
  });

  viewer.setRotation(25, -10, { animate: true });
  // 現在の角度は viewer.getRotation() で取得
  // const png = await viewer.getDisplayRegionScreenshot?.();
  // const mask = await viewer.getDisplayRegionAlphaMap?.();
  // 使い終わったら viewer.dispose() を呼ぶ
</script>
```

iframe では `dist/embed.html` を配信し、`cardId` または `ugcId`、`apiBaseUrl`、`v` または `assetVersion`、`pixelRatio`、`preview=1`、`transparentBackground=true`、`showSparkleToggle=1`、`regionWidth`、`regionCenterX`、`regionCenterY` を必要に応じて指定します。

## ディレクトリ構成

```text
Goodz-Web3D/
├── docs/                 # フィルム比較とデモ画像
├── public/               # embed.html、embed-demo.html、モデルとテクスチャ
├── src/
│   ├── app/              # デモ画面とハッシュルーター
│   ├── cardbag/           # 金属、ラメ、箔押しの描画
│   ├── card/              # カードの加工表現
│   ├── categories/        # カタログ、シーン設定、ビューアー
│   ├── config/            # 実行時の設定と配信元
│   ├── debug/             # ログと読み込み時間の記録
│   ├── embed/             # 埋め込み用 SDK
│   ├── platform/          # WebGL、画像読み込み、端末ごとの制限
│   ├── rendering/         # 環境反射、影、後処理
│   └── runtime/           # 回転操作、表示領域、画像の書き出し
├── scripts/              # 開発用ツール
└── .github/workflows/    # GitHub Actions
```

各モジュールの説明は該当ディレクトリの README にあります。デバッグ用の URL パラメーターは [src/debug/README.md](./src/debug/README.md) を参照してください。

## ライセンスとデモ素材

- ソースコード、シェーダー、スクリプト、ドキュメントには [Apache License 2.0](./LICENSE) が適用されます。
- デモのイラスト、テクスチャ、サンプルモデル、`docs/media/` の紹介画像、ブランド名や商標の権利は各権利者に帰属します。これらは本リポジトリのデモ専用です。商用利用や再配布の際は自分の素材に差し替えてください。詳しくは [NOTICE](./NOTICE) をご覧ください。
- GoodZ Web3D は独立したプロジェクトです。Web3D Consortium との提携関係はなく、同団体の推薦も受けていません。
