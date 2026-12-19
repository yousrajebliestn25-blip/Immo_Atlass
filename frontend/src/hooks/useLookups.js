import { useEffect, useState } from 'react'
import { lookupService } from '@/services'

// Module-level cache: cities and features rarely change during a session.
const cache = {}

function useCached(key, loader) {
  const [data, setData] = useState(cache[key] ?? [])
  useEffect(() => {
    if (cache[key]) return
    loader()
      .then((res) => {
        cache[key] = res.data
        setData(res.data)
      })
      .catch(() => {})
  }, [key, loader])
  return data
}

export const useCities = () => useCached('cities', lookupService.cities)
export const useFeatures = () => useCached('features', lookupService.features)
