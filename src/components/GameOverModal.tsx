import React, { useState } from 'react';
import { Coins, Crown, RotateCcw, Settings2, Trophy } from 'lucide-react';
import {
  DiceFace,
  PlayerColor,
  PlayerSeat,
  PlayerStats,
  TeamId,
} from '../types/ludo';
import { COLOR_META, DICE_FACES_DESC } from '../utils/ludoEngine';

interface GameOverModalProps {
  winner: PlayerColor;
  winningTeam?: TeamId | null;
  tournamentTitle?: string | null;
  seats: PlayerSeat[];
  stats: Record<PlayerColor, PlayerStats>;
  rollHistoryCounts: Record<DiceFace, number>;
  entryCost: number;
  coinPayout: number;
  onPlayAgain: () => void;
  onBackToSetup: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  winner,
  winningTeam,
  tournamentTitle,
  seats,
  stats,
  rollHistoryCounts,
  entryCost,
  coinPayout,
  onPlayAgain,
  onBackToSetup,
}) => {
  const [crestError, setCrestError] = useState(false);
  const winnerSeat = seats.find((s) => s.color === winner);
  const winnerMeta = COLOR_META[winner];

  const activeSeats = seats
    .filter((s) => s.control !== 'off')
    .sort((a, b) => {
      if (winningTeam) {
        if (a.team === winningTeam && b.team !== winningTeam) return -1;
        if (b.team === winningTeam && a.team !== winningTeam) return 1;
      }
      if (a.color === winner) return -1;
      if (b.color === winner) return 1;
      return stats[b.color].finished - stats[a.color].finished;
    });

  const totalRolls = DICE_FACES_DESC.reduce(
    (sum, f) => sum + rollHistoryCounts[f],
    0
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-heading"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#101C16] border-2 border-amber-400/60 p-5 sm:p-6 shadow-[0_24px_64px_rgba(0,0,0,0.8)] space-y-5">
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-amber-400 shadow-lg bg-stone-900 flex items-center justify-center">
            {!crestError ? (
              <img
                src="/src/assets/images/royal_ludo_crest_1797142914296.jpg"
                alt="Royal Ludo Victory Crest"
                referrerPolicy="no-referrer"
                onError={() => setCrestError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <Crown className="w-10 h-10 text-amber-400" />
            )}
          </div>

          {tournamentTitle ? (
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
              <Trophy className="w-3.5 h-3.5" />
              <span>{tournamentTitle}</span>
            </p>
          ) : (
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
              {winningTeam ? `Team ${winningTeam} Victory` : 'Royal Victory'}
            </p>
          )}

          <h2
            id="victory-heading"
            className="font-display text-2xl font-bold text-stone-50 text-balance"
          >
            {winningTeam
              ? `Team ${winningTeam} Claims the Crown`
              : `${winnerSeat?.name ?? winnerMeta.label} Claims the Crown`}
          </h2>
          <p className="text-xs text-stone-300">
            {winningTeam
              ? 'All allied tokens reached the Royal Sanctuary'
              : `${winnerMeta.royalTitle} · All 4 pieces home`}
          </p>

          {(entryCost > 0 || coinPayout > 0) && (
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 pt-1 font-mono-nums">
              <Coins className="w-4 h-4" />
              {coinPayout > 0 ? (
                <span>+{coinPayout.toLocaleString()} Coins Won</span>
              ) : (
                <span className="text-stone-400">
                  {entryCost.toLocaleString()} Coin Entry Forfeited
                </span>
              )}
            </div>
          )}
        </div>

        {/* Standings */}
        <div className="rounded-xl bg-black/35 border border-white/10 overflow-hidden">
          <div className="grid grid-cols-4 px-3 py-2 text-[11px] font-semibold text-stone-400 border-b border-white/10">
            <span className="col-span-2">Player</span>
            <span className="text-right">Home</span>
            <span className="text-right">Captures</span>
          </div>
          {activeSeats.map((seat, idx) => {
            const meta = COLOR_META[seat.color];
            const st = stats[seat.color];
            return (
              <div
                key={seat.color}
                className="grid grid-cols-4 items-center px-3 py-2.5 text-xs border-b last:border-b-0 border-white/5"
              >
                <div className="col-span-2 flex items-center gap-2 min-w-0">
                  <span className="font-mono-nums text-stone-400 w-4">
                    {idx + 1}.
                  </span>
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: meta.primary }}
                  />
                  <span className="font-medium text-stone-100 truncate">
                    {seat.team ? `[${seat.team}] ${seat.name}` : seat.name}
                  </span>
                </div>
                <span className="text-right font-mono-nums text-amber-200">
                  {st.finished}/4
                </span>
                <span className="text-right font-mono-nums text-stone-300">
                  {st.captures}
                </span>
              </div>
            );
          })}
        </div>

        {/* Actual 6..1 Roll Breakdown */}
        {totalRolls > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-stone-400">
              <span>Match Dice Breakdown (6 to 1)</span>
              <span className="font-mono-nums">{totalRolls} rolls</span>
            </div>
            <div className="grid grid-cols-6 gap-1.5 text-center">
              {DICE_FACES_DESC.map((face) => {
                const count = rollHistoryCounts[face];
                const pct = Math.round((count / totalRolls) * 100);
                return (
                  <div
                    key={face}
                    className="py-1.5 rounded-lg bg-white/[0.04] border border-white/10"
                  >
                    <div className="text-xs font-bold text-amber-300">
                      {face}
                    </div>
                    <div className="font-mono-nums text-[11px] text-stone-300">
                      {pct}%
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onBackToSetup}
            className="h-11 px-4 rounded-xl border border-white/15 bg-white/[0.04] text-xs font-semibold text-stone-200 hover:bg-white/10 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Settings2 className="w-4 h-4" />
            <span>Lobby</span>
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="h-11 px-4 rounded-xl bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Play Again</span>
          </button>
        </div>
      </div>
    </div>
  );
};
