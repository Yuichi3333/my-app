# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm run dev      # Next.js dev server (Turbopack) on http://localhost:3000
npm run build    # production build + TypeScript check
npm run lint     # ESLint (flat config) — runs the React Compiler / react-hooks rules
npm start        # serve the production build
```

There is no test runner configured.

## Stack and version pinning

- **Next.js 16.2.6 (App Router, Turbopack)** — read `node_modules/next/dist/docs/` before assuming API shape. See AGENTS.md.
- **React 19.2** with the **React Compiler** enabled via `eslint-config-next`. The compiler enforces rules beyond standard React (see "Pitfalls" below).
- **Tailwind CSS v4** via `@tailwindcss/postcss`. There is **no `tailwind.config.js`** — design tokens live in `src/app/globals.css` under `@theme inline { ... }`. New colors / animations are added there, not in a JS config.
- TypeScript with `paths: { "@/*": ["./src/*"] }`.

## Architecture — Puyo Puyo game

The game is split so the rules engine has zero React dependency:

```
src/lib/puyo/      Pure game logic (no React, fully testable as plain TS)
  types.ts         Board / Pair / Color / GameState / GameEvent + dimensions
  board.ts         emptyBoard, applyGravity, findGroups (BFS, 4+ connected), removeGroups
  pair.ts          spawn, move, rotation (with wall-kick fallback), lock, hardDropDistance
  score.ts         chainScore({ chain, cleared, colors, groupSizes }) — classic chain-power formula
  levels.ts        levelFromCleared, fallIntervalForLevel — speed curve as cleared puyos grow
  persistence.ts   loadBests/saveBests — best score + best chain via localStorage (SSR-safe)
  audio.ts         AudioController class — Web Audio synth for SFX + a tiny BGM sequencer
  engine.ts        PuyoEngine class — owns mutable state, drives gravity/chain timers,
                   exposes subscribe/getSnapshot for state and onEvent for audio cues

src/hooks/
  usePuyoGame.ts   Bridges PuyoEngine to React via useSyncExternalStore.
                   Owns the AudioController, wires engine events → audio.playSfx, and
                   installs the window keydown/keyup/pointerdown listeners that call
                   engine.* methods. The first input gesture also calls audio.ensure()
                   (browser autoplay policy) and starts BGM.

src/components/puyo/
  PuyoGame.tsx     Top-level "use client" component; composes board + HUD + queue + overlay
                   + (mobile only) TouchPad
  PuyoBoard.tsx    Absolutely-positioned cells over a grid background; renders the falling
                   pair as an overlay layer with CSS transitions (no React keys for pos)
  PuyoCell.tsx     Single jelly puyo — radial-gradient body, eyes, highlight
  Sparkles.tsx     Burst particles emitted around popping cells
  NextQueue.tsx    Upcoming pair preview
  Hud.tsx          Score / Best Score / Level / Chain / Best Chain cards
  Controls.tsx     Pause / Restart / AudioToggle + key legend
  AudioToggle.tsx  🔊 / 🔇 mute button
  TouchPad.tsx     On-screen D-pad (pointer events) for mobile input
  Overlay.tsx      Paused / Game Over modal
