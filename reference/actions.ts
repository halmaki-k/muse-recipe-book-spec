/**
 * actions.ts — 参考コンポーネント用の型スタブ
 *
 * 実装先のスペースが公開するサーバーアクションへの依存を、この1ファイルに
 * 集約するための見本。各アクションの契約（入力・出力・挙動）は
 * actions-contract.md が正であり、このファイルは型の置き場所にすぎない。
 *
 * ASSISTANT_NAME は画面内のアシスタント表記の単一参照（SPEC.md §12）。
 * 実装環境のアシスタント名に置き換えること。
 */

export const ASSISTANT_NAME = "{{ASSISTANT_NAME}}";

export const ROLES = ["主菜", "副菜", "主食", "汁物", "その他"] as const;
export const SEASONINGS = [
  "しょうゆ",
  "みそ",
  "塩",
  "甘辛",
  "カレー",
  "トマト",
  "クリーム",
  "その他",
] as const;

export type Role = (typeof ROLES)[number];
export type Seasoning = (typeof SEASONINGS)[number];

export interface Ingredient {
  name: string;
  amount: string;
}

export interface Recipe {
  id: number;
  title: string;
  role: Role;
  seasoning: Seasoning | null;
  mainIngredient: string | null;
  servings: string | null;
  cookTimeMinutes: number | null;
  caloriesKcal: number | null;
  ingredients: Ingredient[];
  steps: string[];
  sourceName: string | null;
  sourceUrl: string | null;
  memo: string | null;
  imageUrl: string | null;
  pendingImageUrl: string | null;
  canUndoAiImage: boolean;
}

/**
 * サーバーアクションの呼び出し口。実装ではスペースのアクション基盤
 * （invoke 相当）に接続する。ここでは型のみを宣言する。
 */
export interface Actions {
  listRecipes(args: {
    query?: string;
    role?: string;
    seasoning?: string;
    mainIngredient?: string;
    minCalories?: number;
    maxCalories?: number;
    minCookTimeMinutes?: number;
    maxCookTimeMinutes?: number;
  }): Promise<{ recipes: Recipe[] }>;

  getRecipe(args: { id: number }): Promise<{ recipe: Recipe | null }>;

  updateRecipe(
    args: { id: number } & Partial<Omit<Recipe, "id">>,
  ): Promise<{ ok: true }>;

  consultRecipe(args: {
    id: number;
    instruction: string;
  }): Promise<{ reply: string; ingredients: Ingredient[]; steps: string[] }>;

  previewRecipeImage(args: {
    id: number;
    instruction?: string;
  }): Promise<{ ok: true; pendingImageUrl: string }>;

  adoptPreviewImage(args: { id: number }): Promise<{ ok: true }>;
  discardPreviewImage(args: { id: number }): Promise<{ ok: true }>;
  undoAiImage(args: { id: number }): Promise<{ ok: true }>;
}

// 実装側でアクション基盤に接続して export する想定のプレースホルダ。
export declare const actions: Actions;
