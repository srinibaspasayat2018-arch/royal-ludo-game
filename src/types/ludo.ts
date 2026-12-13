export type PlayerColor =
  | 'red'
  | 'green'
  | 'yellow'
  | 'blue'
  | 'purple'
  | 'teal';

export type SeatControl = 'human' | 'bot' | 'off';

export type TeamId = 'A' | 'B';

export type LobbyMode =
  | 'online'
  | 'team-up'
  | 'friends'
  | 'computer'
  | 'tournaments';

export type DiceFace = 6 | 5 | 4 | 3 | 2 | 1;

export type DiceWeights = Record<DiceFace, number>;

export type ProbabilityPresetId =
  | 'fair'
  | 'descending'
  | 'royal-sixes'
  | 'tactical-low'
  | 'custom';

export type ProbabilityScope = 'all' | 'human-only';

export type BoardThemeId = 'imperial-mahogany' | 'emerald-club' | 'obsidian-gold';

export type TokenStyleId = 'crown' | 'gem' | 'classic';

export type GameScreen = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

export type TurnPhase = 'WAIT_ROLL' | 'ROLLING' | 'SELECT_TOKEN' | 'MOVING';

export interface PlayerSeat {
  color: PlayerColor;
  name: string;
  control: SeatControl;
  uid?: string;
  team?: TeamId;
}

export interface TokenState {
  id: string;
  color: PlayerColor;
  index: number; // 0..3
  /**
   * -1 = In home yard
   * 4P mode: 0..50 main track, 51..55 home stretch, 56 goal
   * 6P mode: 0..76 main track, 77..81 home stretch, 82 goal
   */
  progress: number;
}

export interface MoveOption {
  tokenId: string;
  fromProgress: number;
  toProgress: number;
  isDeploy: boolean;
  isGoal: boolean;
  capturedTokens: TokenState[];
  landsOnSafe: boolean;
}

export interface MatchLogEntry {
  id: string;
  turn: number;
  color: PlayerColor;
  playerName: string;
  dice: DiceFace;
  message: string;
  highlight?: 'six' | 'capture' | 'goal' | 'win';
}

export interface MatchRules {
  tripleSixForfeit: boolean;
  autoMoveSingleOption: boolean;
  teamUpEnabled: boolean;
}

export interface BoardDesignConfig {
  theme: BoardThemeId;
  tokenStyle: TokenStyleId;
  showPathArrows: boolean;
}

export interface PlayerStats {
  rolls: number;
  sixes: number;
  captures: number;
  finished: number;
}

export interface SpecialTournament {
  id: string;
  order: number;
  title: string;
  dynastySubtitle: string;
  playerCount: 4 | 6;
  entryCoins: 50 | 100 | 150 | 200 | 250 | 300 | 400 | 500;
  prizeCoins: 150 | 300 | 450 | 600 | 750 | 900 | 1200 | 1500;
  boardTheme: BoardThemeId;
  tokenStyle: TokenStyleId;
  presetId: Exclude<ProbabilityPresetId, 'custom'>;
  rivalNames: string[];
}

export interface MatchRoomSeat {
  color: PlayerColor;
  name: string;
  control: SeatControl;
  uid: string;
  team: TeamId | '';
}

export interface MatchRoomDoc {
  roomCode: string;
  hostUid: string;
  mode: 'online' | 'friends' | 'team-up';
  isPublic: boolean;
  status: 'waiting' | 'playing' | 'finished';
  maxPlayers: number;
  stake: 0 | 100 | 250;
  boardTheme: BoardThemeId;
  tokenStyle: TokenStyleId;
  playerUids: string[];
  seats: MatchRoomSeat[];
  tokens: TokenState[];
  activeColor: PlayerColor;
  phase: 'WAIT_ROLL' | 'SELECT_TOKEN';
  diceValue: DiceFace;
  consecutiveSixes: number;
  turnNumber: number;
  lastActionText: string;
  winnerColor: string;
}
