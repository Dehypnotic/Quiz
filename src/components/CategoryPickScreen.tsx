import { useState } from 'react';
import { ArrowRight, Check, Layers, Mic, RotateCcw } from 'lucide-react';
import type {
  CategoryGroup,
  PublicGameState,
  SubcategorySelection,
} from '../types/quiz';

interface CategoryPickScreenProps {
  state: PublicGameState;
  myPlayerId: string;
  isHost: boolean;
  onPickCategory: (
    category: string,
    subcategories?: string[] | null,
    selections?: SubcategorySelection[] | null
  ) => void;
}

function formatCount(available: number, total: number): string {
  return available === total ? `${total} spm` : `${available}/${total} spm`;
}

export function CategoryPickScreen({
  state,
  myPlayerId,
  isHost,
  onPickCategory,
}: CategoryPickScreenProps) {
  const [selected, setSelected] = useState<SubcategorySelection[]>([]);

  const picker = state.players.find((p) => p.id === state.categoryPickerId);
  const quizmaster = state.players.find((p) => p.id === state.quizmasterId);
  const isMyTurnToPick = myPlayerId === state.categoryPickerId;
  const canPick = isMyTurnToPick || isHost;

  const isGroupUsed = (group: CategoryGroup) =>
    state.usedCategories.includes(group.category) ||
    group.subcategories.every((sub) =>
      state.usedCategories.includes(`${group.category} • ${sub.name}`)
    );

  const isSelected = (category: string, subcategory: string) =>
    selected.some(
      (s) => s.category === category && s.subcategory === subcategory
    );

  const toggleSubcategory = (category: string, subcategory: string) => {
    if (!canPick) return;
    setSelected((prev) =>
      prev.some((s) => s.category === category && s.subcategory === subcategory)
        ? prev.filter(
            (s) => !(s.category === category && s.subcategory === subcategory)
          )
        : [...prev, { category, subcategory }]
    );
  };

  const selectedQuestionCount = state.categoryChoices.reduce((sum, group) => {
    return (
      sum +
      group.subcategories
        .filter((sub) => isSelected(group.category, sub.name))
        .reduce((subSum, sub) => subSum + sub.availableCount, 0)
    );
  }, 0);

  return (
    <div className={`space-y-5 pt-4 ${canPick && selected.length > 0 ? 'pb-28' : 'pb-8'}`}>
      <div className="text-center">
        <span className="inline-block rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-300">
          Runde {state.currentRound} av {state.settings.roundsCount}
        </span>

        {isMyTurnToPick ? (
          <>
            <h2 className="mt-3 text-2xl font-extrabold text-white">
              Velg kategori for runden
            </h2>
            <p className="mt-1.5 text-sm font-medium text-emerald-300">
              Start en hel hovedkategori, eller plukk underkategorier fritt!
            </p>
          </>
        ) : (
          <>
            <h2 className="mt-3 text-2xl font-extrabold text-white">
              {picker?.name ?? 'Verten'} velger kategori
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              {isHost
                ? `Venter på ${picker?.name ?? 'spiller'} (du kan også velge som vert).`
                : 'Neste runde starter straks – her er kategoriene:'}
            </p>
          </>
        )}

        {quizmaster && (
          <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
            <Mic className="h-3.5 w-3.5" />
            Oppleser denne runden: {quizmaster.name}
          </p>
        )}
      </div>

      <div className="space-y-3">
        {state.categoryChoices.map((group) => {
          const groupUsed = isGroupUsed(group);
          const selectedInGroup = group.subcategories.filter((sub) =>
            isSelected(group.category, sub.name)
          ).length;

          return (
            <div
              key={group.category}
              className={`rounded-2xl border p-3.5 transition ${
                selectedInGroup > 0
                  ? 'border-indigo-500/60 bg-slate-900'
                  : groupUsed
                    ? 'border-slate-800/70 bg-slate-900/50'
                    : 'border-slate-800 bg-slate-900/90'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
                    <Layers className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`truncate text-sm font-bold ${
                          groupUsed && selectedInGroup === 0
                            ? 'text-slate-400'
                            : 'text-white'
                        }`}
                      >
                        {group.category}
                      </span>
                      <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                        {formatCount(group.availableCount, group.totalCount)}
                      </span>
                      {groupUsed && (
                        <span className="rounded-md bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                          Spilt
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {canPick && (
                  <button
                    type="button"
                    onClick={() => onPickCategory(group.category, null)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-bold text-indigo-200 transition hover:bg-indigo-500/25 active:scale-95"
                  >
                    Start hele
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {group.subcategories.map((sub) => {
                  const active = isSelected(group.category, sub.name);
                  const subUsed = state.usedCategories.includes(
                    `${group.category} • ${sub.name}`
                  );

                  return (
                    <button
                      key={sub.name}
                      type="button"
                      disabled={!canPick}
                      onClick={() => toggleSubcategory(group.category, sub.name)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'border-emerald-400 bg-emerald-500/20 text-white shadow-sm'
                          : subUsed
                            ? 'border-slate-800/70 bg-slate-950/40 text-slate-500 hover:border-slate-700 hover:text-slate-300'
                            : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700 hover:text-white'
                      } disabled:cursor-default`}
                    >
                      {active && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      )}
                      <span>{sub.name}</span>
                      <span className="text-[10px] text-slate-500">
                        {sub.availableCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {canPick && selected.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-800 bg-slate-950/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-md items-center gap-2">
            <button
              type="button"
              onClick={() => setSelected([])}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-3.5 text-xs font-bold text-slate-300 hover:bg-slate-800 hover:text-white"
              title="Nullstill valg"
            >
              <RotateCcw className="h-4 w-4" />
              Nullstill
            </button>
            <button
              type="button"
              onClick={() => onPickCategory(selected[0].category, null, selected)}
              className="flex-1 rounded-2xl bg-emerald-500 px-4 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition active:scale-[0.99]"
            >
              Start med {selected.length} valgte ({selectedQuestionCount} spm) →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
