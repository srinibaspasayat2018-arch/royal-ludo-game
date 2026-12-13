import React, { useEffect, useState } from 'react';
import {
  Bot,
  Check,
  Coins,
  Copy,
  Crown,
  Globe,
  KeyRound,
  LogIn,
  LogOut,
  Music,
  Palette,
  Play,
  RefreshCw,
  Shield,
  SlidersHorizontal,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BoardDesignConfig,
  DiceFace,
  DiceWeights,
  LobbyMode,
  MatchRoomDoc,
  MatchRules,
  PlayerColor,
  PlayerSeat,
  ProbabilityPresetId,
  ProbabilityScope,
  SeatControl,
  SpecialTournament,
  TeamId,
} from '../types/ludo';
import { StakeTier, useAuthCoins } from '../contexts/AuthCoinsContext';
import { COLOR_META, PROBABILITY_PRESETS } from '../utils/ludoEngine';
import { SPECIAL_TOURNAMENTS } from '../utils/tournaments';
import { fetchPublicWaitingRooms } from '../utils/onlineRooms';
import { ProbabilityStudio } from './ProbabilityStudio';
import { BoardCustomizer } from './BoardCustomizer';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleSetupViewProps {
  lobbyMode: LobbyMode;
  seats: PlayerSeat[];
  weights: DiceWeights;
  presetId: ProbabilityPresetId;
  scope: ProbabilityScope;
  design: BoardDesignConfig;
  rules: MatchRules;
  muted: boolean;
  musicEnabled: boolean;
  stake: StakeTier;
  stakeError: string | null;
  startingMatch: boolean;
  activeRoom: MatchRoomDoc | null;
  roomBusy: boolean;
  roomError: string | null;
  onChangeLobbyMode: (mode: LobbyMode) => void;
  onUpdateSeat: (color: PlayerColor, patch: Partial<PlayerSeat>) => void;
  onApplyPlayerCount: (count: 2 | 3 | 4 | 5 | 6) => void;
  onSelectPreset: (preset: Exclude<ProbabilityPresetId, 'custom'>) => void;
  onChangeWeight: (face: DiceFace, value: number) => void;
  onChangeScope: (scope: ProbabilityScope) => void;
  onChangeDesign: (design: BoardDesignConfig) => void;
  onChangeRules: (rules: MatchRules) => void;
  onChangeStake: (stake: StakeTier) => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onStartLocalMatch: (options?: { teamUpCount?: 4 | 6; vsComputer?: boolean }) => void;
  onCreateRoom: (params: {
    mode: 'online' | 'friends' | 'team-up';
    isPublic: boolean;
    maxPlayers: number;
    stake: StakeTier;
  }) => void;
  onJoinRoom: (roomCode: string, preferredTeam?: TeamId) => void;
  onStartRoomMatch: (fillWithBots: boolean) => void;
  onLeaveRoom: () => void;
  onEnterTournament: (tournament: SpecialTournament, freePractice: boolean) => void;
}

type SetupTab = 'odds' | 'board' | 'rules';
type FriendsSubMode = 'code' | 'pass-and-play';

const LOBBY_MODES: {
  id: LobbyMode;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'online', label: 'Online Play', subtitle: 'Public tables', icon: Globe },
  { id: 'team-up', label: 'Team Up', subtitle: 'Personal codes', icon: Shield },
  { id: 'friends', label: 'With Friends', subtitle: 'Codes & local', icon: Users },
  { id: 'computer', label: 'Vs Computer', subtitle: 'Solo vs bots', icon: Bot },
  { id: 'tournaments', label: 'Tournaments', subtitle: '9 Royal Cups', icon: Trophy },
];

