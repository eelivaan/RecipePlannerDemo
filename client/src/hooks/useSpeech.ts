import { useCallback, useEffect, useRef, useState } from 'react'

const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null

/**
 * Reads text aloud with the browser's built-in voices (Web Speech API, no account or key needed).
 * Text is passed as parts so the UI can highlight the part being read (`current`).
 */
export function useSpeech() {
  const [status, setStatus] = useState<'idle' | 'speaking' | 'paused'>('idle')
  const [current, setCurrent] = useState<number | null>(null)
  // Bumped for every new reading, so events from a cancelled one are ignored
  const run = useRef(0)

  const stop = useCallback(() => {
    run.current++
    synth?.cancel()
    setStatus('idle')
    setCurrent(null)
  }, [])

  const speak = useCallback((parts: string[], from = 0) => {
    if (!synth) return
    synth.cancel()
    synth.resume() // Chrome stays paused after cancel() if it was paused
    const id = ++run.current
    const queue = parts.slice(from)
    const finish = () => {
      if (run.current !== id) return
      setStatus('idle')
      setCurrent(null)
    }
    queue.forEach((text, k) => {
      const u = new SpeechSynthesisUtterance(text)
      u.lang = 'en-US'
      u.onstart = () => { if (run.current === id) setCurrent(from + k) }
      if (k === queue.length - 1) u.onend = finish
      u.onerror = (e) => { if (e.error !== 'interrupted' && e.error !== 'canceled') finish() }
      synth.speak(u)
    })
    setStatus('speaking')
    setCurrent(from)
  }, [])

  const pause = useCallback(() => { synth?.pause(); setStatus('paused') }, [])
  const resume = useCallback(() => { synth?.resume(); setStatus('speaking') }, [])

  // Stop talking when the component using it goes away (e.g. the recipe is closed)
  useEffect(() => () => { run.current++; synth?.cancel() }, [])

  return { supported: !!synth, status, current, speak, stop, pause, resume }
}
