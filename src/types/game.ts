export type GameId =
  | 'cricket'
  | 'football'
  | 'shooting'
  | 'darts'
  | 'badminton'
  | 'hoops'
  | 'memory'
  | 'maths'
  | 'spellbee'
  | 'wordle';

export type GameCategory = 'arcade' | 'educational';

export type GameShellState = 'title' | 'playing' | 'paused' | 'gameover';

export type SportsMatchMode = 'quick' | 'practice' | 'tournament' | 'multiplayer';

export type SportId = 'cricket' | 'football' | 'shooting' | 'darts' | 'badminton' | 'hoops';

export type CricketRole = 'batting' | 'bowling';
export type CoinSide = 'heads' | 'tails';
export type CricketDeliveryType = 'yorker' | 'swing' | 'bouncer';

export interface MultiplayerSettings {
  // Cricket
  cricketOvers: 1 | 2 | 3 | 5;
  cricketWickets: 2 | 3 | 5 | 10;
  cricketSpeed: 'casual' | 'pro' | 'blitz';
  cricketTossEnabled: boolean;
  // Shooting
  shootingSeconds: 30 | 45 | 60;
  shootingDifficulty: 'standard' | 'fast' | 'pro';
  // Darts
  dartsCount: 6 | 9 | 12;
  dartsSway: 'low' | 'medium' | 'pro';
  // Badminton
  badmintonWinPoints: 5 | 7 | 11;
  badmintonSpeed: 'standard' | 'fast' | 'pro';
  // Hoops
  hoopsSeconds: 45 | 60 | 90;
  hoopsMovingRim: boolean;
  // Football (Strike Zone AMA)
  footballSeconds: 60 | 90 | 120;
  footballWeather: 'clear' | 'night' | 'rain' | 'snow';
  footballAiLevel: 'standard' | 'pro';
}

export interface MultiplayerParticipant {
  role: 'host' | 'guest';
  name: string;
  teamId: string;
  playerId: string;
  playerName: string;
  score: number;
  secondaryStat: string;
  finished: boolean;
  connected: boolean;
}

export interface CricketMatchLiveState {
  phase: 'toss_call' | 'toss_choice' | 'innings1' | 'innings_break' | 'innings2' | 'complete';
  tossCaller: 'host' | 'guest';
  tossCall?: CoinSide;
  tossResult?: CoinSide;
  tossWinner?: 'host' | 'guest';
  firstBatter?: 'host' | 'guest';
  battingRole: 'host' | 'guest';
  innings: 1 | 2;
  totalBalls: number;
  maxWickets: number;
  innings1Runs: number;
  innings1Wickets: number;
  innings1Balls: number;
  targetRuns: number | null;
  runs: number;
  wickets: number;
  balls: number;
  ballLog: string[];
  lastEventText: string;
  winnerRole: 'host' | 'guest' | 'tie' | null;
}

export interface MultiplayerRoomSnapshot {
  code: string;
  sport: SportId;
  status: 'lobby' | 'playing' | 'finished';
  approved: boolean;
  settings: MultiplayerSettings;
  host: MultiplayerParticipant;
  guest: MultiplayerParticipant | null;
  startedAt: number | null;
  winnerRole: 'host' | 'guest' | 'tie' | null;
  cricket: CricketMatchLiveState | null;
}

export type PlayerRole =
  | 'Batter'
  | 'Bowler'
  | 'All-Rounder'
  | 'Wicketkeeper'
  | 'Rifle Pro'
  | 'Pistol Pro'
  | 'Skeet Pro'
  | 'Darts Pro'
  | 'Singles Ace'
  | 'Forward'
  | 'Guard'
  | 'Striker'
  | 'Midfielder'
  | 'Defender'
  | 'Goalkeeper';

export interface PlayerProfile {
  id: string;
  name: string;
  teamId: string;
  role: PlayerRole;
  nationality: string;
  skinTone: string;
  hairColor: string;
  rating: number; // 80 - 99
  powerStat: number; // 0.85 - 1.15 gameplay tuning factor
  precisionStat: number; // 0.85 - 1.15 gameplay tuning factor
  basePriceCr: number; // IPL auction base price in Crores
  handedness: 'right' | 'left';
  equipmentStyle?: string;
}

export interface TeamInfo {
  id: string;
  sport: SportId;
  name: string;
  shortName: string;
  cityOrCountry: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  captainId: string;
  players: PlayerProfile[];
}

export type HammerStage = 0 | 1 | 2 | 3; // 0: Open, 1: Going Once, 2: Going Twice, 3: Sold/Unsold

export interface AuctionLogEntry {
  id: number;
  text: string;
  teamShort?: string;
  color?: string;
}

export interface CricketAuctionState {
  userTeamId: string;
  pursesCr: Record<string, number>;
  squads: Record<string, PlayerProfile[]>;
  pool: PlayerProfile[];
  lotIndex: number;
  currentBidCr: number;
  highestBidderTeamId: string | null;
  hammerStage: HammerStage;
  statusBanner: string;
  logs: AuctionLogEntry[];
  completed: boolean;
  maxSquadSize: number;
}

export interface TournamentMatch {
  round: 1 | 2 | 3; // 1: Quarterfinal, 2: Semifinal, 3: Final
  roundName: string;
  opponentTeam: TeamInfo;
  opponentPlayer: PlayerProfile;
  userScore?: number;
  opponentScore?: number;
  won?: boolean;
}

export interface TournamentBracket {
  userTeam: TeamInfo;
  currentRound: 1 | 2 | 3;
  matches: TournamentMatch[];
  champion: boolean;
  eliminated: boolean;
}

export interface StatTile {
  label: string;
  value: string | number;
}

export interface RunSummary {
  won: boolean;
  headline: string;
  subline: string;
  score: number;
  stats: StatTile[];
  canAdvanceLevel?: boolean;
  nextLevelLabel?: string;
}

export interface GameRecord {
  bestScore: number;
  gamesPlayed: number;
  wins: number;
  highestLevel: number;
  lastPlayedAt: string;
}

export interface PlayerStatsStore {
  muted: boolean;
  records: Record<GameId, GameRecord>;
}

export interface HowToPlayGuide {
  objective: string;
  steps: string[];
  controlsDesktop: string;
  controlsMobile: string;
  proTip: string;
}

export interface GameDefinition {
  id: GameId;
  title: string;
  category: GameCategory;
  categoryLabel: string;
  genreMeta: string;
  shortDesc: string;
  controlsHint: string;
  accentColor: string;
  maxLevels: number | null; // 200 for arcade/sports, null for infinite educational
  imagePath?: string;
  howToPlay: HowToPlayGuide;
}
