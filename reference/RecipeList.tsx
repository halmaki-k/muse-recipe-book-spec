/**
 * RecipeList.tsx — 一覧画面の参考実装
 *
 * 仕様の要点（SPEC.md §4）:
 * - スマホ2列グリッド
 * - サムネイルは 4:3 全面表示、タイトルは最大2行・常に2行分の高さを確保
 * - 材料は1行、調理時間とカロリーはチップ表示、金額は表示しない
 * - タグ行は1行の横スクロール
 * - カロリー帯・調理時間帯フィルタ、タイトル・食材名の自由検索
 *
 * データ取得は actions 契約（actions-contract.md）に依存する。
 * このファイル単体では動作しない参照用コードである。
 */
import { useEffect, useMemo, useState } from "react";
import { actions, type Recipe } from "./actions";

const CALORIE_BANDS = [
  { label: "カロリー: すべて", min: undefined, max: undefined },
  { label: "〜300kcal", min: undefined, max: 300 },
  { label: "301〜500kcal", min: 301, max: 500 },
  { label: "501kcal〜", min: 501, max: undefined },
] as const;

const TIME_BANDS = [
  { label: "時間: すべて", min: undefined, max: undefined },
  { label: "〜15分", min: undefined, max: 15 },
  { label: "16〜30分", min: 16, max: 30 },
  { label: "31分〜", min: 31, max: undefined },
] as const;

export function RecipeList({
  onSelect,
}: {
  onSelect: (recipe: Recipe) => void;
}) {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [query, setQuery] = useState("");
  const [calorieBand, setCalorieBand] = useState(0);
  const [timeBand, setTimeBand] = useState(0);

  useEffect(() => {
    let cancelled = false;
    actions
      .listRecipes({
        query: query || undefined,
        minCalories: CALORIE_BANDS[calorieBand].min,
        maxCalories: CALORIE_BANDS[calorieBand].max,
        minCookTimeMinutes: TIME_BANDS[timeBand].min,
        maxCookTimeMinutes: TIME_BANDS[timeBand].max,
      })
      .then((res) => {
        if (!cancelled) setRecipes(res.recipes);
      });
    return () => {
      cancelled = true;
    };
  }, [query, calorieBand, timeBand]);

  return (
    <div className="mx-auto w-full max-w-3xl px-3 pb-10">
      {/* 検索とフィルタ */}
      <div className="sticky top-0 z-10 bg-[var(--background)] py-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="タイトル・食材名で検索"
          className="w-full rounded-xl border px-3 py-2 text-sm"
        />
        <div className="mt-2 flex gap-2">
          <select
            value={calorieBand}
            onChange={(e) => setCalorieBand(Number(e.target.value))}
            className="rounded-lg border px-2 py-1 text-xs"
          >
            {CALORIE_BANDS.map((b, i) => (
              <option key={b.label} value={i}>
                {b.label}
              </option>
            ))}
          </select>
          <select
            value={timeBand}
            onChange={(e) => setTimeBand(Number(e.target.value))}
            className="rounded-lg border px-2 py-1 text-xs"
          >
            {TIME_BANDS.map((b, i) => (
              <option key={b.label} value={i}>
                {b.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {recipes.length === 0 ? (
        <p className="px-2 py-16 text-center text-sm opacity-70">
          まだレシピがありません。料理動画のリンクやレシピのページを
          チャットで送ると、レシピに起こしてここへ登録します。
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {recipes.map((r) => (
            <RecipeCard key={r.id} recipe={r} onSelect={onSelect} />
          ))}
        </div>
      )}
    </div>
  );
}

function RecipeCard({
  recipe,
  onSelect,
}: {
  recipe: Recipe;
  onSelect: (recipe: Recipe) => void;
}) {
  const ingredientLine = useMemo(
    () => recipe.ingredients.map((i) => i.name).join("、"),
    [recipe.ingredients],
  );
  const tags = [recipe.role, recipe.seasoning, recipe.mainIngredient].filter(
    (t): t is string => !!t,
  );

  return (
    <button
      onClick={() => onSelect(recipe)}
      className="flex flex-col overflow-hidden rounded-2xl border text-left shadow-sm"
    >
      {/* サムネイル: 4:3 全面表示 */}
      <div className="aspect-[4/3] w-full overflow-hidden bg-neutral-200">
        {recipe.imageUrl ? (
          <img
            src={recipe.imageUrl}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : null}
      </div>

      <div className="flex w-full flex-col gap-1 p-2">
        {/* タイトル: 最大2行、常に2行分の高さを確保してカード高を揃える */}
        <h3 className="line-clamp-2 min-h-[2.5em] text-sm font-semibold leading-snug">
          {recipe.title}
        </h3>

        {/* 材料: 1行のみ */}
        <p className="truncate text-xs opacity-70">{ingredientLine}</p>

        {/* チップ: 調理時間とカロリー。金額は表示しない */}
        <div className="flex gap-1">
          {recipe.cookTimeMinutes != null && (
            <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[11px]">
              {recipe.cookTimeMinutes}分
            </span>
          )}
          {recipe.caloriesKcal != null && (
            <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[11px]">
              {recipe.caloriesKcal}kcal
            </span>
          )}
        </div>

        {/* タグ行: 1行の横スクロール。カードの高さに影響させない */}
        <div className="flex gap-1 overflow-x-auto whitespace-nowrap [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tags.map((t) => (
            <span
              key={t}
              className="rounded-full border px-2 py-0.5 text-[11px]"
            >
              {t}
            </span>
          ))}
        </div>
      </div>
    </button>
  );
}
