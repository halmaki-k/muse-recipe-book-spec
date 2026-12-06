/**
 * RecipeDetail.tsx — 詳細画面の参考実装
 *
 * 仕様の要点（SPEC.md §5, §10）:
 * - 画像は 16:9 枠に cover 表示
 * - 材料はグリッド行（材料名=残り全幅 / 分量=固定幅・右寄せ）。
 *   テーブルは使わない。材料名の長さで幅が変動しないこと
 * - 人数変更で分量を比例換算して表示する（保存値は変えない）
 * - 全テキストに overflow-wrap: anywhere を徹底し、長いURLでも
 *   ページ全体に横スクロールを発生させない（ページに overflow-x: clip）
 * - 画像生成は生成→プレビュー→「生成画像を使用」で初めて差し替え、
 *   採用後は「元に戻す」可、生成中はキャンセル可
 *
 * このファイル単体では動作しない参照用コードである。
 */
import { useMemo, useRef, useState } from "react";
import { actions, ASSISTANT_NAME, type Recipe } from "./actions";
import { ConsultPanel } from "./ConsultPanel";

/** "大さじ2" "200g" "1/2個" のような分量文字列から先頭の数値を取り出す */
function parseAmount(amount: string): { value: number; rest: string } | null {
  const m = amount.match(/^(\d+(?:\.\d+)?|\d+\/\d+)\s*(.*)$/);
  if (!m) return null;
  const raw = m[1];
  const value = raw.includes("/")
    ? raw.split("/").map(Number).reduce((a, b) => a / b)
    : Number(raw);
  return { value, rest: m[2] ?? "" };
}

function formatValue(v: number): string {
  if (Number.isInteger(v)) return String(v);
  return String(Math.round(v * 10) / 10);
}

/** 基準人数に対する表示人数の比で分量を換算する。換算できない表記はそのまま返す */
function scaleAmount(amount: string, ratio: number): string {
  if (ratio === 1) return amount;
  const parsed = parseAmount(amount);
  if (!parsed) return amount; // 「適量」「少々」などは換算しない
  return `${formatValue(parsed.value * ratio)}${parsed.rest}`;
}

/** "2人分" のような servings 文字列から人数を取り出す */
function servingsCount(servings: string | null): number | null {
  if (!servings) return null;
  const m = servings.match(/(\d+(?:\.\d+)?)\s*人分/);
  return m ? Number(m[1]) : null;
}

