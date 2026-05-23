# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm run dev      # Start development server (http://localhost:3000)
npm run build    # Production build — also runs TypeScript type check
npm run lint     # ESLint (eslint-config-next/core-web-vitals + typescript)
npx tsc --noEmit # Type check only, without building
```

## Architecture

Next.js 16 App Router project with TypeScript and Tailwind CSS v4.

- `src/app/` — App Router: `layout.tsx` wraps all pages, `page.tsx` is the root route
- `@/*` path alias resolves to `src/*`
- Route types are auto-generated into `.next/types/routes.d.ts` — use `PageProps<'/route'>` and `LayoutProps<'/route'>` global types for page/layout props

## ESLint Rules to Know

The config (`eslint-config-next/core-web-vitals` + `eslint-config-next/typescript`) enables strict rules from `eslint-plugin-react-hooks` v7:

- **`react-hooks/set-state-in-effect` → error**: Do not call `setState` synchronously in a `useEffect` body. Wrap in a callback (e.g. `setTimeout(() => setState(...), 0)`) or use lazy state initialization (`useState(() => expensiveInit())`) instead.
- **`@typescript-eslint/no-explicit-any` → error**: Never use `any`. Use a specific interface or `unknown` with a type guard.
- **`react-hooks/exhaustive-deps` → warning**: Keep effect dependency arrays exhaustive.

## Tailwind CSS v4

Uses Tailwind v4 (`@tailwindcss/postcss`). Configuration is done via CSS `@theme` directives in `globals.css` — there is no `tailwind.config.js`.

---

# ぷよぷよ 要件定義

## 概要

クラシックパズルゲーム「ぷよぷよ」を、モダンな UI/UX（グラスモーフィズム・ネオン発光エフェクト・Framer Motion アニメーション）でブラウザ上に実装する。

## 技術スタック（追加インストールが必要）

- **Framer Motion** — ぷよの落下・消去・コンボ演出アニメーション
- **Lucide React** — アイコン類

## ゲームロジック仕様

### フィールド
- 横 10 列 × 縦 12 行のグリッド

### ぷよ
- 5 色（赤・青・緑・黄・紫）からランダムに生成
- **3 個 1 組**（トリオ）で最上部から出現（上2個は画面外スポーン）
- `PuyoColor = 'red' | 'blue' | 'green' | 'yellow' | 'purple' | null`

### 操作
| キー | 動作 |
|------|------|
| `←` / `→` | 左右移動 |
| `↓` | ソフトドロップ（高速落下） |
| `↑` / `Space` | 回転（ぷよ1を軸に3個が直線で 90° 単位で回転） |
| `P` | 一時停止 / 再開 |

### 回転
`rotation: 0 | 90 | 180 | 270` でぷよ1を軸とした3個の直線配置を管理する。

| rotation | pos2 | pos3 |
|---|---|---|
| 0° (縦・上) | {x, y−1} | {x, y−2} |
| 90° (横・右) | {x+1, y} | {x+2, y} |
| 180° (縦・下) | {x, y+1} | {x, y+2} |
| 270° (横・左) | {x−1, y} | {x−2, y} |

### 設置・重力
- 着地またはぷよの上に重なった時点で固定
- ペアの片方が浮いた状態になった場合は重力で落下

### 消去ルール
- 同色が上下左右に **4 個以上** 連結した場合に消去

### 連鎖
- 消去後に上のぷよが落下し、再び 4 個以上の連結が生まれた場合は連鎖として処理
- 連鎖数（コンボ）に応じてスコアを加算

### スコア
```
加算 = 消去ぷよ数 × 10 × コンボ数
```

### ゲーム状態
`開始 → プレイ中 → 一時停止 → ゲームオーバー` を管理する。  
ゲームオーバー条件：新しいトリオの出現位置（列 4–5、10列の中央）の最上段2行が埋まっている場合。

## UI/UX 仕様

### ビジュアルスタイル
- **グラスモーフィズム**: ゲームボード・情報パネルに `backdrop-blur` + 半透明背景
- **ネオン発光**: ぷよに `shadow` + グラデーションで発光感を表現、背景は動的グラデーション

### アニメーション（Framer Motion）
- ぷよ出現: `scale 0.8→1` + `opacity 0→1`（spring）
- ぷよ消去: `scale 1→1.5` + `opacity 1→0`（`AnimatePresence`）
- コンボテキスト: `scale 0→1` + `rotate -20→0`
- パーティクル消去エフェクト: 8 方向に飛散

### 表示パネル
- **Score**: 現在スコア（リアルタイム）
- **Next**: 次に出現するぷよペアのプレビュー
- **Ranking**: localStorage に保存したトップ 5 スコア
- **Combo**: 2 連鎖以上で画面に表示

### ゴースト表示
落下予測位置を透明度 30% で表示する。

### レスポンシブ
- デスクトップ: 情報パネル左 + ボード中央 + 操作説明右 の横並び
- モバイル: 縦積みレイアウト

## ディレクトリ構成方針

```
src/
  app/
    page.tsx          # GameBoard を配置するだけ
    layout.tsx
  components/
    game/
      GameBoard.tsx   # ゲーム全体のロジックと状態管理（useCallback / useRef）
      PuyoCell.tsx    # 単一ぷよの描画（color / isGhost props）
      ParticleEffect.tsx  # 消去時のパーティクル演出
  lib/
    game-logic.ts     # 純粋関数のみ（Grid 操作・マッチ判定・重力）
    sounds.ts         # Web Audio API を使った効果音（SoundManager クラス）
    storage.ts        # localStorage でのスコア永続化
```

### 設計上の重要な制約

- `game-logic.ts` はブラウザ API に依存しない純粋関数のみを置く
- `sounds.ts` と `storage.ts` は `'use client'` ディレクティブが必要
- `GameBoard.tsx` は `'use client'` — キーボードイベントとゲームループ（`setInterval`）を持つ
- ゲームループは `useRef<NodeJS.Timeout>` で管理し、アンマウント時に `clearInterval` する
- `setState` を `useEffect` の同期ボディで直接呼ばない（ESLint エラー）。初期化は `useState(() => init())` のレイジー初期化か、`setTimeout` コールバック内で行う
