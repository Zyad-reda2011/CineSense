import React, { useState } from 'react'
import { ChevronDown, ChevronRight, Info, RotateCcw, Clapperboard, X } from 'lucide-react'
import { orbit } from '../services/api'

function MultiField({ field, options = [], value = '', change, placeholder }) {
  const pieces = value.split(',')
  const prefix = pieces.slice(0, -1).join(',')
  const entries = pieces.map((s) => s.trim())
  const k = field.column
  return (
    <div>
      <label htmlFor={k}>
        {field.name}
        <Info size={14} aria-label={field.processing} title={field.processing} />
      </label>
      <input
        id={k}
        value={value}
        maxLength={{ actors: 4000, directors: 2000, country: 1000 }[k]}
        placeholder={placeholder}
        onChange={(e) => change(e.target.value)}
        list={options.length ? 'countries' : undefined}
      />
      {options.length > 0 && (
        <datalist id="countries">
          {options.map((o) => (
            <option key={o} value={prefix ? prefix + ', ' + o : o} />
          ))}
        </datalist>
      )}
      <div className="flex flex-wrap gap-1 mt-1">
        {entries.map(
          (entry, i) =>
            entry && (
              <button
                type="button"
                key={i}
                className="chip"
                onClick={() => change(entries.filter((_, j) => i !== j).join(', '))}
              >
                {entry}
                <X size={12} />
              </button>
            ),
        )}
      </div>
    </div>
  )
}

export default function MovieForm({ movie, change, profile, features, reset }) {
  const [details, showDetails] = useState(false)
  const [sample, setSample] = useState(0)
  const edit = profile === 'Editorial'
  const demos = edit ? features.examples.filter((x) => x.editorial) : [orbit, ...features.examples]
  const field = (k) => features.fields.find((f) => f.column === k)
  function update(k, value) {
    change({ ...movie, [k]: value })
  }
  function example() {
    const { editorial, ...film } = demos[sample]
    change(profile === 'Plot' ? { description: film.description } : edit ? demos[sample] : film)
    showDetails(profile !== 'Plot')
  }
  return (
    <section className="panel form-panel">
      <div className="flex justify-between items-center gap-4 flex-wrap">
        <h2>Movie details</h2>
        <button
          type="button"
          className="quiet"
          onClick={() => {
            showDetails(false)
            reset()
            setSample(0)
          }}
        >
          <RotateCcw size={15} /> Reset
        </button>
      </div>
      <div className="flex mt-5 mb-6 gap-2">
        <select
          value={sample}
          aria-label="Example movie"
          onChange={(e) => setSample(+e.target.value)}
        >
          {demos.map((m, i) => (
            <option key={i} value={i}>
              {m.title}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={example}
          disabled={!demos.length}
          className="btn sm shrink-0"
        >
          <Clapperboard />
          Load example
        </button>
      </div>
      <label htmlFor="plot">
        English plot <span className="text-signal">*</span>
      </label>
      <textarea
        id="plot"
        placeholder="A radio engineer on a distant space station picks up a distress signal from a planet that vanished a century ago…"
        maxLength={10000}
        required
        rows={5}
        value={movie.description ?? ''}
        onChange={(e) => update('description', e.target.value)}
      />
      <div className="flex gap-4 justify-between text-muted text-xs mt-1">
        <span>Describe the story without naming the genre.</span>
        <span>{movie.description?.length || 0}/10000</span>
      </div>
      {edit && (
        <div className="ratings">
          <h3>FilmTV scores</h3>
          <p>
            Enter all five recorded values. Reviewers may know the genre, so use this mode for
            academic comparison only.
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mt-3">
            {features.ratings.map((k) => (
              <div key={k}>
                <label htmlFor={k}>{field(k).name}</label>
                <select
                  id={k}
                  required
                  value={movie.editorial?.[k] ?? ''}
                  onChange={(e) => update('editorial', { ...movie.editorial, [k]: e.target.value })}
                >
                  <option value="">—</option>
                  {[0, 1, 2, 3, 4, 5].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          {features.ratings.some(
            (k) =>
              movie.editorial?.[k] != null &&
              movie.editorial[k] !== '' &&
              !features.levels[k]?.includes(+movie.editorial[k]),
          ) && (
            <p className="text-amber-300">
              An unseen level has no fitted indicator. The numeric input still contributes.
            </p>
          )}
        </div>
      )}
      {profile !== 'Plot' && (
        <>
          <button
            type="button"
            className="disclose"
            aria-expanded={details}
            onClick={() => showDetails(!details)}
          >
            {details ? <ChevronDown /> : <ChevronRight />}More movie details{' '}
            <span className="text-muted font-normal">(optional)</span>
          </button>
          {!details && features.details.some((k) => movie[k] != null && movie[k] !== '') && (
            <p className="!mt-1 !text-xs">
              Included fields ·{' '}
              {features.details
                .filter((k) => movie[k] != null && movie[k] !== '')
                .map((k) => field(k).name)
                .join(', ')}
            </p>
          )}
          {details && (
            <div className="space-y-4 mt-4">
              <div>
                <label htmlFor="title">Movie title</label>
                <input
                  id="title"
                  maxLength={500}
                  value={movie.title ?? ''}
                  onChange={(e) => update('title', e.target.value)}
                  placeholder="Original title"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                {['year', 'duration'].map((k) => (
                  <div key={k}>
                    <label htmlFor={k}>{field(k).name}</label>
                    <input
                      id={k}
                      type="number"
                      step={1}
                      min={k === 'year' ? 1880 : 1}
                      max={k === 'year' ? 2100 : 3000}
                      placeholder={'Median · ' + features.medians[k]}
                      value={movie[k] ?? ''}
                      onChange={(e) => update(k, e.target.value)}
                    />
                  </div>
                ))}
              </div>
              <p>
                Separate multiple names or countries with commas. Unseen names may have no
                vocabulary match.
              </p>
              {['country', 'directors', 'actors'].map((k, i) => (
                <MultiField
                  key={k}
                  field={field(k)}
                  options={i === 0 ? features.countries : []}
                  placeholder={
                    ['Search or type a country', 'Alex Lane', 'Rina Wells, Theo Blair'][i]
                  }
                  value={movie[k]}
                  change={(value) => update(k, value)}
                />
              ))}
            </div>
          )}
          <p className="!text-xs">
            Blank credits and titles stay empty. Missing year and runtime use training medians (
            {features.medians.year}, {features.medians.duration} min). A missing cast can affect the
            result.
          </p>
        </>
      )}
    </section>
  )
}
