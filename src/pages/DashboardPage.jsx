import { useState } from 'react'
import { GraduationCap, Percent, Users, Armchair } from 'lucide-react'
import AsyncView from '../components/AsyncView'
import Card from '../components/Card'
import DataTable from '../components/DataTable'
import Select from '../components/Select'
import StatCard from '../components/StatCard'
import { useAsync } from '../hooks/useAsync'
import { loadAdmissionDashboard } from '../services/dashboardApi'

const integer = new Intl.NumberFormat('es-PE')
const decimal = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2, minimumFractionDigits: 2 })
const percent = (value) => value == null ? '—' : `${decimal.format(value)} %`
const columns = [
  { key: 'dimension', label: 'Periodo' },
  { key: 'n_registros', label: 'Registros', align: 'right', render: (row) => integer.format(Number(row.n_registros)) },
  { key: 'total_peso', label: 'Postulantes', align: 'right', render: (row) => integer.format(Number(row.total_peso)) },
  { key: 'porcentaje', label: 'Cobertura', align: 'right', render: (row) => percent(Number(row.porcentaje)) },
  { key: 'promedio_ponderado', label: 'Nota máxima ponderada', align: 'right', render: (row) => decimal.format(Number(row.promedio_ponderado)) },
]

function AdmissionResults({ detail, coverage }) {
  const [selectedPeriod, setSelectedPeriod] = useState('')
  const [mode, setMode] = useState('')
  const periods = [...new Set(detail.map((row) => row.periodo))].sort().reverse()
  const period = selectedPeriod || periods[0] || ''
  const periodRows = detail.filter((row) => row.periodo === period)
  const modes = [...new Map(periodRows.map((row) => [row.cod_modalidad, row.nomb_modalidad]))]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label, 'es'))
  const filtered = mode ? periodRows.filter((row) => row.cod_modalidad === mode) : periodRows
  const schools = new Map()
  let applicants = 0
  let admitted = 0
  let seats = 0
  for (const row of filtered) {
    const count = Number(row.postulantes)
    applicants += count
    admitted += Number(row.ingresantes)
    seats += Number(row.cant_vacantes)
    const school = schools.get(row.cod_escuela) ?? { name: row.nomb_escuela, count: 0 }
    school.count += count
    schools.set(row.cod_escuela, school)
  }
  const ranking = [...schools].sort(([, a], [, b]) => b.count - a.count || a.name.localeCompare(b.name, 'es')).slice(0, 8)
  const historical = [...coverage].sort((a, b) => b.dimension.localeCompare(a.dimension))

  return (
    <div className="space-y-5">
      <div className="grid gap-3 rounded-2xl border border-line bg-white p-4 sm:grid-cols-2">
        <Select label="Periodo" value={period} onChange={(next) => {
          setSelectedPeriod(next)
          setMode('')
        }}
          options={periods.map((value) => ({ value, label: value }))} />
        <Select label="Modalidad" value={mode} onChange={setMode} options={modes} placeholder="Todas las modalidades" />
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-live="polite">
        <StatCard label="Postulantes" value={integer.format(applicants)} icon={Users} />
        <StatCard label="Ingresantes" value={integer.format(admitted)} icon={GraduationCap} />
        <StatCard label="Vacantes" value={integer.format(seats)} icon={Armchair} />
        <StatCard label="Cobertura" value={percent(seats > 0 ? admitted / seats * 100 : null)} icon={Percent} />
      </div>
      <Card title="Carreras con mayor demanda" subtitle="Ranking de postulantes según los filtros seleccionados.">
        {ranking.length === 0
          ? <p className="text-sm text-muted">El detalle Gold no contiene datos para esta selección.</p>
          : <ol className="space-y-4">
              {ranking.map(([code, school]) => (
                <li key={code}>
                  <div className="mb-1 flex justify-between gap-3 text-sm">
                    <span>{school.name}</span>
                    <span className="font-semibold tabular-nums">{integer.format(school.count)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-brand-50" aria-hidden="true">
                    <div className="h-full rounded-full bg-brand-600" style={{ width: `${100 * school.count / (ranking[0][1].count || 1)}%` }} />
                  </div>
                </li>
              ))}
            </ol>}
      </Card>
      <Card title="Cobertura histórica por periodo" subtitle="Indicador general publicado por el backend Java." flush>
        <DataTable columns={columns} rows={historical} rowKey={(row) => row.dimension} />
      </Card>
    </div>
  )
}

export default function DashboardPage() {
  const { data, loading, error, reload } = useAsync(loadAdmissionDashboard)
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Admisión Inteligente 360°</h1>
          <p className="mt-1 text-sm text-muted">Demanda por carrera y cobertura de vacantes.</p>
        </div>
        <button type="button" onClick={() => reload()} disabled={loading}
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50 disabled:opacity-50">
          Actualizar datos
        </button>
      </header>
      <AsyncView loading={loading} error={error} loadingText="Cargando resultados de la capa Gold…">
        {data && (
          <>
            <p className="text-sm text-muted">Detalle Gold · {data.source === 's3' ? 'Amazon S3' : 'CSV local'}</p>
            <AdmissionResults detail={data.detail} coverage={data.coverage} />
          </>
        )}
      </AsyncView>
    </div>
  )
}
