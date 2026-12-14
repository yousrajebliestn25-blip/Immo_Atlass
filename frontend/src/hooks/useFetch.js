import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Minimal data-fetching hook: tracks loading/error, cancels stale requests,
 * and exposes `reload` plus `setData` for optimistic updates.
 *
 *   const { data, loading, error, reload } = useFetch((signal) => propertyService.search(filters, signal), [key])
 */
export function useFetch(fetcher, deps = [], { enabled = true, keepPrevious = true } = {}) {
  const [state, setState] = useState({ data: null, loading: enabled, error: null })
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    setState((s) => ({ data: keepPrevious ? s.data : null, loading: true, error: null }))
    fetcherRef
      .current(controller.signal)
      .then((data) => !controller.signal.aborted && setState({ data, loading: false, error: null }))
      .catch((error) => {
        if (controller.signal.aborted || error?.code === 'ERR_CANCELED') return
        setState((s) => ({ ...s, loading: false, error }))
      })
    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick, enabled])

  const reload = useCallback(() => setTick((t) => t + 1), [])
  const setData = useCallback((updater) => setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater })), [])

  return { ...state, reload, setData }
}

export function useDebounce(value, delay = 350) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}
