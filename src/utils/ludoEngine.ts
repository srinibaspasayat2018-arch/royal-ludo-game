import {
  BoardThemeId,
  DiceFace,
  DiceWeights,
  MoveOption,
  PlayerColor,
  PlayerSeat,
  ProbabilityPresetId,
  TokenState,
} from '../types/ludo';

export const PLAYER_ORDER_4P: PlayerColor[] = ['red', 'green', 'yellow', 'blue'];
export const PLAYER_ORDER: PlayerColor[] = [
  'red',
  'green',
  'yellow',
  'blue',
  'purple',
  'teal',
];

export const DICE_FACES_DESC: DiceFace[] = [6, 5, 4, 3, 2, 1];

export const COLOR_META: Record<
  PlayerColor,
  {
    label: string;
    royalTitle: string;
    primary: string;
    dark: string;
    light: string;
    tint: string;
    ring: string;
    text: string;
  }
> = {
  red: {
    label: 'Ruby',
    royalTitle: 'Crimson House',
    primary: '#DC2626',
    dark: '#991B1B',
    light: '#FCA5A5',
    tint: 'rgba(220, 38, 38, 0.14)',
    ring: '#EF4444',
    text: '#FEE2E2',
  },
  green: {
    label: 'Emerald',
    royalTitle: 'Emerald House',
    primary: '#059669',
    dark: '#065F46',
    light: '#6EE7B7',
    tint: 'rgba(5, 150, 105, 0.14)',
    ring: '#10B981',
    text: '#D1FAE5',
  },
  yellow: {
    label: 'Amber',
    royalTitle: 'Imperial Gold',
    primary: '#D97706',
    dark: '#92400E',
    light: '#FCD34D',
    tint: 'rgba(217, 119, 6, 0.15)',
    ring: '#F59E0B',
    text: '#FEF3C7',
  },
  blue: {
    label: 'Sapphire',
    royalTitle: 'Sapphire House',
    primary: '#2563EB',
    dark: '#1E40AF',
    light: '#93C5FD',
    tint: 'rgba(37, 99, 235, 0.14)',
    ring: '#3B82F6',
    text: '#DBEAFE',
  },
  purple: {
    label: 'Amethyst',
    royalTitle: 'Amethyst House',
    primary: '#9333EA',
    dark: '#581C87',
    light: '#D8B4FE',
    tint: 'rgba(147, 51, 234, 0.14)',
    ring: '#A855F7',
    text: '#F3E8FF',
  },
  teal: {
    label: 'Turquoise',
    royalTitle: 'Turquoise House',
    primary: '#0D9488',
    dark: '#115E59',
    light: '#5EEAD4',
    tint: 'rgba(13, 148, 136, 0.14)',
    ring: '#14B8A6',
    text: '#CCFBF1',
  },
};

export const BOARD_THEMES: Record<
  BoardThemeId,
  {
    id: BoardThemeId;
    name: string;
    subtitle: string;
    frameBg: string;
    frameBorder: string;
    tileBg: string;
    tileAltBg: string;
    tileBorder: string;
    safeTileBg: string;
    starColor: string;
    centerBg: string;
    yardInnerBg: string;
    goldAccent: string;
  }
> = {
  'imperial-mahogany': {
    id: 'imperial-mahogany',
    name: 'Imperial Rosewood',
    subtitle: 'Mahogany frame · Warm ivory inlay',
    frameBg: '#2C1810',
    frameBorder: '#C89B3C',
    tileBg: '#FAF4E8',
    tileAltBg: '#F2E7D3',
    tileBorder: '#D4C2A1',
    safeTileBg: '#F6E8C6',
    starColor: '#A6781E',
    centerBg: '#1F140E',
    yardInnerBg: '#FFFDF8',
    goldAccent: '#D4A847',
  },
  'emerald-club': {
    id: 'emerald-club',
    name: 'Emerald Parlor',
    subtitle: 'Velvet green frame · Linen court',
    frameBg: '#0B3527',
    frameBorder: '#D1A84E',
    tileBg: '#F7FAF7',
    tileAltBg: '#EBF2ED',
    tileBorder: '#BDD0C4',
    safeTileBg: '#E7F3EC',
    starColor: '#997423',
    centerBg: '#0A291F',
    yardInnerBg: '#FFFFFF',
    goldAccent: '#DFB75B',
  },
  'obsidian-gold': {
    id: 'obsidian-gold',
    name: 'Obsidian Crown',
    subtitle: 'Dark onyx slate · Champagne brass',
    frameBg: '#11161D',
    frameBorder: '#D6AE5E',
    tileBg: '#1E2530',
    tileAltBg: '#252E3B',
    tileBorder: '#374354',
    safeTileBg: '#2B323C',
    starColor: '#E5BD6A',
    centerBg: '#0B0F14',
    yardInnerBg: '#161C24',
    goldAccent: '#E5BD6A',
  },
};

