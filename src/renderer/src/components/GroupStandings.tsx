import { useState, useEffect } from 'react'
import type { StandingsGroup, StandingsEntry } from '../types'

type ZoneType = NonNullable<StandingsEntry['advanceStatus']>

const ZONE: Record<ZoneType, { bg: string; border: string; label: string; dim?: boolean }> = {
  champions:          { bg: 'rgba(59,130,246,0.08)',   border: 'rgba(59,130,246,0.55)',  label: 'Champions League' },
  europa:             { bg: 'rgba(249,115,22,0.08)',   border: 'rgba(249,115,22,0.55)',  label: 'Europa League' },
  conference:         { bg: 'rgba(20,184,166,0.08)',   border: 'rgba(20,184,166,0.5)',   label: 'Conference League' },
  playoff:            { bg: 'rgba(251,191,36,0.07)',   border: 'rgba(251,191,36,0.45)',  label: 'Playoffs' },
  relegation_playoff: { bg: 'rgba(251,146,60,0.08)',   border: 'rgba(251,146,60,0.5)',   label: 'Relegation Playoff' },
  relegation:         { bg: 'rgba(239,68,68,0.08)',    border: 'rgba(239,68,68,0.5)',    label: 'Relegation' },
  advance:            { bg: 'rgba(74,222,128,0.05)',   border: 'rgba(74,222,128,0.35)',  label: 'Advance' },
  bubble:             { bg: 'rgba(251,191,36,0.04)',   border: 'rgba(251,191,36,0.3)',   label: 'Bubble' },
  eliminated:         { bg: 'transparent',             border: 'transparent',            label: 'Eliminated', dim: true },
}

function fmtGD(gd: number) { return gd > 0 ? `+${gd}` : `${gd}` }
function fmtPct(w: number, l: number) {
  const total = w + l
  if (!total) return '.000'
  const pct = w / total
  return pct >= 1 ? '1.000' : pct.toFixed(3).slice(1)
}

