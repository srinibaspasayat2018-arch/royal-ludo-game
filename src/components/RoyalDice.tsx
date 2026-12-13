import React from 'react';
import { DiceFace, PlayerColor } from '../types/ludo';
import { COLOR_META } from '../utils/ludoEngine';

interface RoyalDiceProps {
  value: DiceFace;
  isRolling: boolean;
  canRoll: boolean;
  activeColor: PlayerColor;
  onRoll: () => void;
}

const PIP_POSITIONS: Record<DiceFace, [number, number][]> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [26, 26],
    [50, 50],
    [74, 74],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [26, 26],
    [74, 26],
    [50, 50],
    [26, 74],
    [74, 74],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

export const DiceFaceSvg: React.FC<{
  face: DiceFace;
  size?: number;
  accentColor?: string;
}> = ({ face, size = 48, accentColor = '#1E1B18' }) => {
  const pips = PIP_POSITIONS[face];
  const pipColor = face === 6 ? '#B45309' : face === 1 ? '#B91C1C' : accentColor;

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="block">
      <defs>
        <linearGradient id="ivoryDie" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFDF8" />
          <stop offset="100%" stopColor="#EADBC2" />
        </linearGradient>
      </defs>
      <rect
        x={4}
        y={4}
        width={92}
        height={92}
        rx={20}
        fill="url(#ivoryDie)"
        stroke="#C99A3B"
        strokeWidth={4}
      />
      <rect
        x={10}
        y={10}
        width={80}
        height={80}
        rx={15}
        fill="none"
        stroke="rgba(180,130,40,0.28)"
        strokeWidth={1.5}
      />
      {pips.map(([cx, cy], idx) => (
        <circle
          key={idx}
          cx={cx}
          cy={cy}
          r={face === 1 ? 11.5 : 8.2}
          fill={pipColor}
        />
      ))}
    </svg>
  );
};

export const RoyalDice: React.FC<RoyalDiceProps> = ({
  value,
  isRolling,
  canRoll,
  activeColor,
  onRoll,
}) => {
  const meta = COLOR_META[activeColor];

  return (
    <button
      type="button"
      onClick={onRoll}
      disabled={!canRoll || isRolling}
      aria-label="Roll Royal Dice"
      className={`group relative flex items-center justify-center w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl transition-transform duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
        canRoll && !isRolling
          ? 'cursor-pointer hover:scale-105 active:scale-95'
          : 'cursor-default opacity-85'
      }`}
      style={{
        boxShadow: canRoll
          ? `0 0 0 3px ${meta.primary}, 0 10px 24px rgba(0,0,0,0.5)`
          : '0 6px 16px rgba(0,0,0,0.45)',
      }}
    >
      <div className={isRolling ? 'animate-dice-tumble' : ''}>
        <DiceFaceSvg face={value} size={64} />
      </div>
    </button>
  );
};
