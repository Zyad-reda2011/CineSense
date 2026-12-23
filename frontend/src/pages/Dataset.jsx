import React, { useState } from 'react'
import { Bars, Trend } from '../components/Charts'
import { pct, num } from '../services/api'

export default function Dataset({ stats: s, features: f }) {
  const [rare, reverse] = useState(false)
  const [query, search] = useState('')
  const [all, toggle] = useState(false)
  const countries = s.countries.filter((c) =>
    c.name.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const max = s.genres[0],
    min = s.genres.at(-1)
  const lang = s.language
  return (
    <div className="wrap page">
      <div className="heading">
        <div>
          <h1>Dataset analysis</h1>
          <p>
            FilmTV · {num(s.raw)} original rows, {s.columns} columns and one genre per movie.
          </p>
        </div>
      </div>
      <div className="figures">
        {Object.entries({ Eligible: s.eligible, ...s.split }).map(([k, v]) => (
          <div key={k}>
            <span>{k} films</span>
            <strong>{num(v)}</strong>
          </div>
        ))}
      </div>
      <div className="grid lg:grid-cols-2 gap-5 mt-5">
        <article className="panel">
          <div className="row">
            <h2>Genre distribution</h2>
            <button className="quiet" onClick={() => reverse(!rare)}>
              {rare ? 'Most common first' : 'Rarest first'}
            </button>
          </div>
          <p>
            All eligible films. {max.name} appears {(max.value / min.value).toFixed(1)} times as
            often as {min.name}. The top two classes account for{' '}
            {pct((max.value + s.genres[1].value) / s.eligible, 1)}.
          </p>
          <div className="mt-5">
            <Bars items={rare ? [...s.genres].reverse() : s.genres} />
          </div>
        </article>
        <div className="space-y-5">
          <article className="panel">
            <h2>Missing values</h2>
            <p>
              Original rows with a blank value, before cleaning. One film can appear in multiple
              bars.
            </p>
            <Bars wide title="Missing" items={s.missing.filter((v) => v.value > 0)} />
            <details>
              <summary>All {s.columns} columns</summary>
              {s.missing.map((r) => (
                <div key={r.name} className="row">
                  <span>{r.name}</span>
                  <b>
                    {num(r.value)} · {pct(r.value / s.raw)}
                  </b>
                </div>
              ))}
            </details>
          </article>
          <article className="panel">
            <h2>Release year</h2>
            <p>Movies in the training split · catalogue coverage varies by year.</p>
            <Trend items={s.years} />
          </article>
          <article className="panel">
            <h3>Plot language</h3>
            <p>
              English is the best-supported choice. Common English words appeared in{' '}
              {pct(lang.english_markers / lang.non_null, 1)} of nonempty descriptions. The Italian
              word check matched {pct(lang.italian_markers / lang.non_null, 1)}. These checks can
              overlap. The app does no translation.
            </p>
          </article>
        </div>
        <article className="panel">
          <h2>Running time</h2>
          <p>Training films by duration in minutes · median {f.medians.duration} minutes.</p>
          <Bars items={s.durations} />
        </article>
        <article className="panel">
          <h2>Production countries</h2>
          <p>Each country named on a training film counts once per mention.</p>
          <input
            className="my-3"
            type="search"
            aria-label="Search countries"
            value={query}
            placeholder="Search countries"
            onChange={(e) => search(e.target.value)}
          />
          <div className="max-h-96 overflow-y-auto">
            {countries.length ? (
              <Bars wide title="Mentions" items={countries.slice(0, all ? undefined : 10)} />
            ) : (
              <p>No matching country</p>
            )}
          </div>
          {countries.length > 10 && (
            <button className="quiet" onClick={() => toggle(!all)}>
              {all ? 'Top 10' : 'Show all ' + countries.length}
            </button>
          )}
        </article>
      </div>
      <article className="panel mt-5">
        <h2>From catalogue to training set</h2>
        <p>
          Removing empty plots and labels, conflicting records and duplicate movies left{' '}
          {num(s.cleaned)} rows. Genres needed at least 100 films to qualify. A stratified 70 / 15 /
          15 split preserved relative class sizes.
        </p>
        <p>
          Only training rows set the vocabularies, numeric medians, scales and categories. Main
          excludes votes, notes, IDs and judgments. Editorial adds five recorded scores with
          possible reviewer bias.
        </p>
        <details>
          <summary>See input processing</summary>
          {f.fields.map((x) => (
            <p key={x.column}>
              <b>{x.name} · </b>
              {x.processing} {x.missing}
            </p>
          ))}
        </details>
      </article>
    </div>
  )
}
