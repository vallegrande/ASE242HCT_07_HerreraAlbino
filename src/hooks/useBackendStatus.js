import { request } from '../services/http'
import { usePolling } from './usePolling'

const CHECK_EVERY_MS = 10000

export function useBackendStatus() {
  const { data, error } = usePolling(() => request('/v3/api-docs'), CHECK_EVERY_MS)
  return Boolean(data) && !error
}
