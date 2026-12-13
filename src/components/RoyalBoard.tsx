import React, { useMemo, useState } from 'react';
import {
  BoardDesignConfig,
  MoveOption,
  PlayerColor,
  PlayerSeat,
  TokenState,
} from '../types/ludo';
import {
  BOARD_THEMES,
  COLOR_META,
  getGoalProgress,
  getTokenClusterLayout,
  getTokenPercentCoords,
  HEX_ARM_ANGLES_DEG,
  HEX_CELL_H,
  HEX_CENTER,
  HEX_HOME_STRETCH,
  HEX_INNER_APOTHEM,
  HEX_LANE_W,
  HEX_MAIN_TRACK,
  HEX_OUTER_RADIUS,
  HEX_YARD_COORDS,
  HOME_STRETCH_COORDS_4P,
  isSixPlayerMode,
  MAIN_TRACK,
  PLAYER_ORDER,
  STAR_ONLY_INDICES_4P,
  STAR_ONLY_INDICES_6P,
  START_TRACK_INDEX_4P,
  START_TRACK_INDEX_6P,
  YARD_COORDS_4P,
} from '../utils/ludoEngine';

interface RoyalBoardProps {
  tokens: TokenState[];
  seats: PlayerSeat[];
  activeColor: PlayerColor;
  validMoves: MoveOption[];
  canSelectToken: boolean;
  design: BoardDesignConfig;
  onSelectToken: (tokenId: string) => void;
}

const STAR_PATH =
  'M 0 -3.2 L 0.85 -1.05 L 3.1 -1.05 L 1.3 0.35 L 1.95 2.65 L 0 1.3 L -1.95 2.65 L -1.3 0.35 L -3.1 -1.05 L -0.85 -1.05 Z';

function YardBase({
  color,
  x,
  y,
  isActiveTurn,
  isOffline,
  yardInnerBg,
  goldAccent,
}: {
  color: 'red' | 'green' | 'yellow' | 'blue';
  x: number;
  y: number;
  isActiveTurn: boolean;
  isOffline: boolean;
  yardInnerBg: string;
  goldAccent: string;
}) {
  const meta = COLOR_META[color];
  const padOffsets: [number, number][] = [
    [22, 22],
    [38, 22],
    [22, 38],
    [38, 38],
  ];

  return (
    <g transform={`translate(${x}, ${y})`} opacity={isOffline ? 0.35 : 1}>
      {/* Outer jewel quadrant */}
      <rect
        x={0}
        y={0}
        width={60}
        height={60}
        fill={meta.primary}
        stroke={goldAccent}
        strokeWidth={0.7}
        style={color === 'green' ? { borderColor: '#20dc20' } : undefined}
      />
      {/* Subtle diagonal royal lattice */}
      <path
        d="M 0 0 L 60 60 M 60 0 L 0 60 M 30 0 L 60 30 L 30 60 L 0 30 Z"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth={0.45}
        fill="none"
      />
      {/* Active turn corner illumination */}
      {isActiveTurn && (
        <rect
          x={1.2}
          y={1.2}
          width={57.6}
          height={57.6}
          rx={3}
          fill="none"
          stroke="#FDE68A"
          strokeWidth={1.6}
        />
      )}
      {/* Inner courtyard pad */}
      <rect
        x={9}
        y={9}
        width={42}
        height={42}
        rx={6}
        fill={yardInnerBg}
        stroke={goldAccent}
        strokeWidth={0.9}
      />
      <rect
        x={10.8}
        y={10.8}
        width={38.4}
        height={38.4}
        rx={4.6}
        fill="none"
        stroke={meta.primary}
        strokeOpacity={0.3}
        strokeWidth={0.45}
      />
      {/* 4 Medallion token sockets */}
      {padOffsets.map(([cx, cy], idx) => (
        <g key={idx}>
          <circle
            cx={cx}
            cy={cy}
            r={5.4}
            fill={meta.tint}
            stroke={meta.primary}
            strokeWidth={0.65}
          />
          <circle
            cx={cx}
            cy={cy}
            r={4.1}
            fill="none"
            stroke={goldAccent}
            strokeOpacity={0.7}
            strokeWidth={0.35}
          />
        </g>
      ))}
    </g>
  );
}