export const PROBABILITY_PRESETS: Record<
  Exclude<ProbabilityPresetId, 'custom'>,
  {
    id: Exclude<ProbabilityPresetId, 'custom'>;
    label: string;
    description: string;
    weights: DiceWeights;
  }
> = {
  fair: {
    id: 'fair',
    label: 'Fair Classic',
    description: 'Equal 16.7% chance for every face 6, 5, 4, 3, 2, 1',
    weights: { 6: 16.67, 5: 16.67, 4: 16.67, 3: 16.67, 2: 16.67, 1: 16.67 },
  },
  descending: {
    id: 'descending',
    label: 'Descending 6 → 1',
    description: 'Cascading odds prioritizing 6, 5, 4, 3, 2, 1 in order',
    weights: { 6: 28, 5: 24, 4: 18, 3: 14, 2: 10, 1: 6 },
  },
  'royal-sixes': {
    id: 'royal-sixes',
    label: 'Royal Sixes',
    description: 'High 6 and 5 odds for rapid deployment and bonus turns',
    weights: { 6: 35, 5: 25, 4: 15, 3: 10, 2: 10, 1: 5 },
  },
  'tactical-low': {
    id: 'tactical-low',
    label: 'Tactical Low',
    description: 'Favors 1, 2, 3 for precision captures and exact finishes',
    weights: { 6: 12, 5: 10, 4: 14, 3: 20, 2: 22, 1: 22 },
  },
};

// ============================================================================
// 4-PLAYER SQUARE BOARD GEOMETRY (15x15 Grid)
// ============================================================================

export const MAIN_TRACK: [number, number][] = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7], [0, 8],
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14], [8, 14],
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7], [14, 6],
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0], [6, 0],
];

export const START_TRACK_INDEX_4P: Record<'red' | 'green' | 'yellow' | 'blue', number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

export const SAFE_TRACK_INDICES_4P = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);
export const STAR_ONLY_INDICES_4P = new Set<number>([8, 21, 34, 47]);

export const HOME_STRETCH_COORDS_4P: Record<'red' | 'green' | 'yellow' | 'blue', [number, number][]> = {
  red: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  green: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  yellow: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  blue: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
};

export const YARD_COORDS_4P: Record<'red' | 'green' | 'yellow' | 'blue', [number, number][]> = {
  red: [[1.7, 1.7], [1.7, 3.3], [3.3, 1.7], [3.3, 3.3]],
  green: [[1.7, 10.7], [1.7, 12.3], [3.3, 10.7], [3.3, 12.3]],
  yellow: [[10.7, 10.7], [10.7, 12.3], [12.3, 10.7], [12.3, 12.3]],
  blue: [[10.7, 1.7], [10.7, 3.3], [12.3, 1.7], [12.3, 3.3]],
};

export const GOAL_COORDS_4P: Record<'red' | 'green' | 'yellow' | 'blue', [number, number]> = {
  red: [7, 6.22],
  green: [6.22, 7],
  yellow: [7, 7.78],
  blue: [7.78, 7],
};

// Backwards-compatible aliases used by 4P board renderer
export const START_TRACK_INDEX = START_TRACK_INDEX_4P;
export const SAFE_TRACK_INDICES = SAFE_TRACK_INDICES_4P;
export const STAR_ONLY_INDICES = STAR_ONLY_INDICES_4P;
export const HOME_STRETCH_COORDS = HOME_STRETCH_COORDS_4P;
export const YARD_COORDS = YARD_COORDS_4P;
export const GOAL_COORDS = GOAL_COORDS_4P;

// ============================================================================
// 6-PLAYER HEXAGONAL BOARD GEOMETRY (200x200 SVG Space)
// ============================================================================

export const HEX_CENTER = 100;
export const HEX_LANE_W = 8.2;
export const HEX_CELL_H = 9.6;
export const HEX_INNER_APOTHEM = 21.3;
export const HEX_OUTER_RADIUS = 96;

