export interface LeagueConfig {
  id: string
  espnSport: string
  espnLeague: string
  notifyOnScore: boolean
  isSoccer: boolean
}

export const LEAGUE_CONFIGS: LeagueConfig[] = [
  { id: 'uefa.champions', espnSport: 'soccer', espnLeague: 'uefa.champions', notifyOnScore: true, isSoccer: true },
  { id: 'uefa.europa', espnSport: 'soccer', espnLeague: 'uefa.europa', notifyOnScore: true, isSoccer: true },
  { id: 'uefa.europa.conf', espnSport: 'soccer', espnLeague: 'uefa.europa.conf', notifyOnScore: true, isSoccer: true },
  { id: 'conmebol.libertadores', espnSport: 'soccer', espnLeague: 'conmebol.libertadores', notifyOnScore: true, isSoccer: true },
  { id: 'conmebol.sudamericana', espnSport: 'soccer', espnLeague: 'conmebol.sudamericana', notifyOnScore: true, isSoccer: true },
  // Soccer: England
  { id: 'eng.1', espnSport: 'soccer', espnLeague: 'eng.1', notifyOnScore: true, isSoccer: true },
  { id: 'eng.fa', espnSport: 'soccer', espnLeague: 'eng.fa', notifyOnScore: true, isSoccer: true },
  { id: 'eng.league_cup', espnSport: 'soccer', espnLeague: 'eng.league_cup', notifyOnScore: true, isSoccer: true },
  // Soccer: Spain
  { id: 'esp.1', espnSport: 'soccer', espnLeague: 'esp.1', notifyOnScore: true, isSoccer: true },
  { id: 'esp.copa_del_rey', espnSport: 'soccer', espnLeague: 'esp.copa_del_rey', notifyOnScore: true, isSoccer: true },
  // Soccer: Italy
  { id: 'ita.1', espnSport: 'soccer', espnLeague: 'ita.1', notifyOnScore: true, isSoccer: true },
  { id: 'ita.coppa_italia', espnSport: 'soccer', espnLeague: 'ita.coppa_italia', notifyOnScore: true, isSoccer: true },
  // Soccer: Germany
  { id: 'ger.1', espnSport: 'soccer', espnLeague: 'ger.1', notifyOnScore: true, isSoccer: true },
  { id: 'ger.dfb_pokal', espnSport: 'soccer', espnLeague: 'ger.dfb_pokal', notifyOnScore: true, isSoccer: true },
  // Soccer: France
  { id: 'fra.1', espnSport: 'soccer', espnLeague: 'fra.1', notifyOnScore: true, isSoccer: true },
  { id: 'fra.coupe_de_france', espnSport: 'soccer', espnLeague: 'fra.coupe_de_france', notifyOnScore: true, isSoccer: true },
  // Soccer: Netherlands
  { id: 'ned.1', espnSport: 'soccer', espnLeague: 'ned.1', notifyOnScore: true, isSoccer: true },
  { id: 'ned.cup', espnSport: 'soccer', espnLeague: 'ned.cup', notifyOnScore: true, isSoccer: true },
  // Soccer: Portugal
  { id: 'por.1', espnSport: 'soccer', espnLeague: 'por.1', notifyOnScore: true, isSoccer: true },
  { id: 'por.cup', espnSport: 'soccer', espnLeague: 'por.cup', notifyOnScore: true, isSoccer: true },
  // Soccer: Americas
  { id: 'usa.1', espnSport: 'soccer', espnLeague: 'usa.1', notifyOnScore: true, isSoccer: true },
  { id: 'usa.open', espnSport: 'soccer', espnLeague: 'usa.open', notifyOnScore: true, isSoccer: true },
  { id: 'mex.1', espnSport: 'soccer', espnLeague: 'mex.1', notifyOnScore: true, isSoccer: true },
  { id: 'fifa.world', espnSport: 'soccer', espnLeague: 'fifa.world', notifyOnScore: true, isSoccer: true },
  { id: 'fifa.friendly', espnSport: 'soccer', espnLeague: 'fifa.friendly', notifyOnScore: true, isSoccer: true },
  { id: 'nba', espnSport: 'basketball', espnLeague: 'nba', notifyOnScore: false, isSoccer: false },
  { id: 'mlb', espnSport: 'baseball', espnLeague: 'mlb', notifyOnScore: false, isSoccer: false },
  { id: 'nhl', espnSport: 'hockey', espnLeague: 'nhl', notifyOnScore: true, isSoccer: false },
]

export function getLeagueConfig(id: string): LeagueConfig {
  return LEAGUE_CONFIGS.find((l) => l.id === id) ?? LEAGUE_CONFIGS[0]
}
