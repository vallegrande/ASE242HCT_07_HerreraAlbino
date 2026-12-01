import {execFile} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {promisify} from 'node:util'

const gold = resolve(process.env.GOLD_DIR || 'runtime/jobs/transformacion-01/gold')
export const upstream = new URL(process.env.BACKEND_URL || 'http://127.0.0.1:8080')
if (!['localhost', '127.0.0.1'].includes(upstream.hostname) || upstream.protocol !== 'http:') {
  throw new Error('BACKEND_URL debe señalar tu backend HTTP local.')
}
const run = promisify(execFile)
const bucket = process.env.GOLD_S3_BUCKET?.trim()
const region = process.env.GOLD_S3_REGION || 'us-east-1'
const detailFile = 'ingreso_escuela_modalidad.csv'

async function readDetail() {
  if (!bucket) return readFile(resolve(gold, detailFile), 'utf8')
  try {
    const {stdout} = await run('aws', [
      's3', 'cp', 's3://' + bucket + '/gold/' + detailFile, '-',
      '--region', region, '--only-show-errors', '--no-progress',
    ], {timeout: 15000, maxBuffer: 8 * 1024 * 1024, windowsHide: true})
    return stdout
  } catch (error) {
    console.error(error.stderr?.trim() || error.code)
    throw new Error('No se pudo leer Gold de S3. Verifica AWS CLI, la sesión del laboratorio y el permiso s3:GetObject.')
  }
}

function parseCsv(source) {
  const rows = []; let row = [], field = '', quoted = false
  const input = source.replace(/^\uFEFF/, '')
  for (let i = 0; i < input.length; i++) {
    const char = input[i]
    if (char === '"' && quoted && input[i + 1] === '"') { field += '"'; i++; continue }
    if (char === '"') { quoted = !quoted; continue }
    if (!quoted && (char === ',' || char === '\n')) {
      row.push(field.replace(/\r$/, '')); field = ''
      if (char === '\n') { rows.push(row); row = [] }
    } else field += char
  }
  if (quoted) throw new Error('El CSV contiene comillas sin cerrar.')
  if (row.length || field) rows.push([...row, field.replace(/\r$/, '')])
  const headers = rows.shift() || []
  for (const expected of ['periodo', 'cod_escuela', 'nomb_escuela', 'cod_modalidad', 'nomb_modalidad', 'cant_vacantes', 'postulantes', 'ingresantes']) {
    if (!headers.includes(expected)) throw new Error('Falta la columna ' + expected + ' en Gold.')
  }
  return rows.filter(values => values.some(Boolean)).map(values => Object.fromEntries(
    headers.map((column, index) => [column, values[index] ?? ''])
  ))
}

async function sendDashboard(response) {
  const [indicator, detail] = await Promise.all([
    fetch(new URL('/api/gold/COBERTURA_VACANTES_PERIODO', upstream), {signal: AbortSignal.timeout(7000)}),
    readDetail(),
  ])
  if (!indicator.ok) throw new Error('El backend oficial respondió HTTP ' + indicator.status + '.')
  const periods = await indicator.json()
  if (!Array.isArray(periods)) throw new Error('El indicador Gold no tiene el formato esperado.')
  const rows = parseCsv(detail)
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.setHeader('Cache-Control', 'no-store')
  response.end(JSON.stringify({detail: rows, coverage: periods, source: bucket ? 's3' : 'local'}))
}

export async function dashboardMiddleware(request, response, next) {
  const pathname = new URL(request.url, 'http://localhost').pathname
  if (pathname !== '/api/dashboard') return next()
  if (request.method !== 'GET') {
    response.writeHead(405, {Allow: 'GET'}).end()
    return
  }
  try {
    await sendDashboard(response)
  } catch (error) {
    console.error(error.message)
    const message = error.code === 'ENOENT'
      ? 'No se encontró el Gold de detalle. Verifica GOLD_DIR.'
      : error.message === 'fetch failed'
        ? 'No se pudo conectar con el backend de Spring Boot.'
        : error.message
    response.writeHead(502, {'Content-Type': 'application/json; charset=utf-8'}).end(JSON.stringify({message}))
  }
}