export const TitleSetupView: React.FC<TitleSetupViewProps> = ({
  lobbyMode,
  seats,
  weights,
  presetId,
  scope,
  design,
  rules,
  muted,
  musicEnabled,
  stake,
  stakeError,
  startingMatch,
  activeRoom,
  roomBusy,
  roomError,
  onChangeLobbyMode,
  onUpdateSeat,
  onApplyPlayerCount,
  onSelectPreset,
  onChangeWeight,
  onChangeScope,
  onChangeDesign,
  onChangeRules,
  onChangeStake,
  onToggleMute,
  onToggleMusic,
  onStartLocalMatch,
  onCreateRoom,
  onJoinRoom,
  onStartRoomMatch,
  onLeaveRoom,
  onEnterTournament,
}) => {
  const {
    user,
    profile,
    walletLoading,
    authBusy,
    authError,
    justClaimedBonus,
    signInWithGoogle,
    signOutUser,
    dismissBonusNotice,
    claimFreeCoinRefill,
  } = useAuthCoins();

  const [activeTab, setActiveTab] = useState<SetupTab>('odds');
  const [crestError, setCrestError] = useState(false);
  const [refillBusy, setRefillBusy] = useState(false);

  // Room creation / join state
  const [roomSeatsCount, setRoomSeatsCount] = useState<2 | 3 | 4 | 5 | 6>(4);
  const [teamUpSize, setTeamUpSize] = useState<4 | 6>(4);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [preferredTeam, setPreferredTeam] = useState<TeamId>('A');
  const [friendsSubMode, setFriendsSubMode] = useState<FriendsSubMode>('code');
  const [publicRooms, setPublicRooms] = useState<MatchRoomDoc[]>([]);
  const [loadingPublicRooms, setLoadingPublicRooms] = useState(false);
  const [publicRoomsError, setPublicRoomsError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [tournamentPracticeMode, setTournamentPracticeMode] = useState(false);

  const activeCount = seats.filter((s) => s.control !== 'off').length;

  const refreshPublicRooms = async () => {
    if (!user) return;
    setLoadingPublicRooms(true);
    setPublicRoomsError(null);
    try {
      const list = await fetchPublicWaitingRooms();
      setPublicRooms(list);
    } catch {
      setPublicRoomsError('Could not load public tables right now.');
    } finally {
      setLoadingPublicRooms(false);
    }
  };

  useEffect(() => {
    if (lobbyMode === 'online' && user && !activeRoom) {
      void refreshPublicRooms();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lobbyMode, user, activeRoom?.roomCode]);

  const cycleControl = (current: SeatControl): SeatControl => {
    if (current === 'human') return 'bot';
    if (current === 'bot') return activeCount > 2 ? 'off' : 'human';
    return 'human';
  };

  const handleCopyCode = (code: string) => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    }
  };

  const activePresetLabel =
    presetId === 'custom' ? 'Custom 6–1 Odds' : PROBABILITY_PRESETS[presetId].label;

  const renderStakePicker = () => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-stone-200">
          Virtual Coins Table (Free)
        </span>
        <span className="text-stone-400">
          {stake === 0
            ? 'Free match · No coins needed'
            : stake === 100
            ? '100 free coins · Win +250'
            : '250 free coins · Win +600'}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-black/40 border border-white/10">
        {([
          { tier: 0 as StakeTier, label: 'Free Play' },
          { tier: 100 as StakeTier, label: '100 Coins' },
          { tier: 250 as StakeTier, label: '250 Coins' },
        ]).map((opt) => (
          <button
            key={opt.tier}
            type="button"
            onClick={() => onChangeStake(opt.tier)}
            className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              stake === opt.tier
                ? 'bg-amber-500 text-stone-950'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );

  const renderSeatEditor = (computerOnly: boolean) => (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-stone-200">
          Court Size (2–6 Players)
        </span>
        <div className="flex items-center gap-1 p-1 rounded-lg bg-black/40 border border-white/10">
          {([2, 3, 4, 5, 6] as const).map((cnt) => (
            <button
              key={cnt}
              type="button"
              onClick={() => onApplyPlayerCount(cnt)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                activeCount === cnt
                  ? 'bg-amber-500 text-stone-950'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              {cnt}P
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {seats.map((seat, idx) => {
          const meta = COLOR_META[seat.color];
          const isOff = seat.control === 'off';
          const effectiveControl =
            computerOnly && idx === 0
              ? 'human'
              : computerOnly && !isOff
              ? 'bot'
              : seat.control;

          return (
            <div
              key={seat.color}
              className={`flex items-center gap-3 p-2.5 rounded-xl border transition-opacity ${
                isOff
                  ? 'bg-black/20 border-white/5 opacity-55'
                  : 'bg-white/[0.04] border-white/10'
              }`}
            >
              <span
                className="w-7 h-7 rounded-full shrink-0 border-2 border-amber-300/60"
                style={{ backgroundColor: meta.primary }}
                aria-hidden="true"
              />

              <input
                type="text"
                value={seat.name}
                maxLength={16}
                disabled={isOff}
                aria-label={`${meta.label} player name`}
                onChange={(e) => onUpdateSeat(seat.color, { name: e.target.value })}
                className="flex-1 min-w-0 bg-transparent text-sm font-medium text-stone-100 placeholder:text-stone-500 focus:outline-none border-b border-transparent focus:border-amber-400/60 py-1"
              />

              {computerOnly ? (
                <div className="min-h-[38px] min-w-[92px] px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 border border-white/10 bg-black/30 text-stone-200 whitespace-nowrap shrink-0">
                  {effectiveControl === 'human' ? (
                    <>
                      <User className="w-3.5 h-3.5 text-amber-300" />
                      <span>You</span>
                    </>
                  ) : effectiveControl === 'bot' ? (
                    <>
                      <Bot className="w-3.5 h-3.5 text-emerald-300" />
                      <span>AI Rival</span>
                    </>
                  ) : (
                    <span className="text-stone-400">Inactive</span>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSeat(seat.color, { control: cycleControl(seat.control) })
                  }
                  className={`min-h-[40px] min-w-[96px] px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 border transition-colors whitespace-nowrap shrink-0 ${
                    seat.control === 'human'
                      ? 'bg-amber-500/15 border-amber-400/60 text-amber-100'
                      : seat.control === 'bot'
                      ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-100'
                      : 'bg-stone-800/70 border-white/10 text-stone-400'
                  }`}
                >
                  {seat.control === 'human' && (
                    <>
                      <User className="w-3.5 h-3.5" />
                      <span>Human</span>
                    </>
                  )}
                  {seat.control === 'bot' && (
                    <>
                      <Bot className="w-3.5 h-3.5" />
                      <span>Smart Bot</span>
                    </>
                  )}
                  {seat.control === 'off' && <span>Inactive</span>}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderWaitingRoomCard = (room: MatchRoomDoc) => {
    const isHost = Boolean(user && room.hostUid === user.uid);
    const joinedPlayers = room.seats.filter((s) => s.control === 'human').length;
    const modeLabel =
      room.mode === 'team-up'
        ? room.maxPlayers === 6
          ? 'Team Up 3v3 · Personal Code'
          : 'Team Up 2v2 · Personal Code'
        : room.mode === 'friends'
        ? 'Private Friend Match'
        : 'Public Online Match';

    return (
      <div className="p-4 rounded-2xl bg-black/40 border-2 border-amber-400/50 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              {modeLabel}
            </div>
            <h2 className="font-display text-lg font-bold text-stone-50">
              Waiting Room Lobby
            </h2>
          </div>

          <button
            type="button"
            onClick={() => handleCopyCode(room.roomCode)}
            className="min-h-[44px] px-3.5 rounded-xl bg-amber-500/15 border border-amber-400/60 text-amber-100 inline-flex items-center gap-2 hover:bg-amber-500/25 transition-colors whitespace-nowrap shrink-0"
          >
            <span className="font-mono-nums text-base font-bold tracking-widest">
              {room.roomCode}
            </span>
            {copiedCode ? (
              <Check className="w-4 h-4 text-emerald-300" />
            ) : (
              <Copy className="w-4 h-4 text-amber-300" />
            )}
          </button>
        </div>

        <div className="text-xs text-stone-300 flex flex-wrap items-center gap-2">
          <span>
            {joinedPlayers}/{room.maxPlayers} Players Joined
          </span>
          <span aria-hidden="true">·</span>
          <span>{room.maxPlayers > 4 ? '6-Arm Hex Court' : 'Classic Square Court'}</span>
          <span aria-hidden="true">·</span>
          <span>{room.stake > 0 ? `${room.stake} Coin Stake` : 'Free Table'}</span>
        </div>

        <div className="space-y-2">
          {room.seats.map((seat) => {
            const meta = COLOR_META[seat.color];
            const occupied = seat.control !== 'off';
            return (
              <div
                key={seat.color}
                className={`flex items-center justify-between gap-3 px-3 py-2 rounded-xl border ${
                  occupied
                    ? 'bg-white/[0.05] border-white/15'
                    : 'bg-black/25 border-white/5 opacity-60'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-4 h-4 rounded-full shrink-0 border border-white/50"
                    style={{ backgroundColor: meta.primary }}
                  />
                  <span className="text-xs font-semibold text-stone-100 truncate">
                    {occupied ? seat.name : 'Open Seat (Invite via code)'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-semibold shrink-0">
                  {room.mode === 'team-up' && seat.team && (
                    <span
                      className={
                        seat.team === 'A' ? 'text-amber-300' : 'text-emerald-300'
                      }
                    >
                      Team {seat.team}
                    </span>
                  )}
                  <span className="text-stone-400">
                    {occupied
                      ? seat.uid === room.hostUid
                        ? 'Host'
                        : 'Joined'
                      : 'Open'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {roomError && <p className="text-xs text-rose-300">{roomError}</p>}

        <div className="flex flex-wrap items-center gap-2.5">
          {isHost ? (
            <button
              type="button"
              disabled={roomBusy}
              onClick={() => onStartRoomMatch(true)}
              className="flex-1 min-w-[200px] h-12 px-4 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 text-stone-950 font-semibold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 transition-all whitespace-nowrap disabled:opacity-60"
            >
              <Play className="w-4 h-4 fill-stone-950" />
              <span>
                {roomBusy
                  ? 'Starting Match…'
                  : joinedPlayers < room.maxPlayers
                  ? 'Start Match (Fill Open Seats with Bots)'
                  : 'Start Match'}
              </span>
            </button>
          ) : (
            <div className="flex-1 min-w-[200px] h-12 px-4 rounded-xl bg-white/[0.04] border border-amber-400/30 text-xs font-medium text-amber-200 flex items-center justify-center">
              Waiting for host to launch the court…
            </div>
          )}

          <button
            type="button"
            disabled={roomBusy}
            onClick={onLeaveRoom}
            className="h-12 px-4 rounded-xl border border-white/15 bg-black/30 text-xs font-semibold text-stone-300 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
          >
            {isHost ? 'Cancel Room' : 'Leave Room'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-[100dvh] bg-[radial-gradient(circle_at_top,_#163327_0%,_#0A1913_55%,_#060D0A_100%)] text-stone-100 flex flex-col">
      {/* Compact Top Bar */}
      <header className="h-[56px] px-4 sm:px-6 border-b border-amber-500/20 flex items-center justify-between gap-3 max-w-6xl w-full mx-auto">
        <div className="flex items-center gap-2.5 min-w-0">
          <Crown className="w-5 h-5 text-amber-400 shrink-0" />
          <span className="font-display text-base sm:text-lg font-bold tracking-wider text-amber-100 whitespace-nowrap">
            ROYAL LUDO
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />

          {user && profile ? (
            <div className="flex items-center gap-2">
              <div className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 text-xs font-semibold text-amber-200 font-mono-nums whitespace-nowrap">
                <Coins className="w-4 h-4 text-amber-400" />
                <span>{profile.coins.toLocaleString()}</span>
              </div>
              <button
                type="button"
                onClick={signOutUser}
                aria-label="Sign out"
                className="min-h-[44px] min-w-[44px] px-2.5 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-black/25 text-xs font-medium text-stone-300 hover:text-white transition-colors whitespace-nowrap"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={signInWithGoogle}
              className="min-h-[44px] px-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              <span>{authBusy ? 'Signing In…' : 'Sign In · 1,000 Coins'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={musicEnabled ? 'Disable ambient music' : 'Enable ambient music'}
            className={`min-h-[44px] min-w-[44px] px-2.5 inline-flex items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              musicEnabled
                ? 'border-amber-400/50 bg-amber-500/15 text-amber-100'
                : 'border-white/15 bg-black/25 text-stone-400 hover:text-stone-200'
            }`}
          >
            <Music className="w-4 h-4" />
            <span className="hidden md:inline">{musicEnabled ? 'Music On' : 'Music Off'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="min-h-[44px] min-w-[44px] px-2.5 inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/25 bg-black/25 text-xs font-medium text-stone-200 hover:border-amber-400/60 transition-colors whitespace-nowrap shrink-0"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-stone-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-amber-300" />
            )}
            <span className="hidden md:inline">{muted ? 'SFX Off' : 'SFX On'}</span>
          </button>
        </div>
      </header>

      {/* Main Responsive Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-5">
        {/* Royal Hero Strip & 1,000 Coin Banner */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 flex items-center gap-4 p-4 rounded-2xl bg-black/30 border border-amber-500/25">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full shrink-0 overflow-hidden border-2 border-amber-400/70 bg-stone-900 flex items-center justify-center shadow-lg">
              {!crestError ? (
                <img
                  src="/src/assets/images/royal_ludo_crest_1797142914296.jpg"
                  alt="Royal Ludo Heraldic Crest"
                  referrerPolicy="no-referrer"
                  onError={() => setCrestError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Crown className="w-9 h-9 text-amber-400" />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-amber-100 text-balance">
                ROYAL LUDO
              </h1>
              <p className="text-xs sm:text-sm text-stone-300 mt-0.5 leading-relaxed">
                100% Free-to-Play Android board game · Online courts, Team Up codes, friends, bots &amp; 9 Royal Tournaments.
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-amber-300/90">
                <span>Free to Play</span>
                <span aria-hidden="true">·</span>
                <span>Max 6 Players</span>
                <span aria-hidden="true">·</span>
                <span>{activePresetLabel}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-center">
            {justClaimedBonus ? (
              <div className="h-full flex items-center justify-between gap-3 p-4 rounded-2xl bg-amber-500/15 border border-amber-400/70 text-amber-100">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Coins className="w-5 h-5 text-amber-400 shrink-0" />
                  <div className="text-xs">
                    <span className="font-semibold">1,000 Free Coins Claimed!</span>{' '}
                    <span className="text-amber-200/90">
                      First-login virtual coin gift added to your vault.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={dismissBonusNotice}
                  aria-label="Dismiss bonus notice"
                  className="min-h-[36px] min-w-[36px] rounded-lg inline-flex items-center justify-center text-amber-200 hover:bg-white/10 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : !user ? (
              <div className="h-full flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-black/35 border border-amber-500/30">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-amber-100">
                    100% Free · 1,000 Welcome Coins
                  </div>
                  <div className="text-[11px] text-stone-300">
                    Virtual coins only, zero purchases. Sign in to sync Online Play &amp; Coins.
                  </div>
                  {authError && (
                    <div className="text-[11px] text-rose-300 mt-1">{authError}</div>
                  )}
                </div>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={signInWithGoogle}
                  className="min-h-[44px] px-4 rounded-xl bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{authBusy ? 'Signing In…' : 'Claim 1,000 Coins'}</span>
                </button>
              </div>
            ) : (
              <div className="h-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-black/35 border border-amber-500/25">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-stone-100 truncate">
                    {profile?.displayName ?? user.displayName ?? 'Royal Player'}
                  </div>
                  <div className="text-[11px] text-stone-400 font-mono-nums">
                    {walletLoading
                      ? 'Syncing vault…'
                      : `${profile?.matchesWon ?? 0} wins · ${profile?.matchesPlayed ?? 0} coin matches`}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {profile && profile.coins < 500 && (
                    <button
                      type="button"
                      disabled={refillBusy}
                      onClick={() => {
                        setRefillBusy(true);
                        void claimFreeCoinRefill().finally(() =>
                          setRefillBusy(false)
                        );
                      }}
                      className="min-h-[38px] px-3 rounded-lg bg-emerald-500 text-stone-950 text-xs font-bold hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                    >
                      {refillBusy ? 'Adding…' : 'Free +500'}
                    </button>
                  )}
                  <div className="inline-flex items-center gap-1.5 font-mono-nums text-sm font-bold text-amber-300 shrink-0">
                    <Coins className="w-4 h-4 text-amber-400" />
                    <span>{(profile?.coins ?? 0).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 1st-Page 5-Mode Selector Bar */}
        <nav
          aria-label="Game Modes"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2"
        >
          {LOBBY_MODES.map((mode) => {
            const Icon = mode.icon;
            const active = lobbyMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onChangeLobbyMode(mode.id)}
                className={`min-h-[54px] px-3 py-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                  active
                    ? 'bg-amber-500 text-stone-950 border-amber-300 shadow-[0_6px_20px_rgba(245,158,11,0.28)]'
                    : 'bg-black/35 border-white/10 text-stone-200 hover:border-amber-400/50 hover:bg-black/45'
                }`}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 ${
                    active ? 'text-stone-950' : 'text-amber-400'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold leading-tight truncate">
                    {mode.label}
                  </div>
                  <div
                    className={`text-[11px] leading-tight truncate ${
                      active ? 'text-stone-900/80 font-medium' : 'text-stone-400'
                    }`}
                  >
                    {mode.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Two-Column Arena Lobby */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Active Lobby Mode Controls */}
          <section className="lg:col-span-7 space-y-4">
            {activeRoom && activeRoom.status === 'waiting' ? (
              renderWaitingRoomCard(activeRoom)
            ) : (
              <>
                {/* MODE 1: ONLINE PLAY */}
                {lobbyMode === 'online' && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-black/35 border border-white/10 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-base sm:text-lg font-bold text-amber-100">
                          Online Public Courts
                        </h2>
                        <p className="text-xs text-stone-400">
                          Host a public table or join live challengers worldwide.
                        </p>
                      </div>

                      <div className="flex items-center gap-1 p-1 rounded-lg bg-black/40 border border-white/10">
                        {([2, 3, 4, 5, 6] as const).map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => setRoomSeatsCount(cnt)}
                            className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap min-h-[36px] ${
                              roomSeatsCount === cnt
                                ? 'bg-amber-500 text-stone-950'
                                : 'text-stone-300 hover:text-white'
                            }`}
                          >
                            {cnt}P
                          </button>
                        ))}
                      </div>
                    </div>

                    {renderStakePicker()}

                    {!user ? (
                      <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/40 flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs text-amber-100">
                          Sign in with Google to host or join live online rooms.
                        </p>
                        <button
                          type="button"
                          disabled={authBusy}
                          onClick={signInWithGoogle}
                          className="min-h-[44px] px-4 rounded-xl bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                        >
                          <LogIn className="w-4 h-4" />
                          <span>{authBusy ? 'Signing In…' : 'Sign In to Play Online'}</span>
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={roomBusy}
                          onClick={() =>
                            onCreateRoom({
                              mode: 'online',
                              isPublic: true,
                              maxPlayers: roomSeatsCount,
                              stake,
                            })
                          }
                          className="w-full h-12 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 text-stone-950 font-semibold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 transition-all whitespace-nowrap disabled:opacity-60"
                        >
                          <Globe className="w-4 h-4" />
                          <span>
                            {roomBusy
                              ? 'Opening Public Table…'
                              : `Create Public ${roomSeatsCount}P Room`}
                          </span>
                        </button>

                        {/* Join via Code */}
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="text"
                            value={joinCodeInput}
                            maxLength={8}
                            onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                            placeholder="Enter Room Code (e.g. K9P4MX)"
                            aria-label="Enter online room code"
                            className="flex-1 min-w-0 h-11 px-3.5 rounded-xl bg-black/45 border border-white/15 text-sm font-mono-nums uppercase tracking-wider text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-400"
                          />
                          <button
                            type="button"
                            disabled={roomBusy || joinCodeInput.trim().length < 4}
                            onClick={() => onJoinRoom(joinCodeInput)}
                            className="h-11 px-4 rounded-xl border border-amber-400/60 bg-amber-500/15 text-amber-100 text-xs font-semibold hover:bg-amber-500/25 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                          >
                            Join Code
                          </button>
                        </div>

                        {/* Live Public Rooms Browser */}
                        <div className="space-y-2 pt-2 border-t border-white/10">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-stone-200">
                              Live Public Tables
                            </span>
                            <button
                              type="button"
                              disabled={loadingPublicRooms}
                              onClick={() => {
                                void refreshPublicRooms();
                              }}
                              className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-amber-300 hover:bg-white/5 inline-flex items-center gap-1.5 whitespace-nowrap"
                            >
                              <RefreshCw
                                className={`w-3.5 h-3.5 ${
                                  loadingPublicRooms ? 'animate-spin' : ''
                                }`}
                              />
                              <span>Refresh</span>
                            </button>
                          </div>

                          {publicRoomsError && (
                            <p className="text-xs text-rose-300">{publicRoomsError}</p>
                          )}

                          {publicRooms.length === 0 ? (
                            <p className="text-xs text-stone-400 py-3 text-center bg-black/25 rounded-xl border border-white/5">
                              {loadingPublicRooms
                                ? 'Searching live courts…'
                                : 'No open public tables right now — create one above!'}
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {publicRooms.map((r) => {
                                const hostName = r.seats[0]?.name ?? 'Host';
                                const count = r.seats.filter(
                                  (s) => s.control === 'human'
                                ).length;
                                return (
                                  <div
                                    key={r.roomCode}
                                    className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10"
                                  >
                                    <div className="min-w-0">
                                      <div className="text-xs font-semibold text-stone-100 truncate">
                                        {hostName}&apos;s Court ·{' '}
                                        <span className="font-mono-nums text-amber-300">
                                          {r.roomCode}
                                        </span>
                                      </div>
                                      <div className="text-[11px] text-stone-400 font-mono-nums">
                                        {count}/{r.maxPlayers} players ·{' '}
                                        {r.stake > 0 ? `${r.stake} Coins` : 'Free'}
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      disabled={roomBusy}
                                      onClick={() => onJoinRoom(r.roomCode)}
                                      className="min-h-[40px] px-3.5 rounded-lg bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 whitespace-nowrap shrink-0"
                                    >
                                      Join
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    {(roomError || stakeError) && (
                      <p className="text-xs text-rose-300">{roomError ?? stakeError}</p>
                    )}
                  </div>
                )}

                {/* MODE 2: TEAM UP THROUGH PERSONAL CODES */}
                {lobbyMode === 'team-up' && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-black/35 border border-white/10 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-base sm:text-lg font-bold text-amber-100">
                          Team Up · Personal Codes
                        </h2>
                        <p className="text-xs text-stone-400">
                          Allied partners share safety from friendly captures and win together.
                        </p>
                      </div>

                      <div className="flex items-center gap-1 p-1 rounded-lg bg-black/40 border border-white/10">
                        {([
                          { size: 4 as const, label: '2v2 (4P)' },
                          { size: 6 as const, label: '3v3 (6P Hex)' },
                        ]).map((opt) => (
                          <button
                            key={opt.size}
                            type="button"
                            onClick={() => setTeamUpSize(opt.size)}
                            className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap min-h-[36px] ${
                              teamUpSize === opt.size
                                ? 'bg-amber-500 text-stone-950'
                                : 'text-stone-300 hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/35">
                        <div className="font-bold text-amber-200">Team A (Alliance)</div>
                        <div className="text-[11px] text-stone-300 mt-0.5">
                          {teamUpSize === 4
                            ? 'Ruby + Amber (Opposite corners)'
                            : 'Ruby + Amber + Amethyst'}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/35">
                        <div className="font-bold text-emerald-200">Team B (Rivals)</div>
                        <div className="text-[11px] text-stone-300 mt-0.5">
                          {teamUpSize === 4
                            ? 'Emerald + Sapphire'
                            : 'Emerald + Sapphire + Turquoise'}
                        </div>
                      </div>
                    </div>

                    {renderStakePicker()}

                    {user ? (
                      <div className="space-y-3 pt-1">
                        <button
                          type="button"
                          disabled={roomBusy}
                          onClick={() =>
                            onCreateRoom({
                              mode: 'team-up',
                              isPublic: false,
                              maxPlayers: teamUpSize,
                              stake,
                            })
                          }
                          className="w-full h-12 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 text-stone-950 font-semibold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 transition-all whitespace-nowrap disabled:opacity-60"
                        >
                          <KeyRound className="w-4 h-4" />
                          <span>
                            {roomBusy
                              ? 'Generating Team Code…'
                              : `Create Personal ${teamUpSize === 4 ? '2v2' : '3v3'} Team Code`}
                          </span>
                        </button>

                        <div className="p-3 rounded-xl bg-black/30 border border-white/10 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-stone-200">
                              Join with Partner&apos;s Personal Code
                            </span>
                            <div className="flex items-center gap-1">
                              {(['A', 'B'] as const).map((team) => (
                                <button
                                  key={team}
                                  type="button"
                                  onClick={() => setPreferredTeam(team)}
                                  className={`px-2.5 py-1 rounded-md text-xs font-semibold min-h-[32px] ${
                                    preferredTeam === team
                                      ? 'bg-amber-500 text-stone-950'
                                      : 'bg-black/40 text-stone-300'
                                  }`}
                                >
                                  Team {team}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={joinCodeInput}
                              maxLength={8}
                              onChange={(e) =>
                                setJoinCodeInput(e.target.value.toUpperCase())
                              }
                              placeholder="Personal Team Code"
                              aria-label="Personal team code"
                              className="flex-1 min-w-0 h-11 px-3.5 rounded-xl bg-black/45 border border-white/15 text-sm font-mono-nums uppercase tracking-wider text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-400"
                            />
                            <button
                              type="button"
                              disabled={roomBusy || joinCodeInput.trim().length < 4}
                              onClick={() => onJoinRoom(joinCodeInput, preferredTeam)}
                              className="h-11 px-4 rounded-xl border border-amber-400/60 bg-amber-500/15 text-amber-100 text-xs font-semibold hover:bg-amber-500/25 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                            >
                              Join Team {preferredTeam}
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/40 flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs text-amber-100">
                          Sign in to create or join online personal Team Up codes.
                        </p>
                        <button
                          type="button"
                          disabled={authBusy}
                          onClick={signInWithGoogle}
                          className="min-h-[40px] px-3.5 rounded-xl bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                        >
                          <LogIn className="w-4 h-4" />
                          <span>Sign In</span>
                        </button>
                      </div>
                    )}

                    {/* Instant Local Team Up vs Bots */}
                    <button
                      type="button"
                      disabled={startingMatch}
                      onClick={() => onStartLocalMatch({ teamUpCount: teamUpSize })}
                      className="w-full h-11 rounded-xl border border-amber-400/50 bg-white/[0.04] hover:bg-white/[0.09] text-amber-100 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap disabled:opacity-60"
                    >
                      <Shield className="w-4 h-4 text-amber-300" />
                      <span>
                        Play Local {teamUpSize === 4 ? '2v2' : '3v3'} Team Up (You + Bot Ally vs Team B)
                      </span>
                    </button>

                    {(roomError || stakeError) && (
                      <p className="text-xs text-rose-300">{roomError ?? stakeError}</p>
                    )}
                  </div>
                )}

                {/* MODE 3: PLAYING WITH FRIENDS */}
                {lobbyMode === 'friends' && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-black/35 border border-white/10 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-base sm:text-lg font-bold text-amber-100">
                          Play With Friends
                        </h2>
                        <p className="text-xs text-stone-400">
                          Invite friends with a private code or share one device in Pass & Play.
                        </p>
                      </div>

                      <div className="flex items-center gap-1 p-1 rounded-lg bg-black/40 border border-white/10">
                        <button
                          type="button"
                          onClick={() => setFriendsSubMode('code')}
                          className={`px-3 py-1.5 rounded-md text-xs font-semibold min-h-[36px] whitespace-nowrap ${
                            friendsSubMode === 'code'
                              ? 'bg-amber-500 text-stone-950'
                              : 'text-stone-300 hover:text-white'
                          }`}
                        >
                          Personal Code
                        </button>
                        <button
                          type="button"
                          onClick={() => setFriendsSubMode('pass-and-play')}
                          className={`px-3 py-1.5 rounded-md text-xs font-semibold min-h-[36px] whitespace-nowrap ${
                            friendsSubMode === 'pass-and-play'
                              ? 'bg-amber-500 text-stone-950'
                              : 'text-stone-300 hover:text-white'
                          }`}
                        >
                          Pass &amp; Play
                        </button>
                      </div>
                    </div>

                    {friendsSubMode === 'code' ? (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-stone-200">
                            Private Court Size
                          </span>
                          <div className="flex items-center gap-1 p-1 rounded-lg bg-black/40 border border-white/10">
                            {([2, 3, 4, 5, 6] as const).map((cnt) => (
                              <button
                                key={cnt}
                                type="button"
                                onClick={() => setRoomSeatsCount(cnt)}
                                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold min-h-[36px] ${
                                  roomSeatsCount === cnt
                                    ? 'bg-amber-500 text-stone-950'
                                    : 'text-stone-300 hover:text-white'
                                }`}
                              >
                                {cnt}P
                              </button>
                            ))}
                          </div>
                        </div>

                        {renderStakePicker()}

                        {user ? (
                          <div className="space-y-3">
                            <button
                              type="button"
                              disabled={roomBusy}
                              onClick={() =>
                                onCreateRoom({
                                  mode: 'friends',
                                  isPublic: false,
                                  maxPlayers: roomSeatsCount,
                                  stake,
                                })
                              }
                              className="w-full h-12 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 text-stone-950 font-semibold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 transition-all whitespace-nowrap disabled:opacity-60"
                            >
                              <KeyRound className="w-4 h-4" />
                              <span>
                                {roomBusy
                                  ? 'Creating Private Code…'
                                  : `Create Private ${roomSeatsCount}P Friend Code`}
                              </span>
                            </button>

                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={joinCodeInput}
                                maxLength={8}
                                onChange={(e) =>
                                  setJoinCodeInput(e.target.value.toUpperCase())
                                }
                                placeholder="Enter Friend's Room Code"
                                aria-label="Enter friend's room code"
                                className="flex-1 min-w-0 h-11 px-3.5 rounded-xl bg-black/45 border border-white/15 text-sm font-mono-nums uppercase tracking-wider text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-400"
                              />
                              <button
                                type="button"
                                disabled={roomBusy || joinCodeInput.trim().length < 4}
                                onClick={() => onJoinRoom(joinCodeInput)}
                                className="h-11 px-4 rounded-xl border border-amber-400/60 bg-amber-500/15 text-amber-100 text-xs font-semibold hover:bg-amber-500/25 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                              >
                                Join Friend
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/40 flex flex-wrap items-center justify-between gap-3">
                            <p className="text-xs text-amber-100">
                              Sign in to generate private online codes, or switch to Pass &amp; Play on this device.
                            </p>
                            <button
                              type="button"
                              disabled={authBusy}
                              onClick={signInWithGoogle}
                              className="min-h-[40px] px-3.5 rounded-xl bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                            >
                              <LogIn className="w-4 h-4" />
                              <span>Sign In</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {renderSeatEditor(false)}
                        {renderStakePicker()}
                        <button
                          type="button"
                          disabled={startingMatch}
                          onClick={() => onStartLocalMatch()}
                          className="w-full h-12 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 text-stone-950 font-semibold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 transition-all whitespace-nowrap disabled:opacity-60"
                        >
                          <Play className="w-4 h-4 fill-stone-950" />
                          <span>
                            {startingMatch
                              ? 'Entering Match…'
                              : stake > 0
                              ? `Start Pass & Play (${stake} Coins)`
                              : 'Start Pass & Play Match'}
                          </span>
                        </button>
                      </div>
                    )}

                    {(roomError || stakeError) && (
                      <p className="text-xs text-rose-300">{roomError ?? stakeError}</p>
                    )}
                  </div>
                )}

                {/* MODE 4: PLAYING WITH COMPUTER */}
                {lobbyMode === 'computer' && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-black/35 border border-white/10 space-y-4">
                    <div>
                      <h2 className="font-display text-base sm:text-lg font-bold text-amber-100">
                        Play Vs Computer
                      </h2>
                      <p className="text-xs text-stone-400">
                        Solo challenge against smart Royal AI bots (up to 6 players).
                      </p>
                    </div>

                    {renderSeatEditor(true)}
                    {renderStakePicker()}

                    {stakeError && <p className="text-xs text-rose-300">{stakeError}</p>}

                    <button
                      type="button"
                      disabled={startingMatch}
                      onClick={() => onStartLocalMatch({ vsComputer: true })}
                      className="w-full h-12 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 text-stone-950 font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(245,158,11,0.28)] hover:brightness-105 active:scale-[0.98] transition-all whitespace-nowrap disabled:opacity-60"
                    >
                      <Play className="w-4 h-4 fill-stone-950" />
                      <span>
                        {startingMatch
                          ? 'Entering Match…'
                          : stake > 0
                          ? `Play vs Computer (${stake} Coins)`
                          : 'Start Solo vs Computer'}
                      </span>
                    </button>
                  </div>
                )}

                {/* MODE 5: 9 SPECIAL TOURNAMENTS */}
                {lobbyMode === 'tournaments' && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-black/35 border border-amber-500/25 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-base sm:text-lg font-bold text-amber-100">
                          Special Royal Tournaments
                        </h2>
                        <p className="text-xs text-stone-400">
                          All 9 dynasty cups are 100% free to enter, or wager free virtual coins.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setTournamentPracticeMode((v) => !v)}
                        className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          tournamentPracticeMode || !user
                            ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100'
                            : 'border-amber-400/50 bg-amber-500/15 text-amber-100'
                        }`}
                      >
                        {!user
                          ? 'Free Play (All 9 Cups)'
                          : tournamentPracticeMode
                          ? 'Free Entry Mode'
                          : 'Virtual Coin Mode'}
                      </button>
                    </div>

                    {stakeError && <p className="text-xs text-rose-300">{stakeError}</p>}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {SPECIAL_TOURNAMENTS.map((tourney) => {
                        const canAffordCoins = Boolean(
                          user && profile && profile.coins >= tourney.entryCoins
                        );
                        const isFree =
                          !user || tournamentPracticeMode || !canAffordCoins;
                        return (
                          <div
                            key={tourney.id}
                            className="p-3.5 rounded-xl bg-white/[0.04] border border-amber-500/20 hover:border-amber-400/60 transition-colors flex flex-col justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold font-mono-nums text-amber-300">
                                  {tourney.order}) {tourney.playerCount === 6 ? '6P Hex' : '4P Square'}
                                </span>
                                <span className="text-[11px] font-mono-nums text-emerald-300 font-semibold">
                                  {isFree
                                    ? 'Free Cup'
                                    : `Win ${tourney.prizeCoins.toLocaleString()} Coins`}
                                </span>
                              </div>
                              <h3 className="font-display text-sm font-bold text-stone-50 leading-snug">
                                {tourney.title}
                              </h3>
                              <p className="text-[11px] text-stone-400">
                                {tourney.dynastySubtitle}
                              </p>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                              <span className="text-xs font-mono-nums text-amber-200">
                                {isFree
                                  ? 'Free Entry'
                                  : `Entry: ${tourney.entryCoins} Virtual Coins`}
                              </span>
                              <button
                                type="button"
                                disabled={startingMatch}
                                onClick={() => onEnterTournament(tourney, isFree)}
                                className="min-h-[38px] px-3.5 rounded-lg bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                              >
                                {isFree ? 'Play Free' : 'Enter'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>

          {/* Right Column: Probability Studio, Board Design & Rules */}
          <section className="lg:col-span-5 p-4 rounded-2xl bg-black/35 border border-amber-500/20 space-y-4">
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/45 border border-white/10">
              <button
                type="button"
                onClick={() => setActiveTab('odds')}
                className={`min-h-[42px] px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  activeTab === 'odds'
                    ? 'bg-amber-500 text-stone-950'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Odds 6–1</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('board')}
                className={`min-h-[42px] px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  activeTab === 'board'
                    ? 'bg-amber-500 text-stone-950'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Board</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('rules')}
                className={`min-h-[42px] px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  activeTab === 'rules'
                    ? 'bg-amber-500 text-stone-950'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
                <span>Rules</span>
              </button>
            </div>

            {activeTab === 'odds' && (
              <ProbabilityStudio
                weights={weights}
                presetId={presetId}
                scope={scope}
                rollHistoryCounts={{ 6: 0, 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }}
                onSelectPreset={onSelectPreset}
                onChangeWeight={onChangeWeight}
                onChangeScope={onChangeScope}
                onResetStats={() => {}}
              />
            )}

            {activeTab === 'board' && (
              <BoardCustomizer design={design} onChange={onChangeDesign} />
            )}

            {activeTab === 'rules' && (
              <div className="space-y-3 text-xs sm:text-sm text-stone-300">
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 space-y-2">
                  <p>
                    <strong className="text-amber-200">Deploy &amp; Bonus Turns:</strong>{' '}
                    Roll a 6 to deploy from your yard. Rolling a 6, capturing a rival, or reaching the center grants a bonus roll.
                  </p>
                  <p>
                    <strong className="text-amber-200">Team Up Alliance:</strong>{' '}
                    Teammates never capture each other on shared tiles. First team to bring every partner&apos;s pieces home wins.
                  </p>
                  <p>
                    <strong className="text-amber-200">Safe Sanctuaries:</strong>{' '}
                    Colored start tiles and gold star squares shield all tokens from capture.
                  </p>
                </div>

                <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/10">
                  <div>
                    <div className="text-xs font-semibold text-stone-100">
                      Auto-Move Single Choice
                    </div>
                    <div className="text-[11px] text-stone-400">
                      Automatically move when only one legal piece can advance
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rules.autoMoveSingleOption}
                    onClick={() =>
                      onChangeRules({
                        ...rules,
                        autoMoveSingleOption: !rules.autoMoveSingleOption,
                      })
                    }
                    className={`min-h-[38px] min-w-[60px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                      rules.autoMoveSingleOption
                        ? 'bg-amber-500 text-stone-950'
                        : 'bg-stone-800 text-stone-300'
                    }`}
                  >
                    {rules.autoMoveSingleOption ? 'On' : 'Off'}
                  </button>
                </div>

                <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/10">
                  <div>
                    <div className="text-xs font-semibold text-stone-100">
                      Triple-6 Turn Forfeit
                    </div>
                    <div className="text-[11px] text-stone-400">
                      Rolling three consecutive 6s passes the turn
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rules.tripleSixForfeit}
                    onClick={() =>
                      onChangeRules({
                        ...rules,
                        tripleSixForfeit: !rules.tripleSixForfeit,
                      })
                    }
                    className={`min-h-[38px] min-w-[60px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                      rules.tripleSixForfeit
                        ? 'bg-amber-500 text-stone-950'
                        : 'bg-stone-800 text-stone-300'
                    }`}
                  >
                    {rules.tripleSixForfeit ? 'On' : 'Off'}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};