// Clockwise arm angles (in degrees): Top-Left, Top, Top-Right, Bottom-Right, Bottom, Bottom-Left
export const HEX_ARM_ANGLES_DEG = [-150, -90, -30, 30, 90, 150];

export function hexArmPoint(
  armIdx: number,
  radialStep: number,
  laneOffset: number // -1 (left outward), 0 (center), +1 (right inward)
): { x: number; y: number; angleDeg: number } {
  const angleDeg = HEX_ARM_ANGLES_DEG[armIdx];
  const rad = (angleDeg * Math.PI) / 180;
  const r = HEX_INNER_APOTHEM + (radialStep + 0.5) * HEX_CELL_H;
  const perp = laneOffset * HEX_LANE_W;
  // Perpendicular vector pointing clockwise (+90 deg from radial)
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: HEX_CENTER + r * cos - perp * sin,
    y: HEX_CENTER + r * sin + perp * cos,
    angleDeg,
  };
}

export interface HexTrackCell {
  index: number;
  armIdx: number;
  radialStep: number;
  laneOffset: number;
  x: number;
  y: number;
  angleDeg: number;
}

// 78-tile clockwise track: 13 tiles per arm, starting at Arm 0's Start Tile (r=4, lane +1)
export const HEX_MAIN_TRACK: HexTrackCell[] = (() => {
  const cells: HexTrackCell[] = [];
  let idx = 0;
  for (let arm = 0; arm < 6; arm++) {
    // 5 inward tiles on lane +1 of current arm (r = 4, 3, 2, 1, 0)
    for (let r = 4; r >= 0; r--) {
      const pt = hexArmPoint(arm, r, 1);
      cells.push({ index: idx++, armIdx: arm, radialStep: r, laneOffset: 1, ...pt });
    }
    const nextArm = (arm + 1) % 6;
    // 6 outward tiles on lane -1 of next arm (r = 0..5)
    for (let r = 0; r <= 5; r++) {
      const pt = hexArmPoint(nextArm, r, -1);
      cells.push({ index: idx++, armIdx: nextArm, radialStep: r, laneOffset: -1, ...pt });
    }
    // 1 tip tile on lane 0 (r = 5)
    const tip = hexArmPoint(nextArm, 5, 0);
    cells.push({ index: idx++, armIdx: nextArm, radialStep: 5, laneOffset: 0, ...tip });
    // 1 outer corner tile on lane +1 (r = 5)
    const outerRight = hexArmPoint(nextArm, 5, 1);
    cells.push({
      index: idx++,
      armIdx: nextArm,
      radialStep: 5,
      laneOffset: 1,
      ...outerRight,
    });
  }
  return cells;
})();

export const START_TRACK_INDEX_6P: Record<PlayerColor, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
  purple: 52,
  teal: 65,
};

export const SAFE_TRACK_INDICES_6P = new Set<number>([
  0, 8, 13, 21, 26, 34, 39, 47, 52, 60, 65, 73,
]);
export const STAR_ONLY_INDICES_6P = new Set<number>([8, 21, 34, 47, 60, 73]);

export const HEX_HOME_STRETCH: Record<PlayerColor, { x: number; y: number; angleDeg: number }[]> =
  PLAYER_ORDER.reduce((acc, color, armIdx) => {
    const arr: { x: number; y: number; angleDeg: number }[] = [];
    for (let r = 4; r >= 0; r--) {
      arr.push(hexArmPoint(armIdx, r, 0));
    }
    acc[color] = arr;
    return acc;
  }, {} as Record<PlayerColor, { x: number; y: number; angleDeg: number }[]>);

