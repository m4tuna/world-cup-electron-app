export type SportType = 'soccer' | 'basketball' | 'baseball' | 'hockey'

export interface League {
  id: string
  name: string
  shortName: string
  icon: string
  sport: SportType
  espnSport: string
  espnLeague: string
  hasStandings: boolean
  hasBracket: boolean
  hasLeaders: boolean
  notifyOnScore: boolean
  scoreLabel: string
  scoreEmoji: string
}

export const LEAGUES: League[] = [
  // ── Soccer ──────────────────────────────────────────────────────────
  { id: 'uefa.champions', name: 'Champions League', shortName: 'UCL', icon: '🌟', sport: 'soccer', espnSport: 'soccer', espnLeague: 'uefa.champions', hasStandings: true, hasBracket: true, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  { id: 'uefa.europa', name: 'Europa League', shortName: 'UEL', icon: '🟠', sport: 'soccer', espnSport: 'soccer', espnLeague: 'uefa.europa', hasStandings: true, hasBracket: true, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  { id: 'uefa.europa.conf', name: 'Conference League', shortName: 'UECL', icon: '🟢', sport: 'soccer', espnSport: 'soccer', espnLeague: 'uefa.europa.conf', hasStandings: true, hasBracket: true, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  { id: 'conmebol.libertadores', name: 'Copa Libertadores', shortName: 'Libertadores', icon: '🏆', sport: 'soccer', espnSport: 'soccer', espnLeague: 'conmebol.libertadores', hasStandings: true, hasBracket: true, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  { id: 'conmebol.sudamericana', name: 'Copa Sudamericana', shortName: 'Sudamericana', icon: '🏅', sport: 'soccer', espnSport: 'soccer', espnLeague: 'conmebol.sudamericana', hasStandings: true, hasBracket: true, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  // ── Soccer: England ──────────────────────────────────────────────────
  { id: 'eng.1', name: 'Premier League', shortName: 'Prem. League', icon: '⚽', sport: 'soccer', espnSport: 'soccer', espnLeague: 'eng.1', hasStandings: true, hasBracket: false, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  { id: 'eng.fa', name: 'FA Cup', shortName: 'FA Cup', icon: '🏆', sport: 'soccer', espnSport: 'soccer', espnLeague: 'eng.fa', hasStandings: false, hasBracket: true, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  { id: 'eng.league_cup', name: 'Carabao Cup', shortName: 'EFL Cup', icon: '🏆', sport: 'soccer', espnSport: 'soccer', espnLeague: 'eng.league_cup', hasStandings: false, hasBracket: true, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  // ── Soccer: Spain ────────────────────────────────────────────────────
  { id: 'esp.1', name: 'La Liga', shortName: 'La Liga', icon: '⚽', sport: 'soccer', espnSport: 'soccer', espnLeague: 'esp.1', hasStandings: true, hasBracket: false, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  { id: 'esp.copa_del_rey', name: 'Copa del Rey', shortName: 'Copa Rey', icon: '🏆', sport: 'soccer', espnSport: 'soccer', espnLeague: 'esp.copa_del_rey', hasStandings: false, hasBracket: true, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  // ── Soccer: Italy ────────────────────────────────────────────────────
  { id: 'ita.1', name: 'Serie A', shortName: 'Serie A', icon: '⚽', sport: 'soccer', espnSport: 'soccer', espnLeague: 'ita.1', hasStandings: true, hasBracket: false, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  { id: 'ita.coppa_italia', name: 'Coppa Italia', shortName: 'Coppa Italia', icon: '🏆', sport: 'soccer', espnSport: 'soccer', espnLeague: 'ita.coppa_italia', hasStandings: false, hasBracket: true, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  // ── Soccer: Germany ──────────────────────────────────────────────────
  { id: 'ger.1', name: 'Bundesliga', shortName: 'Bundesliga', icon: '⚽', sport: 'soccer', espnSport: 'soccer', espnLeague: 'ger.1', hasStandings: true, hasBracket: false, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  { id: 'ger.dfb_pokal', name: 'DFB-Pokal', shortName: 'DFB-Pokal', icon: '🏆', sport: 'soccer', espnSport: 'soccer', espnLeague: 'ger.dfb_pokal', hasStandings: false, hasBracket: true, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  // ── Soccer: France ───────────────────────────────────────────────────
  { id: 'fra.1', name: 'Ligue 1', shortName: 'Ligue 1', icon: '⚽', sport: 'soccer', espnSport: 'soccer', espnLeague: 'fra.1', hasStandings: true, hasBracket: false, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  { id: 'fra.coupe_de_france', name: 'Coupe de France', shortName: 'Coupe Fr.', icon: '🏆', sport: 'soccer', espnSport: 'soccer', espnLeague: 'fra.coupe_de_france', hasStandings: false, hasBracket: true, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  // ── Soccer: Netherlands ──────────────────────────────────────────────
  { id: 'ned.1', name: 'Eredivisie', shortName: 'Eredivisie', icon: '⚽', sport: 'soccer', espnSport: 'soccer', espnLeague: 'ned.1', hasStandings: true, hasBracket: false, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  { id: 'ned.cup', name: 'KNVB Cup', shortName: 'KNVB Cup', icon: '🏆', sport: 'soccer', espnSport: 'soccer', espnLeague: 'ned.cup', hasStandings: false, hasBracket: true, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  // ── Soccer: Portugal ─────────────────────────────────────────────────
  { id: 'por.1', name: 'Primeira Liga', shortName: 'Primeira Liga', icon: '⚽', sport: 'soccer', espnSport: 'soccer', espnLeague: 'por.1', hasStandings: true, hasBracket: false, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  { id: 'por.cup', name: 'Taça de Portugal', shortName: 'Taça PT', icon: '🏆', sport: 'soccer', espnSport: 'soccer', espnLeague: 'por.cup', hasStandings: false, hasBracket: true, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  // ── Soccer: Americas ─────────────────────────────────────────────────
  { id: 'usa.1', name: 'MLS', shortName: 'MLS', icon: '⚽', sport: 'soccer', espnSport: 'soccer', espnLeague: 'usa.1', hasStandings: true, hasBracket: false, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  { id: 'usa.open', name: 'US Open Cup', shortName: 'US Open Cup', icon: '🏆', sport: 'soccer', espnSport: 'soccer', espnLeague: 'usa.open', hasStandings: false, hasBracket: true, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  { id: 'mex.1', name: 'Liga MX', shortName: 'Liga MX', icon: '⚽', sport: 'soccer', espnSport: 'soccer', espnLeague: 'mex.1', hasStandings: true, hasBracket: false, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  // ── Soccer: International ────────────────────────────────────────────
  { id: 'fifa.world', name: 'World Cup', shortName: 'World Cup', icon: '🏆', sport: 'soccer', espnSport: 'soccer', espnLeague: 'fifa.world', country: 'International', hasStandings: true, hasBracket: true, hasLeaders: true, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  { id: 'fifa.friendly', name: 'International Friendlies', shortName: 'Friendlies', icon: '⚽', sport: 'soccer', espnSport: 'soccer', espnLeague: 'fifa.friendly', country: 'International', hasStandings: false, hasBracket: false, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '⚽' },
  // ── Basketball ───────────────────────────────────────────────────────
  { id: 'nba', name: 'NBA', shortName: 'NBA', icon: '🏀', sport: 'basketball', espnSport: 'basketball', espnLeague: 'nba', hasStandings: true, hasBracket: false, hasLeaders: false, notifyOnScore: false, scoreLabel: 'Score', scoreEmoji: '🏀' },
  // ── Baseball ─────────────────────────────────────────────────────────
  { id: 'mlb', name: 'MLB', shortName: 'MLB', icon: '⚾', sport: 'baseball', espnSport: 'baseball', espnLeague: 'mlb', hasStandings: true, hasBracket: false, hasLeaders: false, notifyOnScore: false, scoreLabel: 'Run', scoreEmoji: '⚾' },
  // ── Hockey ───────────────────────────────────────────────────────────
  { id: 'nhl', name: 'NHL', shortName: 'NHL', icon: '🏒', sport: 'hockey', espnSport: 'hockey', espnLeague: 'nhl', hasStandings: true, hasBracket: false, hasLeaders: false, notifyOnScore: true, scoreLabel: 'Goal', scoreEmoji: '🏒' },
]

export function getLeague(id: string): League {
  return LEAGUES.find((l) => l.id === id) ?? LEAGUES[0]
}

export const SPORT_GROUPS: { label: string; sport: SportType }[] = [
  { label: 'Soccer', sport: 'soccer' },
  { label: 'Basketball', sport: 'basketball' },
  { label: 'Baseball', sport: 'baseball' },
  { label: 'Hockey', sport: 'hockey' },
]