export function RecipeDetail({
  recipe: initial,
  onBack,
  onEdit,
}: {
  recipe: Recipe;
  onBack: () => void;
  onEdit: (recipe: Recipe) => void;
}) {
  const [recipe, setRecipe] = useState(initial);
  const [displayServings, setDisplayServings] = useState<number | null>(
    servingsCount(initial.servings),
  );
  const [generating, setGenerating] = useState(false);
  const [genInstruction, setGenInstruction] = useState("");
  const abortRef = useRef(false);

  const baseServings = servingsCount(recipe.servings);
  const ratio =
    baseServings && displayServings ? displayServings / baseServings : 1;

  const tags = useMemo(
    () =>
      [recipe.role, recipe.seasoning, recipe.mainIngredient].filter(
        (t): t is string => !!t,
      ),
    [recipe],
  );

  async function refresh() {
    const res = await actions.getRecipe({ id: recipe.id });
    if (res.recipe) setRecipe(res.recipe);
  }

  async function handleGenerate() {
    abortRef.current = false;
    setGenerating(true);
    try {
      await actions.previewRecipeImage({
        id: recipe.id,
        instruction: genInstruction || undefined,
      });
      if (!abortRef.current) await refresh();
    } finally {
      setGenerating(false);
    }
  }

  return (
    // ページ全体の横スクロールを禁止する
    <div className="mx-auto w-full max-w-2xl overflow-x-clip px-4 pb-16 [overflow-wrap:anywhere]">
      <button onClick={onBack} className="py-3 text-sm">
        ← 一覧へ
      </button>

      {/* 画像: 16:9 枠に cover */}
      <div className="aspect-video w-full overflow-hidden rounded-2xl bg-neutral-200">
        {recipe.imageUrl ? (
          <img
            src={recipe.imageUrl}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : null}
      </div>

      <h1 className="mt-4 min-w-0 text-xl font-bold">{recipe.title}</h1>

      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        {tags.map((t) => (
          <span key={t} className="rounded-full border px-2 py-0.5">
            {t}
          </span>
        ))}
        {recipe.cookTimeMinutes != null && (
          <span className="rounded-full bg-neutral-100 px-2 py-0.5">
            約{recipe.cookTimeMinutes}分
          </span>
        )}
        {recipe.caloriesKcal != null && (
          <span className="rounded-full bg-neutral-100 px-2 py-0.5">
            1人分 約{recipe.caloriesKcal}kcal
          </span>
        )}
      </div>

      {/* 人数切り替え（表示上の換算のみ。保存値は変えない） */}
      {baseServings != null && (
        <div className="mt-5 flex items-center gap-2 text-sm">
          <span className="opacity-70">分量表示:</span>
          {[1, 2, 3, 4].map((n) => (
            <button
              key={n}
              onClick={() => setDisplayServings(n)}
              className={`rounded-full border px-3 py-1 ${
                displayServings === n ? "bg-neutral-800 text-white" : ""
              }`}
            >
              {n}人分
            </button>
          ))}
        </div>
      )}

      {/* 材料: グリッド行。材料名=残り全幅(1fr)、分量=固定幅・右寄せ。
          テーブルではないので、最長行に引っ張られて幅が変わることはない */}
      <h2 className="mt-6 text-base font-semibold">材料</h2>
      <div className="mt-2 flex flex-col divide-y rounded-xl border">
        {recipe.ingredients.map((ing, i) => (
          <div
            key={i}
            className="grid min-w-0 grid-cols-[1fr_7rem] items-baseline gap-2 px-3 py-2"
          >
            <span className="min-w-0">{ing.name}</span>
            <span className="text-right">
              {scaleAmount(ing.amount, ratio)}
            </span>
          </div>
        ))}
      </div>

      {/* 手順 */}
      <h2 className="mt-6 text-base font-semibold">作り方</h2>
      <ol className="mt-2 flex flex-col gap-3">
        {recipe.steps.map((step, i) => (
          <li key={i} className="flex min-w-0 gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-800 text-xs text-white">
              {i + 1}
            </span>
            <p className="min-w-0 flex-1 text-sm leading-relaxed">{step}</p>
          </li>
        ))}
      </ol>

      {recipe.memo && (
        <div className="mt-6 rounded-xl bg-neutral-50 p-3 text-sm">
          <h2 className="mb-1 font-semibold">メモ</h2>
          <p className="min-w-0">{recipe.memo}</p>
        </div>
      )}

      {recipe.sourceUrl && (
        <p className="mt-4 min-w-0 text-xs opacity-70">
          出典:{" "}
          <a href={recipe.sourceUrl} className="underline">
            {recipe.sourceName ?? recipe.sourceUrl}
          </a>
        </p>
      )}

      <div className="mt-6 flex gap-2">
        <button
          onClick={() => onEdit(recipe)}
          className="rounded-xl border px-4 py-2 text-sm"
        >
          レシピを編集
        </button>
      </div>

      {/* 画像生成: 生成→プレビュー→採用の3段階 */}
      <section className="mt-10 rounded-2xl border p-4">
        <h2 className="text-base font-semibold">
          {ASSISTANT_NAME}で画像を生成
        </h2>
        <input
          value={genInstruction}
          onChange={(e) => setGenInstruction(e.target.value)}
          placeholder="指示（任意）: 器の種類、盛り付け、画角など"
          className="mt-3 w-full rounded-xl border px-3 py-2 text-sm"
        />
        {generating ? (
          <div className="mt-3 flex items-center gap-3">
            {/* 待機アニメーション（アシスタントのアバター等）をここに出す */}
            <span className="animate-pulse text-sm">生成中…</span>
            <button
              onClick={() => {
                abortRef.current = true;
                setGenerating(false);
              }}
              className="rounded-xl border px-3 py-1 text-sm"
            >
              キャンセル
            </button>
          </div>
        ) : (
          <button
            onClick={handleGenerate}
            className="mt-3 rounded-xl bg-neutral-800 px-4 py-2 text-sm text-white"
          >
            画像を生成
          </button>
        )}

        {recipe.pendingImageUrl && !generating && (
          <div className="mt-4">
            <div className="aspect-video w-full overflow-hidden rounded-xl bg-neutral-200">
              <img
                src={recipe.pendingImageUrl}
                alt=""
                className="h-full w-full object-cover"
              />
            </div>
            <div className="mt-2 flex gap-2">
              <button
                onClick={async () => {
                  await actions.adoptPreviewImage({ id: recipe.id });
                  await refresh();
                }}
                className="rounded-xl bg-neutral-800 px-4 py-2 text-sm text-white"
              >
                生成画像を使用
              </button>
              <button
                onClick={async () => {
                  await actions.discardPreviewImage({ id: recipe.id });
                  await refresh();
                }}
                className="rounded-xl border px-4 py-2 text-sm"
              >
                破棄する
              </button>
            </div>
          </div>
        )}

        {recipe.canUndoAiImage && (
          <button
            onClick={async () => {
              await actions.undoAiImage({ id: recipe.id });
              await refresh();
            }}
            className="mt-3 text-sm underline"
          >
            元の画像に戻す
          </button>
        )}
      </section>

      {/* 相談パネル */}
      <ConsultPanel recipe={recipe} onApplied={refresh} />
    </div>
  );
}