function TokenPieceGraphic({
  color,
  styleId,
  isMovable,
}: {
  color: PlayerColor;
  styleId: BoardDesignConfig['tokenStyle'];
  isMovable: boolean;
}) {
  const meta = COLOR_META[color];

  return (
    <svg
      viewBox="0 0 40 40"
      className="w-full h-full overflow-visible drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]"
    >
      {isMovable && (
        <circle
          cx={20}
          cy={20}
          r={18}
          fill="none"
          stroke="#FCD34D"
          strokeWidth={2.5}
          className="animate-token-ring origin-center"
        />
      )}
      <circle
        cx={20}
        cy={20}
        r={14.5}
        fill={meta.dark}
        stroke="#F6D37A"
        strokeWidth={2}
      />
      <circle
        cx={20}
        cy={19.2}
        r={11.8}
        fill={meta.primary}
        stroke="rgba(255,255,255,0.42)"
        strokeWidth={0.9}
      />
      <ellipse
        cx={17.5}
        cy={14.5}
        rx={5.2}
        ry={2.6}
        fill="rgba(255,255,255,0.28)"
      />
      {styleId === 'crown' && (
        <path
          d="M 13.5 24 L 14.3 16.5 L 17.5 19.6 L 20 14.5 L 22.5 19.6 L 25.7 16.5 L 26.5 24 Z"
          fill="#FDE68A"
          stroke="#78350F"
          strokeWidth={0.6}
          strokeLinejoin="round"
        />
      )}
      {styleId === 'gem' && (
        <g>
          <polygon
            points="20,12 26,19.5 20,27 14,19.5"
            fill={meta.light}
            fillOpacity={0.85}
            stroke="#FEF3C7"
            strokeWidth={0.8}
          />
          <polygon
            points="20,14.8 23.2,19.5 20,24.2 16.8,19.5"
            fill="#FFFFFF"
            fillOpacity={0.45}
          />
        </g>
      )}
      {styleId === 'classic' && (
        <g>
          <circle
            cx={20}
            cy={19.2}
            r={6.4}
            fill="none"
            stroke="#FDE68A"
            strokeWidth={1.6}
          />
          <circle cx={20} cy={19.2} r={2.6} fill="#FFFBEB" />
        </g>
      )}
    </svg>
  );
}

function getHexVertices(radius: number, offsetDeg = 0): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const rad = ((i * 60 + offsetDeg) * Math.PI) / 180;
    pts.push([
      HEX_CENTER + radius * Math.cos(rad),
      HEX_CENTER + radius * Math.sin(rad),
    ]);
  }
  return pts;
}

