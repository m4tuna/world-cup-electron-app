import { useEffect, useState, useRef, useCallback } from 'react'
import UpdateOverlay from './components/UpdateOverlay'
import { useMatchStore } from './store/matchStore'
import { useMatches } from './hooks/useMatches'
import MatchCard from './components/MatchCard'
import MatchDetail from './components/MatchDetail'
import SettingsPanel from './components/SettingsPanel'
import GroupStandings from './components/GroupStandings'
import Bracket from './components/Bracket'
import WatchNowCard from './components/SpectrumQR'
import { getProviderByUrl } from './lib/providers'
import CastPanel from './components/CastPanel'
import TeamPage from './components/TeamPage'
import PlayerPage from './components/PlayerPage'
import NewsFeed from './components/NewsFeed'
import Leaders from './components/Leaders'
import ArticleReader from './components/ArticleReader'
import { LEAGUES, SPORT_GROUPS, getLeague } from './lib/leagues'
import type { Match, CastDevice, EventNotif, Settings } from './types'

type TaggedMatch = Match & { leagueId: string }

function isMatchSubscribed(matchId: string, homeAbbr: string, awayAbbr: string, s: Settings): boolean {
  if (s.unsubscribedMatches.includes(matchId)) return false
  if (s.subscribedMatches?.includes(matchId)) return true
  const leagueId = s.activeLeagueId ?? 'eng.1'
  const leagueFavs = s.teamSubscriptions?.[leagueId] ?? []
  const globalFavs = leagueId === 'fifa.world' ? (s.favoriteTeams ?? []) : []
  const favTeams = [...new Set([...leagueFavs, ...globalFavs])]
  if (favTeams.length > 0) return favTeams.includes(homeAbbr) || favTeams.includes(awayAbbr)
  return false
}

type NavEntry =
  | { type: 'main' }
  | { type: 'settings' }
  | { type: 'match'; matchId: string }
  | { type: 'team'; teamId: string; teamName: string; flagEmoji: string }
  | { type: 'player'; playerId: string; playerName: string; position: string; teamFlag: string; teamAbbr: string }
  | { type: 'article'; url: string; title: string }

const TOURNAMENT_START = new Date('2026-06-11T00:00:00')
const TOURNAMENT_END = new Date('2026-07-19T23:59:59')

function isSameDay(a: Date, b: Date) {
  return a.toDateString() === b.toDateString()
}

function fmtDateParam(d: Date): string {
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
}

type Tab = 'scoreboard' | 'standings' | 'bracket' | 'leaders' | 'news'
const ALL_TABS: { id: Tab; label: string; alwaysShow?: boolean }[] = [
  { id: 'scoreboard', label: 'Scores', alwaysShow: true },
  { id: 'standings', label: 'Standings' },
  { id: 'bracket', label: 'Bracket' },
  { id: 'leaders', label: 'Leaders' },
  { id: 'news', label: 'News', alwaysShow: true },
]

const CARET_H = 10   // px above the card

