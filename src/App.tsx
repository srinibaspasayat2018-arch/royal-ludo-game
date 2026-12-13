import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Coins,
  Crown,
  LogIn,
  Music,
  Palette,
  RotateCcw,
  ScrollText,
  SlidersHorizontal,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  BoardDesignConfig,
  DiceFace,
  DiceWeights,
  GameScreen,
  LobbyMode,
  MatchLogEntry,
  MatchRoomDoc,
  MatchRules,
  MoveOption,
  PlayerColor,
  PlayerSeat,
  PlayerStats,
  ProbabilityPresetId,
  ProbabilityScope,
  SpecialTournament,
  TeamId,
  TokenState,
  TurnPhase,
} from './types/ludo';
import {
  chooseBestBotMove,
  COLOR_META,
  createInitialTokens,
  DICE_FACES_DESC,
  getGoalProgress,
  getTeamForColor,
  getValidMoves,
  hasTeamWon,
  isSixPlayerMode,
  normalizeWeights,
  PLAYER_ORDER,
  PROBABILITY_PRESETS,
  rollWeightedDice,
} from './utils/ludoEngine';
import {
  commitRoomTurnUpdate,
  createMatchRoom,
  defaultTeamForSeatIndex,
  deleteWaitingRoom,
  joinMatchRoom,
  startMatchRoom,
} from './utils/onlineRooms';
import { soundFx } from './utils/soundFx';
import { RoyalBoard } from './components/RoyalBoard';
import { RoyalDice } from './components/RoyalDice';
import { ProbabilityStudio } from './components/ProbabilityStudio';
import { BoardCustomizer } from './components/BoardCustomizer';
import { TitleSetupView } from './components/TitleSetupView';
import { GameOverModal } from './components/GameOverModal';
import { StakeTier, useAuthCoins } from './contexts/AuthCoinsContext';

const STORAGE_KEY = 'royal_ludo_preferences_v1';

const DEFAULT_SEATS: PlayerSeat[] = [
  { color: 'red', name: 'Player 1', control: 'human' },
  { color: 'green', name: 'Emerald Bot', control: 'bot' },
  { color: 'yellow', name: 'Amber Bot', control: 'bot' },
  { color: 'blue', name: 'Sapphire Bot', control: 'bot' },
  { color: 'purple', name: 'Amethyst Bot', control: 'bot' },
  { color: 'teal', name: 'Turquoise Bot', control: 'bot' },
];

const INITIAL_STATS = (): Record<PlayerColor, PlayerStats> => ({
  red: { rolls: 0, sixes: 0, captures: 0, finished: 0 },
  green: { rolls: 0, sixes: 0, captures: 0, finished: 0 },
  yellow: { rolls: 0, sixes: 0, captures: 0, finished: 0 },
  blue: { rolls: 0, sixes: 0, captures: 0, finished: 0 },
  purple: { rolls: 0, sixes: 0, captures: 0, finished: 0 },
  teal: { rolls: 0, sixes: 0, captures: 0, finished: 0 },
});

const INITIAL_ROLL_COUNTS = (): Record<DiceFace, number> => ({
  6: 0,
  5: 0,
  4: 0,
  3: 0,
  2: 0,
  1: 0,
});

interface SavedPrefs {
  design?: BoardDesignConfig;
  weights?: DiceWeights;
  presetId?: ProbabilityPresetId;
  scope?: ProbabilityScope;
  rules?: Partial<MatchRules>;
  muted?: boolean;
  musicEnabled?: boolean;
}

function loadPreferences(): SavedPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as SavedPrefs;
  } catch {
    return {};
  }
}