export const RoyalBoard: React.FC<RoyalBoardProps> = ({
  tokens,
  seats,
  activeColor,
  validMoves,
  canSelectToken,
  design,
  onSelectToken,
}) => {
  const theme = BOARD_THEMES[design.theme];
  const [hoveredTokenId, setHoveredTokenId] = useState<string | null>(null);
  const isSix = useMemo(() => isSixPlayerMode(seats), [seats]);
  const goalProgress = getGoalProgress(isSix);

  const movableById = useMemo(() => {
    const map = new Map<string, MoveOption>();
    if (canSelectToken) {
      validMoves.forEach((m) => map.set(m.tokenId, m));
    }
    return map;
  }, [validMoves, canSelectToken]);

  const tokenLayout = useMemo(
    () => getTokenClusterLayout(tokens, isSix),
    [tokens, isSix]
  );

  const previewMove = hoveredTokenId
    ? movableById.get(hoveredTokenId) ?? null
    : null;
  const previewCoords = useMemo(() => {
    if (!previewMove) return null;
    const tok = tokens.find((t) => t.id === previewMove.tokenId);
    if (!tok) return null;
    return getTokenPercentCoords(
      tok.color,
      tok.index,
      previewMove.toProgress,
      isSix
    );
  }, [previewMove, tokens, isSix]);

  const seatStatus = useMemo(() => {
    const map: Record<PlayerColor, boolean> = {
      red: true,
      green: true,
      yellow: true,
      blue: true,
      purple: false,
      teal: false,
    };
    seats.forEach((s) => {
      map[s.color] = s.control !== 'off';
    });
    return map;
  }, [seats]);

  const startTileColorMap4P = useMemo(() => {
    const m = new Map<number, PlayerColor>();
    (Object.keys(START_TRACK_INDEX_4P) as ('red' | 'green' | 'yellow' | 'blue')[]).forEach(
      (c) => {
        m.set(START_TRACK_INDEX_4P[c], c);
      }
    );
    return m;
  }, []);

  const startTileColorMap6P = useMemo(() => {
    const m = new Map<number, PlayerColor>();
    PLAYER_ORDER.forEach((c) => {
      m.set(START_TRACK_INDEX_6P[c], c);
    });
    return m;
  }, []);

  const tokenSizePct = isSix ? 4.6 : 6.666667;

  // Hex geometry precomputed polygons
  const outerHexPoints = useMemo(
    () =>
      getHexVertices(HEX_OUTER_RADIUS, 0)
        .map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`)
        .join(' '),
    []
  );
  const innerBezelHexPoints = useMemo(
    () =>
      getHexVertices(HEX_OUTER_RADIUS - 3.2, 0)
        .map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`)
        .join(' '),
    []
  );
  const centerHexVerts = useMemo(() => getHexVertices(24.6, -180), []);

  return (
    <div
      className="relative w-full aspect-square max-w-[600px] mx-auto select-none rounded-2xl p-2 sm:p-3 shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
      style={{
        background: `linear-gradient(145deg, ${theme.frameBg}, #070B09)`,
        border: `2px solid ${theme.frameBorder}`,
      }}
    >
      {/* Inner gold hairline bezel */}
      <div
        className="relative w-full h-full rounded-xl overflow-hidden"
        style={{
          border: `1.5px solid ${theme.goldAccent}`,
          boxShadow: 'inset 0 0 18px rgba(0,0,0,0.45)',
        }}
      >
        {!isSix ? (
          /* ================================================================ */
          /* 4-PLAYER CLASSIC SQUARE ROYAL LUDO BOARD                         */
          /* ================================================================ */
          <svg viewBox="0 0 150 150" className="w-full h-full block">
            <defs>
              <linearGradient id="royalGoldGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F5D782" />
                <stop offset="50%" stopColor="#C99838" />
                <stop offset="100%" stopColor="#8B6318" />
              </linearGradient>
            </defs>

            <rect x={0} y={0} width={150} height={150} fill={theme.tileBg} />

            {MAIN_TRACK.map(([r, c], idx) => {
              const startColor = startTileColorMap4P.get(idx);
              const isStar = STAR_ONLY_INDICES_4P.has(idx);
              const isAlt = (r + c) % 2 === 1;
              let fill = isAlt ? theme.tileAltBg : theme.tileBg;
              if (startColor) fill = COLOR_META[startColor].primary;
              else if (isStar) fill = theme.safeTileBg;

              const cx = c * 10 + 5;
              const cy = r * 10 + 5;

              return (
                <g key={`track-${idx}`}>
                  <rect
                    x={c * 10}
                    y={r * 10}
                    width={10}
                    height={10}
                    fill={fill}
                    stroke={theme.tileBorder}
                    strokeWidth={0.35}
                  />
                  {startColor && (
                    <g transform={`translate(${cx}, ${cy})`}>
                      <path d={STAR_PATH} fill="#FFFBEB" fillOpacity={0.9} />
                    </g>
                  )}
                  {isStar && (
                    <g transform={`translate(${cx}, ${cy})`}>
                      <path
                        d={STAR_PATH}
                        fill="none"
                        stroke={theme.starColor}
                        strokeWidth={0.75}
                      />
                      <circle cx={0} cy={0} r={0.9} fill={theme.starColor} />
                    </g>
                  )}
                </g>
              );
            })}

            {(
              Object.keys(HOME_STRETCH_COORDS_4P) as (
                | 'red'
                | 'green'
                | 'yellow'
                | 'blue'
              )[]
            ).map((color) =>
              HOME_STRETCH_COORDS_4P[color].map(([r, c], stepIdx) => (
                <g key={`home-${color}-${stepIdx}`}>
                  <rect
                    x={c * 10}
                    y={r * 10}
                    width={10}
                    height={10}
                    fill={COLOR_META[color].primary}
                    fillOpacity={0.92}
                    stroke={theme.goldAccent}
                    strokeWidth={0.35}
                  />
                  <circle
                    cx={c * 10 + 5}
                    cy={r * 10 + 5}
                    r={1.15}
                    fill="#FFFBEB"
                    fillOpacity={0.42}
                  />
                </g>
              ))
            )}

            {design.showPathArrows && (
              <g opacity={0.78}>
                <path
                  d="M 3.2 73.2 L 6.6 75 L 3.2 76.8 Z"
                  fill={COLOR_META.red.primary}
                />
                <path
                  d="M 73.2 3.2 L 75 6.6 L 76.8 3.2 Z"
                  fill={COLOR_META.green.primary}
                />
                <path
                  d="M 146.8 73.2 L 143.4 75 L 146.8 76.8 Z"
                  fill={COLOR_META.yellow.primary}
                />
                <path
                  d="M 73.2 146.8 L 75 143.4 L 76.8 146.8 Z"
                  fill={COLOR_META.blue.primary}
                />
              </g>
            )}

            <YardBase
              color="red"
              x={0}
              y={0}
              isActiveTurn={activeColor === 'red'}
              isOffline={!seatStatus.red}
              yardInnerBg={theme.yardInnerBg}
              goldAccent={theme.goldAccent}
            />
            <YardBase
              color="green"
              x={90}
              y={0}
              isActiveTurn={activeColor === 'green'}
              isOffline={!seatStatus.green}
              yardInnerBg={theme.yardInnerBg}
              goldAccent={theme.goldAccent}
            />
            <YardBase
              color="yellow"
              x={90}
              y={90}
              isActiveTurn={activeColor === 'yellow'}
              isOffline={!seatStatus.yellow}
              yardInnerBg={theme.yardInnerBg}
              goldAccent={theme.goldAccent}
            />
            <YardBase
              color="blue"
              x={0}
              y={90}
              isActiveTurn={activeColor === 'blue'}
              isOffline={!seatStatus.blue}
              yardInnerBg={theme.yardInnerBg}
              goldAccent={theme.goldAccent}
            />

            <g>
              <rect x={60} y={60} width={30} height={30} fill={theme.centerBg} />
              <polygon
                points="60,60 75,75 60,90"
                fill={COLOR_META.red.primary}
                stroke="url(#royalGoldGrad)"
                strokeWidth={0.8}
              />
              <polygon
                points="60,60 90,60 75,75"
                fill={COLOR_META.green.primary}
                stroke="url(#royalGoldGrad)"
                strokeWidth={0.8}
              />
              <polygon
                points="90,60 90,90 75,75"
                fill={COLOR_META.yellow.primary}
                stroke="url(#royalGoldGrad)"
                strokeWidth={0.8}
              />
              <polygon
                points="60,90 75,75 90,90"
                fill={COLOR_META.blue.primary}
                stroke="url(#royalGoldGrad)"
                strokeWidth={0.8}
              />
              <circle
                cx={75}
                cy={75}
                r={5.8}
                fill={theme.centerBg}
                stroke="url(#royalGoldGrad)"
                strokeWidth={1.1}
              />
              <path
                d="M 71.5 77.2 L 72 73 L 73.7 74.8 L 75 72 L 76.3 74.8 L 78 73 L 78.5 77.2 Z"
                fill="#FDE68A"
              />
            </g>

            {(
              Object.keys(YARD_COORDS_4P) as ('red' | 'green' | 'yellow' | 'blue')[]
            ).map((color) =>
              YARD_COORDS_4P[color].map(([r, c], idx) => (
                <circle
                  key={`pad-dot-${color}-${idx}`}
                  cx={c * 10 + 5}
                  cy={r * 10 + 5}
                  r={0.65}
                  fill={COLOR_META[color].primary}
                  fillOpacity={0.35}
                />
              ))
            )}
          </svg>
        ) : (
          /* ================================================================ */
          /* 6-PLAYER HEXAGONAL ROYAL LUDO BOARD                              */
          /* ================================================================ */
          <svg
            viewBox="0 0 200 200"
            className="w-full h-full block"
            style={{ backgroundColor: theme.frameBg }}
          >
            <defs>
              <linearGradient id="royalGoldGradHex" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F5D782" />
                <stop offset="50%" stopColor="#C99838" />
                <stop offset="100%" stopColor="#8B6318" />
              </linearGradient>
            </defs>

            {/* Outer Hexagonal Court */}
            <polygon
              points={outerHexPoints}
              fill={theme.centerBg}
              stroke="url(#royalGoldGradHex)"
              strokeWidth={1.8}
            />
            <polygon
              points={innerBezelHexPoints}
              fill="none"
              stroke={theme.goldAccent}
              strokeOpacity={0.5}
              strokeWidth={0.5}
            />

            {/* 6 Wedge Home Yards */}
            {PLAYER_ORDER.map((color, armIdx) => {
              const meta = COLOR_META[color];
              const wedgeDeg = HEX_ARM_ANGLES_DEG[armIdx] + 30;
              const isActiveTurn = activeColor === color;
              const isOffline = !seatStatus[color];

              return (
                <g
                  key={`hex-yard-${color}`}
                  transform={`translate(${HEX_CENTER}, ${HEX_CENTER}) rotate(${wedgeDeg})`}
                  opacity={isOffline ? 0.35 : 1}
                >
                  {/* Jewel wedge background */}
                  <polygon
                    points="24.6,0 74.5,-28.8 92,0 74.5,28.8"
                    fill={meta.primary}
                    stroke={isActiveTurn ? '#FDE68A' : theme.goldAccent}
                    strokeWidth={isActiveTurn ? 1.7 : 0.7}
                  />
                  {/* Subtle inner filigree */}
                  <path
                    d="M 28 0 L 88 0 M 66.5 -21 L 66.5 21"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth={0.45}
                    fill="none"
                  />
                  {/* Inner courtyard diamond */}
                  <polygon
                    points="41,0 66.5,-18.5 87,0 66.5,18.5"
                    fill={theme.yardInnerBg}
                    stroke={theme.goldAccent}
                    strokeWidth={0.8}
                  />
                </g>
              );
            })}

            {/* 4 Medallion Sockets per Hex Yard (world coords to match tokens) */}
            {PLAYER_ORDER.map((color) => {
              const meta = COLOR_META[color];
              const isOffline = !seatStatus[color];
              return (
                <g key={`hex-pads-${color}`} opacity={isOffline ? 0.35 : 1}>
                  {HEX_YARD_COORDS[color].map(([px, py], idx) => (
                    <g key={idx}>
                      <circle
                        cx={px}
                        cy={py}
                        r={4.2}
                        fill={meta.tint}
                        stroke={meta.primary}
                        strokeWidth={0.65}
                      />
                      <circle
                        cx={px}
                        cy={py}
                        r={3.1}
                        fill="none"
                        stroke={theme.goldAccent}
                        strokeOpacity={0.7}
                        strokeWidth={0.35}
                      />
                    </g>
                  ))}
                </g>
              );
            })}

            {/* 78 Main Track Tiles */}
            {HEX_MAIN_TRACK.map((cell) => {
              const startColor = startTileColorMap6P.get(cell.index);
              const isStar = STAR_ONLY_INDICES_6P.has(cell.index);
              const isAlt = (cell.radialStep + cell.laneOffset + cell.armIdx) % 2 === 1;
              let fill = isAlt ? theme.tileAltBg : theme.tileBg;
              if (startColor) fill = COLOR_META[startColor].primary;
              else if (isStar) fill = theme.safeTileBg;

              return (
                <g
                  key={`hex-track-${cell.index}`}
                  transform={`translate(${cell.x.toFixed(2)}, ${cell.y.toFixed(
                    2
                  )}) rotate(${cell.angleDeg + 90})`}
                >
                  <rect
                    x={-HEX_LANE_W / 2}
                    y={-HEX_CELL_H / 2}
                    width={HEX_LANE_W}
                    height={HEX_CELL_H}
                    fill={fill}
                    stroke={theme.tileBorder}
                    strokeWidth={0.35}
                  />
                  {startColor && (
                    <path
                      d={STAR_PATH}
                      transform="scale(0.85)"
                      fill="#FFFBEB"
                      fillOpacity={0.92}
                    />
                  )}
                  {isStar && (
                    <g transform="scale(0.82)">
                      <path
                        d={STAR_PATH}
                        fill="none"
                        stroke={theme.starColor}
                        strokeWidth={0.8}
                      />
                      <circle cx={0} cy={0} r={0.9} fill={theme.starColor} />
                    </g>
                  )}
                </g>
              );
            })}

            {/* 6 x 5 Home Stretches */}
            {PLAYER_ORDER.map((color) =>
              HEX_HOME_STRETCH[color].map((pt, stepIdx) => (
                <g
                  key={`hex-home-${color}-${stepIdx}`}
                  transform={`translate(${pt.x.toFixed(2)}, ${pt.y.toFixed(
                    2
                  )}) rotate(${pt.angleDeg + 90})`}
                >
                  <rect
                    x={-HEX_LANE_W / 2}
                    y={-HEX_CELL_H / 2}
                    width={HEX_LANE_W}
                    height={HEX_CELL_H}
                    fill={COLOR_META[color].primary}
                    fillOpacity={0.94}
                    stroke={theme.goldAccent}
                    strokeWidth={0.35}
                  />
                  <circle
                    cx={0}
                    cy={0}
                    r={1.1}
                    fill="#FFFBEB"
                    fillOpacity={0.42}
                  />
                </g>
              ))
            )}

            {/* Optional Entry Arrows at Outer Tip of Each Arm */}
            {design.showPathArrows &&
              PLAYER_ORDER.map((color, armIdx) => {
                const rad = (HEX_ARM_ANGLES_DEG[armIdx] * Math.PI) / 180;
                const r = HEX_INNER_APOTHEM + 6 * HEX_CELL_H + 2.2;
                const ax = HEX_CENTER + r * Math.cos(rad);
                const ay = HEX_CENTER + r * Math.sin(rad);
                return (
                  <g
                    key={`hex-arrow-${color}`}
                    transform={`translate(${ax.toFixed(2)}, ${ay.toFixed(
                      2
                    )}) rotate(${HEX_ARM_ANGLES_DEG[armIdx] + 180})`}
                    opacity={0.85}
                  >
                    <path d="M -2 -1.8 L 1.6 0 L -2 1.8 Z" fill={COLOR_META[color].primary} />
                  </g>
                );
              })}

            {/* Center Regular Hexagon Goal Sanctuary (6 Triangles) */}
            <g>
              {PLAYER_ORDER.map((color, armIdx) => {
                const v1 = centerHexVerts[armIdx];
                const v2 = centerHexVerts[(armIdx + 1) % 6];
                return (
                  <polygon
                    key={`hex-goal-${color}`}
                    points={`${HEX_CENTER},${HEX_CENTER} ${v1[0].toFixed(
                      2
                    )},${v1[1].toFixed(2)} ${v2[0].toFixed(2)},${v2[1].toFixed(2)}`}
                    fill={COLOR_META[color].primary}
                    stroke="url(#royalGoldGradHex)"
                    strokeWidth={0.8}
                  />
                );
              })}
              <circle
                cx={HEX_CENTER}
                cy={HEX_CENTER}
                r={7.5}
                fill={theme.centerBg}
                stroke="url(#royalGoldGradHex)"
                strokeWidth={1.2}
              />
              <path
                d="M 95.8 102.6 L 96.4 97.6 L 98.4 99.8 L 100 96.5 L 101.6 99.8 L 103.6 97.6 L 104.2 102.6 Z"
                fill="#FDE68A"
              />
            </g>
          </svg>
        )}

        {/* Destination Preview Ring */}
        {previewCoords && previewMove && (
          <div
            className="pointer-events-none absolute top-0 left-0 flex items-center justify-center z-20 transition-transform duration-150"
            style={{
              width: `${tokenSizePct}%`,
              height: `${tokenSizePct}%`,
              transform: `translate3d(${
                (previewCoords.xPct / tokenSizePct - 0.5) * 100
              }%, ${(previewCoords.yPct / tokenSizePct - 0.5) * 100}%, 0)`,
            }}
          >
            <div
              className={`w-[86%] h-[86%] rounded-full border-2 border-dashed ${
                previewMove.capturedTokens.length > 0
                  ? 'border-rose-400 bg-rose-500/25'
                  : 'border-amber-300 bg-amber-300/20'
              }`}
            />
          </div>
        )}

        {/* Animated Interactive Tokens Layer */}
        <div className="absolute inset-0 pointer-events-none">
          {tokens.map((token) => {
            const pos = tokenLayout.get(token.id) ?? {
              xPct: 50,
              yPct: 50,
              scale: 1,
            };
            const isMovable = movableById.has(token.id);
            const zIndex = isMovable
              ? 30
              : token.progress === goalProgress
              ? 12
              : 18;

            const tx = (pos.xPct / tokenSizePct - 0.5) * 100;
            const ty = (pos.yPct / tokenSizePct - 0.5) * 100;

            return (
              <div
                key={token.id}
                className="absolute top-0 left-0 flex items-center justify-center"
                style={{
                  width: `${tokenSizePct}%`,
                  height: `${tokenSizePct}%`,
                  zIndex,
                  transform: `translate3d(${tx}%, ${ty}%, 0) scale(${
                    isMovable ? Math.max(pos.scale, 1.08) : pos.scale
                  })`,
                  transition: 'transform 130ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <button
                  type="button"
                  disabled={!isMovable}
                  aria-label={`${COLOR_META[token.color].label} piece ${
                    token.index + 1
                  }`}
                  onClick={() => isMovable && onSelectToken(token.id)}
                  onMouseEnter={() => isMovable && setHoveredTokenId(token.id)}
                  onMouseLeave={() => setHoveredTokenId(null)}
                  className={`relative w-[94%] h-[94%] flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                    isMovable
                      ? 'pointer-events-auto cursor-pointer hover:scale-110 active:scale-95 transition-transform duration-150'
                      : 'pointer-events-none'
                  }`}
                >
                  {isMovable && (
                    <span
                      className="absolute -inset-2.5 rounded-full"
                      aria-hidden="true"
                    />
                  )}
                  <TokenPieceGraphic
                    color={token.color}
                    styleId={design.tokenStyle}
                    isMovable={isMovable}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
