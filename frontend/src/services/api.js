const url = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '')
export async function api(path, body) {
  let res
  try {
    res = await fetch(url + path, {
      method: body ? 'POST' : 'GET',
      signal: AbortSignal.timeout(90000),
      ...(body
        ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
        : {}),
    })
  } catch {
    throw new Error(
      'Cannot reach the FilmTV API. Check that FastAPI is running at ' +
        url +
        ' and permits this site.',
    )
  }
  if (!res.headers.get('content-type')?.includes('application/json'))
    throw new Error('The API did not return JSON. Check the server and VITE_API_URL.')
  const data = await res.json()
  if (!res.ok) {
    const message = Array.isArray(data.detail)
      ? data.detail.map((d) => d.loc.slice(1).join(' › ') + ' ' + d.msg).join('. ')
      : data.detail
    throw new Error(message || 'Request failed. Check the movie details and try again.')
  }
  return data
}

export async function bootstrap() {
  const [registry, features, stats, metrics] = await Promise.all(
    ['/models', '/features', '/dataset-statistics', '/metrics'].map((path) => api(path)),
  )
  const models = registry.models.map((m) => ({ ...m, ...metrics.runs[m.id] }))
  // Rank within compatible inputs. Test scores never enter this sort.
  models.sort(
    (a, b) =>
      b.validation.accuracy - a.validation.accuracy ||
      b.validation.macro_f1 - a.validation.macro_f1,
  )
  return { registry, models, features, stats, metrics }
}
export const pct = (v, digits = 2) => (v == null ? '—' : (100 * v).toFixed(digits) + '%')
export const num = (v) => v.toLocaleString('en-US')
export const label = (m) =>
  m.name + ' · ' + (m.family === 'Baseline' ? m.id : m.kind === 'weighted' ? m.mode : m.settings)
export const orbit = {
  title: 'The Distant Orbit',
  description:
    'Astronauts aboard a spaceship find an alien civilization on a distant planet. They travel through time to prevent the destruction of Earth.',
  actors: 'Rina Wells, Theo Blair',
  directors: 'Alex Lane',
  country: 'United States',
  year: 2023,
  duration: 112,
}
