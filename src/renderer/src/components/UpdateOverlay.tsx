interface DownloadProgress {
  percent: number
  bytesPerSecond: number
  transferred: number
  total: number
}

function formatBytes(n: number) {
  if (n >= 1e6) return `${(n / 1e6).toFixed(0)} MB`
  return `${(n / 1e3).toFixed(0)} KB`
}

export default function UpdateOverlay({
  version,
  progress,
  onCancel,
  onRestart,
}: {
  version: string
  progress: DownloadProgress | null
  onCancel: () => void
  onRestart: () => void
}) {
  const pct = progress ? Math.round(progress.percent) : 0
  const done = progress?.percent === 100

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 10000,
      background: 'rgba(6,6,10,0.88)',
      backdropFilter: 'blur(28px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{
        width: 300, padding: '28px 28px 24px',
        background: 'rgba(16,18,26,0.98)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 16,
        boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
        display: 'flex', flexDirection: 'column', gap: 16,
      }}>
        {done ? (
          <>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>🏟️</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginBottom: 4 }}>
                Sportsball v{version} ready
              </div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>
                Restart to apply the update
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={onCancel}
                style={{
                  flex: 1, padding: '8px 0', borderRadius: 8,
                  background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)',
                  color: 'rgba(255,255,255,0.55)', fontSize: 12, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit',
                }}
              >
                Later
              </button>
              <button
                onClick={onRestart}
                style={{
                  flex: 2, padding: '8px 0', borderRadius: 8,
                  background: 'rgba(74,222,128,0.9)', border: 'none',
                  color: '#0a0f0a', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
                }}
              >
                Restart & update
              </button>
            </div>
          </>
        ) : (
          <>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>⬇️</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#fff', marginBottom: 4 }}>
                Updating to v{version}
              </div>
              {progress && (
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>
                  {formatBytes(progress.transferred)} / {formatBytes(progress.total)} · {Math.round(progress.bytesPerSecond / 1e3)} KB/s
                </div>
              )}
            </div>
            <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 4, height: 4, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${pct}%`, background: 'rgba(74,222,128,0.9)', borderRadius: 4, transition: 'width 0.3s ease' }} />
            </div>
            <button
              onClick={onCancel}
              style={{
                padding: '7px 0', borderRadius: 8,
                background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
                color: 'rgba(255,255,255,0.4)', fontSize: 11, cursor: 'pointer', fontFamily: 'inherit',
              }}
            >
              Cancel
            </button>
          </>
        )}
      </div>
    </div>
  )
}