// Yards sit in the 60° wedge BEFORE each arm (or clockwise after each arm):
// Place color's Yard right beside its Start Lane (clockwise wedge at armAngle + 30°)
export const HEX_YARD_COORDS: Record<PlayerColor, [number, number][]> = PLAYER_ORDER.reduce(
  (acc, color, armIdx) => {
    const wedgeDeg = HEX_ARM_ANGLES_DEG[armIdx] + 30;
    const rad = (wedgeDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const localPads: [number, number][] = [
      [55, 0],
      [66.5, -9.2],
      [66.5, 9.2],
      [78, 0],
    ];
    acc[color] = localPads.map(([rx, ry]) => [
      HEX_CENTER + rx * cos - ry * sin,
      HEX_CENTER + rx * sin + ry * cos,
    ]);
    return acc;
  },
  {} as Record<PlayerColor, [number, number][]>
);

export const HEX_GOAL_COORDS: Record<PlayerColor, [number, number]> = PLAYER_ORDER.reduce(
  (acc, color, armIdx) => {
    const rad = (HEX_ARM_ANGLES_DEG[armIdx] * Math.PI) / 180;
    const r = 13.5;
    acc[color] = [HEX_CENTER + r * Math.cos(rad), HEX_CENTER + r * Math.sin(rad)];
    return acc;
  },
  {} as Record<PlayerColor, [number, number]>
);

// ============================================================================
// UNIFIED ENGINE HELPERS (4P & 6P)
// ============================================================================

export function isSixPlayerMode(seats: PlayerSeat[]): boolean {
  const active = seats.filter((s) => s.control !== 'off');
  return (
    active.length > 4 ||
    active.some((s) => s.color === 'purple' || s.color === 'teal')
  );
}

export function getGoalProgress(isSixPlayer: boolean): number {
  return isSixPlayer ? 82 : 56;
}

export function getMaxMainTrackProgress(isSixPlayer: boolean): number {
  return isSixPlayer ? 76 : 50;
}

export function getTrackLength(isSixPlayer: boolean): number {
  return isSixPlayer ? 78 : 52;
}

export function normalizeWeights(weights: DiceWeights): Record<DiceFace, number> {
  const sum = DICE_FACES_DESC.reduce((acc, f) => acc + Math.max(0, weights[f]), 0);
  if (sum <= 0) {
    return { 6: 16.67, 5: 16.67, 4: 16.67, 3: 16.67, 2: 16.67, 1: 16.67 };
  }
  return {
    6: (Math.max(0, weights[6]) / sum) * 100,
    5: (Math.max(0, weights[5]) / sum) * 100,
    4: (Math.max(0, weights[4]) / sum) * 100,
    3: (Math.max(0, weights[3]) / sum) * 100,
    2: (Math.max(0, weights[2]) / sum) * 100,
    1: (Math.max(0, weights[1]) / sum) * 100,
  };
}

export function rollWeightedDice(weights: DiceWeights): DiceFace {
  const clean = DICE_FACES_DESC.map((face) => ({
    face,
    weight: Math.max(0, weights[face]),
  }));
  const total = clean.reduce((acc, item) => acc + item.weight, 0);
  if (total <= 0) {
    const idx = Math.floor(Math.random() * 6);
    return DICE_FACES_DESC[idx];
  }
  let r = Math.random() * total;
  for (const item of clean) {
    r -= item.weight;
    if (r <= 0) {
      return item.face;
    }
  }
  return clean[0].face;
}

export function getGlobalTrackIndex(
  color: PlayerColor,
  progress: number,
  isSixPlayer = false
): number | null {
  const maxMain = getMaxMainTrackProgress(isSixPlayer);
  if (progress < 0 || progress > maxMain) return null;
  if (isSixPlayer) {
    return (START_TRACK_INDEX_6P[color] + progress) % 78;
  }
  const start = START_TRACK_INDEX_4P[color as 'red' | 'green' | 'yellow' | 'blue'];
  return (start + progress) % 52;
}

/**
 * Returns percentage coordinates (0..100 across board width & height)
 * and base cell size percentage so RoyalBoard can position tokens identically
 * on both 4P square boards and 6P hexagonal boards.
 */
export function getTokenPercentCoords(
  color: PlayerColor,
  tokenIndex: number,
  progress: number,
  isSixPlayer: boolean
): { xPct: number; yPct: number } {
  if (isSixPlayer) {
    let x = HEX_CENTER;
    let y = HEX_CENTER;
    if (progress < 0) {
      [x, y] = HEX_YARD_COORDS[color][tokenIndex];
    } else if (progress <= 76) {
      const idx = (START_TRACK_INDEX_6P[color] + progress) % 78;
      x = HEX_MAIN_TRACK[idx].x;
      y = HEX_MAIN_TRACK[idx].y;
    } else if (progress <= 81) {
      const pt = HEX_HOME_STRETCH[color][progress - 77];
      x = pt.x;
      y = pt.y;
    } else {
      [x, y] = HEX_GOAL_COORDS[color];
    }
    return { xPct: (x / 200) * 100, yPct: (y / 200) * 100 };
  }

  const c4 = color as 'red' | 'green' | 'yellow' | 'blue';
  let row = 0;
  let col = 0;
  if (progress < 0) {
    [row, col] = YARD_COORDS_4P[c4][tokenIndex];
  } else if (progress <= 50) {
    const idx = (START_TRACK_INDEX_4P[c4] + progress) % 52;
    [row, col] = MAIN_TRACK[idx];
  } else if (progress <= 55) {
    [row, col] = HOME_STRETCH_COORDS_4P[c4][progress - 51];
  } else {
    [row, col] = GOAL_COORDS_4P[c4];
  }
  return {
    xPct: ((col + 0.5) / 15) * 100,
    yPct: ((row + 0.5) / 15) * 100,
  };
}

export function createInitialTokens(seats: PlayerSeat[]): TokenState[] {
  const tokens: TokenState[] = [];
  for (const seat of seats) {
    if (seat.control === 'off') continue;
    for (let i = 0; i < 4; i++) {
      tokens.push({
        id: `${seat.color}-${i}`,
        color: seat.color,
        index: i,
        progress: -1,
      });
    }
  }
  return tokens;
}

export function getTeamForColor(
  color: PlayerColor,
  seats: PlayerSeat[]
): 'A' | 'B' | null {
  const seat = seats.find((s) => s.color === color);
  return seat?.team ?? null;
}

export function hasTeamWon(
  team: 'A' | 'B',
  tokens: TokenState[],
  seats: PlayerSeat[],
  isSixPlayer: boolean
): boolean {
  const goalProgress = getGoalProgress(isSixPlayer);
  const teamColors = seats
    .filter((s) => s.control !== 'off' && s.team === team)
    .map((s) => s.color);
  if (teamColors.length === 0) return false;
  return teamColors.every((color) => {
    const colorTokens = tokens.filter((t) => t.color === color);
    return (
      colorTokens.length === 4 &&
      colorTokens.every((t) => t.progress === goalProgress)
    );
  });
}

export function getValidMoves(
  color: PlayerColor,
  dice: DiceFace,
  tokens: TokenState[],
  isSixPlayer = false,
  seats?: PlayerSeat[],
  teamUpEnabled = false
): MoveOption[] {
  const goalProgress = getGoalProgress(isSixPlayer);
  const maxMain = getMaxMainTrackProgress(isSixPlayer);
  const trackLen = getTrackLength(isSixPlayer);
  const safeSet = isSixPlayer ? SAFE_TRACK_INDICES_6P : SAFE_TRACK_INDICES_4P;
  const startIdx = isSixPlayer
    ? START_TRACK_INDEX_6P[color]
    : START_TRACK_INDEX_4P[color as 'red' | 'green' | 'yellow' | 'blue'];
  const myTeam = teamUpEnabled && seats ? getTeamForColor(color, seats) : null;

  const playerTokens = tokens.filter((t) => t.color === color);
  const moves: MoveOption[] = [];

  for (const token of playerTokens) {
    if (token.progress === goalProgress) continue;

    if (token.progress === -1) {
      if (dice !== 6) continue;
      moves.push({
        tokenId: token.id,
        fromProgress: -1,
        toProgress: 0,
        isDeploy: true,
        isGoal: false,
        capturedTokens: [],
        landsOnSafe: safeSet.has(startIdx),
      });
      continue;
    }

    const nextProgress = token.progress + dice;
    if (nextProgress > goalProgress) continue;

    let capturedTokens: TokenState[] = [];
    let landsOnSafe = false;

    if (nextProgress <= maxMain) {
      const targetTrack = (startIdx + nextProgress) % trackLen;
      landsOnSafe = safeSet.has(targetTrack);
      if (!landsOnSafe) {
        capturedTokens = tokens.filter((other) => {
          if (other.color === color) return false;
          if (myTeam && seats) {
            const otherTeam = getTeamForColor(other.color, seats);
            if (otherTeam === myTeam) return false;
          }
          const otherTrack = getGlobalTrackIndex(
            other.color,
            other.progress,
            isSixPlayer
          );
          return otherTrack === targetTrack;
        });
      }
    } else {
      landsOnSafe = true;
    }

    moves.push({
      tokenId: token.id,
      fromProgress: token.progress,
      toProgress: nextProgress,
      isDeploy: false,
      isGoal: nextProgress === goalProgress,
      capturedTokens,
      landsOnSafe,
    });
  }

  return moves;
}

export function chooseBestBotMove(
  color: PlayerColor,
  moves: MoveOption[],
  allTokens: TokenState[],
  isSixPlayer = false
): MoveOption {
  const maxMain = getMaxMainTrackProgress(isSixPlayer);
  const trackLen = getTrackLength(isSixPlayer);
  const safeSet = isSixPlayer ? SAFE_TRACK_INDICES_6P : SAFE_TRACK_INDICES_4P;

  let bestMove = moves[0];
  let bestScore = -Infinity;

  for (const move of moves) {
    let score = 0;

    if (move.isGoal) score += 140;
    if (move.capturedTokens.length > 0) {
      score += 115 * move.capturedTokens.length;
    }
    if (move.fromProgress <= maxMain && move.toProgress > maxMain && !move.isGoal) {
      score += 75;
    }
    if (move.isDeploy) score += 65;
    if (move.landsOnSafe && move.toProgress <= maxMain) score += 36;

    if (move.fromProgress >= 0 && move.fromProgress <= maxMain) {
      const fromTrack = getGlobalTrackIndex(color, move.fromProgress, isSixPlayer);
      if (fromTrack !== null && safeSet.has(fromTrack)) {
        score -= 12;
      }

      if (fromTrack !== null && !safeSet.has(fromTrack)) {
        const threatened = allTokens.some((other) => {
          if (other.color === color) return false;
          const otherTrack = getGlobalTrackIndex(other.color, other.progress, isSixPlayer);
          if (otherTrack === null) return false;
          const dist = (fromTrack - otherTrack + trackLen) % trackLen;
          return dist >= 1 && dist <= 6;
        });
        if (threatened) score += 28;
      }
    }

    if (!move.landsOnSafe && move.toProgress <= maxMain) {
      const toTrack = getGlobalTrackIndex(color, move.toProgress, isSixPlayer);
      if (toTrack !== null) {
        const exposed = allTokens.some((other) => {
          if (other.color === color) return false;
          const otherTrack = getGlobalTrackIndex(other.color, other.progress, isSixPlayer);
          if (otherTrack === null) return false;
          const dist = (toTrack - otherTrack + trackLen) % trackLen;
          return dist >= 1 && dist <= 6;
        });
        if (exposed) score -= 22;
      }
    }

    score += move.toProgress * 0.45 + Math.random() * 2;

    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  return bestMove;
}

export function getTokenClusterLayout(
  tokens: TokenState[],
  isSixPlayer = false
): Map<string, { xPct: number; yPct: number; scale: number }> {
  const goalProgress = getGoalProgress(isSixPlayer);
  const groups = new Map<string, TokenState[]>();

  for (const token of tokens) {
    const pt = getTokenPercentCoords(
      token.color,
      token.index,
      token.progress,
      isSixPlayer
    );
    const key = `${pt.xPct.toFixed(2)},${pt.yPct.toFixed(2)}`;
    const list = groups.get(key) ?? [];
    list.push(token);
    groups.set(key, list);
  }

  const result = new Map<string, { xPct: number; yPct: number; scale: number }>();

  groups.forEach((group) => {
    const count = group.length;
    group.forEach((token, idx) => {
      const base = getTokenPercentCoords(
        token.color,
        token.index,
        token.progress,
        isSixPlayer
      );

      if (count === 1 || token.progress < 0) {
        result.set(token.id, { ...base, scale: 1 });
        return;
      }

      if (token.progress === goalProgress) {
        const angle = (idx / count) * Math.PI * 2;
        const radiusPct = isSixPlayer ? 1.15 : 1.4;
        result.set(token.id, {
          xPct: base.xPct + Math.cos(angle) * radiusPct,
          yPct: base.yPct + Math.sin(angle) * radiusPct,
          scale: 0.72,
        });
        return;
      }

      const angle = (idx / count) * Math.PI * 2;
      const radiusPct = isSixPlayer
        ? count === 2
          ? 0.9
          : 1.15
        : count === 2
        ? 1.1
        : 1.4;
      result.set(token.id, {
        xPct: base.xPct + Math.cos(angle) * radiusPct,
        yPct: base.yPct + Math.sin(angle) * radiusPct,
        scale: count === 2 ? 0.8 : 0.72,
      });
    });
  });

  return result;
}