```

### Why the engine is a class, not a hook

The natural "imperative game loop with mutually recursive callbacks" runs into two React-Compiler rules under this stack:

1. **No ref mutation during render** — `stateRef.current = state` in the component body is rejected.
2. **No forward references between `useCallback`s** — if `tick` calls `scheduleTick` and `scheduleTick` references `tick`, the compiler refuses to memoize.

So the gravity timer, chain resolution loop, and pause/reset live in `PuyoEngine` (plain TypeScript, owns its own `setTimeout` handles). React subscribes via `useSyncExternalStore` and never re-creates the engine — keep it that way when extending. If you need a new game action, add a method to `PuyoEngine` and surface it through `usePuyoGame`'s returned `actions` object.

### Game state machine

`GameState.phase` cycles `falling → resolving → falling | over`:

- `falling`: gravity tick moves the pair down; player input is accepted
- `resolving`: chain resolution loop — apply gravity, find groups, flash for `POP_FLASH_MS`, remove for `POP_SETTLE_MS`, recurse with `chain + 1`; when no groups remain, spawn the next pair (or transition to `over` if it doesn't fit at the top)
- `over`: timers stopped; reset() rebuilds fresh state and resumes ticking

`paused` is a flag overlaid on `falling` — the tick keeps re-scheduling but no-ops while paused, so unpausing resumes on the next interval without any explicit wake-up call.

### Side-effect channels

The engine exposes **two** subscriptions, kept separate so that audio doesn't have to diff state:

- `subscribe(fn)` — fires after every state mutation (`commit`); React reads the new snapshot via `useSyncExternalStore`.
- `onEvent(fn)` — fires discrete `GameEvent`s (`move`, `rotate`, `lock`, `pop`, `levelup`, `gameover`). The hook routes these to `AudioController.playSfx`. **Add new audio cues here**, not by inspecting state diffs.

Persistence is engine-internal: `constructor` reads `loadBests()`, the chain-resolution terminus calls `saveBests()` whenever bestScore/bestChain advance. `reset()` re-seeds a fresh state with the *current* bests so they survive both reloads and restarts.

## Design tokens (Tailwind v4)

The "parfait" palette and animation keyframes are declared in `src/app/globals.css`:

- Colors: `--puyo-strawberry/lemon/melon/soda/grape` (used inline via `style={{ background: ... }}` because the gradient stops need two stops per color — the matching `--color-*` aliases under `@theme inline` are exposed for Tailwind utility usage where needed).
- Animations: `animate-puyo-squish`, `animate-puyo-pop`, `animate-puyo-bob`, `animate-sparkle`, `animate-rise`, `animate-banner-pop` — keyframes are defined in the same file.

When adding a new visual effect, prefer adding a CSS keyframe + `--animate-*` token in `globals.css` and using the generated `animate-*` utility, rather than inline `@keyframes` in components.

---

## 要件定義 — ぷよぷよパフェ

このセクションは「現状の実装が満たしている要件」と「意図して入れていない非対応項目」を明示するもの。仕様変更や機能追加の判断に使う。

### 1. ゲームの目的とコンセプト

- 1 人プレイの落ちもの連鎖パズル。
- ビジュアルテーマは「パフェ」: パステルクリーム背景にジェリー質感のぷよが落ちてくる体験。
- 連鎖を組んで高得点を狙う。終了条件はフィールドが詰まること。

### 2. 機能要件

#### 2.1 フィールド

| 項目 | 値 | 出典 |
| --- | --- | --- |
| 列数 (`COLS`) | 6 | `src/lib/puyo/types.ts` |
| 全行数 (`ROWS`) | 13 | 同上 |
| 可視行数 (`VISIBLE_ROWS`) | 12 | 同上 |
| 隠し行 | 上部 1 行 (スポーン位置を含む) | `PuyoBoard.tsx` の `HIDDEN_ROWS` |

#### 2.2 ぷよ

- 色は 5 種類: `strawberry / lemon / melon / soda / grape` (`COLORS` 定数)。
- 落下単位は 2 個 1 組の **ペア** (pivot + orbit)。両ぷよの色は独立にランダム抽選。
- ペアの初期位置: pivot `(row=1, col=2)`、rotation `0` (orbit は pivot の真上)。
- ネクストキューは **3 ペア先まで** プレビュー表示 (`QUEUE_SIZE`)。

#### 2.3 操作

| キー | 動作 | 備考 |
| --- | --- | --- |
| ← / → | 横 1 マス移動 | キーリピート可 |
| ↓ | ソフトドロップ (落下間隔 60ms) | 押下中のみ有効、離すと通常速度に戻る |
| ↑ / X | 右回転 (CW) | 壁キックあり (4 候補) |
| Z | 左回転 (CCW) | 同上 |
| Space | ハードドロップ (即落下＋即ロック) | キーリピート不可 |
| P | 一時停止 / 再開 | ゲームオーバー中は無効 |
| M | サウンド ON/OFF | BGM・SFX 同時切替 |
| R | リセット | いつでも可 |

回転時の壁キックは `[0,0] → [0,±1] → [0,∓1] → [-1,0]` の順で最初にフィットする候補を採用 (`pair.ts: tryRotate`)。

タッチ / マウス操作は `TouchPad.tsx` の D-pad で対応:
左移動・右移動・左回転・右回転・ソフトドロップ (押下中ループ、`pointerup`/`pointercancel`/`pointerleave` で解除) ・ハードドロップ。
sm 未満の画面幅でのみ表示される。

#### 2.4 落下と接地

- 通常落下間隔は **レベル依存**。`fallIntervalForLevel(level) = max(120, round(750 × 0.85^(level-1)))` ms。Level 1=750ms、Level 5≈391ms、Level 10≈174ms、下限 120ms。
- レベルは累積消去数 (`totalCleared`) を `PUYOS_PER_LEVEL=30` で割って算出。連鎖解決中に消去数が閾値を跨ぐと `levelup` イベントを発火する。
- ペアが下方向に進めない (盤面端 or 既存ぷよに衝突) と判定された次のティックで **ロック** → 連鎖解決フェーズに遷移。
- ハードドロップは `hardDropDistance` で落下可能距離を計算してから一括移動し、待機なしでロック。

#### 2.5 連鎖解決

- 各色について 4 方向 (上下左右) BFS で連結成分を探索し、**4 個以上** の塊を消去対象とする (`findGroups`, `minSize=4`)。
- 解決ループ:
  1. 重力適用 (各列で空白を詰める)
  2. 連結成分検出
  3. 検出ありなら: `chain++` / `popping` 状態にして **360ms フラッシュ** (`POP_FLASH_MS`) → 盤面から消去 → **180ms 静止** (`POP_SETTLE_MS`) → 1 に戻る
  4. 検出なしなら: 累積スコア加算、次のペアをスポーン
- 連鎖中はプレイヤー入力を受け付けない (`phase !== "falling"`)。

#### 2.6 スコア計算

`src/lib/puyo/score.ts` のクラシック式:

```
score += cleared * 10 * clamp(chainPower + colorBonus + groupBonus, 1, 999)
```

- `chainPower`: 連鎖段数に応じた表 (`[0, 0, 8, 16, 32, 64, 96, 128, ...]`)
- `colorBonus`: 同時消去で関わった色数 (`[0, 0, 3, 6, 12, 24]`)
- `groupBonus`: 各塊サイズに応じた加点 (5 個以上から段階加算)

#### 2.7 ゲームオーバー条件

- 次ペアをスポーンする際、pivot か orbit の初期セルが既に埋まっていれば `phase = "over"` に遷移し、タイマーを停止する。`gameover` イベントを発火。
- リセット操作で初期状態に戻る (永続化された Best Score / Best Chain は保持)。

#### 2.8 永続化

- `src/lib/puyo/persistence.ts` が `localStorage["puyo-parfait/bests/v1"]` に `{ bestScore, bestChain }` を JSON で保存。
- 読み書きは `typeof window` ガードと try/catch で SSR・プライベートブラウジングに耐える。
- engine の `constructor` で `loadBests()` を呼んで初期 state にシード。連鎖チェーン終了時に bests が更新されたら `saveBests()` を呼ぶ。`reset()` も現在の bests を再シードするので、リスタートで消えない。

#### 2.9 音響

- `AudioController` (`src/lib/puyo/audio.ts`) が Web Audio API でランタイム合成 (アセットファイル不要)。
- SFX: `move`, `rotate`, `lock`, `pop` (連鎖段数で音程アップ), `levelup` (上昇アルペジオ), `gameover` (下降サウンド)。
- BGM: 16 ステップの軽量シーケンサ (バス + メロディ) を 220ms 間隔でループ。
- ブラウザの autoplay ポリシーに従い、最初のキー入力 / `pointerdown` で `audio.ensure()` を呼んで `AudioContext` を作成、その後 BGM が開始される。M キーまたは AudioToggle ボタンで一括ミュート。

#### 2.10 表示要素

- HUD: Score (ハイライト) / Best Score / Level / 現在の連鎖数 / Best Chain
- ネクストキュー (先頭は目つき・大きめ、2 番目以降は小さく半透明)
- 一時停止オーバーレイ / ゲームオーバーオーバーレイ
- 操作キーの凡例 + Pause / Restart / AudioToggle (`Controls.tsx`)
- TouchPad (D-pad) — sm 未満の画面でのみ表示
- レイアウトは `sm` 以上で `HUD｜盤面｜キュー&操作` の 3 カラム、未満では HUD と操作を盤面の右、TouchPad を盤面の下に配置

### 3. 非機能要件

- **対応環境**: モダンブラウザ (CSS カスタムプロパティ / `backdrop-filter` / `radial-gradient` / Web Audio API / Pointer Events を使用)
- **言語**: UI ラベルは日本語と英語の併記、`<html lang="ja">`
- **テーマ**: `prefers-color-scheme` を見てライト/ダーク両対応 (`globals.css`)
- **入力**: キーボード + タッチ/マウスの両対応 (D-pad は sm 未満で表示)
- **アクセシビリティ**: 操作 UI ボタンは `<button>` ベース、`aria-label` 付き、無効化は `disabled` 属性で表現
- **音響**: 初回ジェスチャまでは無音 (autoplay 制約)、M キーまたはトグルで即時ミュート可
- **永続化**: `localStorage` に Best Score / Best Chain を保存。失敗時は無視 (プライベートブラウジング耐性)
- **パフォーマンス**: 1 フレーム内の更新はトップレベル `<PuyoGame>` の再レンダリングで吸収 — 盤面は最大 6×12=72 セルなので最適化対象外

### 4. デザイン要件

- パレットは「パフェ的に美味しそう」(`strawberry / lemon / melon / soda / grape`)。グラデーション 2 色 + ハイライト + シャドウで艶を出す。
- ぷよには白目＋瞳のキャラクター感を持たせる (`PuyoCell` の `Eye` サブコンポーネント)。
- 連鎖消去時は `puyo-pop` (拡大→消失) と `sparkles` (放射状パーティクル) を重ねる。
- 大きな状態変化 (ポーズ、ゲームオーバー、連鎖カウンタ点灯) は `banner-pop` (オーバーシュート付きスケール) で強調。

### 5. 既知の非対応 / 意図的に入れていない機能

要望が来たときに「あえて入れていない」ものを記録しておく:

- マルチプレイ / 対戦 / おじゃまぷよ
- リプレイ・履歴・アンドゥ
- ロケール切り替え (日本語固定)
- 音量スライダー (現状は ON/OFF のみ)
- BGM の差し替えロード (合成音のみ、外部音源ファイル非サポート)

### 6. 拡張時のチェックリスト

新機能を追加する際の指針:

- ルールに関わる変更 (色追加、ボードサイズ変更、連鎖式の調整) は **`src/lib/puyo/` 内で完結させる**。React に染み出さないこと。
- 新しい入力アクションは `PuyoEngine` のメソッドとして実装し、`usePuyoGame` の `actions` で公開する。タッチからも使うなら `TouchPad.tsx` のボタンも追加する。
- 新しい音響キューは `engine.ts` で `fire({ type: ... })` を発火し、`audio.ts` の `playSfx` の switch に case を追加し、`usePuyoGame.ts` の `sfxMap` も更新する。state を音用に diff しないこと。
- 落下速度カーブを変える場合は `levels.ts` の定数 (`PUYOS_PER_LEVEL`, `BASE_INTERVAL_MS`, `SPEED_FACTOR`, `MIN_INTERVAL_MS`) を編集する。engine 側のロジックは触らずに済む。
- 永続化対象を増やす場合は `persistence.ts` の `Bests` 型を拡張し、key の suffix (`v1` → `v2`) を上げてマイグレーション境界を作る。読み込みエラー時は `EMPTY_BESTS` で安全に縮退させる。
- アニメーションは `globals.css` の `@keyframes` + `--animate-*` トークン経由で追加する (Tailwind v4 のため JS 設定なし)。

