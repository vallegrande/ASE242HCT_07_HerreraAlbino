import { request } from './http'

export async function loadAdmissionDashboard() {
  const { detail, coverage, source } = await request('/api/dashboard')
  if (!Array.isArray(detail) || !Array.isArray(coverage)) {
    throw new Error('La API de Gold devolvió un formato inesperado. Verifica la respuesta de /api/dashboard.')
  }
  return { detail, coverage, source }
}
