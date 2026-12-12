import { useEffect, useState, useCallback } from 'react'
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase'

const BROADCAST_DOC = doc(db, 'broadcast', 'live')

const defaultBroadcast = {
  fixtureId: null,
  activeView: 'none', // none | scoreboard | lineupA | lineupB | formationA | formationB
  timerRunning: false,
  timerStartedAt: null, // Firestore timestamp of when it was last (re)started
  timerOffsetSeconds: 0, // accumulated elapsed time while paused
  half: 1
}

export function useBroadcast() {
  const [broadcast, setBroadcast] = useState(defaultBroadcast)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = onSnapshot(BROADCAST_DOC, (snap) => {
      setBroadcast(snap.exists() ? { ...defaultBroadcast, ...snap.data() } : defaultBroadcast)
      setLoading(false)
    })
    return () => unsub()
  }, [])

  const setFixture = useCallback(async (fixtureId) => {
    await setDoc(BROADCAST_DOC, { fixtureId: fixtureId || null }, { merge: true })
  }, [])

  const setActiveView = useCallback(async (view) => {
    await setDoc(BROADCAST_DOC, { activeView: view }, { merge: true })
  }, [])

  const startTimer = useCallback(async () => {
    await setDoc(BROADCAST_DOC, { timerRunning: true, timerStartedAt: serverTimestamp() }, { merge: true })
  }, [])

  // currentElapsedSeconds is computed client-side (see useTimerDisplay) and
  // passed in, since the server doesn't know wall-clock time without a round trip.
  const pauseTimer = useCallback(async (currentElapsedSeconds) => {
    await setDoc(
      BROADCAST_DOC,
      { timerRunning: false, timerOffsetSeconds: Math.max(0, currentElapsedSeconds), timerStartedAt: null },
      { merge: true }
    )
  }, [])

  const resetTimer = useCallback(async () => {
    await setDoc(
      BROADCAST_DOC,
      { timerRunning: false, timerOffsetSeconds: 0, timerStartedAt: null },
      { merge: true }
    )
  }, [])

  // Nudges the clock by deltaSeconds (e.g. +60 / -60 for a manual correction).
  // Only meaningful while paused — while running, pause first.
  const adjustTimer = useCallback(async (deltaSeconds, currentElapsedSeconds) => {
    await setDoc(
      BROADCAST_DOC,
      { timerOffsetSeconds: Math.max(0, currentElapsedSeconds + deltaSeconds) },
      { merge: true }
    )
  }, [])

  const setHalf = useCallback(async (half) => {
    await setDoc(BROADCAST_DOC, { half }, { merge: true })
  }, [])

  return {
    broadcast,
    loading,
    actions: { setFixture, setActiveView, startTimer, pauseTimer, resetTimer, adjustTimer, setHalf }
  }
}

// Shared by both the control page and the OBS overlay: computes the live
// elapsed seconds from timerOffsetSeconds + timerStartedAt, ticking locally
// every 500ms. Only a few Firestore writes happen per action (start/pause/
// reset/adjust) — the running clock itself never touches the network.
export function useTimerDisplay(broadcast) {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const compute = () => {
      const offset = broadcast?.timerOffsetSeconds || 0
      if (broadcast?.timerRunning && broadcast?.timerStartedAt) {
        const startedMs = broadcast.timerStartedAt.toMillis
          ? broadcast.timerStartedAt.toMillis()
          : Date.now()
        setElapsed(offset + (Date.now() - startedMs) / 1000)
      } else {
        setElapsed(offset)
      }
    }
    compute()
    const interval = setInterval(compute, 500)
    return () => clearInterval(interval)
  }, [broadcast])

  return elapsed
}

export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds))
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}