import { useEffect, useState } from 'react'
import { doc, onSnapshot, collection } from 'firebase/firestore'
import { db } from '../firebase'
import { useTimerDisplay, formatClock } from '../hooks/useBroadcast'
import logo from '../assets/logo.png';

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

// Auto-arranges the squad into a GK / DEF / MID / FWD pitch formation based
// on each player's recorded position — no manual formation editor needed.
function FormationView({ team, squad }) {
    const gk = squad.filter((p) => p.position === 'GK').slice(0, 1)
    const def = squad.filter((p) => p.position === 'DEF').slice(0, 5)
    const fwd = squad.filter((p) => p.position === 'FWD').slice(0, 5)
    const rows = [fwd, def, gk].filter((r) => r.length > 0) // top (attack) to bottom (GK)

    return (
        <div className="w-screen h-screen flex items-center justify-center bg-transparent">
            <div
                className="relative w-[500px] h-[650px] rounded-2xl overflow-hidden border-4 border-white/20 shadow-2xl"
                style={{ background: 'linear-gradient(180deg, #1a5c33cc, #0d3a20cc)' }}
            >
                {/* pitch markings */}
                <div className="absolute inset-4 border-2 border-white/25 rounded-lg pointer-events-none" />
                <div className="absolute left-1/2 top-1/2 w-24 h-24 -ml-12 -mt-12 rounded-full border-2 border-white/25 pointer-events-none" />
                <div className="absolute left-0 right-0 top-1/2 h-0.5 bg-white/25 pointer-events-none" />

                {/* team badge */}
                <div
                    className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-1.5 rounded-full"
                    style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
                >
                    {team && <img src={team.logoUrl} alt={team.name} className="w-6 h-6 rounded-full" />}
                    <span className="text-white font-display text-sm tracking-wide">{team?.name ?? '—'}</span>
                </div>

                <div className="relative h-full flex flex-col justify-between pt-24 gap-5 px-4">
                    {rows.map((row, ri) => (
                        <div key={ri} className={`flex justify-around items-center ${ri == 1 ? 'mt-[100px]' : 'mt-0'}`}>
                            {row.map((p, i) => (
                                <div
                                    key={p.id}
                                    className={`flex flex-col items-center gap-1 opacity-0 animate-fade-up ${ri == 0 && (i == 0 || i == (row.length - 1)) ? 'mt-[50px]' : ''} ${ri == 1 && (i == 0 || i == (row.length - 1)) ? '-mt-[150px]' : ''}`}
                                    style={{ animationDelay: `${ri * 220 + i * 130}ms`,flex: "1 1 0" }}
                                >
                                    <img
                                        src={p.photoUrl}
                                        alt={p.name}
                                        className="w-12 h-12 rounded-full border-2 border-white object-cover"
                                    />
                                    <span className="text-white text-[11px] font-semibold px-2 py-0.5 rounded bg-black/50 whitespace-nowrap">
                                        {p.name}
                                    </span>
                                </div>
                            ))}
                        </div>
                    ))}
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