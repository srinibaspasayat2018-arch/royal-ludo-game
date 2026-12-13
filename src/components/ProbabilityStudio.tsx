import React from 'react';
import { RotateCcw } from 'lucide-react';
import {
  DiceFace,
  DiceWeights,
  ProbabilityPresetId,
  ProbabilityScope,
} from '../types/ludo';
import {
  DICE_FACES_DESC,
  normalizeWeights,
  PROBABILITY_PRESETS,
} from '../utils/ludoEngine';
import { DiceFaceSvg } from './RoyalDice';

interface ProbabilityStudioProps {
  weights: DiceWeights;
  presetId: ProbabilityPresetId;
  scope: ProbabilityScope;
  rollHistoryCounts: Record<DiceFace, number>;
  onSelectPreset: (preset: Exclude<ProbabilityPresetId, 'custom'>) => void;
  onChangeWeight: (face: DiceFace, value: number) => void;
  onChangeScope: (scope: ProbabilityScope) => void;
  onResetStats: () => void;
}

export const ProbabilityStudio: React.FC<ProbabilityStudioProps> = ({
  weights,
  presetId,
  scope,
  rollHistoryCounts,
  onSelectPreset,
  onChangeWeight,
  onChangeScope,
  onResetStats,
}) => {
  const normalized = normalizeWeights(weights);
  const totalActualRolls = DICE_FACES_DESC.reduce(
    (sum, face) => sum + rollHistoryCounts[face],
    0
  );

  return (
    <div className="space-y-4">
      {/* Header & Scope */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-amber-100">
            Dice Probability (6, 5, 4, 3, 2, 1)
          </h3>
          <p className="text-xs text-stone-400">
            Adjust relative weight for each face from 6 down to 1.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-black/35 border border-amber-500/20">
          <button
            type="button"
            onClick={() => onChangeScope('all')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
              scope === 'all'
                ? 'bg-amber-500 text-stone-950'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            All Players
          </button>
          <button
            type="button"
            onClick={() => onChangeScope('human-only')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
              scope === 'human-only'
                ? 'bg-amber-500 text-stone-950'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            Humans Only
          </button>
        </div>
      </div>

      {/* Presets */}
      <div className="grid grid-cols-2 gap-1.5">
        {(Object.keys(PROBABILITY_PRESETS) as Exclude<ProbabilityPresetId, 'custom'>[]).map(
          (id) => {
            const p = PROBABILITY_PRESETS[id];
            const active = presetId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectPreset(id)}
                className={`px-3 py-2 text-left rounded-lg border transition-colors min-h-[44px] ${
                  active
                    ? 'bg-amber-500/15 border-amber-400 text-amber-100'
                    : 'bg-white/[0.03] border-white/10 text-stone-300 hover:border-amber-500/40'
                }`}
              >
                <div className="text-xs font-semibold truncate">{p.label}</div>
                <div className="text-[11px] text-stone-400 truncate">
                  {id === 'fair'
                    ? '16.7% equal'
                    : id === 'descending'
                    ? '28 · 24 · 18 · 14 · 10 · 6%'
                    : id === 'royal-sixes'
                    ? 'Boosted 6s & 5s'
                    : 'Higher 1s, 2s & 3s'}
                </div>
              </button>
            );
          }
        )}
      </div>

      {/* 6, 5, 4, 3, 2, 1 Sliders */}
      <div className="space-y-2.5 pt-1">
        {DICE_FACES_DESC.map((face) => {
          const pct = normalized[face];
          const actualCount = rollHistoryCounts[face];
          const actualPct =
            totalActualRolls > 0 ? (actualCount / totalActualRolls) * 100 : 0;

          return (
            <div
              key={face}
              className="flex items-center gap-3 px-2.5 py-2 rounded-xl bg-white/[0.03] border border-white/[0.07]"
            >
              <div className="shrink-0">
                <DiceFaceSvg face={face} size={32} />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold text-stone-200">
                    Roll {face}
                  </span>
                  <div className="flex items-center gap-2 font-mono-nums text-[11px]">
                    <span className="text-amber-300 font-semibold">
                      {pct.toFixed(1)}%
                    </span>
                    {totalActualRolls > 0 && (
                      <>
                        <span className="text-stone-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-stone-400">
                          Actual {actualPct.toFixed(0)}% ({actualCount})
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  aria-label={`Probability weight for rolling ${face}`}
                  value={Math.round(weights[face])}
                  onChange={(e) => onChangeWeight(face, Number(e.target.value))}
                  className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-stone-800 accent-amber-400"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer summary */}
      <div className="flex items-center justify-between pt-1 text-xs text-stone-400 border-t border-white/10">
        <span className="font-mono-nums">
          Total rolls recorded: {totalActualRolls}
        </span>
        {totalActualRolls > 0 && (
          <button
            type="button"
            onClick={onResetStats}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs text-stone-300 hover:text-white hover:bg-white/10 transition-colors min-h-[36px]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Counts</span>
          </button>
        )}
      </div>
    </div>
  );
};