export default function GroupStandings({ onTeamClick, favoriteTeams, leagueId, sport }: {
  onTeamClick?: (teamId: string, teamName: string, flagEmoji: string) => void
  favoriteTeams?: string[]
  leagueId?: string
  sport?: string
}) {
  const [groups, setGroups] = useState<StandingsGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    setLoading(true)
    setError(false)
    window.api.getStandings().then((data) => {
      setGroups(data as StandingsGroup[])
      setLoading(false)
    }).catch(() => {
      setError(true)
      setLoading(false)
    })
  }, [leagueId])

  if (loading) return (
    <div style={{ textAlign: 'center', padding: '40px 0', color: 'rgba(255,255,255,0.4)', fontSize: '12px' }}>
      Loading standings…
    </div>
  )

  if (error || groups.length === 0) return (
    <div style={{ textAlign: 'center', padding: '40px 0', color: 'rgba(255,255,255,0.4)', fontSize: '12px' }}>
      Standings unavailable
    </div>
  )

  const isSoccer = !sport || sport === 'soccer'
  const isHockey = sport === 'hockey'
  const isWLPct = sport === 'basketball' || sport === 'baseball'

  const gridCols = isSoccer
    ? '1fr 20px 20px 20px 28px 28px 28px 24px'
    : isHockey
      ? '1fr 22px 22px 22px 22px 28px'
      : '1fr 22px 22px 38px'

  // Collect which zone types are present across all groups for the legend
  const zonesPresent = new Set<ZoneType>()
  for (const g of groups) {
    for (const e of g.entries) {
      if (e.advanceStatus) zonesPresent.add(e.advanceStatus)
    }
  }
  // Legend order
  const legendOrder: ZoneType[] = ['champions', 'europa', 'conference', 'advance', 'playoff', 'bubble', 'relegation_playoff', 'relegation', 'eliminated']

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {groups.map((group) => (
        <div key={group.name}>
          {/* Group header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '5px', padding: '0 2px' }}>
            <span style={{ fontSize: '10px', fontWeight: 700, color: 'rgba(255,255,255,0.55)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
              {group.name}
            </span>
            <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.06)' }} />
          </div>

          {/* Column headers */}
          <div style={{
            display: 'grid', gridTemplateColumns: gridCols,
            gap: '0 4px', padding: '2px 6px 4px',
            fontSize: '9px', fontWeight: 600,
            color: 'rgba(255,255,255,0.3)',
            textTransform: 'uppercase', letterSpacing: '0.04em',
          }}>
            <span>Team</span>
            {isSoccer && <>
              <span style={{ textAlign: 'center' }}>P</span>
              <span style={{ textAlign: 'center' }}>W</span>
              <span style={{ textAlign: 'center' }}>D</span>
              <span style={{ textAlign: 'center' }}>L</span>
              <span style={{ textAlign: 'center' }}>GD</span>
              <span style={{ textAlign: 'center' }}>GF</span>
              <span style={{ textAlign: 'right', fontWeight: 700, color: 'rgba(255,255,255,0.4)' }}>Pts</span>
            </>}
            {isHockey && <>
              <span style={{ textAlign: 'center' }}>GP</span>
              <span style={{ textAlign: 'center' }}>W</span>
              <span style={{ textAlign: 'center' }}>L</span>
              <span style={{ textAlign: 'center' }}>OTL</span>
              <span style={{ textAlign: 'right', fontWeight: 700, color: 'rgba(255,255,255,0.4)' }}>Pts</span>
            </>}
            {isWLPct && <>
              <span style={{ textAlign: 'center' }}>W</span>
              <span style={{ textAlign: 'center' }}>L</span>
              <span style={{ textAlign: 'right', fontWeight: 700, color: 'rgba(255,255,255,0.4)' }}>PCT</span>
            </>}
          </div>

          {/* Entries */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
            {group.entries.map((entry, idx) => {
              const zone = entry.advanceStatus
              const zs = zone ? ZONE[zone] : null
              const isFav = !!favoriteTeams?.length && favoriteTeams.includes(entry.abbreviation)
              const nextZone = group.entries[idx + 1]?.advanceStatus ?? null
              const showSep = zone !== nextZone && idx < group.entries.length - 1

              const bg = isFav ? 'rgba(251,191,36,0.07)' : zs ? zs.bg : 'transparent'
              const borderLeft = isFav
                ? '2px solid rgba(251,191,36,0.55)'
                : zs && !zs.dim ? `2px solid ${zs.border}` : '2px solid transparent'

              return (
                <div key={entry.teamId || entry.abbreviation} style={{
                  display: 'grid', gridTemplateColumns: gridCols,
                  gap: '0 4px', padding: '5px 6px', borderRadius: '7px',
                  background: bg, borderLeft,
                  borderBottom: showSep ? '1px solid rgba(255,255,255,0.07)' : 'none',
                  opacity: (!isFav && zone === 'eliminated') ? 0.45 : 1,
                  alignItems: 'center',
                  outline: isFav ? '1px solid rgba(251,191,36,0.15)' : 'none',
                }}>
                  {/* Team */}
                  <button
                    onClick={() => entry.teamId && onTeamClick?.(entry.teamId, entry.name ?? entry.abbreviation, entry.flagEmoji)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '5px', minWidth: 0,
                      background: 'none', border: 'none', padding: 0,
                      cursor: entry.teamId && onTeamClick ? 'pointer' : 'default',
                      fontFamily: 'inherit', textAlign: 'left',
                    }}
                  >
                    {entry.flagEmoji === '🏳️' && entry.teamLogo
                      ? <img src={entry.teamLogo} alt={entry.abbreviation} style={{ width: '16px', height: '16px', objectFit: 'contain', flexShrink: 0 }} />
                      : <span style={{ fontSize: '13px', flexShrink: 0 }}>{entry.flagEmoji}</span>
                    }
                    <span style={{
                      fontSize: '11px',
                      fontWeight: isFav || zone === 'champions' || zone === 'advance' ? 700 : 500,
                      color: isFav ? 'rgba(251,191,36,0.95)' : zone === 'champions' || zone === 'advance' ? '#fff' : zone === 'bubble' ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.6)',
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                      {entry.abbreviation}
                    </span>
                  </button>

                  {isSoccer && <>
                    <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.55)', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{entry.played}</span>
                    <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.7)', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{entry.w}</span>
                    <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.55)', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{entry.d}</span>
                    <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.55)', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{entry.l}</span>
                    <span style={{ fontSize: '11px', color: entry.gd > 0 ? 'rgba(74,222,128,0.85)' : entry.gd < 0 ? 'rgba(239,68,68,0.7)' : 'rgba(255,255,255,0.45)', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{fmtGD(entry.gd)}</span>
                    <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.55)', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{entry.gf}</span>
                    <span style={{ fontSize: '12px', fontWeight: 800, color: zone === 'champions' ? 'rgba(147,197,253,0.95)' : zone === 'advance' ? 'rgba(74,222,128,0.95)' : '#fff', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{entry.pts}</span>
                  </>}

                  {isHockey && <>
                    <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.55)', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{entry.played}</span>
                    <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.7)', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{entry.w}</span>
                    <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.55)', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{entry.l}</span>
                    <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.45)', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{entry.d}</span>
                    <span style={{ fontSize: '12px', fontWeight: 800, color: '#fff', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{entry.pts}</span>
                  </>}

                  {isWLPct && <>
                    <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.7)', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{entry.w}</span>
                    <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.55)', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{entry.l}</span>
                    <span style={{ fontSize: '12px', fontWeight: 800, color: '#fff', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{fmtPct(entry.w, entry.l)}</span>
                  </>}
                </div>
              )
            })}
          </div>
        </div>
      ))}

      {/* Dynamic legend — only shows zones actually present in the data */}
      {zonesPresent.size > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 14px', paddingLeft: '4px', paddingBottom: '4px' }}>
          {legendOrder.filter(z => zonesPresent.has(z)).map(z => (
            <div key={z} style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              {z === 'eliminated'
                ? <span style={{ fontSize: '9px', color: 'rgba(255,255,255,0.2)' }}>· Eliminated at 50% opacity</span>
                : <>
                    <div style={{ width: '8px', height: '8px', borderRadius: '2px', background: ZONE[z].border, opacity: 0.7 }} />
                    <span style={{ fontSize: '9px', color: 'rgba(255,255,255,0.35)' }}>{ZONE[z].label}</span>
                  </>
              }
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
