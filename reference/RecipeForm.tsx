/**
 * RecipeForm.tsx — 編集フォームの参考実装
 *
 * 仕様の要点（SPEC.md §1, §3）:
 * - このフォームは既存レシピの「編集」専用。新規登録はチャット経由のみで、
 *   アプリ内に登録導線を持たない（推奨構成）。
 * - 保存は updateRecipe アクションで行う。渡したフィールドだけが更新される。
 * - 分類は役割（必須）/ 味付け（主菜のみ必須・1つ）/ 主な食材（任意）。
 *
 * このファイル単体では動作しない参照用コードである。
 */
import { useState } from "react";
import {
  actions,
  ROLES,
  SEASONINGS,
  type Ingredient,
  type Recipe,
} from "./actions";

interface FormState {
  title: string;
  role: string;
  seasoning: string;
  mainIngredient: string;
  servings: string;
  cookTimeMinutes: string;
  caloriesKcal: string;
  ingredients: Ingredient[];
  steps: string[];
  memo: string;
}

function initialForm(recipe: Recipe): FormState {
  return {
    title: recipe.title,
    role: recipe.role,
    seasoning: recipe.seasoning ?? "",
    mainIngredient: recipe.mainIngredient ?? "",
    servings: recipe.servings ?? "",
    cookTimeMinutes: recipe.cookTimeMinutes?.toString() ?? "",
    caloriesKcal: recipe.caloriesKcal?.toString() ?? "",
    ingredients: recipe.ingredients.map((i) => ({ ...i })),
    steps: [...recipe.steps],
    memo: recipe.memo ?? "",
  };
}

export function RecipeForm({
  recipe,
  onSaved,
  onCancel,
}: {
  recipe: Recipe; // 編集対象は必須（新規作成には使わない）
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<FormState>(() => initialForm(recipe));
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function handleSave() {
    setSaving(true);
    try {
      await actions.updateRecipe({
        id: recipe.id,
        title: form.title,
        role: form.role,
        // 味付けは主菜以外では付けない
        seasoning: form.role === "主菜" ? form.seasoning || "その他" : null,
        mainIngredient: form.mainIngredient || null,
        servings: form.servings || null,
        cookTimeMinutes: form.cookTimeMinutes
          ? Number(form.cookTimeMinutes)
          : null,
        caloriesKcal: form.caloriesKcal ? Number(form.caloriesKcal) : null,
        ingredients: form.ingredients.filter((i) => i.name.trim()),
        steps: form.steps.filter((s) => s.trim()),
        memo: form.memo || null,
      });
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-16">
      <h1 className="py-4 text-lg font-bold">レシピを編集</h1>

      <label className="block text-sm">
        タイトル
        <input
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          className="mt-1 w-full rounded-xl border px-3 py-2"
        />
      </label>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <label className="block text-sm">
          役割
          <select
            value={form.role}
            onChange={(e) => set("role", e.target.value)}
            className="mt-1 w-full rounded-xl border px-2 py-2"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          味付け（主菜のみ）
          <select
            value={form.seasoning}
            onChange={(e) => set("seasoning", e.target.value)}
            disabled={form.role !== "主菜"}
            className="mt-1 w-full rounded-xl border px-2 py-2 disabled:opacity-40"
          >
            <option value="">未設定</option>
            {SEASONINGS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          主な食材
          <input
            value={form.mainIngredient}
            onChange={(e) => set("mainIngredient", e.target.value)}
            className="mt-1 w-full rounded-xl border px-3 py-2"
          />
        </label>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <label className="block text-sm">
          何人分
          <input
            value={form.servings}
            onChange={(e) => set("servings", e.target.value)}
            placeholder="例: 2人分"
            className="mt-1 w-full rounded-xl border px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          調理時間（分）
          <input
            value={form.cookTimeMinutes}
            onChange={(e) => set("cookTimeMinutes", e.target.value)}
            inputMode="numeric"
            className="mt-1 w-full rounded-xl border px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          カロリー（1人分 kcal）
          <input
            value={form.caloriesKcal}
            onChange={(e) => set("caloriesKcal", e.target.value)}
            inputMode="numeric"
            className="mt-1 w-full rounded-xl border px-3 py-2"
          />
        </label>
      </div>

      {/* 材料: 名前と分量のペアを1件ずつ編集する */}
      <h2 className="mt-6 text-sm font-semibold">材料</h2>
      <div className="mt-2 flex flex-col gap-2">
        {form.ingredients.map((ing, i) => (
          <div key={i} className="grid grid-cols-[1fr_8rem] gap-2">
            <input
              value={ing.name}
              onChange={(e) => {
                const next = [...form.ingredients];
                next[i] = { ...next[i], name: e.target.value };
                set("ingredients", next);
              }}
              placeholder="材料名"
              className="rounded-xl border px-3 py-2 text-sm"
            />
            <input
              value={ing.amount}
              onChange={(e) => {
                const next = [...form.ingredients];
                next[i] = { ...next[i], amount: e.target.value };
                set("ingredients", next);
              }}
              placeholder="分量"
              className="rounded-xl border px-3 py-2 text-sm"
            />
          </div>
        ))}
        <button
          onClick={() =>
            set("ingredients", [...form.ingredients, { name: "", amount: "" }])
          }
          className="self-start rounded-xl border px-3 py-1 text-sm"
        >
          ＋ 材料を追加
        </button>
      </div>

      {/* 手順: 1行＝1工程 */}
      <h2 className="mt-6 text-sm font-semibold">手順</h2>
      <div className="mt-2 flex flex-col gap-2">
        {form.steps.map((step, i) => (
          <textarea
            key={i}
            value={step}
            onChange={(e) => {
              const next = [...form.steps];
              next[i] = e.target.value;
              set("steps", next);
            }}
            rows={2}
            className="w-full rounded-xl border px-3 py-2 text-sm"
          />
        ))}
        <button
          onClick={() => set("steps", [...form.steps, ""])}
          className="self-start rounded-xl border px-3 py-1 text-sm"
        >
          ＋ 手順を追加
        </button>
      </div>

      <label className="mt-6 block text-sm">
        メモ
        <textarea
          value={form.memo}
          onChange={(e) => set("memo", e.target.value)}
          rows={3}
          className="mt-1 w-full rounded-xl border px-3 py-2"
        />
      </label>

      <div className="mt-6 flex gap-2">
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-xl bg-neutral-800 px-5 py-2 text-sm text-white disabled:opacity-50"
        >
          保存する
        </button>
        <button
          onClick={onCancel}
          className="rounded-xl border px-5 py-2 text-sm"
        >
          キャンセル
        </button>
      </div>
    </div>
  );
}
