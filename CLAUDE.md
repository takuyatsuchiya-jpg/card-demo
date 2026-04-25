# CLAUDE.md — 名刺管理アプリ 開発規約

このファイルは、名刺管理アプリ（ひとり用・ブラウザ完結）の開発ルールを定める。実装・修正・レビュー時は常にこの規約に従うこと。

---

## 1. 技術スタック

| 区分 | 採用技術 |
|---|---|
| マークアップ | HTML5（`index.html` 1枚） |
| スタイル | Tailwind CSS（CDN読み込み） + `styles.css`（補助のみ） |
| スクリプト | JavaScript（vanilla、ES2020+、ESモジュール、フレームワーク禁止） |
| 永続化 | Supabase（PostgreSQL）。テーブル: `cards`、Publishable key 経由で全操作 |
| ビルド | Vite（dev サーバ・本番ビルドのみ。トランスパイラ／フレームワークは使わない） |
| 環境変数 | `.env` で `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` を管理 |
| 外部通信 | Supabase REST／Realtime のみ。それ以外の外部APIは追加しない |

---

## 2. ディレクトリ構成

```
card-demo/
├── index.html        # マークアップ・Tailwind CDN読み込み・ルートDOM
├── app.js            # CRUD・描画・イベント（ESモジュール）
├── supabase.js       # Supabaseクライアント初期化（env読み込み）
├── styles.css        # Tailwindで賄えない補助スタイルのみ
├── package.json      # Vite/Supabase依存
├── vite.config.js    # Vite設定（最小限）
├── .env              # Supabase鍵（gitignore対象）
├── CLAUDE.md         # 本ファイル（開発規約）
└── spec.md           # 仕様書
```

- フロント実装は index.html / app.js / supabase.js / styles.css の **4枚で完結** させる。追加ファイルは作らない（設定系は除く）。
- 画像・アイコンはインラインSVGかUnicode絵文字で賄う（外部画像ファイル禁止）。

---

## 3. コーディング規約

### 3.1 画面切替方式

- 右ペインは **3モード** を DOM として同時に保持し、`hidden` クラスの付け外しで切り替える。
  - `#pane-empty` — 初期表示（何も選択していない状態）
  - `#pane-detail` — 選択中の名刺を表示
  - `#pane-form` — 新規登録・編集フォーム
- ルーティングライブラリは使わない。モード切替は専用関数 `showPane(name)` に集約する。

### 3.2 ID命名規則

- ペインは `pane-*` プレフィックス（例: `pane-empty`, `pane-detail`, `pane-form`）
- 入力要素は `input-*` プレフィックス（例: `input-name`, `input-company`, `input-email`）
- ボタンは `btn-*` プレフィックス（例: `btn-new`, `btn-save`, `btn-delete`, `btn-edit`, `btn-cancel`）
- 動的生成される名刺カードは `card-${id}` の形式（data属性 `data-card-id` も併用）

### 3.3 JavaScript規約

- **関数は50行以内**。超えたら分割する。
- **ネストは3段階まで**。早期リターン・ガード節で平坦化する。
- **変数宣言は `const` を優先**。再代入が必要なものだけ `let`。`var` は禁止。
- **ESモジュールでスコープ分離**：`app.js` は `<script type="module">` で読み込まれるため、トップレベルがそのままモジュールスコープになる。IIFEでは包まない。
- **DOM参照はキャッシュ** する（都度 `getElementById` を呼ばない）。
- **イベントリスナーは集約** する。可能な限りイベントデリゲーションを使う。
- **`any` 相当のゆるい扱い禁止**：引数が来ないケースは早期returnで弾く。

### 3.4 コメント方針

- **「なぜ」を書く**。「何をしているか」は識別子で伝える。
- TODO コメントには必ず理由を書く。
- 無意味なコメント（`// データを保存` など）は書かない。

---

## 4. データ構造

### 4.1 名刺1件のオブジェクト（DB と一致、snake_case）

```js
{
  id: "550e8400-e29b-41d4-a716-446655440000", // uuid、Supabase が gen_random_uuid() で発行
  name: "山田 太郎",                           // 必須
  company: "株式会社サンプル",                 // 必須
  title: "営業部長",                           // 任意（null可）
  email: "taro@example.com",                  // 任意（null可）
  phone: "03-1234-5678",                      // 任意（null可）
  memo: "展示会で名刺交換",                   // 任意・複数行可（null可）
  created_at: "2026-04-24T09:00:00.000Z"      // timestamptz、now() で自動付与
}
```

### 4.2 Supabase

- **テーブル**: `public.cards`
- **クライアント**: `@supabase/supabase-js`（`supabase.js` で初期化）
- **読込**: `supabase.from('cards').select('*').order('created_at', { ascending: false })`
- **書込**: `insert(payload).select().single()` ／ `update(payload).eq('id', id).select().single()` ／ `delete().eq('id', id)`
- **任意項目**: 空文字は保存せず `null` に正規化する。
- 並び順は **作成日時の新しい順**（`created_at` の降順）で表示する。サーバ側で `order` 指定するためフロントの再ソート不要。

---

## 5. デザイン規約

| 要素 | ルール |
|---|---|
| 背景 | 白（`#ffffff`）基調 |
| アクセント | `#c15f3c`（Claudeオレンジ）— ボタン・選択状態・アクセント線 |
| テキスト | グレースケール（`text-gray-900` / `text-gray-600` / `text-gray-400`） |
| フォント | `"游ゴシック", "Yu Gothic", sans-serif` |
| 角丸 | `rounded-lg`（8px）で統一 |
| 影 | `shadow-sm` までに抑える。`shadow-lg` 以上は使わない |
| ボタン | プライマリはオレンジ背景・白文字、セカンダリは白背景・グレー枠線 |
| レイアウト | 左340px固定 + 右flex-1 の2カラム。`flex` で組む |
| 選択中カード | 左にオレンジの縦ライン + 薄いオレンジ背景 |

---

## 6. やってはいけないこと

- React / Vue / Svelte などの **フレームワーク禁止**（vanilla JS のまま）
- TypeScript / Babel / SWC などの **トランスパイラ禁止**（Vite は dev サーバ・本番ビルドのみ使う）
- サーバーサイド（Node.js / Express / Next.js API など）の導入禁止（DBアクセスは Supabase のクライアント直叩きで完結）
- Supabase 以外の永続化先（IndexedDB・他DB・別クラウドストレージ）の追加
- Supabase 以外の外部API呼び出し
- 外部画像ファイルのダウンロード・同梱
- モバイル対応のためのCSS追加（PC表示のみで十分）
- OCR・画像解析関連のライブラリ導入
- **秘密鍵（service_role key）をフロント／.env に書く**こと。フロントで使うのは Publishable key のみ。
