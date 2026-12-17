import { useEffect, useState } from 'react'
import { doc, onSnapshot, collection } from 'firebase/firestore'
import { db } from '../firebase'
import { useTimerDisplay, formatClock } from '../hooks/useBroadcast'
import logo from '../assets/logo.png';
import pitchImage from '../assets/Football-Pitch.png'

function useBroadcastLive() {
    const [broadcast, setBroadcast] = useState(null)
    const [fixture, setFixture] = useState(null)
    const [teams, setTeams] = useState({})
    const [players, setPlayers] = useState([])
    const [ready, setReady] = useState(false)

    useEffect(() => {
        const unsub = onSnapshot(doc(db, 'broadcast', 'live'), (snap) => {
            setBroadcast(snap.exists() ? snap.data() : null)
            setReady(true)
        })
        return () => unsub()
    }, [])

    useEffect(() => {
        if (!broadcast?.fixtureId) {
            setFixture(null)
            return
        }
        const unsub = onSnapshot(doc(db, 'fixtures', broadcast.fixtureId), (snap) => {
            setFixture(snap.exists() ? { id: snap.id, ...snap.data() } : null)
        })
        return () => unsub()
    }, [broadcast?.fixtureId])

    useEffect(() => {
        const unsub = onSnapshot(collection(db, 'teams'), (snap) => {
            setTeams(Object.fromEntries(snap.docs.map((d) => [d.id, { id: d.id, ...d.data() }])))
        })
        return () => unsub()
    }, [])

    useEffect(() => {
        const unsub = onSnapshot(collection(db, 'players'), (snap) => {
            setPlayers(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
        })
        return () => unsub()
    }, [])

    return { broadcast, fixture, teams, players, loading: !ready }
}

function ScoreboardView({ fixture, teamA, teamB, elapsed, half }) {
    const scoreA = fixture.scoreA ?? 0
    const scoreB = fixture.scoreB ?? 0
    return (
        <div className="relative w-screen h-screen flex flex-col items-start p-5 gap-2 bg-transparent">
            <div
                className="relative flex items-stretch rounded-xl overflow-hidden border border-gold/40 shadow-2xl"
                style={{ backgroundColor: 'rgba(10,22,18,0.88)' }}
            >
                <div className="flex items-center gap-3 px-3 py-1">
                    {teamA && <img src={teamA.logoUrl} alt={teamA.name} className="w-8 h-8 rounded-full" />}
                    <span className="text-white font-display text-md tracking-wide whitespace-nowrap">
                        {teamA?.shortName || teamA?.name || '—'}
                    </span>
                </div>
                <div className="flex items-center gap-3 px-3 py-1 bg-gold">
                    <span className="font-mono text-2xl font-extrabold text-pitch-950 tabular">{scoreA}</span>
                    <span className="text-pitch-950/40 text-sm">–</span>
                    <span className="font-mono text-2xl font-extrabold text-pitch-950 tabular">{scoreB}</span>
                </div>
                <div className="flex items-center gap-3 px-5 py-1">
                    <span className="text-white font-display text-md tracking-wide whitespace-nowrap">
                        {teamB?.shortName || teamB?.name || '—'}
                    </span>
                    {teamB && <img src={teamB.logoUrl} alt={teamB.name} className="w-8 h-8 rounded-full" />}
                </div>

                <div
                    className="flex flex-col items-center gap-0 border border-gold/30"
                    style={{ backgroundColor: 'rgba(10,22,18,0.85)' }}
                >
                    <span className="text-[8px] text-floodlight/100 tracking-widest">{half === 2 ? '2ND HALF' : '1ST HALF'}</span>
                    <span className="font-mono text-sm text-gold tabular font-bold">{formatClock(elapsed)}</span>
                    <div className="flex items-center gap-1.5 px-3 bg-live">
                        <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                        <span className="text-white text-[9px] font-bold tracking-widest">LIVE</span>
                    </div>
                </div>
            </div>
            <h3 className='absolute top-8 right-5 font-display text-2xl tracking-wide whitespace-nowrap text-white animate-bounce'>KPL 2026</h3>
        </div>
    )
}

function LineupView({ team, squad }) {
    return (
        <div className="w-screen h-screen flex items-center justify-center bg-transparent">
            <div
                className="w-[600px] rounded-2xl overflow-hidden border border-gold/40 shadow-2xl backdrop-blur-sm"
                style={{ backgroundColor: 'rgba(10,22,18,0.8)' }}
            >
                <div className="flex items-center gap-3 px-5 py-4 border-b bg-gold/70">
                    {team && <img src={team.logoUrl} alt={team.name} className="w-10 h-10 rounded-full" />}
                    <span className="text-white font-display text-xl tracking-wide">{team?.name ?? '—'}</span>
                </div>
                <div className="flex flex-col divide-y divide-white/10 max-h-[70vh] overflow-hidden">
                    {squad.length === 0 ? (
                        <p className="text-white/40 text-sm px-5 py-6 text-center">No squad yet</p>
                    ) : (
                        squad.map((p, i) => (
                            <div
                                key={p.id}
                                className="flex items-center gap-3 px-5 py-2.5 opacity-0 animate-fade-up"
                                style={{ animationDelay: `${i * 150}ms` }}
                            >
                                <img src={p.photoUrl} alt={p.name} className="w-12 h-12 rounded object-cover" />
                                <span className="text-white text-sm font-semibold flex-1 truncate">{p.name}</span>
                                <span className="text-white/80 text-lg">{p.position}</span>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    )
}



// Approximate trapezoid corners of the GREEN PITCH *within* the image, as
// percentages of the image's own width/height (not the screen). These are
// eyeballed from the reference image — if players don't line up with the
// actual pitch lines once you add your real file, nudge these six numbers:
// open the image in an editor, check where the four trapezoid corners sit
// as a % of the image's total width/height, and adjust to match.
const PITCH_SHAPE = {
  topY: 10, // far goal line, % down from top of image
  bottomY: 80, // near goal line, % down from top of image
  topLeftX: 17, // far-left corner, % across
  topRightX: 76, // far-right corner, % across
  bottomLeftX: 10, // near-left corner, % across
  bottomRightX: 82 // near-right corner, % across
}

// t = 0 at the far end (top of image), 1 at the near end (bottom of image).
// Linearly interpolates the pitch's left/right edges and vertical position
// at that depth, so a row "automatically" sits at the correct width for
// wherever it is on the trapezoid.
function edgesAt(t) {
  return {
    leftX: PITCH_SHAPE.topLeftX + t * (PITCH_SHAPE.bottomLeftX - PITCH_SHAPE.topLeftX),
    rightX: PITCH_SHAPE.topRightX + t * (PITCH_SHAPE.bottomRightX - PITCH_SHAPE.topRightX),
    topY: PITCH_SHAPE.topY + t * (PITCH_SHAPE.bottomY - PITCH_SHAPE.topY)
  }
}

// Spaces `players` evenly across the pitch's width at depth t, inset a bit
// from the touchlines so nobody sits exactly on the edge.
function placeRow(players, t, inset = 0.14) {
  const { leftX, rightX, topY } = edgesAt(t)
  const width = rightX - leftX
  const left = leftX + width * inset
  const right = rightX - width * inset
  const n = players.length
  return players.map((p, i) => ({
    player: p,
    xPct: n === 1 ? (left + right) / 2 : left + ((right - left) * i) / (n - 1),
    yPct: topY
  }))
}

function PlayerToken({ player, xPct, yPct, delay }) {
  return (
    <div
      className="absolute flex flex-col items-center gap-1 opacity-0 animate-fade-up"
      style={{
        left: `${xPct}%`,
        top: `${yPct}%`,
        transform: 'translate(-50%, -50%)',
        animationDelay: `${delay}ms`
      }}
    >
      <img
        src={player.photoUrl}
        alt={player.name}
        className="w-16 h-16 rounded-full border-2 border-white object-cover shadow-lg"
      />
      <span className="text-white text-[11px] font-semibold px-2 py-0.5 rounded bg-black/60 whitespace-nowrap">
        {player.name}
      </span>
    </div>
  )
}

function FormationView({ team, squad, subtitle, pitchImageSrc }) {
  const gk = squad.filter((p) => p.position === 'GK').slice(0, 1)
  const def = squad.filter((p) => p.position === 'DEF').slice(0, 5)
  const fwd = squad.filter((p) => p.position === 'FWD').slice(0, 5)

  // Depth (t) for each line: forwards near the far box, defenders near the
  // own box, keeper right in front of the own goal. Tune these three
  // numbers if your lines look too bunched or too spread vertically.
  const placed = [...placeRow(fwd, 0.18), ...placeRow(def, 0.62), ...placeRow(gk, 0.9, 1)]

  return (
    <div className="w-screen h-screen flex items-center justify-center bg-transparent">
      <div className="flex flex-col items-center w-[78%]">
        <div className="relative w-full">
          <img
            src={pitchImageSrc || pitchImage}
            alt="Pitch"
            className="w-full h-auto block select-none pointer-events-none"
            draggable={false}
          />
          <div className="absolute inset-0">
            {placed.map(({ player, xPct, yPct }, i) => (
              <PlayerToken key={player.id} player={player} xPct={xPct} yPct={yPct} delay={i * 130} />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-5 mt-0 px-4 py-2.5 rounded-lg bg-black/70 border border-white/10 w-fit">
          {team && <img src={team.logoUrl} alt={team.name} className="w-9 h-9 rounded-full" />}
          <div className="flex flex-col leading-tight">
            <span className="text-white font-display text-base tracking-wide">{team?.name ?? '—'}</span>
            {subtitle && <span className="text-white/50 text-[11px]">{subtitle}</span>}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function OBSOverlay() {
    useEffect(() => {
        document.documentElement.style.background = 'transparent'
        document.body.style.background = 'transparent'
        document.body.style.overflow = 'hidden'
        return () => {
            document.documentElement.style.background = ''
            document.body.style.background = ''
            document.body.style.overflow = ''
        }
    }, [])

    const { broadcast, fixture, teams, players, loading } = useBroadcastLive()
    const elapsed = useTimerDisplay(broadcast)

    if (loading || !broadcast || broadcast.activeView === 'none' || !fixture) {
        return <div className="w-screen h-screen bg-transparent flex items-center justify-center" >
            <img src={logo} alt="logo" className='w-[200px] h-[200px] animate-bounce opacity-50'  />
        </div>
    }

    const teamA = teams[fixture.teamA]
    const teamB = teams[fixture.teamB]
    const squadA = players.filter((p) => p.soldTo === fixture.teamA)
    const squadB = players.filter((p) => p.soldTo === fixture.teamB)

    switch (broadcast.activeView) {
        case 'scoreboard':
            return <ScoreboardView fixture={fixture} teamA={teamA} teamB={teamB} elapsed={elapsed} half={broadcast.half} />
        case 'lineupA':
            return <LineupView team={teamA} squad={squadA} />
        case 'lineupB':
            return <LineupView team={teamB} squad={squadB} />
        case 'formationA':
            return <FormationView team={teamA} squad={squadA} />
        case 'formationB':
            return <FormationView team={teamB} squad={squadB} />
        default:
            return <div className="w-screen h-screen bg-transparent" />
    }
}