export default function App() {
  const saved = useMemo(() => loadPreferences(), []);
  const {
    user,
    profile,
    authBusy,
    signInWithGoogle,
    enterStakedMatch,
    awardMatchWin,
  } = useAuthCoins();

  // Lobby & Match Config
  const [lobbyMode, setLobbyMode] = useState<LobbyMode>('online');
  const [seats, setSeats] = useState<PlayerSeat[]>(DEFAULT_SEATS);
  const [stake, setStake] = useState<StakeTier>(0);
  const [activeEntryCost, setActiveEntryCost] = useState<number>(0);
  const [activeWinPrize, setActiveWinPrize] = useState<number>(0);
  const [coinPayout, setCoinPayout] = useState<number>(0);
  const [stakeError, setStakeError] = useState<string | null>(null);
  const [startingMatch, setStartingMatch] = useState<boolean>(false);
  const [activeTournament, setActiveTournament] =
    useState<SpecialTournament | null>(null);

  // Online Room State
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [activeRoom, setActiveRoom] = useState<MatchRoomDoc | null>(null);
  const [roomBusy, setRoomBusy] = useState<boolean>(false);
  const [roomError, setRoomError] = useState<string | null>(null);

  const [weights, setWeights] = useState<DiceWeights>(
    saved.weights ?? PROBABILITY_PRESETS.fair.weights
  );
  const [presetId, setPresetId] = useState<ProbabilityPresetId>(
    saved.presetId ?? 'fair'
  );
  const [scope, setScope] = useState<ProbabilityScope>(saved.scope ?? 'all');
  const [design, setDesign] = useState<BoardDesignConfig>(
    saved.design ?? {
      theme: 'imperial-mahogany',
      tokenStyle: 'crown',
      showPathArrows: true,
    }
  );
  const [rules, setRules] = useState<MatchRules>({
    tripleSixForfeit: false,
    autoMoveSingleOption: true,
    teamUpEnabled: false,
    ...saved.rules,
  });
  const [muted, setMuted] = useState<boolean>(saved.muted ?? false);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(
    saved.musicEnabled ?? true
  );

  // Sync signed-in player's name into Seat 1 if still default
  useEffect(() => {
    if (!profile?.displayName) return;
    setSeats((prev) =>
      prev.map((s) =>
        s.color === 'red' && s.name === 'Player 1'
          ? { ...s, name: profile.displayName.slice(0, 16) }
          : s
      )
    );
  }, [profile?.displayName]);

  // Game Loop State
  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [tokens, setTokens] = useState<TokenState[]>(() =>
    createInitialTokens(DEFAULT_SEATS)
  );
  const [activeColor, setActiveColor] = useState<PlayerColor>('red');
  const [phase, setPhase] = useState<TurnPhase>('WAIT_ROLL');
  const [diceValue, setDiceValue] = useState<DiceFace>(6);
  const [consecutiveSixes, setConsecutiveSixes] = useState<number>(0);
  const [turnNumber, setTurnNumber] = useState<number>(1);
  const [statusPrompt, setStatusPrompt] = useState<string>('Tap dice to roll');
  const [winner, setWinner] = useState<PlayerColor | null>(null);
  const [winningTeam, setWinningTeam] = useState<TeamId | null>(null);
  const [stats, setStats] =
    useState<Record<PlayerColor, PlayerStats>>(INITIAL_STATS);
  const [rollHistoryCounts, setRollHistoryCounts] = useState<
    Record<DiceFace, number>
  >(INITIAL_ROLL_COUNTS);
  const [logs, setLogs] = useState<MatchLogEntry[]>([]);

  // Desktop & Mobile Drawer Tabs
  const [desktopTab, setDesktopTab] = useState<'odds' | 'board' | 'log'>('odds');
  const [mobileSheet, setMobileSheet] = useState<'odds' | 'board' | 'log' | null>(
    null
  );

  // Guard refs for paid entries & room transitions
  const paidEntryRef = useRef<boolean>(false);
  const roomStartedLocallyRef = useRef<string | null>(null);
  const roomAwardedRef = useRef<string | null>(null);

  // Active timers ref for clean teardown
  const timersRef = useRef<number[]>([]);
  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, delayMs: number) => {
    const id = window.setTimeout(fn, delayMs);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    soundFx.sfxMuted = muted;
  }, [muted]);

  useEffect(() => {
    soundFx.musicEnabled = musicEnabled;
    if (screen === 'PLAYING' && musicEnabled) {
      soundFx.startRoyalAmbience();
    } else {
      soundFx.stopRoyalAmbience();
    }
  }, [musicEnabled, screen]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          design,
          weights,
          presetId,
          scope,
          rules,
          muted,
          musicEnabled,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [design, weights, presetId, scope, rules, muted, musicEnabled]);

  useEffect(() => {
    return () => {
      clearAllTimers();
      soundFx.stopRoyalAmbience();
    };
  }, [clearAllTimers]);

  // Real-time Firestore Room Listener
  useEffect(() => {
    if (!user || !activeRoomCode) return;

    const roomPath = `rooms/${activeRoomCode}`;
    const roomRef = doc(db, 'rooms', activeRoomCode);

    const unsubscribe = onSnapshot(
      roomRef,
      (snap) => {
        if (!snap.exists()) {
          // Host cancelled waiting room
          setActiveRoom(null);
          setActiveRoomCode(null);
          setRoomError('The room was closed by the host.');
          setScreen('TITLE_MENU');
          return;
        }

        const room = snap.data() as MatchRoomDoc;
        setActiveRoom(room);

        const mappedSeats: PlayerSeat[] = PLAYER_ORDER.map((color) => {
          const found = room.seats.find((s) => s.color === color);
          if (!found) {
            return {
              color,
              name: `${COLOR_META[color].label} Seat`,
              control: 'off',
            };
          }
          return {
            color: found.color,
            name: found.name,
            control: found.control,
            uid: found.uid || undefined,
            team: found.team === '' ? undefined : found.team,
          };
        });

        setSeats(mappedSeats);
        setRules((prev) => ({
          ...prev,
          teamUpEnabled: room.mode === 'team-up',
        }));

        if (room.status === 'playing') {
          setDesign((prev) => ({
            ...prev,
            theme: room.boardTheme,
            tokenStyle: room.tokenStyle,
          }));
          setTokens(room.tokens);
          setActiveColor(room.activeColor);
          setPhase(room.phase);
          setDiceValue(room.diceValue);
          setConsecutiveSixes(room.consecutiveSixes);
          setTurnNumber(room.turnNumber);
          setStatusPrompt(room.lastActionText);

          if (roomStartedLocallyRef.current !== room.roomCode) {
            roomStartedLocallyRef.current = room.roomCode;
            clearAllTimers();
            soundFx.unlock();
            soundFx.playMatchStart();
            setWinner(null);
            setWinningTeam(null);
            setStats(INITIAL_STATS());
            setRollHistoryCounts(INITIAL_ROLL_COUNTS());
            setLogs([]);
            setMobileSheet(null);

            const expectedPrize =
              room.stake === 100 ? 250 : room.stake === 250 ? 600 : 0;
            setActiveEntryCost(room.stake);
            setActiveWinPrize(expectedPrize);
            setCoinPayout(0);
            paidEntryRef.current = false;

            if (room.stake > 0) {
              void enterStakedMatch(room.stake).then((ok) => {
                paidEntryRef.current = ok;
              });
            }
            setScreen('PLAYING');
          }
        } else if (room.status === 'finished' && room.winnerColor) {
          setTokens(room.tokens);
          const winColor = room.winnerColor as PlayerColor;
          setWinner(winColor);
          const winTeam =
            room.mode === 'team-up'
              ? getTeamForColor(winColor, mappedSeats)
              : null;
          setWinningTeam(winTeam);

          if (roomAwardedRef.current !== room.roomCode) {
            roomAwardedRef.current = room.roomCode;
            soundFx.playVictory();
            const expectedPrize =
              room.stake === 100 ? 250 : room.stake === 250 ? 600 : 0;
            const mySeat = mappedSeats.find((s) => s.uid === user.uid);
            const didLocalWin = winTeam
              ? mySeat?.team === winTeam
              : mySeat?.color === winColor;

            if (
              didLocalWin &&
              expectedPrize > 0 &&
              paidEntryRef.current
            ) {
              setCoinPayout(expectedPrize);
              void awardMatchWin(expectedPrize);
            } else {
              setCoinPayout(0);
            }
          }
          setScreen('GAME_OVER');
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, roomPath);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [
    activeRoomCode,
    awardMatchWin,
    clearAllTimers,
    enterStakedMatch,
    user,
  ]);

  const activeSeats = useMemo(
    () => seats.filter((s) => s.control !== 'off'),
    [seats]
  );

  const isSix = useMemo(() => isSixPlayerMode(seats), [seats]);
  const goalProgress = getGoalProgress(isSix);

  const currentSeat = useMemo(
    () => seats.find((s) => s.color === activeColor) ?? seats[0],
    [seats, activeColor]
  );

  const isOnlineRoomMatch = Boolean(activeRoom && activeRoomCode);

  const canLocalControlCurrentSeat = useMemo(() => {
    if (currentSeat.control !== 'human') return false;
    if (!isOnlineRoomMatch || !activeRoom) return true;
    return Boolean(user && currentSeat.uid === user.uid);
  }, [activeRoom, currentSeat.control, currentSeat.uid, isOnlineRoomMatch, user]);

  const canLocalHostDriveBot = useMemo(() => {
    if (currentSeat.control !== 'bot') return false;
    if (!isOnlineRoomMatch || !activeRoom) return true;
    return Boolean(user && activeRoom.hostUid === user.uid);
  }, [activeRoom, currentSeat.control, isOnlineRoomMatch, user]);

  const validMoves = useMemo<MoveOption[]>(() => {
    if (phase !== 'SELECT_TOKEN') return [];
    return getValidMoves(
      activeColor,
      diceValue,
      tokens,
      isSix,
      seats,
      rules.teamUpEnabled
    );
  }, [
    phase,
    activeColor,
    diceValue,
    tokens,
    isSix,
    seats,
    rules.teamUpEnabled,
  ]);

  const appendLog = useCallback(
    (
      color: PlayerColor,
      dice: DiceFace,
      message: string,
      highlight?: MatchLogEntry['highlight']
    ) => {
      const playerName =
        seats.find((s) => s.color === color)?.name ?? COLOR_META[color].label;
      setLogs((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          turn: turnNumber,
          color,
          playerName,
          dice,
          message,
          highlight,
        },
        ...prev.slice(0, 39),
      ]);
    },
    [seats, turnNumber]
  );

  const getNextActiveColor = useCallback(
    (fromColor: PlayerColor, tokenSnapshot?: TokenState[]): PlayerColor => {
      const startIdx = PLAYER_ORDER.indexOf(fromColor);
      const len = PLAYER_ORDER.length;
      const checkTokens = tokenSnapshot ?? tokens;
      for (let offset = 1; offset <= len; offset++) {
        const candidate = PLAYER_ORDER[(startIdx + offset) % len];
        const seat = seats.find((s) => s.color === candidate);
        if (!seat || seat.control === 'off') continue;
        if (rules.teamUpEnabled) {
          const seatTokens = checkTokens.filter((t) => t.color === candidate);
          const allDone =
            seatTokens.length === 4 &&
            seatTokens.every((t) => t.progress === goalProgress);
          if (allDone) continue;
        }
        return candidate;
      }
      return fromColor;
    },
    [goalProgress, rules.teamUpEnabled, seats, tokens]
  );

  const advanceTurn = useCallback(
    (
      keepTurn: boolean,
      nextColorOverride?: PlayerColor,
      updatedTokens?: TokenState[],
      latestActionText?: string,
      latestDice?: DiceFace,
      latestConsecutiveSixes?: number
    ) => {
      const nextColor = keepTurn
        ? activeColor
        : nextColorOverride ?? getNextActiveColor(activeColor, updatedTokens);
      const nextSeat = seats.find((s) => s.color === nextColor);
      const nextTurnNumber = keepTurn ? turnNumber : turnNumber + 1;
      const nextSixesCount = keepTurn
        ? latestConsecutiveSixes ?? consecutiveSixes
        : 0;
      const prompt =
        latestActionText ??
        (keepTurn
          ? currentSeat.control === 'bot'
            ? 'Bot rolling bonus turn…'
            : 'Bonus roll — tap dice'
          : nextSeat?.control === 'bot'
          ? `${nextSeat.name} is thinking…`
          : `${nextSeat?.name ?? 'Next player'} — tap dice`);

      if (isOnlineRoomMatch && activeRoomCode) {
        void commitRoomTurnUpdate(activeRoomCode, {
          status: 'playing',
          tokens: updatedTokens ?? tokens,
          activeColor: nextColor,
          phase: 'WAIT_ROLL',
          diceValue: latestDice ?? diceValue,
          consecutiveSixes: nextSixesCount,
          turnNumber: nextTurnNumber,
          lastActionText: prompt.slice(0, 150),
          winnerColor: '',
        });
        return;
      }

      if (keepTurn) {
        setPhase('WAIT_ROLL');
        setStatusPrompt(prompt);
        return;
      }
      setConsecutiveSixes(0);
      setActiveColor(nextColor);
      setTurnNumber(nextTurnNumber);
      setPhase('WAIT_ROLL');
      setStatusPrompt(prompt);
    },
    [
      activeColor,
      activeRoomCode,
      consecutiveSixes,
      currentSeat.control,
      diceValue,
      getNextActiveColor,
      isOnlineRoomMatch,
      seats,
      tokens,
      turnNumber,
    ]
  );

  const executeMove = useCallback(
    (move: MoveOption, rolledDice: DiceFace, nextSixesCount: number) => {
      setPhase('MOVING');
      const movingToken = tokens.find((t) => t.id === move.tokenId);
      if (!movingToken) return;

      const stepSequence: number[] = [];
      if (move.isDeploy) {
        stepSequence.push(0);
      } else {
        for (let p = move.fromProgress + 1; p <= move.toProgress; p++) {
          stepSequence.push(p);
        }
      }

      stepSequence.forEach((progressStep, idx) => {
        schedule(() => {
          soundFx.playTokenHop(idx);
          setTokens((prev) =>
            prev.map((t) =>
              t.id === move.tokenId ? { ...t, progress: progressStep } : t
            )
          );

          // Final step resolution
          if (idx === stepSequence.length - 1) {
            schedule(() => {
              const capturedCount = move.capturedTokens.length;
              const capturedIds = new Set(move.capturedTokens.map((c) => c.id));

              const finalTokens = tokens.map((t) => {
                if (t.id === move.tokenId) {
                  return { ...t, progress: move.toProgress };
                }
                if (capturedIds.has(t.id)) {
                  return { ...t, progress: -1 };
                }
                return t;
              });

              if (capturedCount > 0) {
                soundFx.playCapture();
              } else if (move.isGoal) {
                soundFx.playHomeGoal();
              }
              setTokens(finalTokens);

              // Update stats
              setStats((prev) => ({
                ...prev,
                [movingToken.color]: {
                  ...prev[movingToken.color],
                  captures: prev[movingToken.color].captures + capturedCount,
                  finished:
                    prev[movingToken.color].finished + (move.isGoal ? 1 : 0),
                },
              }));

              // Check win condition (Team Up or Individual)
              const finishedAlready = tokens.filter(
                (t) =>
                  t.color === movingToken.color &&
                  t.id !== movingToken.id &&
                  t.progress === goalProgress
              ).length;
              const playerAllHome = move.isGoal && finishedAlready === 3;
              const myTeam = rules.teamUpEnabled
                ? getTeamForColor(movingToken.color, seats)
                : null;
              const isWin =
                rules.teamUpEnabled && myTeam
                  ? hasTeamWon(myTeam, finalTokens, seats, isSix)
                  : playerAllHome;

              if (isWin) {
                const winText = myTeam
                  ? `Team ${myTeam} brought all pieces home!`
                  : `${seats.find((s) => s.color === movingToken.color)?.name ?? 'Player'} won!`;

                appendLog(movingToken.color, rolledDice, winText, 'win');

                if (isOnlineRoomMatch && activeRoomCode) {
                  void commitRoomTurnUpdate(activeRoomCode, {
                    status: 'finished',
                    tokens: finalTokens,
                    activeColor: movingToken.color,
                    phase: 'WAIT_ROLL',
                    diceValue: rolledDice,
                    consecutiveSixes: nextSixesCount,
                    turnNumber,
                    lastActionText: winText.slice(0, 150),
                    winnerColor: movingToken.color,
                  });
                  return;
                }

                soundFx.playVictory();
                setWinner(movingToken.color);
                setWinningTeam(myTeam);

                const winningSeat = seats.find(
                  (s) => s.color === movingToken.color
                );
                const didHumanSideWin = myTeam
                  ? seats.some(
                      (s) => s.control === 'human' && s.team === myTeam
                    )
                  : winningSeat?.control === 'human';

                if (
                  activeWinPrize > 0 &&
                  didHumanSideWin &&
                  paidEntryRef.current
                ) {
                  setCoinPayout(activeWinPrize);
                  void awardMatchWin(activeWinPrize);
                } else {
                  setCoinPayout(0);
                }
                setScreen('GAME_OVER');
                return;
              }

              let actionText = '';
              if (capturedCount > 0) {
                actionText = `captured ${capturedCount} rival piece${
                  capturedCount > 1 ? 's' : ''
                }! Bonus roll.`;
                appendLog(movingToken.color, rolledDice, actionText, 'capture');
              } else if (move.isGoal) {
                actionText = 'reached the Royal Sanctuary! Bonus roll.';
                appendLog(movingToken.color, rolledDice, actionText, 'goal');
              } else if (move.isDeploy) {
                actionText = 'deployed a piece onto the track.';
                appendLog(movingToken.color, rolledDice, actionText, 'six');
              } else {
                actionText = `moved piece ${movingToken.index + 1} (${rolledDice}).`;
                appendLog(movingToken.color, rolledDice, actionText);
              }

              const earnedBonus =
                (rolledDice === 6 || capturedCount > 0 || move.isGoal) &&
                !playerAllHome;
              const actorName =
                seats.find((s) => s.color === movingToken.color)?.name ??
                COLOR_META[movingToken.color].label;
              const roomPrompt = `${actorName} ${actionText}`;

              advanceTurn(
                earnedBonus,
                undefined,
                finalTokens,
                isOnlineRoomMatch ? roomPrompt : undefined,
                rolledDice,
                nextSixesCount
              );
            }, 130);
          }
        }, idx * 115);
      });
    },
    [
      activeRoomCode,
      activeWinPrize,
      advanceTurn,
      appendLog,
      awardMatchWin,
      goalProgress,
      isOnlineRoomMatch,
      isSix,
      rules.teamUpEnabled,
      schedule,
      seats,
      tokens,
      turnNumber,
    ]
  );

  const handleRollDice = useCallback(() => {
    if (screen !== 'PLAYING' || phase !== 'WAIT_ROLL') return;
    if (
      isOnlineRoomMatch &&
      !canLocalControlCurrentSeat &&
      !canLocalHostDriveBot
    ) {
      return;
    }

    if (currentSeat.control === 'human') {
      soundFx.unlock();
    }
    setPhase('ROLLING');
    setStatusPrompt('Rolling…');

    const seatControl = currentSeat.control;
    const useCustomOdds = scope === 'all' || seatControl === 'human';
    const activeWeights = useCustomOdds
      ? weights
      : PROBABILITY_PRESETS.fair.weights;

    const finalFace = rollWeightedDice(activeWeights);

    // Quick tactile tumble preview
    const previewTicks = [0, 75, 150, 225];
    previewTicks.forEach((delay) => {
      schedule(() => {
        soundFx.playDiceTick();
        setDiceValue(DICE_FACES_DESC[Math.floor(Math.random() * 6)]);
      }, delay);
    });

    schedule(() => {
      setDiceValue(finalFace);
      soundFx.playDiceLand(finalFace === 6);

      // Update roll telemetry
      setRollHistoryCounts((prev) => ({
        ...prev,
        [finalFace]: prev[finalFace] + 1,
      }));
      setStats((prev) => ({
        ...prev,
        [activeColor]: {
          ...prev[activeColor],
          rolls: prev[activeColor].rolls + 1,
          sixes: prev[activeColor].sixes + (finalFace === 6 ? 1 : 0),
        },
      }));

      const nextSixes = finalFace === 6 ? consecutiveSixes + 1 : 0;
      setConsecutiveSixes(nextSixes);

      if (rules.tripleSixForfeit && nextSixes >= 3) {
        setStatusPrompt('Three 6s — turn forfeited');
        appendLog(
          activeColor,
          finalFace,
          'rolled three 6s in a row — turn forfeited.'
        );
        schedule(
          () =>
            advanceTurn(
              false,
              undefined,
              tokens,
              `${currentSeat.name} rolled three 6s — turn passed.`,
              finalFace,
              0
            ),
          750
        );
        return;
      }

      const moves = getValidMoves(
        activeColor,
        finalFace,
        tokens,
        isSix,
        seats,
        rules.teamUpEnabled
      );
      if (moves.length === 0) {
        soundFx.playNoMoves();
        setStatusPrompt(`Rolled ${finalFace} · No legal moves`);
        appendLog(
          activeColor,
          finalFace,
          `rolled ${finalFace} with no valid moves.`
        );
        schedule(
          () =>
            advanceTurn(
              false,
              undefined,
              tokens,
              `${currentSeat.name} rolled ${finalFace} · No legal moves`,
              finalFace,
              nextSixes
            ),
          700
        );
        return;
      }

      // Check if all valid moves are identical yard deploys
      const allYardDeploys =
        moves.length > 1 && moves.every((m) => m.isDeploy);

      if (seatControl === 'bot') {
        setPhase('SELECT_TOKEN');
        setStatusPrompt(`Rolled ${finalFace} · Choosing move`);
        const botChoice = chooseBestBotMove(activeColor, moves, tokens, isSix);
        schedule(() => executeMove(botChoice, finalFace, nextSixes), 420);
        return;
      }

      // Human player
      if (
        rules.autoMoveSingleOption &&
        (moves.length === 1 || allYardDeploys)
      ) {
        setPhase('SELECT_TOKEN');
        setStatusPrompt(`Rolled ${finalFace} · Advancing piece`);
        schedule(() => executeMove(moves[0], finalFace, nextSixes), 220);
        return;
      }

      setPhase('SELECT_TOKEN');
      setStatusPrompt(`Rolled ${finalFace} · Tap a glowing piece`);
    }, 320);
  }, [
    activeColor,
    advanceTurn,
    appendLog,
    canLocalControlCurrentSeat,
    canLocalHostDriveBot,
    consecutiveSixes,
    currentSeat.control,
    currentSeat.name,
    executeMove,
    isOnlineRoomMatch,
    isSix,
    phase,
    rules.autoMoveSingleOption,
    rules.teamUpEnabled,
    rules.tripleSixForfeit,
    schedule,
    scope,
    screen,
    seats,
    tokens,
    weights,
  ]);

  // Bot auto-roll driver
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    if (phase !== 'WAIT_ROLL') return;
    if (currentSeat.control !== 'bot') return;
    if (isOnlineRoomMatch && !canLocalHostDriveBot) return;

    const timerId = window.setTimeout(() => {
      handleRollDice();
    }, 520);

    return () => window.clearTimeout(timerId);
  }, [
    screen,
    phase,
    currentSeat.control,
    isOnlineRoomMatch,
    canLocalHostDriveBot,
    handleRollDice,
  ]);

  const handleSelectToken = useCallback(
    (tokenId: string) => {
      if (phase !== 'SELECT_TOKEN' || !canLocalControlCurrentSeat) return;
      const move = validMoves.find((m) => m.tokenId === tokenId);
      if (!move) return;
      executeMove(move, diceValue, consecutiveSixes);
    },
    [
      canLocalControlCurrentSeat,
      consecutiveSixes,
      diceValue,
      executeMove,
      phase,
      validMoves,
    ]
  );

  const launchLocalMatch = useCallback(
    async (
      customSeats: PlayerSeat[],
      entryCoins: number,
      prizeCoins: number,
      teamUpMode: boolean,
      tournament: SpecialTournament | null,
      customDesign?: BoardDesignConfig,
      customWeights?: DiceWeights,
      customPresetId?: ProbabilityPresetId
    ) => {
      setStakeError(null);
      setRoomError(null);
      paidEntryRef.current = false;

      if (entryCoins > 0) {
        if (!user || !profile) {
          setStakeError(
            'Sign in with Google above to claim 1,000 free coins and play staked matches.'
          );
          return;
        }
        if (profile.coins < entryCoins) {
          setStakeError(
            `Insufficient coins (${profile.coins} available, ${entryCoins} required).`
          );
          return;
        }
        const hasHuman = customSeats.some((s) => s.control === 'human');
        if (!hasHuman) {
          setStakeError('At least one seat must be Human for a staked match.');
          return;
        }
        setStartingMatch(true);
        try {
          const entered = await enterStakedMatch(entryCoins);
          if (!entered) {
            setStakeError('Unable to lock table stake. Please try again.');
            return;
          }
          paidEntryRef.current = true;
        } finally {
          setStartingMatch(false);
        }
      }

      clearAllTimers();
      soundFx.unlock();
      soundFx.playMatchStart();

      if (customDesign) setDesign(customDesign);
      if (customWeights) setWeights(customWeights);
      if (customPresetId) setPresetId(customPresetId);

      setActiveRoomCode(null);
      setActiveRoom(null);
      setActiveTournament(tournament);
      setSeats(customSeats);
      setRules((prev) => ({ ...prev, teamUpEnabled: teamUpMode }));

      const firstSeat =
        customSeats.find((s) => s.control !== 'off') ?? customSeats[0];
      setTokens(createInitialTokens(customSeats));
      setActiveColor(firstSeat.color);
      setActiveEntryCost(entryCoins);
      setActiveWinPrize(prizeCoins);
      setCoinPayout(0);
      setPhase('WAIT_ROLL');
      setDiceValue(6);
      setConsecutiveSixes(0);
      setTurnNumber(1);
      setWinner(null);
      setWinningTeam(null);
      setStats(INITIAL_STATS());
      setRollHistoryCounts(INITIAL_ROLL_COUNTS());
      setLogs([]);
      setMobileSheet(null);
      setStatusPrompt(
        firstSeat.control === 'bot'
          ? `${firstSeat.name} rolls first…`
          : 'Tap dice to roll'
      );
      setScreen('PLAYING');
    },
    [clearAllTimers, enterStakedMatch, profile, user]
  );

  const handleStartLocalMatch = useCallback(
    (options?: { teamUpCount?: 4 | 6; vsComputer?: boolean }) => {
      const playerName =
        profile?.displayName?.slice(0, 16) || seats[0]?.name || 'Player 1';

      if (options?.teamUpCount) {
        const count = options.teamUpCount;
        const teamSeats: PlayerSeat[] = PLAYER_ORDER.map((color, idx) => {
          if (idx >= count) {
            return {
              color,
              name: `${COLOR_META[color].label} Bot`,
              control: 'off',
            };
          }
          const team = defaultTeamForSeatIndex(idx);
          return {
            color,
            name:
              idx === 0
                ? playerName
                : `${COLOR_META[color].label} (Team ${team})`,
            control: idx === 0 ? 'human' : 'bot',
            team,
          };
        });
        const winPrize = stake === 100 ? 250 : stake === 250 ? 600 : 0;
        void launchLocalMatch(teamSeats, stake, winPrize, true, null);
        return;
      }

      if (options?.vsComputer) {
        const compSeats: PlayerSeat[] = seats.map((s, idx) => ({
          ...s,
          team: undefined,
          control:
            idx === 0 ? 'human' : s.control === 'off' ? 'off' : 'bot',
        }));
        const winPrize = stake === 100 ? 250 : stake === 250 ? 600 : 0;
        void launchLocalMatch(compSeats, stake, winPrize, false, null);
        return;
      }

      const cleanSeats = seats.map((s) => ({ ...s, team: undefined }));
      const winPrize = stake === 100 ? 250 : stake === 250 ? 600 : 0;
      void launchLocalMatch(cleanSeats, stake, winPrize, false, null);
    },
    [launchLocalMatch, profile?.displayName, seats, stake]
  );

  const handleEnterTournament = useCallback(
    (tournament: SpecialTournament, freePractice: boolean) => {
      const playerName =
        profile?.displayName?.slice(0, 16) || seats[0]?.name || 'Champion';
      const tournamentSeats: PlayerSeat[] = PLAYER_ORDER.map((color, idx) => {
        if (idx >= tournament.playerCount) {
          return {
            color,
            name: `${COLOR_META[color].label} Bot`,
            control: 'off',
          };
        }
        return {
          color,
          name: idx === 0 ? playerName : tournament.rivalNames[idx - 1],
          control: idx === 0 ? 'human' : 'bot',
        };
      });

      const tourneyDesign: BoardDesignConfig = {
        ...design,
        theme: tournament.boardTheme,
        tokenStyle: tournament.tokenStyle,
      };
      const tourneyWeights: DiceWeights = {
        ...PROBABILITY_PRESETS[tournament.presetId].weights,
      };

      void launchLocalMatch(
        tournamentSeats,
        freePractice ? 0 : tournament.entryCoins,
        freePractice ? 0 : tournament.prizeCoins,
        false,
        tournament,
        tourneyDesign,
        tourneyWeights,
        tournament.presetId
      );
    },
    [design, launchLocalMatch, profile?.displayName, seats]
  );

  const handleCreateRoom = useCallback(
    async (params: {
      mode: 'online' | 'friends' | 'team-up';
      isPublic: boolean;
      maxPlayers: number;
      stake: StakeTier;
    }) => {
      setRoomError(null);
      setStakeError(null);
      if (!user || !profile) {
        setRoomError('Please sign in with Google to host an online room.');
        return;
      }
      if (params.stake > 0 && profile.coins < params.stake) {
        setRoomError(
          `Insufficient coins (${profile.coins} available for ${params.stake} coin table).`
        );
        return;
      }
      setRoomBusy(true);
      roomStartedLocallyRef.current = null;
      roomAwardedRef.current = null;
      try {
        const room = await createMatchRoom({
          hostUid: user.uid,
          hostName: profile.displayName || user.displayName || 'Royal Host',
          mode: params.mode,
          isPublic: params.isPublic,
          maxPlayers: params.maxPlayers,
          stake: params.stake,
          design,
        });
        setActiveRoom(room);
        setActiveRoomCode(room.roomCode);
      } catch (err) {
        setRoomError(
          err instanceof Error ? err.message : 'Unable to create room.'
        );
      } finally {
        setRoomBusy(false);
      }
    },
    [design, profile, user]
  );

  const handleJoinRoom = useCallback(
    async (roomCode: string, preferredTeam?: TeamId) => {
      setRoomError(null);
      setStakeError(null);
      if (!user || !profile) {
        setRoomError('Please sign in with Google to join an online room.');
        return;
      }
      setRoomBusy(true);
      roomStartedLocallyRef.current = null;
      roomAwardedRef.current = null;
      try {
        const room = await joinMatchRoom({
          roomCode,
          uid: user.uid,
          displayName: profile.displayName || user.displayName || 'Challenger',
          preferredTeam,
        });
        if (room.stake > 0 && profile.coins < room.stake) {
          setRoomError(
            `This room requires ${room.stake} coins (you have ${profile.coins}).`
          );
          return;
        }
        setActiveRoom(room);
        setActiveRoomCode(room.roomCode);
      } catch (err) {
        setRoomError(
          err instanceof Error ? err.message : 'Unable to join that room.'
        );
      } finally {
        setRoomBusy(false);
      }
    },
    [profile, user]
  );

  const handleStartRoomMatch = useCallback(
    async (fillWithBots: boolean) => {
      if (!activeRoom) return;
      setRoomError(null);
      setRoomBusy(true);
      try {
        await startMatchRoom(activeRoom, fillWithBots);
      } catch (err) {
        setRoomError(
          err instanceof Error ? err.message : 'Could not start online match.'
        );
      } finally {
        setRoomBusy(false);
      }
    },
    [activeRoom]
  );

  const handleLeaveRoom = useCallback(async () => {
    if (!activeRoom) {
      setActiveRoomCode(null);
      return;
    }
    setRoomBusy(true);
    try {
      if (user && activeRoom.hostUid === user.uid && activeRoom.status === 'waiting') {
        await deleteWaitingRoom(activeRoom.roomCode);
      }
    } catch {
      // ignore if already removed
    } finally {
      setActiveRoom(null);
      setActiveRoomCode(null);
      setRoomBusy(false);
    }
  }, [activeRoom, user]);

  const handleToggleMute = useCallback(() => {
    soundFx.unlock();
    setMuted((prev) => {
      const next = !prev;
      soundFx.sfxMuted = next;
      if (!next) {
        soundFx.playUiTap();
      }
      return next;
    });
  }, []);

  const handleToggleMusic = useCallback(() => {
    soundFx.unlock();
    soundFx.playUiTap();
    setMusicEnabled((prev) => !prev);
  }, []);

  const handleUpdateSeat = (color: PlayerColor, patch: Partial<PlayerSeat>) => {
    setSeats((prev) =>
      prev.map((s) => (s.color === color ? { ...s, ...patch } : s))
    );
  };

  const handleApplyPlayerCount = (count: 2 | 3 | 4 | 5 | 6) => {
    setSeats((prev) =>
      prev.map((s) => {
        const idx = PLAYER_ORDER.indexOf(s.color);
        if (count === 2) {
          if (s.color === 'red') return { ...s, control: 'human' };
          if (s.color === 'yellow')
            return { ...s, control: s.control === 'off' ? 'bot' : s.control };
          return { ...s, control: 'off' };
        }
        if (idx < count) {
          return {
            ...s,
            control:
              s.color === 'red'
                ? 'human'
                : s.control === 'off'
                ? 'bot'
                : s.control,
          };
        }
        return { ...s, control: 'off' };
      })
    );
  };

  const handleSelectPreset = (
    preset: Exclude<ProbabilityPresetId, 'custom'>
  ) => {
    setPresetId(preset);
    setWeights({ ...PROBABILITY_PRESETS[preset].weights });
  };

  const handleChangeWeight = (face: DiceFace, value: number) => {
    setPresetId('custom');
    setWeights((prev) => ({
      ...prev,
      [face]: Math.max(0, Math.min(100, value)),
    }));
  };

  const normalizedOdds = useMemo(() => normalizeWeights(weights), [weights]);

  if (screen === 'TITLE_MENU') {
    return (
      <TitleSetupView
        lobbyMode={lobbyMode}
        seats={seats}
        weights={weights}
        presetId={presetId}
        scope={scope}
        design={design}
        rules={rules}
        muted={muted}
        musicEnabled={musicEnabled}
        stake={stake}
        stakeError={stakeError}
        startingMatch={startingMatch}
        activeRoom={activeRoom}
        roomBusy={roomBusy}
        roomError={roomError}
        onChangeLobbyMode={(m) => {
          setStakeError(null);
          setRoomError(null);
          setLobbyMode(m);
        }}
        onUpdateSeat={handleUpdateSeat}
        onApplyPlayerCount={handleApplyPlayerCount}
        onSelectPreset={handleSelectPreset}
        onChangeWeight={handleChangeWeight}
        onChangeScope={setScope}
        onChangeDesign={setDesign}
        onChangeRules={setRules}
        onChangeStake={(nextStake) => {
          setStakeError(null);
          setStake(nextStake);
        }}
        onToggleMute={handleToggleMute}
        onToggleMusic={handleToggleMusic}
        onStartLocalMatch={handleStartLocalMatch}
        onCreateRoom={(p) => {
          void handleCreateRoom(p);
        }}
        onJoinRoom={(code, team) => {
          void handleJoinRoom(code, team);
        }}
        onStartRoomMatch={(fill) => {
          void handleStartRoomMatch(fill);
        }}
        onLeaveRoom={() => {
          void handleLeaveRoom();
        }}
        onEnterTournament={handleEnterTournament}
      />
    );
  }

  const activeMeta = COLOR_META[activeColor];
  const isHumanRollReady =
    phase === 'WAIT_ROLL' && canLocalControlCurrentSeat;

  return (
    <div className="min-h-[100dvh] bg-[radial-gradient(circle_at_top,_#142E23_0%,_#091611_60%,_#050B08_100%)] text-stone-100 flex flex-col justify-between">
      {/* Compact Top App Bar (52px) */}
      <header className="h-[52px] px-3 sm:px-6 border-b border-amber-500/20 bg-black/25 backdrop-blur-md flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              clearAllTimers();
              setActiveRoom(null);
              setActiveRoomCode(null);
              setScreen('TITLE_MENU');
            }}
            aria-label="Back to match setup"
            className="min-h-[44px] min-w-[44px] -ml-1.5 inline-flex items-center justify-center rounded-xl text-stone-300 hover:text-amber-200 hover:bg-white/5 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <Crown className="w-4 h-4 text-amber-400 shrink-0 hidden sm:block" />
          <span className="font-display text-sm sm:text-base font-bold tracking-wider text-amber-100 whitespace-nowrap truncate">
            {activeTournament
              ? activeTournament.title
              : isOnlineRoomMatch && activeRoomCode
              ? `ROOM ${activeRoomCode}`
              : 'ROYAL LUDO'}
          </span>
        </div>

        {/* Mobile Quick Controls & Desktop Actions */}
        <div className="flex items-center gap-1 shrink-0">
          {user && profile ? (
            <div className="min-h-[36px] px-2.5 mr-1 inline-flex items-center gap-1 rounded-xl border border-amber-400/35 bg-amber-500/15 text-xs font-semibold text-amber-200 font-mono-nums whitespace-nowrap">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span>{profile.coins.toLocaleString()}</span>
            </div>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={signInWithGoogle}
              className="min-h-[40px] px-2.5 mr-1 inline-flex items-center gap-1 rounded-xl bg-amber-500 text-stone-950 text-[11px] font-semibold hover:bg-amber-400 whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">1,000 Coins</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileSheet('odds')}
            className="lg:hidden min-h-[44px] px-2.5 rounded-xl text-xs font-semibold text-amber-200 hover:bg-white/5 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Odds</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileSheet('board')}
            aria-label="Customize board design"
            className="lg:hidden min-h-[44px] min-w-[44px] rounded-xl text-stone-300 hover:bg-white/5 inline-flex items-center justify-center"
          >
            <Palette className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleToggleMusic}
            aria-label={musicEnabled ? 'Disable ambient music' : 'Enable ambient music'}
            className={`min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center transition-colors ${
              musicEnabled
                ? 'text-amber-300 bg-amber-500/15'
                : 'text-stone-400 hover:bg-white/5'
            }`}
          >
            <Music className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="min-h-[44px] min-w-[44px] rounded-xl text-stone-300 hover:text-amber-200 hover:bg-white/5 inline-flex items-center justify-center"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-stone-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-amber-300" />
            )}
          </button>
          {!isOnlineRoomMatch && (
            <button
              type="button"
              onClick={() => {
                if (activeTournament) {
                  handleEnterTournament(
                    activeTournament,
                    activeEntryCost === 0
                  );
                } else {
                  void launchLocalMatch(
                    seats,
                    activeEntryCost,
                    activeWinPrize,
                    rules.teamUpEnabled,
                    null
                  );
                }
              }}
              aria-label="Restart match"
              className="min-h-[44px] min-w-[44px] sm:px-3 rounded-xl text-stone-300 hover:text-white hover:bg-white/5 inline-flex items-center justify-center gap-1.5 text-xs font-medium whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span className="hidden sm:inline">Restart</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Arena: Board + Desktop Studio */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-2 sm:px-6 py-2 sm:py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Left/Center: Player Strip + Custom Royal Ludo Board */}
        <div className="lg:col-span-7 xl:col-span-7 flex flex-col items-center justify-center gap-2.5 w-full">
          {/* Compact Multi-House Progress Strip */}
          <div
            className={`w-full max-w-[600px] grid gap-1.5 px-1 ${
              activeSeats.length > 4
                ? 'grid-cols-2 sm:grid-cols-3'
                : 'grid-cols-2 sm:grid-cols-4'
            }`}
          >
            {activeSeats.map((seat) => {
              const meta = COLOR_META[seat.color];
              const isTurn = seat.color === activeColor;
              const finishedCount = tokens.filter(
                (t) => t.color === seat.color && t.progress === goalProgress
              ).length;

              return (
                <div
                  key={seat.color}
                  className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border transition-colors ${
                    isTurn
                      ? 'bg-amber-500/15 border-amber-400/70'
                      : 'bg-black/30 border-white/10 opacity-75'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0 border border-white/40"
                      style={{ backgroundColor: meta.primary }}
                    />
                    <span className="text-xs font-semibold text-stone-100 truncate">
                      {seat.team ? `${seat.team} · ${seat.name}` : seat.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] font-mono-nums text-stone-300 shrink-0">
                    {seat.control === 'bot' ? (
                      <Bot className="w-3 h-3 text-emerald-300" />
                    ) : (
                      <User className="w-3 h-3 text-amber-300" />
                    )}
                    <span>{finishedCount}/4</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Focal Anchor: Custom Royal Ludo Board */}
          <RoyalBoard
            tokens={tokens}
            seats={seats}
            activeColor={activeColor}
            validMoves={validMoves}
            canSelectToken={
              phase === 'SELECT_TOKEN' && canLocalControlCurrentSeat
            }
            design={design}
            onSelectToken={handleSelectToken}
          />
        </div>

        {/* Right Desktop Sidebar: Tactile Dice Deck + Probability 6..1 + Board Designer */}
        <aside className="hidden lg:flex lg:col-span-5 xl:col-span-5 flex-col gap-4 h-full max-h-[680px]">
          {/* Active Turn & Dice Deck */}
          <div className="p-4 rounded-2xl bg-black/35 border border-amber-500/25 flex items-center justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 text-xs text-stone-400">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: activeMeta.primary }}
                />
                <span>Turn {turnNumber}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {currentSeat.team
                    ? `Team ${currentSeat.team}`
                    : activeMeta.royalTitle}
                </span>
                {activeTournament && (
                  <>
                    <span aria-hidden="true">·</span>
                    <Trophy className="w-3.5 h-3.5 text-amber-400" />
                  </>
                )}
              </div>
              <div className="text-lg font-semibold text-stone-50 truncate">
                {currentSeat.name}
              </div>
              <div className="text-xs font-medium text-amber-200">
                {statusPrompt}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <RoyalDice
                value={diceValue}
                isRolling={phase === 'ROLLING'}
                canRoll={isHumanRollReady}
                activeColor={activeColor}
                onRoll={handleRollDice}
              />
              {isHumanRollReady && (
                <button
                  type="button"
                  onClick={handleRollDice}
                  className="h-11 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  Roll
                </button>
              )}
            </div>
          </div>

          {/* Compact Live 6-5-4-3-2-1 Strip */}
          <div className="px-3.5 py-2.5 rounded-xl bg-black/30 border border-white/10 flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-stone-400 whitespace-nowrap">
              Odds 6→1
            </span>
            <div className="flex items-center gap-2 font-mono-nums text-xs text-amber-200">
              {DICE_FACES_DESC.map((f) => (
                <span key={f}>
                  <span className="text-stone-400">{f}:</span>
                  {Math.round(normalizedOdds[f])}%
                </span>
              ))}
            </div>
          </div>

          {/* Studio Tabs */}
          <div className="flex-1 min-h-0 flex flex-col p-4 rounded-2xl bg-black/35 border border-white/10">
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/45 border border-white/10 mb-3 shrink-0">
              <button
                type="button"
                onClick={() => setDesktopTab('odds')}
                className={`min-h-[38px] px-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  desktopTab === 'odds'
                    ? 'bg-amber-500 text-stone-950'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Odds 6–1</span>
              </button>
              <button
                type="button"
                onClick={() => setDesktopTab('board')}
                className={`min-h-[38px] px-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  desktopTab === 'board'
                    ? 'bg-amber-500 text-stone-950'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Board</span>
              </button>
              <button
                type="button"
                onClick={() => setDesktopTab('log')}
                className={`min-h-[38px] px-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  desktopTab === 'log'
                    ? 'bg-amber-500 text-stone-950'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                <ScrollText className="w-3.5 h-3.5" />
                <span>History</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pr-1">
              {desktopTab === 'odds' && (
                <ProbabilityStudio
                  weights={weights}
                  presetId={presetId}
                  scope={scope}
                  rollHistoryCounts={rollHistoryCounts}
                  onSelectPreset={handleSelectPreset}
                  onChangeWeight={handleChangeWeight}
                  onChangeScope={setScope}
                  onResetStats={() => setRollHistoryCounts(INITIAL_ROLL_COUNTS())}
                />
              )}
              {desktopTab === 'board' && (
                <BoardCustomizer design={design} onChange={setDesign} />
              )}
              {desktopTab === 'log' && (
                <div className="space-y-2">
                  {logs.length === 0 ? (
                    <p className="text-xs text-stone-400 py-8 text-center">
                      Roll the Royal Dice to begin match history.
                    </p>
                  ) : (
                    logs.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-start gap-2.5 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/5 text-xs"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full mt-1 shrink-0"
                          style={{ backgroundColor: COLOR_META[entry.color].primary }}
                        />
                        <div className="min-w-0 flex-1">
                          <span className="font-semibold text-stone-100">
                            {entry.playerName}
                          </span>{' '}
                          <span className="text-stone-300">{entry.message}</span>
                        </div>
                        <span className="font-mono-nums text-amber-300 font-semibold shrink-0">
                          {entry.dice}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </aside>
      </main>

      {/* Mobile Bottom Thumb-Zone Dice Dock (< lg) */}
      <footer className="lg:hidden px-3 py-2 border-t border-amber-500/20 bg-black/45 backdrop-blur-md flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center border border-amber-300/50"
            style={{ backgroundColor: activeMeta.primary }}
          >
            {currentSeat.control === 'bot' ? (
              <Bot className="w-4 h-4 text-white" />
            ) : (
              <User className="w-4 h-4 text-white" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-stone-100 truncate">
              {currentSeat.team
                ? `Team ${currentSeat.team} · ${currentSeat.name}`
                : currentSeat.name}
            </div>
            <div className="text-[11px] font-medium text-amber-200 truncate">
              {statusPrompt}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileSheet('log')}
            aria-label="Open match history"
            className="min-h-[44px] min-w-[44px] rounded-xl border border-white/10 bg-white/[0.04] text-stone-300 inline-flex items-center justify-center"
          >
            <ScrollText className="w-4 h-4" />
          </button>

          <RoyalDice
            value={diceValue}
            isRolling={phase === 'ROLLING'}
            canRoll={isHumanRollReady}
            activeColor={activeColor}
            onRoll={handleRollDice}
          />
        </div>
      </footer>

      {/* Mobile Bottom Sheet Drawer */}
      {mobileSheet && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#0F1C16] border-t-2 border-amber-400/50 rounded-t-3xl max-h-[82dvh] flex flex-col">
            <div className="w-10 h-1.5 bg-stone-600 rounded-full mx-auto mt-3 mb-1" />
            <div className="flex items-center justify-between px-4 py-2 border-b border-white/10">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-black/40">
                <button
                  type="button"
                  onClick={() => setMobileSheet('odds')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold min-h-[36px] ${
                    mobileSheet === 'odds'
                      ? 'bg-amber-500 text-stone-950'
                      : 'text-stone-300'
                  }`}
                >
                  Odds 6–1
                </button>
                <button
                  type="button"
                  onClick={() => setMobileSheet('board')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold min-h-[36px] ${
                    mobileSheet === 'board'
                      ? 'bg-amber-500 text-stone-950'
                      : 'text-stone-300'
                  }`}
                >
                  Board
                </button>
                <button
                  type="button"
                  onClick={() => setMobileSheet('log')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold min-h-[36px] ${
                    mobileSheet === 'log'
                      ? 'bg-amber-500 text-stone-950'
                      : 'text-stone-300'
                  }`}
                >
                  History
                </button>
              </div>
              <button
                type="button"
                onClick={() => setMobileSheet(null)}
                aria-label="Close drawer"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-stone-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto">
              {mobileSheet === 'odds' && (
                <ProbabilityStudio
                  weights={weights}
                  presetId={presetId}
                  scope={scope}
                  rollHistoryCounts={rollHistoryCounts}
                  onSelectPreset={handleSelectPreset}
                  onChangeWeight={handleChangeWeight}
                  onChangeScope={setScope}
                  onResetStats={() => setRollHistoryCounts(INITIAL_ROLL_COUNTS())}
                />
              )}
              {mobileSheet === 'board' && (
                <BoardCustomizer design={design} onChange={setDesign} />
              )}
              {mobileSheet === 'log' && (
                <div className="space-y-2">
                  {logs.length === 0 ? (
                    <p className="text-xs text-stone-400 py-8 text-center">
                      No moves recorded yet.
                    </p>
                  ) : (
                    logs.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-start gap-2.5 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/5 text-xs"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full mt-1 shrink-0"
                          style={{ backgroundColor: COLOR_META[entry.color].primary }}
                        />
                        <div className="min-w-0 flex-1">
                          <span className="font-semibold text-stone-100">
                            {entry.playerName}
                          </span>{' '}
                          <span className="text-stone-300">{entry.message}</span>
                        </div>
                        <span className="font-mono-nums text-amber-300 font-semibold shrink-0">
                          {entry.dice}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Victory Overlay */}
      {screen === 'GAME_OVER' && winner && (
        <GameOverModal
          winner={winner}
          winningTeam={winningTeam}
          tournamentTitle={activeTournament?.title ?? null}
          seats={seats}
          stats={stats}
          rollHistoryCounts={rollHistoryCounts}
          entryCost={activeEntryCost}
          coinPayout={coinPayout}
          onPlayAgain={() => {
            if (isOnlineRoomMatch) {
              setActiveRoom(null);
              setActiveRoomCode(null);
              setScreen('TITLE_MENU');
              return;
            }
            if (activeTournament) {
              handleEnterTournament(activeTournament, activeEntryCost === 0);
            } else {
              void launchLocalMatch(
                seats,
                activeEntryCost,
                activeWinPrize,
                rules.teamUpEnabled,
                null
              );
            }
          }}
          onBackToSetup={() => {
            clearAllTimers();
            setActiveRoom(null);
            setActiveRoomCode(null);
            setScreen('TITLE_MENU');
          }}
        />
      )}
    </div>
  );
}
