import { useCallback, useEffect, useState } from 'react'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../firebase'

// Reads teams + players ONCE (not a live listener). Use this on public,
// high-traffic, read-only pages (Results, Player List, Tournament Summary)
// instead of useAuctionData(), which keeps an onSnapshot listener open and
// bills its full initial result set on every single page load.
//
// Pass a refresh() call to re-fetch on demand (e.g. a "Refresh" button) —
// far cheaper than real-time for pages spectators just glance at.
export function useAuctionDataOnce() {
    const [teams, setTeams] = useState([])
    const [players, setPlayers] = useState([])
    const [loading, setLoading] = useState(true)

    const refresh = useCallback(async () => {
        setLoading(true)
        const [teamsSnap, playersSnap] = await Promise.all([
            getDocs(collection(db, 'teams')),
            getDocs(collection(db, 'players'))
        ])
        setTeams(teamsSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setPlayers(playersSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setLoading(false)
    }, [])

    useEffect(() => {
        refresh()
    }, [refresh])

    return { teams, players, loading, refresh }
}

// Same idea for fixtures.
export function useFixturesOnce() {
    const [fixtures, setFixtures] = useState([])
    const [loading, setLoading] = useState(true)

    const refresh = useCallback(async () => {
        setLoading(true)
        const snap = await getDocs(collection(db, 'fixtures'))
        setFixtures(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setLoading(false)
    }, [])

    useEffect(() => {
        refresh()
    }, [refresh])

    return { fixtures, loading, refresh }
}