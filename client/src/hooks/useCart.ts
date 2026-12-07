import { useCallback, useEffect, useRef, useState } from 'react'
import type { CartItem } from '../types.ts'
import { cartProvider } from '../api/cartProvider.ts'
import { usePersistentState } from './usePersistentState.ts'

/** The connection to the user's grocery cart, plus the UI state around it (panel, notices). */
export function useCart() {
  const [connected, setConnected] = usePersistentState('tastyly.cartConnected', false)
  const [items, setItems] = useState<CartItem[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  // What the user tried to add before connecting; it goes in as soon as they connect
  const [pending, setPending] = useState<CartItem[]>([])
  const noticeTimer = useRef<number | undefined>(undefined)

  const flash = useCallback((message: string) => {
    setNotice(message)
    window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setNotice(null), 3000)
  }, [])

  /** Run a cart operation that returns the whole cart; keeps busy/error state in sync. */
  const run = useCallback(async (op: () => Promise<CartItem[]>) => {
    setBusy(true)
    setError(null)
    try {
      setItems(await op())
      return true
    } catch (e) {
      setError((e as Error).message)
      return false
    } finally {
      setBusy(false)
    }
  }, [])

  const addedMessage = (n: number) => `🛒 Added ${n} item${n === 1 ? '' : 's'} to your ${cartProvider.storeName} cart`

  // Load the cart once on start if the user connected in an earlier visit
  useEffect(() => {
    if (connected) void run(() => cartProvider.getItems())
  }, []) // on start only, on purpose

  const add = async (toAdd: CartItem[]) => {
    if (toAdd.length === 0) return
    if (!connected) {
      setPending(toAdd)
      setIsOpen(true)
      return
    }
    if (await run(() => cartProvider.addItems(toAdd))) flash(addedMessage(toAdd.length))
  }

  const connect = async () => {
    const ok = await run(async () => {
      await cartProvider.connect()
      return pending.length ? cartProvider.addItems(pending) : cartProvider.getItems()
    })
    if (!ok) return
    setConnected(true)
    if (pending.length) flash(addedMessage(pending.length))
    setPending([])
  }

  const disconnect = async () => {
    try {
      await cartProvider.disconnect()
    } catch (e) {
      setError((e as Error).message)
      return
    }
    setConnected(false)
    setItems([])
  }

  return {
    storeName: cartProvider.storeName,
    demo: cartProvider.demo,
    connected, items, busy, error, pending, notice, isOpen,
    open: () => setIsOpen(true),
    close: () => { setIsOpen(false); setPending([]) },
    add, connect, disconnect,
    remove: (id: string) => run(() => cartProvider.removeItem(id)),
    clear: () => run(() => cartProvider.clear()),
  }
}

export type Cart = ReturnType<typeof useCart>