export default function App() {
  useMatches()
  const { todayMatches, upcomingMatches, settings, activeTab, setActiveTab, setSettings, setTodayMatches, setUpcomingMatches } = useMatchStore()
  const [caretX, setCaretX] = useState(250)
  const [castDevices, setCastDevices] = useState<CastDevice[]>([])
  const [matchesLoading, setMatchesLoading] = useState(true)
  const [navStack, setNavStack] = useState<NavEntry[]>([{ type: 'main' }])
  const [bracketFetchedMatches, setBracketFetchedMatches] = useState<Match[]>([])
  const current = navStack[navStack.length - 1]
  const push = useCallback((e: NavEntry) => setNavStack(s => [...s, e]), [])
  const back = useCallback(() => setNavStack(s => s.length > 1 ? s.slice(0, -1) : s), [])
  const [scheduleDate, setScheduleDate] = useState<Date>(() => new Date())
  const [scheduleDayMatches, setScheduleDayMatches] = useState<Match[] | null>(null)
  const [scheduleDayLoading, setScheduleDayLoading] = useState(false)
  const [showCalendar, setShowCalendar] = useState(false)
  const [calendarMonth, setCalendarMonth] = useState(() => new Date())
  const [showLeaguePicker, setShowLeaguePicker] = useState(false)
  const [followingMatches, setFollowingMatches] = useState<TaggedMatch[]>([])
  const [followingLoading, setFollowingLoading] = useState(false)
  const [pickerReady, setPickerReady] = useState(false)
  const [pickerPos, setPickerPos] = useState({ top: 60, left: 20 })
  const calendarRef = useRef<HTMLDivElement>(null)
  const calendarBtnRef = useRef<HTMLButtonElement>(null)
  const leaguePickerRef = useRef<HTMLDivElement>(null)
  const leaguePickerBtnRef = useRef<HTMLButtonElement>(null)
  const fixedRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  const [updateVersion, setUpdateVersion] = useState<string | null>(null)
  const [updateProgress, setUpdateProgress] = useState<{ percent: number; bytesPerSecond: number; transferred: number; total: number } | null>(null)
  const [showUpdate, setShowUpdate] = useState(false)

  const activeLeagueId = settings.activeLeagueId ?? 'eng.1'
  const isFollowingView = activeLeagueId === 'following'
  const activeLeague = isFollowingView ? null : getLeague(activeLeagueId)
  const effectiveFavTeams = activeLeagueId === 'fifa.world'
    ? (settings.favoriteTeams ?? [])
    : ((settings.teamSubscriptions ?? {})[activeLeagueId] ?? [])
  const visibleTabs = isFollowingView
    ? ALL_TABS.filter((t) => t.id === 'scoreboard')
    : ALL_TABS.filter((t) =>
        t.alwaysShow ||
        (t.id === 'standings' && activeLeague!.hasStandings) ||
        (t.id === 'bracket' && activeLeague!.hasBracket) ||
        (t.id === 'leaders' && activeLeague!.hasLeaders)
      )

  useEffect(() => {
    const handler = (_: unknown, x: number) => {
      setCaretX(x)
      // Trigger a fresh cast scan every time the panel opens
      window.api.scanCastDevices()
    }
    window.electron?.ipcRenderer?.on('panel:caret', handler)
    return () => window.electron?.ipcRenderer?.removeListener('panel:caret', handler)
  }, [])

  useEffect(() => {
    const offAvail = window.api.onUpdateAvailable?.((v) => { setUpdateVersion(v); setShowUpdate(true) })
    const offProg = window.api.onUpdateProgress?.((p) => setUpdateProgress(p))
    const offReady = window.api.onUpdateReady?.((v) => {
      setUpdateVersion(v)
      setUpdateProgress({ percent: 100, bytesPerSecond: 0, transferred: 0, total: 0 })
      setShowUpdate(true)
    })
    return () => { offAvail?.(); offProg?.(); offReady?.() }
  }, [])

  // Mark loading done when first match data arrives from the poller
  useEffect(() => {
    if (todayMatches.length > 0) setMatchesLoading(false)
  }, [todayMatches.length])
  // Fallback: stop loading after 8s regardless (handles genuine "no matches today")
  useEffect(() => {
    const t = setTimeout(() => setMatchesLoading(false), 8000)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    window.api.scanCastDevices()
    window.api.getCastDevices().then((d) => { if ((d as CastDevice[]).length) setCastDevices(d as CastDevice[]) })
    const unsub = window.api.onCastDevices((d) => setCastDevices(d as CastDevice[]))
    const poll = setInterval(async () => {
      const d = await window.api.getCastDevices()
      if ((d as CastDevice[]).length) setCastDevices(d as CastDevice[])
    }, 15_000)
    return () => { unsub(); clearInterval(poll) }
  }, [])

  useEffect(() => {
    if (isSameDay(scheduleDate, new Date())) {
      setScheduleDayMatches(null)
      setScheduleDayLoading(false)
      return
    }
    setScheduleDayLoading(true)
    setScheduleDayMatches(null)
    window.api.getMatchesByDate(fmtDateParam(scheduleDate)).then((data) => {
      setScheduleDayMatches(data as Match[])
      setScheduleDayLoading(false)
    }).catch(() => {
      setScheduleDayMatches([])
      setScheduleDayLoading(false)
    })
  }, [scheduleDate])

  useEffect(() => {
    if (activeLeagueId !== 'following') return
    const subs = settings.teamSubscriptions ?? {}
    const leagueIds = Object.keys(subs).filter((id) => subs[id]?.length > 0)
    if (leagueIds.length === 0) { setFollowingMatches([]); return }
    setFollowingLoading(true)
    const dateStr = fmtDateParam(scheduleDate)
    Promise.all(
      leagueIds.map((id) =>
        window.api.getMatchesByDateForLeague(dateStr, id)
          .then((ms) => (ms as Match[]).map((m) => ({ ...m, leagueId: id })))
          .catch(() => [] as TaggedMatch[])
      )
    ).then((results) => {
      const all = results.flat() as TaggedMatch[]
      const filtered = all.filter((m) => {
        const favs = subs[m.leagueId] ?? []
        return favs.includes(m.homeTeam.abbreviation) || favs.includes(m.awayTeam.abbreviation)
      })
      filtered.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      setFollowingMatches(filtered)
      setFollowingLoading(false)
    })
  }, [activeLeagueId, scheduleDate, settings.teamSubscriptions])

  useEffect(() => { setShowCalendar(false); setShowLeaguePicker(false) }, [activeTab, current.type])

  useEffect(() => {
    if (!showCalendar) return
    const handler = (e: MouseEvent) => {
      const t = e.target as Node
      if (calendarBtnRef.current?.contains(t) || calendarRef.current?.contains(t)) return
      setShowCalendar(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [showCalendar])

  useEffect(() => {
    if (!showLeaguePicker) return
    const handler = (e: MouseEvent) => {
      if (leaguePickerRef.current && !leaguePickerRef.current.contains(e.target as Node)) {
        setShowLeaguePicker(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [showLeaguePicker])

  const liveMatches = todayMatches.filter((m) => m.status === 'in')
  const todayPre = todayMatches.filter((m) => m.status === 'pre')
  const todayPost = todayMatches.filter((m) => m.status === 'post')
  const isScheduleToday = isSameDay(scheduleDate, new Date())
  const outOfSeason = !matchesLoading && todayMatches.length === 0 && upcomingMatches.length === 0
  const handleToggleMatch = useCallback((matchId: string, homeAbbr: string, awayAbbr: string) => {
    const subbed = isMatchSubscribed(matchId, homeAbbr, awayAbbr, settings)
    if (subbed) {
      window.api.unsubscribeMatch(matchId)
      setSettings({ ...settings, unsubscribedMatches: [...settings.unsubscribedMatches, matchId], subscribedMatches: (settings.subscribedMatches ?? []).filter(id => id !== matchId) })
    } else {
      window.api.resubscribeMatch(matchId)
      setSettings({ ...settings, unsubscribedMatches: settings.unsubscribedMatches.filter(id => id !== matchId), subscribedMatches: [...(settings.subscribedMatches ?? []), matchId] })
    }
  }, [settings, setSettings])
  const handleSetMinutes = (m: number) => { window.api.setNotificationMinutes(m); setSettings({ ...settings, notificationMinutes: m }) }
  const handleSetSound = (e: boolean) => { window.api.setSoundEnabled(e); setSettings({ ...settings, soundEnabled: e }) }
  const handleResetSubs = () => { window.api.resetSubscriptions(); setSettings({ ...settings, unsubscribedMatches: [], subscribedMatches: [] }) }
  const handleSetWatchProvider = (url: string) => { window.api.setWatchProviderUrl(url); setSettings({ ...settings, watchProviderUrl: url }) }
  const handleSetWatchMethod = (m: 'browser' | 'airplay') => { window.api.setWatchMethod(m); setSettings({ ...settings, watchMethod: m }) }
  const handleSetNotifyEvent = (event: string, config: EventNotif) => {
    window.api.setNotifyEvent(event, config)
    setSettings({ ...settings, [event]: config })
  }
  const handleSetFavoriteTeams = (abbrs: string[]) => {
    window.api.setFavoriteTeams(abbrs)
    setSettings({ ...settings, favoriteTeams: abbrs })
  }
  const handleSetActiveLeague = useCallback((leagueId: string) => {
    setSettings({ ...settings, activeLeagueId: leagueId })
    setScheduleDate(new Date())
    setNavStack([{ type: 'main' }])
    setActiveTab('scoreboard')
    setShowLeaguePicker(false)
    if (leagueId === 'following') return
    window.api.setActiveLeague(leagueId)
    setTodayMatches([])
    setUpcomingMatches([])
    setMatchesLoading(true)
    window.api.getUpcomingMatches(7).then((m) => {
      const typed = m as Match[]
      if (typed?.length) setUpcomingMatches(typed)
    })
  }, [settings, setSettings, setTodayMatches, setUpcomingMatches, setActiveTab])
  const handleSetEnabledLeagues = useCallback((ids: string[]) => {
    window.api.setEnabledLeagues(ids)
    setSettings({ ...settings, enabledLeagueIds: ids })
  }, [settings, setSettings])
  const handleSetTeamSubscriptions = useCallback((subs: Record<string, string[]>) => {
    window.api.setTeamSubscriptions(subs)
    setSettings({ ...settings, teamSubscriptions: subs })
  }, [settings, setSettings])
  const handleToggleTeamFollow = useCallback((abbr: string) => {
    if (activeLeagueId === 'fifa.world') {
      const favs = settings.favoriteTeams ?? []
      const next = favs.includes(abbr) ? favs.filter(a => a !== abbr) : [...favs, abbr]
      handleSetFavoriteTeams(next)
    } else {
      const subs = settings.teamSubscriptions ?? {}
      const current = subs[activeLeagueId] ?? []
      const next = current.includes(abbr) ? current.filter(a => a !== abbr) : [...current, abbr]
      handleSetTeamSubscriptions({ ...subs, [activeLeagueId]: next })
    }
  }, [activeLeagueId, settings, handleSetFavoriteTeams, handleSetTeamSubscriptions])
  const handleToggleLeagueFavorite = useCallback((leagueId: string) => {
    const current = settings.favoriteLeagues ?? []
    const next = current.includes(leagueId) ? current.filter(id => id !== leagueId) : [...current, leagueId]
    window.api.setFavoriteLeagues(next)
    setSettings({ ...settings, favoriteLeagues: next })
  }, [settings, setSettings])
  const handleSetPhoneNotifyEnabled = (v: boolean) => {
    window.api.setPhoneNotifyEnabled(v)
    setSettings({ ...settings, phoneNotifyEnabled: v })
  }
  const handleSetExpoPushToken = (token: string) => {
    window.api.setExpoPushToken(token)
    setSettings({ ...settings, expoPushToken: token })
  }

  const watchProvider = getProviderByUrl(settings.watchProviderUrl ?? '')
  const watchProviderName = watchProvider?.name ?? 'Watch Live'
  const watchMethod = settings.watchMethod ?? 'browser'

  const handleTeamClick = useCallback((teamId: string, teamName: string, flagEmoji: string) => {
    if (teamId) push({ type: 'team', teamId, teamName, flagEmoji })
  }, [push])
  const handleBracketMatchClick = useCallback(async (matchId: string, date: string) => {
    const existing = [...todayMatches, ...upcomingMatches, ...(scheduleDayMatches ?? []), ...bracketFetchedMatches].find(m => m.id === matchId)
    if (!existing) {
      try {
        const dateStr = fmtDateParam(new Date(date))
        const dayMatches = await window.api.getMatchesByDate(dateStr) as Match[]
        setBracketFetchedMatches(prev => {
          const newOnes = dayMatches.filter(m => !prev.some(p => p.id === m.id))
          return newOnes.length ? [...prev, ...newOnes] : prev
        })
      } catch {}
    }
    push({ type: 'match', matchId })
  }, [todayMatches, upcomingMatches, scheduleDayMatches, bracketFetchedMatches, push])
  const handlePlayerClick = useCallback((playerId: string, playerName: string, position: string, teamFlag: string, teamAbbr: string) => {
    if (playerId) push({ type: 'player', playerId, playerName, position, teamFlag, teamAbbr })
  }, [push])

  const scheduleDisplayMatches = isScheduleToday
    ? [...liveMatches, ...todayPre, ...todayPost]
    : scheduleDayMatches ?? []
  const scheduleIsLoading = isScheduleToday ? matchesLoading : scheduleDayLoading

  const selectedMatchId = current.type === 'match' ? current.matchId : null
  const selectedMatch = selectedMatchId
    ? [...todayMatches, ...upcomingMatches, ...(scheduleDayMatches ?? []), ...bracketFetchedMatches].find((m) => m.id === selectedMatchId) ?? null
    : null

  const castingDevice = castDevices.find((d) => d.status?.isPlaying) ?? null
  const isCasting = !!castingDevice
  const castDeviceName = castingDevice?.name ?? null

  // ── Calendar grid ─────────────────────────────────────────────
  const calYear = calendarMonth.getFullYear()
  const calMonthIdx = calendarMonth.getMonth()
  const calFirstDow = new Date(calYear, calMonthIdx, 1).getDay()
  const calDaysInMonth = new Date(calYear, calMonthIdx + 1, 0).getDate()
  const calCells: (Date | null)[] = []
  for (let i = 0; i < calFirstDow; i++) calCells.push(null)
  for (let d = 1; d <= calDaysInMonth; d++) calCells.push(new Date(calYear, calMonthIdx, d))
  const calToday = new Date()
  const isWC = activeLeagueId === 'fifa.world'
  const followingSubs = settings.teamSubscriptions ?? {}

  // ── Shared style constants ─────────────────────────────────────
  const PAD = 20
  const CARD_BG = 'rgba(8, 8, 12, 0.98)'
  const BLUR = 'blur(28px) saturate(180%)'

  useEffect(() => {
    const tallTab = activeTab !== 'scoreboard' || (!isScheduleToday && !isFollowingView)
    if (current.type !== 'main' || tallTab || showLeaguePicker) {
      window.api.resizePanel?.(9999)
    } else {
      const fixedH = fixedRef.current?.offsetHeight ?? 0
      const contentH = scrollRef.current?.scrollHeight ?? 0
      window.api.resizePanel?.(CARET_H + fixedH + contentH + 6)
    }
  }, [current.type, activeTab, todayMatches.length, upcomingMatches.length, castDevices.length, isScheduleToday, matchesLoading, activeLeagueId, showLeaguePicker, isFollowingView, followingMatches.length])

  useEffect(() => {
    window.api.setPanelWidth?.(500)
  }, [activeTab])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', background: 'transparent' }}>

      {/* ── Caret ── */}
      <div style={{ flexShrink: 0, height: `${CARET_H}px`, position: 'relative', overflow: 'visible', pointerEvents: 'none' }}>
        {/* Shadow behind caret so it reads against the desktop */}
        <div style={{
          position: 'absolute',
          left: caretX - 8,
          top: 2,
          width: 16,
          height: 16,
          background: CARD_BG,
          transform: 'rotate(45deg)',
          borderRadius: '3px 0 0 0',
          border: '1px solid rgba(255,255,255,0.13)',
          borderBottom: 'none',
          borderRight: 'none',
          boxShadow: '-2px -2px 6px rgba(0,0,0,0.25)',
        }} />
      </div>

      {/* ── Card ── */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        maxHeight: 'calc(100vh - 14px)',
        background: CARD_BG,
        backdropFilter: BLUR,
        WebkitBackdropFilter: BLUR,
        borderRadius: '12px',
        border: '1px solid rgba(255,255,255,0.11)',
        boxShadow: '0 12px 48px rgba(0,0,0,0.55), 0 2px 8px rgba(0,0,0,0.3)',
        overflow: 'hidden',
        margin: '0 2px 2px',
      }}>

        {/* ── Fixed section (header + optional tabs) ── */}
        <div ref={fixedRef} style={{ flexShrink: 0 }}>

        {/* ── Header ── */}
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: `14px ${PAD}px 10px`, overflow: 'visible' }}>
          {/* League picker button */}
          <div ref={leaguePickerRef} style={{ position: 'relative' }}>
            <button
              ref={leaguePickerBtnRef}
              onClick={() => {
                if (showLeaguePicker) {
                  setShowLeaguePicker(false)
                  setPickerReady(false)
                  return
                }
                window.api.resizePanel?.(9999)
                setPickerReady(false)
                // Wait for native window resize before showing dropdown so it's never clipped
                setTimeout(() => {
                  if (leaguePickerBtnRef.current) {
                    const r = leaguePickerBtnRef.current.getBoundingClientRect()
                    setPickerPos({ top: r.bottom + 8, left: r.left })
                  }
                  setShowLeaguePicker(true)
                  setPickerReady(true)
                }, 80)
              }}
              style={{
                display: 'flex', alignItems: 'center', gap: '9px',
                background: 'none', border: 'none', padding: 0, cursor: 'pointer',
                textAlign: 'left', fontFamily: 'inherit',
              }}
            >
              <span style={{ fontSize: '20px', lineHeight: 1 }}>{isFollowingView ? '♥' : activeLeague!.icon}</span>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <p style={{ fontSize: '13px', fontWeight: 700, color: '#fff', lineHeight: 1, letterSpacing: '-0.015em', margin: 0 }}>{isFollowingView ? 'Following' : activeLeague!.name}</p>
                  <span style={{ fontSize: '9px', color: 'rgba(255,255,255,0.3)', lineHeight: 1 }}>▾</span>
                </div>
                <p style={{ fontSize: '10px', color: 'rgba(255,255,255,0.3)', marginTop: '2px', margin: 0 }}>{isFollowingView ? 'All Sports' : activeLeague!.sport.charAt(0).toUpperCase() + activeLeague!.sport.slice(1)}</p>
              </div>
            </button>

            {/* League picker popover — fixed so it escapes overflow:hidden on the card */}
            {showLeaguePicker && pickerReady && (() => {
              const favLeagueIds = settings.favoriteLeagues ?? []
              const favLeagues = favLeagueIds.map(id => LEAGUES.find(l => l.id === id)).filter(Boolean) as typeof LEAGUES

              const renderLeagueRow = (league: typeof LEAGUES[0]) => {
                const isActive = league.id === activeLeagueId
                const isFav = favLeagueIds.includes(league.id)
                return (
                  <div key={league.id} style={{
                    display: 'flex', alignItems: 'center', borderRadius: '8px',
                    background: isActive ? 'rgba(255,255,255,0.09)' : 'transparent',
                  }}>
                    <button
                      onClick={() => handleSetActiveLeague(league.id)}
                      style={{
                        flex: 1, display: 'flex', alignItems: 'center', gap: '9px',
                        padding: '7px 4px 7px 10px', background: 'none', border: 'none',
                        cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
                      }}
                    >
                      <span style={{ fontSize: '16px', lineHeight: 1, flexShrink: 0 }}>{league.icon}</span>
                      <span style={{ fontSize: '12px', fontWeight: isActive ? 700 : 400, color: isActive ? '#fff' : 'rgba(255,255,255,0.65)', flex: 1 }}>{league.name}</span>
                      {isActive && (
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="rgba(74,222,128,0.85)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12"/>
                        </svg>
                      )}
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleToggleLeagueFavorite(league.id) }}
                      title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                      style={{ padding: '7px 10px', background: 'none', border: 'none', cursor: 'pointer', flexShrink: 0, lineHeight: 1 }}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24"
                        fill={isFav ? 'rgba(255,204,0,0.92)' : 'none'}
                        stroke={isFav ? 'rgba(255,204,0,0.92)' : 'rgba(255,255,255,0.22)'}
                        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                      >
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                      </svg>
                    </button>
                  </div>
                )
              }

              const followingCount = Object.values(settings.teamSubscriptions ?? {}).reduce((n: number, arr) => n + (arr as string[]).length, 0)

              const renderSportColumn = (sports: string[]) => sports.map((sport) => {
                const group = SPORT_GROUPS.find(g => g.sport === sport)
                if (!group) return null
                const groupLeagues = LEAGUES.filter(l => l.sport === sport)
                const countries = Array.from(new Set(groupLeagues.map(l => l.country)))
                return (
                  <div key={sport} style={{ marginBottom: '4px' }}>
                    <p style={{ fontSize: '9px', fontWeight: 700, color: 'rgba(255,255,255,0.22)', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '6px 10px 3px' }}>{group.label}</p>
                    {countries.map(country => {
                      const countryLeagues = groupLeagues.filter(l => l.country === country)
                      return (
                        <div key={country}>
                          <p style={{ fontSize: '9px', fontWeight: 600, color: 'rgba(255,255,255,0.28)', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '5px 10px 1px 14px' }}>{country}</p>
                          {countryLeagues.map(renderLeagueRow)}
                        </div>
                      )
                    })}
                  </div>
                )
              })

              const pickerLeft = Math.min(pickerPos.left, window.innerWidth - 476)

              return (
                <div style={{
                  position: 'fixed', top: pickerPos.top, left: pickerLeft, zIndex: 200,
                  background: 'rgba(14,16,22,0.99)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)',
                  border: '1px solid rgba(255,255,255,0.12)', borderRadius: '14px',
                  padding: '6px', width: '460px',
                  boxShadow: '0 20px 60px rgba(0,0,0,0.75)',
                  maxHeight: `calc(100vh - ${pickerPos.top + 16}px)`,
                  display: 'flex', flexDirection: 'column', overflow: 'hidden',
                }}>
                  {/* Following — always at very top (full width) */}
                  <button
                    onClick={() => { handleSetActiveLeague('following'); setShowLeaguePicker(false) }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '9px',
                      width: '100%', padding: '7px 10px', borderRadius: '8px',
                      background: isFollowingView ? 'rgba(255,255,255,0.09)' : 'transparent',
                      border: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
                      flexShrink: 0,
                    }}
                  >
                    <span style={{ fontSize: '16px', lineHeight: 1, flexShrink: 0 }}>♥</span>
                    <span style={{ fontSize: '12px', fontWeight: isFollowingView ? 700 : 400, color: isFollowingView ? '#fff' : 'rgba(255,255,255,0.65)', flex: 1 }}>Following</span>
                    {followingCount > 0 && (
                      <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.3)' }}>{followingCount}</span>
                    )}
                    {isFollowingView && (
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="rgba(74,222,128,0.85)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    )}
                  </button>
                  <div style={{ height: '1px', background: 'rgba(255,255,255,0.08)', margin: '4px 6px', flexShrink: 0 }} />

                  {/* Favorites section (full width) */}
                  {favLeagues.length > 0 && (
                    <div style={{ flexShrink: 0 }}>
                      <p style={{ fontSize: '9px', fontWeight: 700, color: 'rgba(255,255,255,0.28)', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '4px 10px 4px' }}>Favorites</p>
                      {favLeagues.map(renderLeagueRow)}
                      <div style={{ height: '1px', background: 'rgba(255,255,255,0.08)', margin: '6px 6px' }} />
                    </div>
                  )}

                  {/* Scrollable two-column body */}
                  <div style={{ overflowY: 'auto', flex: 1 }}>
                    {favLeagues.length > 0 && (
                      <p style={{ fontSize: '9px', fontWeight: 700, color: 'rgba(255,255,255,0.28)', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '4px 10px 6px' }}>All Leagues</p>
                    )}
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0' }}>
                      {/* Left column: Soccer */}
                      <div style={{ flex: '0 0 55%', borderRight: '1px solid rgba(255,255,255,0.06)', paddingRight: '2px' }}>
                        {renderSportColumn(['soccer'])}
                      </div>
                      {/* Right column: Basketball, Baseball, Hockey */}
                      <div style={{ flex: '0 0 45%', paddingLeft: '2px' }}>
                        {renderSportColumn(['basketball', 'baseball', 'hockey'])}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })()}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {liveMatches.length > 0 && (
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: '5px',
                background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.28)',
                padding: '4px 9px', borderRadius: '20px', flexShrink: 0,
              }}>
                <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#ef4444', display: 'block', flexShrink: 0 }} />
                <span style={{ fontSize: '11px', color: '#f87171', fontWeight: 600, whiteSpace: 'nowrap' }}>{liveMatches.length} Live</span>
              </div>
            )}
            {/* Cast button — shows device name when casting */}
            <button
              onClick={() => !isCasting && window.api.openSpectrum()}
              title={isCasting ? `Casting to ${castDeviceName ?? 'TV'}` : 'Watch on Spectrum TV'}
              style={{
                background: isCasting ? 'rgba(167,139,250,0.15)' : 'rgba(255,255,255,0.06)',
                border: isCasting ? '1px solid rgba(167,139,250,0.35)' : '1px solid rgba(255,255,255,0.1)',
                borderRadius: '8px',
                height: '30px',
                width: isCasting ? 'auto' : '30px',
                padding: isCasting ? '0 10px 0 8px' : '0',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px',
                cursor: isCasting ? 'default' : 'pointer',
                flexShrink: 0,
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={isCasting ? '#a78bfa' : 'rgba(255,255,255,0.55)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 16.1A5 5 0 0 1 5.9 20M2 12.05A9 9 0 0 1 9.95 20M2 8V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6" />
                <line x1="2" y1="20" x2="2.01" y2="20" />
              </svg>
              {isCasting && castDeviceName && (
                <span style={{ fontSize: '11px', fontWeight: 600, color: '#a78bfa', maxWidth: '80px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {castDeviceName}
                </span>
              )}
            </button>

            {/* Settings gear */}
            <button
              onClick={() => current.type === 'settings' ? back() : push({ type: 'settings' })}
              title="Settings"
              style={{
                background: current.type === 'settings' ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.06)',
                border: current.type === 'settings' ? '1px solid rgba(255,255,255,0.2)' : '1px solid rgba(255,255,255,0.1)',
                borderRadius: '8px',
                height: '30px',
                width: '30px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={current.type === 'settings' ? '#fff' : 'rgba(255,255,255,0.55)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3"/>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
              </svg>
            </button>
          </div>
        </div>

        {/* ── Tabs (only shown on main view) ── */}
        {current.type === 'main' && (
          <>
            <div style={{ display: 'flex', gap: '3px', padding: `0 ${PAD}px 10px` }}>
              {visibleTabs.map((tab) => {
                const isActive = activeTab === tab.id || (!visibleTabs.find(t => t.id === activeTab) && tab.id === 'scoreboard')
                return (
                  <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
                    flex: 1, padding: '5px 0', borderRadius: '7px', border: 'none',
                    fontSize: '12px', fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit',
                    background: isActive ? 'rgba(255,255,255,0.1)' : 'transparent',
                    color: isActive ? '#fff' : 'rgba(255,255,255,0.35)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px',
                  }}>
                    {tab.id === 'scoreboard' && liveMatches.length > 0 && (
                      <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#ef4444', display: 'block', flexShrink: 0 }} />
                    )}
                    {tab.label}
                  </button>
                )
              })}
            </div>
            <div style={{ height: '1px', background: 'rgba(255,255,255,0.07)', margin: `0 ${PAD}px` }} />
          </>
        )}

        </div>{/* end fixedRef */}

        {/* ── Scrollable content ── */}
        <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>

          {current.type === 'article' ? (
            <ArticleReader
              url={current.url}
              title={current.title}
              onBack={back}
              onOpenExternal={(u) => window.api.openUrl(u)}
            />
          ) : current.type === 'player' ? (
            <PlayerPage
              playerId={current.playerId}
              playerName={current.playerName}
              position={current.position}
              teamFlag={current.teamFlag}
              teamAbbr={current.teamAbbr}
              onBack={back}
              onTeamClick={handleTeamClick}
            />
          ) : current.type === 'team' ? (
            <TeamPage
              teamId={current.teamId}
              teamName={current.teamName}
              flagEmoji={current.flagEmoji}
              onBack={back}
              onPlayerClick={handlePlayerClick}
              leagueId={activeLeagueId}
              favoriteTeams={settings.favoriteTeams ?? []}
              teamSubscriptions={settings.teamSubscriptions ?? {}}
              onToggleFollow={handleToggleTeamFollow}
            />
          ) : current.type === 'match' && selectedMatch ? (
            <MatchDetail
              match={selectedMatch}
              onBack={back}
              onTeamClick={handleTeamClick}
              onPlayerClick={handlePlayerClick}
            />
          ) : current.type === 'settings' ? (
            <>
              <SettingsPanel settings={settings} onSetMinutes={handleSetMinutes} onSetSound={handleSetSound} onResetSubscriptions={handleResetSubs} onSetWatchProvider={handleSetWatchProvider} onSetWatchMethod={handleSetWatchMethod} onSetNotifyEvent={handleSetNotifyEvent} onSetFavoriteTeams={handleSetFavoriteTeams} onSetPhoneNotifyEnabled={handleSetPhoneNotifyEnabled} onSetExpoPushToken={handleSetExpoPushToken} onBack={back} onSetActiveLeague={handleSetActiveLeague} onSetEnabledLeagues={handleSetEnabledLeagues} onSetTeamSubscriptions={handleSetTeamSubscriptions} />
              <div style={{ height: '1px', background: 'rgba(255,255,255,0.07)', margin: '0 20px' }} />
              <CastPanel watchProviderName={watchProviderName} watchMethod={watchMethod} />
            </>
          ) : (<>

          {/* FOLLOWING VIEW */}
          {activeTab === 'scoreboard' && isFollowingView && (
            <div style={{ padding: `14px ${PAD}px 16px`, display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* Date navigation */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  onClick={() => setScheduleDate(prev => { const d = new Date(prev); d.setDate(d.getDate() - 1); return d })}
                  style={{ flexShrink: 0, width: '32px', height: '32px', borderRadius: '9px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.65)', fontSize: '18px', lineHeight: 1, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'inherit' }}>‹</button>
                <div style={{ flex: 1, textAlign: 'center' }}>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#fff', letterSpacing: '-0.01em' }}>
                    {isSameDay(scheduleDate, new Date()) ? 'Today' : scheduleDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                  </span>
                  {!isSameDay(scheduleDate, new Date()) && (
                    <button onClick={() => setScheduleDate(new Date())} style={{ display: 'block', margin: '2px auto 0', fontSize: '10px', color: 'rgba(74,222,128,0.7)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontFamily: 'inherit' }}>← Today</button>
                  )}
                </div>
                <button
                  onClick={() => setScheduleDate(prev => { const d = new Date(prev); d.setDate(d.getDate() + 1); return d })}
                  style={{ flexShrink: 0, width: '32px', height: '32px', borderRadius: '9px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.65)', fontSize: '18px', lineHeight: 1, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'inherit' }}>›</button>
              </div>
              <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)' }} />
              {followingLoading ? (
                <div style={{ textAlign: 'center', padding: '48px 0', color: 'rgba(255,255,255,0.4)', fontSize: '12px' }}>Loading…</div>
              ) : Object.values(followingSubs).every(arr => arr.length === 0) ? (
                <div style={{ textAlign: 'center', padding: '48px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '40px' }}>♥</span>
                  <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '13px', fontWeight: 600, margin: 0 }}>No teams followed</p>
                  <p style={{ color: 'rgba(255,255,255,0.2)', fontSize: '11px', margin: 0 }}>Tap any team name in a match to follow them</p>
                </div>
              ) : followingMatches.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '48px 0', color: 'rgba(255,255,255,0.28)', fontSize: '12px' }}>No matches from followed teams on this day</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {followingMatches.map((m) => {
                    const leagueMeta = LEAGUES.find(l => l.id === m.leagueId)
                    return (
                      <div key={m.id}>
                        {leagueMeta && (
                          <div style={{ fontSize: '9px', fontWeight: 600, color: 'rgba(255,255,255,0.25)', textTransform: 'uppercase', letterSpacing: '0.08em', paddingLeft: '2px', marginBottom: '4px' }}>
                            {leagueMeta.icon} {leagueMeta.shortName}
                          </div>
                        )}
                        <MatchCard
                          match={m}
                          isUnsubscribed={false}
                          onToggle={() => {}}
                          onClick={() => push({ type: 'match', matchId: m.id })}
                          onTeamClick={handleTeamClick}
                          onPlayerClick={handlePlayerClick}
                          favoriteTeams={settings.favoriteTeams}
                          dimmed={m.status === 'post'}
                        />
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* SCOREBOARD */}
          {activeTab === 'scoreboard' && !isFollowingView && (
            <div style={{ padding: `14px ${PAD}px 16px`, display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* Date navigation + calendar popover */}
              <div style={{ position: 'relative' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    onClick={() => setScheduleDate(prev => { const d = new Date(prev); d.setDate(d.getDate() - 1); return d })}
                    disabled={isWC && isSameDay(scheduleDate, TOURNAMENT_START)}
                    style={{
                      flexShrink: 0, width: '32px', height: '32px', borderRadius: '9px',
                      border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)',
                      color: (isWC && isSameDay(scheduleDate, TOURNAMENT_START)) ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.65)',
                      fontSize: '18px', lineHeight: 1,
                      cursor: (isWC && isSameDay(scheduleDate, TOURNAMENT_START)) ? 'default' : 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'inherit',
                    }}
                  >‹</button>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: '#fff', letterSpacing: '-0.01em' }}>
                        {isScheduleToday ? 'Today' : scheduleDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                      </span>
                      {isScheduleToday && liveMatches.length > 0 && (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.28)', padding: '2px 7px', borderRadius: '20px' }}>
                          <span style={{ width: '4px', height: '4px', borderRadius: '50%', background: '#ef4444', display: 'block' }} />
                          <span style={{ fontSize: '10px', color: '#f87171', fontWeight: 600 }}>{liveMatches.length} Live</span>
                        </div>
                      )}
                    </div>
                    {isScheduleToday ? (
                      <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.35)' }}>
                        {scheduleDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                      </span>
                    ) : (
                      <button
                        onClick={() => setScheduleDate(new Date())}
                        style={{ fontSize: '10px', color: 'rgba(74,222,128,0.7)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontFamily: 'inherit' }}
                      >← Today</button>
                    )}
                  </div>
                  <button
                    onClick={() => setScheduleDate(prev => { const d = new Date(prev); d.setDate(d.getDate() + 1); return d })}
                    disabled={isWC && isSameDay(scheduleDate, TOURNAMENT_END)}
                    style={{
                      flexShrink: 0, width: '32px', height: '32px', borderRadius: '9px',
                      border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)',
                      color: (isWC && isSameDay(scheduleDate, TOURNAMENT_END)) ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.65)',
                      fontSize: '18px', lineHeight: 1,
                      cursor: (isWC && isSameDay(scheduleDate, TOURNAMENT_END)) ? 'default' : 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'inherit',
                    }}
                  >›</button>
                  <button
                    ref={calendarBtnRef}
                    onClick={() => {
                      if (!showCalendar) setCalendarMonth(new Date(scheduleDate.getFullYear(), scheduleDate.getMonth(), 1))
                      setShowCalendar(s => !s)
                    }}
                    title="Pick a date"
                    style={{
                      flexShrink: 0, width: '32px', height: '32px', borderRadius: '9px',
                      border: showCalendar ? '1px solid rgba(255,255,255,0.2)' : '1px solid rgba(255,255,255,0.1)',
                      background: showCalendar ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.05)',
                      color: showCalendar ? '#fff' : 'rgba(255,255,255,0.55)',
                      cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                      <line x1="16" y1="2" x2="16" y2="6"/>
                      <line x1="8" y1="2" x2="8" y2="6"/>
                      <line x1="3" y1="10" x2="21" y2="10"/>
                    </svg>
                  </button>
                </div>

                {showCalendar && (
                  <div
                    ref={calendarRef}
                    style={{
                      position: 'absolute', top: 'calc(100% + 8px)', left: 0, right: 0, zIndex: 50,
                      background: 'rgba(14, 16, 22, 0.99)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)',
                      border: '1px solid rgba(255,255,255,0.13)', borderRadius: '14px', padding: '14px',
                      boxShadow: '0 16px 48px rgba(0,0,0,0.7)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <button onClick={() => setCalendarMonth(m => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
                        style={{ width: '26px', height: '26px', borderRadius: '7px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.65)', fontSize: '16px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'inherit' }}>‹</button>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: '#fff', letterSpacing: '-0.01em' }}>{calendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
                      <button onClick={() => setCalendarMonth(m => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
                        style={{ width: '26px', height: '26px', borderRadius: '7px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.65)', fontSize: '16px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'inherit' }}>›</button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px', marginBottom: '4px' }}>
                      {['Su','Mo','Tu','We','Th','Fr','Sa'].map(day => (
                        <div key={day} style={{ textAlign: 'center', fontSize: '9px', fontWeight: 700, color: 'rgba(255,255,255,0.28)', paddingBottom: '4px', letterSpacing: '0.04em' }}>{day}</div>
                      ))}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px' }}>
                      {calCells.map((date, i) => {
                        if (!date) return <div key={`e${i}`} />
                        const sel = isSameDay(date, scheduleDate)
                        const tod = isSameDay(date, calToday)
                        const inRange = !isWC || (date >= TOURNAMENT_START && date <= TOURNAMENT_END)
                        return (
                          <button key={date.getDate()} onClick={() => { if (inRange) { setScheduleDate(date); setShowCalendar(false) } }}
                            style={{ padding: '7px 2px', borderRadius: '7px', border: sel ? '1px solid rgba(74,222,128,0.5)' : tod ? '1px solid rgba(255,255,255,0.18)' : '1px solid transparent', background: sel ? 'rgba(74,222,128,0.14)' : tod ? 'rgba(255,255,255,0.06)' : 'transparent', color: !inRange ? 'rgba(255,255,255,0.13)' : sel ? 'rgba(74,222,128,0.95)' : tod ? '#fff' : 'rgba(255,255,255,0.72)', fontSize: '11px', fontWeight: sel || tod ? 700 : 400, cursor: inRange ? 'pointer' : 'default', textAlign: 'center', fontFamily: 'inherit', lineHeight: 1 }}>
                            {date.getDate()}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
              <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)' }} />

              {/* Matches */}
              {scheduleIsLoading ? (
                <div style={{ textAlign: 'center', padding: '48px 0', color: 'rgba(255,255,255,0.4)', fontSize: '12px' }}>Loading…</div>
              ) : isScheduleToday ? (
                liveMatches.length === 0 && todayPre.length === 0 && todayPost.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '48px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '40px' }}>{activeLeague!.scoreEmoji}</span>
                    {matchesLoading
                      ? <p style={{ color: 'rgba(255,255,255,0.22)', fontSize: '13px', margin: 0 }}>Loading matches…</p>
                      : outOfSeason
                        ? <>
                            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '13px', fontWeight: 600, margin: 0 }}>Not in season</p>
                            <p style={{ color: 'rgba(255,255,255,0.2)', fontSize: '11px', margin: 0 }}>Use the arrows to browse past matches</p>
                          </>
                        : <p style={{ color: 'rgba(255,255,255,0.28)', fontSize: '13px', margin: 0 }}>No matches today</p>}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {liveMatches.map((m) => (
                      <MatchCard key={m.id} match={m} isUnsubscribed={!isMatchSubscribed(m.id, m.homeTeam.abbreviation, m.awayTeam.abbreviation, settings)} onToggle={() => handleToggleMatch(m.id, m.homeTeam.abbreviation, m.awayTeam.abbreviation)} onClick={() => push({ type: 'match', matchId: m.id })} onTeamClick={handleTeamClick} onPlayerClick={handlePlayerClick} favoriteTeams={effectiveFavTeams} />
                    ))}
                    {todayPre.map((m) => (
                      <MatchCard key={m.id} match={m} isUnsubscribed={!isMatchSubscribed(m.id, m.homeTeam.abbreviation, m.awayTeam.abbreviation, settings)} onToggle={() => handleToggleMatch(m.id, m.homeTeam.abbreviation, m.awayTeam.abbreviation)} onClick={() => push({ type: 'match', matchId: m.id })} onTeamClick={handleTeamClick} onPlayerClick={handlePlayerClick} favoriteTeams={effectiveFavTeams} />
                    ))}
                    {todayPost.length > 0 && (
                      <>
                        <div style={{ fontSize: '9px', fontWeight: 600, color: 'rgba(255,255,255,0.2)', textTransform: 'uppercase', letterSpacing: '0.1em', paddingLeft: '2px' }}>Final</div>
                        {todayPost.map((m) => (
                          <MatchCard key={m.id} match={m} isUnsubscribed={!isMatchSubscribed(m.id, m.homeTeam.abbreviation, m.awayTeam.abbreviation, settings)} onToggle={() => handleToggleMatch(m.id, m.homeTeam.abbreviation, m.awayTeam.abbreviation)} onClick={() => push({ type: 'match', matchId: m.id })} onTeamClick={handleTeamClick} onPlayerClick={handlePlayerClick} favoriteTeams={effectiveFavTeams} dimmed />
                        ))}
                      </>
                    )}
                  </div>
                )
              ) : scheduleDisplayMatches.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '48px 0', color: 'rgba(255,255,255,0.22)', fontSize: '12px' }}>No matches on this date</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {scheduleDisplayMatches.map((m) => (
                    <MatchCard key={m.id} match={m} isUnsubscribed={!isMatchSubscribed(m.id, m.homeTeam.abbreviation, m.awayTeam.abbreviation, settings)} onToggle={() => handleToggleMatch(m.id, m.homeTeam.abbreviation, m.awayTeam.abbreviation)} onClick={() => push({ type: 'match', matchId: m.id })} onTeamClick={handleTeamClick} onPlayerClick={handlePlayerClick} favoriteTeams={effectiveFavTeams} dimmed={m.status === 'post'} />
                  ))}
                </div>
              )}

              <WatchNowCard hidden={isCasting} watchProviderUrl={settings.watchProviderUrl ?? 'https://watch.spectrum.net'} watchMethod={watchMethod} />
            </div>
          )}

          {/* STANDINGS */}
          {activeTab === 'standings' && (
            <div style={{ padding: `14px ${PAD}px 16px` }}>
              <GroupStandings onTeamClick={handleTeamClick} favoriteTeams={effectiveFavTeams} leagueId={activeLeagueId} sport={activeLeague!.sport} />
            </div>
          )}

          {/* BRACKET */}
          {activeTab === 'bracket' && (
            <div style={{ padding: `14px ${PAD}px 16px` }}>
              <Bracket onTeamClick={handleTeamClick} onMatchClick={handleBracketMatchClick} favoriteTeams={effectiveFavTeams} />
            </div>
          )}

          {/* LEADERS */}
          {activeTab === 'leaders' && (
            <Leaders onPlayerClick={(id) => push({ type: 'player', playerId: id })} />
          )}

          {/* NEWS */}
          {activeTab === 'news' && (
            <NewsFeed onOpenArticle={(url, title) => push({ type: 'article', url, title })} leagueId={activeLeagueId} />
          )}

          </>)}
        </div>
      </div>

      {showUpdate && updateVersion && (
        <UpdateOverlay
          version={updateVersion}
          progress={updateProgress}
          onCancel={() => setShowUpdate(false)}
          onRestart={() => { setShowUpdate(false); window.api.installUpdate?.() }}
        />
      )}
    </div>
  )
}
