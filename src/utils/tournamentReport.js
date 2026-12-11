import * as XLSX from 'xlsx'
import { computeStandings, computeTopScorers, computeTopAssists } from '../hooks/useFixtures'

export function downloadTournamentReport(teams, players, fixtures) {
    const teamById = Object.fromEntries(teams.map((t) => [t.id, t]))
    const standings = computeStandings(teams, fixtures)
    const topScorers = computeTopScorers(players, fixtures) // full sorted list, not sliced
    const topAssists = computeTopAssists(players, fixtures)

    const goalsByPlayerId = Object.fromEntries(topScorers.map((r) => [r.player.id, r.goals]))
    const assistsByPlayerId = Object.fromEntries(topAssists.map((r) => [r.player.id, r.assists]))

    // ---- Players: every player, with team, price, goals, assists ----
    const playersRows = [...players]
        .sort((a, b) => (goalsByPlayerId[b.id] || 0) - (goalsByPlayerId[a.id] || 0))
        .map((p) => {
            const team = p.soldTo ? teamById[p.soldTo] : null
            return {
                Name: p.name,
                'Jersey #': p.jerseyNo ?? '',
                Position: p.position,
                Team: team?.name ?? '',
                Status: p.status,
                'Base Price': p.basePrice ?? '',
                'Sold Price': p.soldPrice ?? '',
                Marquee: p.isMarquee ? 'Yes' : '',
                Goals: goalsByPlayerId[p.id] || 0,
                Assists: assistsByPlayerId[p.id] || 0
            }
        })
    const playersSheet = XLSX.utils.json_to_sheet(playersRows)
    playersSheet['!cols'] = [
        { wch: 22 },
        { wch: 8 },
        { wch: 10 },
        { wch: 20 },
        { wch: 10 },
        { wch: 10 },
        { wch: 10 },
        { wch: 9 },
        { wch: 7 },
        { wch: 8 }
    ]

    // ---- Standings ----
    const standingsRows = standings.map((row, i) => ({
        Pos: i + 1,
        Team: row.team.name,
        P: row.played,
        W: row.won,
        D: row.drawn,
        L: row.lost,
        GF: row.gf,
        GA: row.ga,
        GD: row.gd,
        Pts: row.points
    }))
    const standingsSheet = XLSX.utils.json_to_sheet(standingsRows)

    // ---- Top Scorers (full list) ----
    const scorersRows = topScorers.map((r, i) => ({
        Rank: i + 1,
        Player: r.player.name,
        Team: r.player.soldTo ? teamById[r.player.soldTo]?.name ?? '' : '',
        Goals: r.goals
    }))
    const scorersSheet = XLSX.utils.json_to_sheet(scorersRows)

    // ---- Top Assists (full list) ----
    const assistsRows = topAssists.map((r, i) => ({
        Rank: i + 1,
        Player: r.player.name,
        Team: r.player.soldTo ? teamById[r.player.soldTo]?.name ?? '' : '',
        Assists: r.assists
    }))
    const assistsSheet = XLSX.utils.json_to_sheet(assistsRows)

    // ---- Fixtures: every match, scorers/assists/own-goals summarized as text ----
    const playerName = (id) => players.find((p) => p.id === id)?.name ?? ''
    const summarize = (list, countField) =>
        (list || [])
            .map((e) => `${playerName(e.playerId)}${e[countField] > 1 ? ` x${e[countField]}` : ''}`)
            .join(', ')

    const fixturesRows = [...fixtures]
        .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
        .map((f) => {
            const a = teamById[f.teamA]
            const b = teamById[f.teamB]
            const scorersA = (f.scorers || []).filter((s) => s.team === 'A')
            const scorersB = (f.scorers || []).filter((s) => s.team === 'B')
            const assistsA = (f.assists || []).filter((x) => x.team === 'A')
            const assistsB = (f.assists || []).filter((x) => x.team === 'B')
            const ogBenefitingA = f.ownGoals?.A ? f.ownGoals.A : ''
            const ogBenefitingB = f.ownGoals?.B ? f.ownGoals.B : ''
            return {
                Round: f.round || '',
                Date: f.date || '',
                Time: f.time || '',
                Venue: f.venue || '',
                'Team A': a?.name ?? '',
                'Team B': b?.name ?? '',
                'Score A': f.scoreA ?? '',
                'Score B': f.scoreB ?? '',
                Status: f.status,
                'Scorers A': summarize(scorersA, 'goals'),
                'Scorers B': summarize(scorersB, 'goals'),
                'Assists A': summarize(assistsA, 'assists'),
                'Assists B': summarize(assistsB, 'assists'),
                'Own Goals (credited to A)': ogBenefitingA,
                'Own Goals (credited to B)': ogBenefitingB
            }
        })
    const fixturesSheet = XLSX.utils.json_to_sheet(fixturesRows)
    fixturesSheet['!cols'] = [
        { wch: 14 }, { wch: 12 }, { wch: 8 }, { wch: 16 }, { wch: 18 }, { wch: 18 },
        { wch: 8 }, { wch: 8 }, { wch: 11 }, { wch: 24 }, { wch: 24 }, { wch: 24 },
        { wch: 24 }, { wch: 22 }, { wch: 22 }
    ]

    const date = new Date()
    const dateString = date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    })
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, playersSheet, 'Players')
    XLSX.utils.book_append_sheet(wb, standingsSheet, 'Standings')
    XLSX.utils.book_append_sheet(wb, scorersSheet, 'Top Scorers')
    XLSX.utils.book_append_sheet(wb, assistsSheet, 'Top Assists')
    XLSX.utils.book_append_sheet(wb, fixturesSheet, 'Fixtures')
    XLSX.writeFile(wb, 'tournament-report_' + dateString + '.xlsx')
}