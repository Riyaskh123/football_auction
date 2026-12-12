import { useNavigate } from 'react-router-dom'
import { useAuctionData } from '../hooks/useAuctionData'
import { useFixtures } from '../hooks/useFixtures'
import { useBroadcast, useTimerDisplay, formatClock } from '../hooks/useBroadcast'

export default function BroadcastControl() {
//   const navigate = useNavigate()
//   if (!localStorage.getItem('islogged')) {
//     navigate('/')
//   }

  const { teams, players, loading: dataLoading } = useAuctionData()
  const { fixtures, loading: fixturesLoading } = useFixtures()
  const { broadcast, loading: broadcastLoading, actions } = useBroadcast()
  const elapsed = useTimerDisplay(broadcast)

  const loading = dataLoading || fixturesLoading || broadcastLoading
  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-floodlight/40">Connecting…</div>
  }

  const teamById = Object.fromEntries(teams.map((t) => [t.id, t]))
  const selectedFixture = fixtures.find((f) => f.id === broadcast.fixtureId) || null
  const teamA = selectedFixture ? teamById[selectedFixture.teamA] : null
  const teamB = selectedFixture ? teamById[selectedFixture.teamB] : null

  const overlayUrl = '/obs/overlay'
  const overlayFullUrl = typeof window !== 'undefined' ? `${window.location.origin}${overlayUrl}` : overlayUrl

  const viewOptions = [
    { key: 'none', label: 'Hide overlay' },
    { key: 'scoreboard', label: 'Scoreboard + timer' },
    { key: 'lineupA', label: `${teamA?.name || 'Team A'} lineup` },
    { key: 'lineupB', label: `${teamB?.name || 'Team B'} lineup` },
    { key: 'formationA', label: `${teamA?.name || 'Team A'} formation` },
    { key: 'formationB', label: `${teamB?.name || 'Team B'} formation` }
  ]

  return (
    <div className="min-h-screen  px-4 md:px-8 py-6 max-w-5xl mx-auto flex flex-col gap-6">
      <div>
        <p className="tracking-[0.3em] text-gold text-xs font-semibold">BROADCAST</p>
        <h1 className="font-display text-2xl md:text-3xl tracking-wide">STREAM CONTROL</h1>
        <p className="text-floodlight/50 text-sm mt-1">
          Controls what shows on the OBS overlay — nothing here is visible to viewers directly.
        </p>
      </div>

      {/* fixture picker */}
      <div className="rounded-2xl border border-pitch-line bg-pitch-800/50 p-5 flex flex-col gap-3">
        <p className="text-xs tracking-widest text-floodlight/40">MATCH</p>
        <select
          value={broadcast.fixtureId || ''}
          onChange={(e) => actions.setFixture(e.target.value)}
          className="px-3 py-2.5 rounded-lg bg-pitch-950 border border-pitch-line text-sm"
        >
          <option value="">Select fixture</option>
          {fixtures.filter(f => f.status == "live").map((f) => {
            const a = teamById[f.teamA]
            const b = teamById[f.teamB]
            return (
              <option key={f.id} value={f.id}>
                {a?.name ?? '—'} vs {b?.name ?? '—'} {f.round ? `(${f.round})` : ''}
              </option>
            )
          })}
        </select>
      </div>

      {/* timer */}
      <div className="rounded-2xl border border-pitch-line bg-pitch-800/50 p-5 flex flex-col items-center gap-4">
        <p className="text-xs tracking-widest text-floodlight/40">MATCH TIMER</p>
        <span className="font-mono text-5xl text-gold tabular">{formatClock(elapsed)}</span>
        <div className="flex gap-2">
          <button
            onClick={() => actions.setHalf(1)}
            className={`px-3 py-1.5 rounded-lg text-xs border ${
              broadcast.half === 1 ? 'border-gold text-gold bg-gold/10' : 'border-pitch-line text-floodlight/50'
            }`}
          >
            1st Half
          </button>
          <button
            onClick={() => actions.setHalf(2)}
            className={`px-3 py-1.5 rounded-lg text-xs border ${
              broadcast.half === 2 ? 'border-gold text-gold bg-gold/10' : 'border-pitch-line text-floodlight/50'
            }`}
          >
            2nd Half
          </button>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {!broadcast.timerRunning ? (
            <button
              onClick={() => actions.startTimer()}
              className="px-5 py-2.5 rounded-xl bg-gold text-pitch-950 text-sm font-semibold hover:bg-gold-light transition-colors"
            >
              Start
            </button>
          ) : (
            <button
              onClick={() => actions.pauseTimer(elapsed)}
              className="px-5 py-2.5 rounded-xl bg-pitch-700 border border-gold/50 text-gold text-sm font-semibold hover:bg-pitch-600 transition-colors"
            >
              Pause
            </button>
          )}
          <button
            onClick={() => actions.resetTimer()}
            className="px-5 py-2.5 rounded-xl border border-live/50 text-live text-sm font-semibold hover:bg-live/10 transition-colors"
          >
            Reset
          </button>
          <button
            onClick={() => actions.adjustTimer(-60, elapsed)}
            disabled={broadcast.timerRunning}
            className="px-3 py-2.5 rounded-xl border border-pitch-line text-sm disabled:opacity-30"
          >
            −1 min
          </button>
          <button
            onClick={() => actions.adjustTimer(60, elapsed)}
            disabled={broadcast.timerRunning}
            className="px-3 py-2.5 rounded-xl border border-pitch-line text-sm disabled:opacity-30"
          >
            +1 min
          </button>
        </div>
        {broadcast.timerRunning && (
          <p className="text-[11px] text-floodlight/30">Pause the timer before adjusting it manually.</p>
        )}
      </div>

      {/* view selector */}
      <div className="rounded-2xl border border-pitch-line bg-pitch-800/50 p-5 flex flex-col gap-3">
        <p className="text-xs tracking-widest text-floodlight/40">SHOW ON STREAM</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {viewOptions.map((opt) => (
            <button
              key={opt.key}
              onClick={() => actions.setActiveView(opt.key)}
              disabled={!selectedFixture && opt.key !== 'none'}
              className={`px-4 py-3 rounded-xl border text-sm font-semibold transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${
                broadcast.activeView === opt.key
                  ? 'border-gold bg-gold/10 text-gold'
                  : 'border-pitch-line text-floodlight/60 hover:border-floodlight/30'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {!selectedFixture && (
          <p className="text-[11px] text-floodlight/30">Select a match above before switching overlays.</p>
        )}
      </div>

      {/* live preview */}
      {/* <div className="rounded-2xl border border-pitch-line bg-pitch-800/30 p-3">
        <p className="text-xs tracking-widest text-floodlight/40 mb-2">LIVE PREVIEW — what OBS shows right now</p>
        <div
          className="rounded-lg overflow-hidden"
          style={{
            backgroundImage:
              'repeating-conic-gradient(#2a2a2a 0% 25%, #3a3a3a 0% 50%)',
            backgroundSize: '20px 20px'
          }}
        >
          <iframe src={overlayUrl} title="OBS overlay preview" className="w-full h-[420px] border-0" />
        </div>
        <p className="text-xs text-floodlight/30 mt-2 break-all">
          OBS Browser Source URL: <span className="text-gold">{overlayFullUrl}</span>
        </p>
      </div> */}
    </div>
  )
}