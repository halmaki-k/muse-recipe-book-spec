# サーバーアクション契約一覧

レシピ帳スペースが公開するサーバーアクションの契約を定義する。
クライアント（アプリ画面）とチャット側エージェントは、この契約を通じて
のみレシピ帳を操作する。型表記は TypeScript 風の擬似表記。

共通の型：

```ts
type Role = "主菜" | "副菜" | "主食" | "汁物" | "その他";
type Seasoning = "しょうゆ" | "みそ" | "塩" | "甘辛" | "カレー" | "トマト" | "クリーム" | "その他";

interface Ingredient { name: string; amount: string; }

interface Recipe {
  id: number;
  title: string;
  role: Role;
  seasoning: Seasoning | null;      // 主菜のみ必須、それ以外は null
  mainIngredient: string | null;
  servings: string | null;          // 例 "2人分"
  cookTimeMinutes: number | null;
  caloriesKcal: number | null;      // 1人分概算
  ingredients: Ingredient[];
  steps: string[];
  sourceName: string | null;
  sourceUrl: string | null;
  memo: string | null;
  imageUrl: string | null;          // 内部保存済みサムネイルの参照
  pendingImageUrl: string | null;   // AI生成の未採用プレビュー
  canUndoAiImage: boolean;          // 「元に戻す」が可能か
}
```

---

## 登録・取得・更新・削除

| アクション | 入力 | 出力 | 挙動・注意 |
| --- | --- | --- | --- |
| `addRecipe` | レシピ項目一式（title, role, seasoning, mainIngredient, servings, cookTimeMinutes, caloriesKcal, ingredients, steps, sourceName, sourceUrl, memo, 任意で image / imageUrl） | `{ created: boolean, id: number }` | 1件登録する。**重複チェック**：タイトル一致、または正規化した出典URLの一致がある場合は新規作成せず `created: false` と既存 id を返す（SPEC §8）。サムネイル未指定で sourceUrl がある場合は出典ページから取得を試み、内部保存する。 |
| `importRecipes` | `{ recipes: レシピ項目の配列 }` | `{ added: number, skipped: number }` | 一括登録。各要素に addRecipe と同じ重複チェックを適用し、重複は skipped として数える。既存レシピを上書きしない。 |
| `getRecipe` | `{ id: number }` | `{ recipe: Recipe \| null }` | 1件取得。存在しない id では null を返す。 |
| `listRecipes` | `{ query?, role?, seasoning?, mainIngredient?, minCalories?, maxCalories?, minCookTimeMinutes?, maxCookTimeMinutes? }`（すべて任意） | `{ recipes: Recipe[] }` | 更新日時の新しい順。query はタイトル・材料名・主な食材・メモへの部分一致検索。カロリー帯・調理時間帯は範囲フィルタ。 |
| `updateRecipe` | `{ id: number, ...変更するフィールドのみ }` | `{ ok: true }` | 指定されたフィールドだけを更新する。`image`（base64）または `imageUrl` を渡すとサムネイルを差し替える。どちらも渡さなければ既存サムネイルを保持する。相談の「反映」もこのアクションで行う。 |
| `deleteRecipe` | `{ id: number }` | `{ ok: true }` | 1件削除する。 |

## URL取り込み

| アクション | 入力 | 出力 | 挙動・注意 |
| --- | --- | --- | --- |
| `extractRecipeFromUrl` | `{ url: string }` | 下書き（Recipe と同形の項目＋ `alreadyRegistered: boolean` ＋ `registeredTitle: string \| null` ＋ サムネイル画像実体（取得できた場合）） | **保存しない**下書き取得（SPEC §6）。通常ページ / YouTube（概要欄＋リンク補完）/ X（スレッド解析＋返信リンク優先）/ Instagram（埋め込みページ経由）に対応。調理時間の明記が無い場合は手順から概算し、メモに「調理時間は概算です」と付ける。登録済みURLの場合は `alreadyRegistered: true` と登録済みタイトルを返す。読めない場合は理由別のエラーメッセージを返す（Instagram は専用メッセージ）。 |

## 相談

| アクション | 入力 | 出力 | 挙動・注意 |
| --- | --- | --- | --- |
| `consultRecipe` | `{ id: number, instruction: string }` | `{ reply: string, ingredients: Ingredient[], steps: string[] }` | **保存しない**。自由文の指示に対する変更案（短い返信文＋材料・手順の全量差し替え案）を返す。保存は呼び出し側が「反映」操作で updateRecipe を呼んだときのみ。**単位ルール**：単位を勝手に変えない。明示的な換算指示がある場合のみ換算し、換算根拠を reply に書く（例：バター大さじ1＝12g）。 |

## 画像生成（プレビュー方式）

| アクション | 入力 | 出力 | 挙動・注意 |
| --- | --- | --- | --- |
| `previewRecipeImage` | `{ id: number, instruction?: string }` | `{ ok: true, pendingImageUrl: string }` | AI画像を生成し、**未採用プレビュー**として保存する。現在のサムネイルは変わらない。任意の指示文（盛り付け・器・画角など）を生成に反映する。 |
| `adoptPreviewImage` | `{ id: number }` | `{ ok: true }` | プレビューをサムネイルとして採用する。差し替え前の画像は「元に戻す」用に保持する。プレビューが無い場合はエラー。 |
| `discardPreviewImage` | `{ id: number }` | `{ ok: true }` | プレビューを破棄する。サムネイルは変わらない。プレビューが無くても成功（no-op）。 |
| `undoAiImage` | `{ id: number }` | `{ ok: true }` | AI生成サムネイルを、採用前の画像に戻す。現在のサムネイルがAI生成でない場合はエラー。 |
| `generateRecipeImage` | `{ id: number, instruction?: string }` | `{ ok: true, imageUrl: string }` | 生成して**即座に**サムネイルを差し替える旧来方式／チャット側からの直接利用向け。差し替え前の画像は保持され、undoAiImage で戻せる。画面UIの標準フローはプレビュー方式（preview → adopt）を使う。 |

## サムネイル補完

| アクション | 入力 | 出力 | 挙動・注意 |
| --- | --- | --- | --- |
| `backfillThumbnails` | `{ recipeId: number }`（単体指定）／引数なし（一括） | `{ attempted: number, updated: number, failed: number }` | サムネイル未設定のレシピについて、出典ページ（YouTube動画画像や og:image）から取得して内部保存する。`recipeId` を指定した場合はその1件を対象とし、設定済みでも再取得する。**引数のキー名は `recipeId`**。呼び出し側と実装側で形式を食い違わせないこと（例：`ids` 配列では対象が認識されず attempted=0 になる、といった事故が起こりうる）。 |
