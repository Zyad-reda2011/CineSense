import React, { useState, useRef } from 'react'
import { Play, Columns2, LoaderCircle, Check, ArrowRight, Star } from 'lucide-react'
import MovieForm from '../components/MovieForm'
import Results from '../components/Results'
import { api, label, pct } from '../services/api'

function requestMovie(movie, profile, features) {
  const description = movie.description || ''
  if (!/[\p{L}\p{N}]/u.test(description)) throw new Error('Enter a plot with letters or numbers.')
  const clean = { description }
  if (profile === 'Plot') return clean
  for (const k of features.details) {
    if (movie[k] != null && movie[k] !== '')
      clean[k] = ['year', 'duration'].includes(k) ? Number(movie[k]) : movie[k]
  }
  if (profile === 'Editorial') {
    clean.editorial = {}
    for (const k of features.ratings) {
      const v = movie.editorial?.[k]
      if (v == null || v === '') throw new Error('Editorial needs five recorded scores.')
      clean.editorial[k] = Number(v)
    }
  }
  return clean
}

export default function Studio({
  compare,
  movie,
  setMovie,
  profile,
  setProfile,
  models,
  features,
  stats,
}) {
  const compatible = models.filter((m) => m.profile === profile)
  const profiles = ['Main', 'Editorial', 'Plot'].filter((p) => models.some((m) => m.profile === p))
  const [picks, choose] = useState(null)
  const [result, show] = useState(null)
  const [error, setError] = useState('')
  const [loading, busy] = useState(false)
  const output = useRef(null)
  const vote = compatible.find((m) => m.kind === 'weighted')
  const defaults =
    profile === 'Main' && vote
      ? [vote.id, ...vote.members]
      : compatible.slice(0, 4).map((m) => m.id)
  const active = picks ?? (compare ? defaults : [compatible[0].id])
  function clear() {
    show(null)
    setError('')
  }
  function edit(next) {
    clear()
    setMovie(next)
  }
  function select(ids) {
    clear()
    choose(ids)
  }
  function switchTo(p) {
    if (p === profile) return
    if (profile === 'Editorial') {
      const { editorial, ...plain } = movie
      setMovie(plain)
    }
    setProfile(p)
    select(null)
  }
  function toggle(id) {
    select(active.includes(id) ? active.filter((x) => x !== id) : [...active, id])
  }
  async function submit(e) {
    e.preventDefault()
    const all = e.nativeEvent.submitter?.value === 'all'
    const ids = all ? compatible.map((m) => m.id) : active
    if (!ids.length) {
      setError('Choose at least one model.')
      return
    }
    if (all) choose(ids)
    clear()
    try {
      const data = {
        mode: profile === 'Editorial' ? 'Editorial' : 'Main',
        movie: requestMovie(movie, profile, features),
      }
      busy(true)
      const answer = await api(
        compare ? '/compare' : '/predict',
        compare ? { ...data, model_ids: ids } : { ...data, model_id: ids[0] },
      )
      show(answer)
      requestAnimationFrame(() =>
        output.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }),
      )
    } catch (err) {
      setError(err.message)
    } finally {
      busy(false)
    }
  }
  return (
    <div className="wrap page">
      <div className="heading">
        <div>
          <h1>{compare ? 'Compare models' : 'Predict genre'}</h1>
          <p>
            {compare
              ? 'Use one movie across classifiers with the same input fields.'
              : 'Start with a plot. Add more details when you know them.'}
          </p>
        </div>
        <a href={compare ? '#predict' : '#compare'} className="link">
          {compare ? 'Single prediction' : 'Compare this movie'} <ArrowRight size={16} />
        </a>
      </div>
      <form onSubmit={submit}>
        <fieldset disabled={loading}>
          <div className="tabs mb-6">
            {profiles.map((p) => (
              <button
                type="button"
                key={p}
                aria-pressed={profile === p}
                onClick={() => switchTo(p)}
              >
                {p === 'Main'
                  ? 'Main · Quick'
                  : p === 'Editorial'
                    ? 'Editorial · Advanced'
                    : 'Plot only'}
              </button>
            ))}
          </div>
          <div className="grid lg:grid-cols-[1.26fr_1fr] gap-5 items-start">
            <MovieForm
              key={profile}
              {...{ movie, profile, features }}
              change={edit}
              reset={() => {
                edit({})
                choose(null)
              }}
            />
            <section className="panel">
              <div className="flex items-center justify-between gap-2 mb-5">
                <h2>{compare ? 'Choose models' : 'Choose a model'}</h2>
                {compare && (
                  <button
                    type="button"
                    className="quiet"
                    onClick={() =>
                      select(active.length === compatible.length ? [] : compatible.map((m) => m.id))
                    }
                  >
                    {active.length === compatible.length ? 'Clear all' : 'Select all'}
                  </button>
                )}
              </div>
              {compare ? (
                <div className="options">
                  {compatible.map((m, i) => (
                    <label key={m.id} className="option">
                      <input
                        type="checkbox"
                        checked={active.includes(m.id)}
                        onChange={() => toggle(m.id)}
                      />
                      <span>
                        {m.name}
                        {i === 0 && (
                          <Star size={13} className="inline ml-2 text-signal" fill="currentColor" />
                        )}
                        <small>
                          {m.family} · {m.id} · {m.settings}
                        </small>
                      </span>
                      <span className="ml-auto text-sm">{pct(m.validation.accuracy)}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <>
                  <select
                    aria-label="Model"
                    value={active[0]}
                    onChange={(e) => select([e.target.value])}
                  >
                    {compatible.map((m, i) => (
                      <option key={m.id} value={m.id}>
                        {i === 0 ? '★ ' : ''}
                        {label(m)}
                      </option>
                    ))}
                  </select>
                  {compatible
                    .filter((m) => m.id === active[0])
                    .map((m) => (
                      <div className="readout" key={m.id}>
                        <div>
                          <span>Validation accuracy</span>
                          <strong>{pct(m.validation.accuracy)}</strong>
                        </div>
                        <div>
                          <span>Test accuracy</span>
                          <strong>{pct(m.test?.accuracy)}</strong>
                        </div>
                        <p>
                          {m.family} · {m.id} · {m.settings}
                        </p>
                      </div>
                    ))}
                </>
              )}
              <p className="!text-xs">
                <Star size={13} className="inline mr-1 text-signal" fill="currentColor" />
                The star marks the highest validation accuracy for these inputs. Macro F1 breaks
                ties.
              </p>
              <div className="my-5 text-muted text-sm flex items-start gap-2">
                <Check className="text-signal shrink-0" size={18} />
                <span>
                  {profile === 'Plot'
                    ? 'Only the English plot is sent.'
                    : profile === 'Editorial'
                      ? 'Plot, optional details and all five scores. The weighted vote keeps its Naive Bayes component movie-only.'
                      : 'Plot and optional movie details. Editorial scores stay out of Main.'}
                </span>
              </div>
              {error && (
                <div className="error" role="alert">
                  {error}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <button type="submit" className="btn red grow" disabled={!active.length}>
                  {loading ? (
                    <>
                      <LoaderCircle className="animate-spin" />
                      Running…
                    </>
                  ) : compare ? (
                    <>
                      <Columns2 />
                      Compare ({active.length})
                    </>
                  ) : (
                    <>
                      <Play fill="currentColor" />
                      Predict genre
                    </>
                  )}
                </button>
                {compare && (
                  <button type="submit" value="all" className="btn">
                    Compare all
                  </button>
                )}
              </div>
            </section>
          </div>
        </fieldset>
      </form>
      <div ref={output} aria-live="polite" className="scroll-mt-6">
        {result && <Results {...{ result, models: compatible, compare, stats }} />}
      </div>
    </div>
  )
}
