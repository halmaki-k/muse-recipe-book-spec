/**
 * ConsultPanel.tsx — 相談パネルの参考実装
 *
 * 仕様の要点（SPEC.md §9）:
 * - 自由文の指示（材料・手順の変更）に対し、変更案が返ってくる
 * - 相談しただけでは保存しない。「この内容でレシピに反映」を押した
 *   ときだけ updateRecipe で保存する
 * - 単位ルール: 単位を勝手に変えない。明示的な換算指示がある場合のみ
 *   換算し、換算根拠を返信文に書く（例: バター大さじ1＝12g）
 *   ※ このルールはサーバー側 consultRecipe の振る舞いであり、
 *      パネル側は案の表示と反映のみを担う
 *
 * このファイル単体では動作しない参照用コードである。
 */
import { useState } from "react";
import {
  actions,
  ASSISTANT_NAME,
  type Ingredient,
  type Recipe,
} from "./actions";

interface Proposal {
  reply: string;
  ingredients: Ingredient[];
  steps: string[];
}

export function ConsultPanel({
  recipe,
  onApplied,
}: {
  recipe: Recipe;
  onApplied: () => void;
}) {
  const [instruction, setInstruction] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [applying, setApplying] = useState(false);

  async function handleConsult() {
    if (!instruction.trim()) return;
    setWaiting(true);
    setProposal(null);
    try {
      const res = await actions.consultRecipe({
        id: recipe.id,
        instruction,
      });
      setProposal({
        reply: res.reply,
        ingredients: res.ingredients,
        steps: res.steps,
      });
    } finally {
      setWaiting(false);
    }
  }

  async function handleApply() {
    if (!proposal) return;
    setApplying(true);
    try {
      // 保存はこの「反映」操作のときだけ行う
      await actions.updateRecipe({
        id: recipe.id,
        ingredients: proposal.ingredients,
        steps: proposal.steps,
      });
      setProposal(null);
      setInstruction("");
      onApplied();
    } finally {
      setApplying(false);
    }
  }

  return (
    <section className="mt-10 rounded-2xl border p-4 [overflow-wrap:anywhere]">
      <h2 className="text-base font-semibold">{ASSISTANT_NAME}に相談</h2>
      <p className="mt-1 text-xs opacity-70">
        材料や手順の変更を自由に書いてください。変更案が返ってきます。
        反映ボタンを押すまで、レシピは変わりません。
      </p>

      <textarea
        value={instruction}
        onChange={(e) => setInstruction(e.target.value)}
        rows={3}
        placeholder="例: 鶏肉を豚肉に変えて / バターを大さじ3からグラムに直して"
        className="mt-3 w-full rounded-xl border px-3 py-2 text-sm"
      />

      {waiting ? (
        <div className="mt-3 flex items-center gap-3">
          {/* 待機アニメーション（アシスタントのアバター等）をここに出す */}
          <span className="animate-pulse text-sm">
            {ASSISTANT_NAME}が考え中…
          </span>
        </div>
      ) : (
        <button
          onClick={handleConsult}
          disabled={!instruction.trim()}
          className="mt-3 rounded-xl bg-neutral-800 px-4 py-2 text-sm text-white disabled:opacity-50"
        >
          相談する
        </button>
      )}

      {proposal && (
        <div className="mt-4 rounded-xl bg-neutral-50 p-3">
          <p className="min-w-0 text-sm">{proposal.reply}</p>

          <h3 className="mt-3 text-sm font-semibold">変更後の材料</h3>
          <div className="mt-1 flex flex-col divide-y rounded-xl border bg-white">
            {proposal.ingredients.map((ing, i) => (
              <div
                key={i}
                className="grid min-w-0 grid-cols-[1fr_7rem] gap-2 px-3 py-1.5 text-sm"
              >
                <span className="min-w-0">{ing.name}</span>
                <span className="text-right">{ing.amount}</span>
              </div>
            ))}
          </div>

          <h3 className="mt-3 text-sm font-semibold">変更後の手順</h3>
          <ol className="mt-1 flex flex-col gap-2">
            {proposal.steps.map((step, i) => (
              <li key={i} className="min-w-0 text-sm">
                {i + 1}. {step}
              </li>
            ))}
          </ol>

          <div className="mt-4 flex gap-2">
            <button
              onClick={handleApply}
              disabled={applying}
              className="rounded-xl bg-neutral-800 px-4 py-2 text-sm text-white disabled:opacity-50"
            >
              この内容でレシピに反映
            </button>
            <button
              onClick={() => setProposal(null)}
              className="rounded-xl border px-4 py-2 text-sm"
            >
              やめる
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
