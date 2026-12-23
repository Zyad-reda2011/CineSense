import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Star, ArrowUpRight } from 'lucide-react'
import { pct, num } from '../services/api'
import { Bars } from './Charts'

function probability(value) {
  if (value > 0 && value < 0.0001) return '<0.01%'
  if (value < 1 && value > 0.9999) return '>99.99%'
  return pct(value)
}
function Card({ r, best }) {
  const m = r.model
  return (
    <article className={'panel result ' + (m.kind !== 'single' ? 'ensemble' : '')}>
      <div className="flex justify-between gap-2">
        <strong>{m.name}</strong>
        {best && (
          <span className="award">
            <Star fill="currentColor" size={13} />
            Validation leader
          </span>
        )}
      </div>
      <small>
        {m.id} · {m.settings}
      </small>
      <div className="genre">{r.genre}</div>
      {r.top.length > 0 ? (
        <div>
          <div className="caption">Top 3 · {r.score_type}</div>
          {r.top.map((x) => (
            <div key={x.genre} className="mt-2">
              <div className="row">
                <span>{x.genre}</span>
                <strong>{r.probability != null ? probability(x.value) : x.value.toFixed(3)}</strong>
              </div>
              {r.probability != null && <progress aria-label={x.genre} value={x.value} max="1" />}
            </div>
          ))}
        </div>
      ) : (
        <p>This vote returns a single label. Ties go to {m.members[0]}.</p>
      )}
      {r.probability == null && <p>Movie probability unavailable.</p>}
      <div className="row pt-4 mt-5 border-t border-white/10">
        <span>Inference</span>
        <strong>{r.inference_ms.toFixed(3)} ms</strong>
      </div>
      <div className="row">
        <span>Test accuracy</span>
        <strong>{pct(r.test?.accuracy)}</strong>
      </div>
      <div className="row">
        <span>Test macro F1</span>
        <strong>{pct(r.test?.macro_f1)}</strong>
      </div>
    </article>
  )
}

export default function Results({ result, models, compare, stats }) {
  const [expand, setExpand] = useState(false)
  const rows = result.results.map((r) => ({ ...r, model: models.find((m) => m.id === r.model_id) }))
  const votes = {}
  for (const r of rows) votes[r.genre] = (votes[r.genre] || 0) + 1
  const probs = rows.filter((r) => r.probability != null)
  return (
    <motion.section
      initial={{ opacity: 0, y: 9 }}
      animate={{ opacity: 1, y: 0 }}
      className="pt-8 space-y-5"
    >
      <div>
        <h2>
          {compare
            ? rows.length === 1
              ? 'One model selected'
              : result.unanimous
                ? 'All models agree'
                : 'Models disagree'
            : 'Predicted genre'}
        </h2>
        <p>
          {result.profile} · Shared preparation and any first load took{' '}
          {result.preparation_ms.toFixed(1)} ms. Inference times cover each model’s prediction and
          ranking.
        </p>
      </div>
      <div
        className={
          'grid gap-4 ' +
          (compare
            ? rows.length === 3
              ? 'md:grid-cols-2 xl:grid-cols-3'
              : 'md:grid-cols-2'
            : 'lg:grid-cols-2')
        }
      >
        {(expand ? rows : rows.slice(0, 4)).map((r) => (
          <Card key={r.model_id} r={r} best={r.model_id === models[0].id} />
        ))}
        {!compare && (
          <article className="panel">
            <h3>Reading this prediction</h3>
            <p>
              The large label is the prediction for this movie.{' '}
              {rows[0].score_type === 'probability'
                ? 'Probabilities come directly from this model. They can be overconfident.'
                : 'This model does not give a calibrated probability.'}
            </p>
            <p>
              Test accuracy and macro F1 summarize the full {num(stats.split.Test)}-movie benchmark.
              A plot alone may perform differently.
            </p>
            <a href="#compare" className="link mt-6">
              Compare the same movie <ArrowUpRight size={16} />
            </a>
          </article>
        )}
      </div>
      {rows.length > 4 && (
        <button className="btn sm" onClick={() => setExpand(!expand)}>
          {expand ? 'Show first four cards' : 'Show all ' + rows.length + ' prediction cards'}
        </button>
      )}
      {compare && (
        <>
          <section className="panel">
            <h3>Prediction comparison</h3>
            <p>
              Probabilities belong to this movie. Test columns summarize {num(stats.split.Test)}{' '}
              films. A dash marks an unavailable value. Native estimates can be overconfident,
              especially for Naive Bayes.
            </p>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      'Model',
                      'Genre',
                      'Probability',
                      'Top 3 in order',
                      'Time (ms)',
                      'Test accuracy',
                      'Test macro F1',
                    ].map((s) => (
                      <th key={s}>{s}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.model_id}>
                      <td>
                        {r.model.name}
                        <small>{r.model_id}</small>
                      </td>
                      <td>{r.genre}</td>
                      <td>{probability(r.probability)}</td>
                      <td>{r.top.map((t) => t.genre).join(' · ') || '—'}</td>
                      <td>{r.inference_ms.toFixed(3)}</td>
                      <td>{pct(r.test?.accuracy)}</td>
                      <td>{pct(r.test?.macro_f1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <div className="grid md:grid-cols-2 gap-5 items-start">
            <section className="panel">
              <h3>Model agreement</h3>
              <p>Predictions per genre · {rows.length} selected</p>
              {Object.entries(votes)
                .sort((a, b) => b[1] - a[1])
                .map(([name, n]) => (
                  <div key={name} className="mt-4">
                    <div className="row">
                      <span>{name}</span>
                      <b>
                        {n} / {rows.length}
                      </b>
                    </div>
                    <progress value={n} max={rows.length} aria-label={name} />
                  </div>
                ))}
              <p>
                Models use different vocabularies, penalties and class weights. Their votes are
                related because ensembles share members. Agreement alone cannot establish
                correctness.
              </p>
            </section>
            <section className="panel">
              <h3>Inference time</h3>
              <Bars
                title="Inference"
                items={rows.map((r) => ({ name: r.model_id, value: r.inference_ms }))}
                unit=" ms"
                wide
              />
            </section>
            {probs.length >= 2 && (
              <section className="panel md:col-span-2">
                <h3>Top-label probabilities</h3>
                <p>
                  Native estimates for each model’s own choice. Calibration may differ, so larger
                  values do not prove a better model.
                </p>
                <Bars
                  title="Probability"
                  items={probs.map((r) => ({
                    name: r.model_id,
                    value: +(100 * r.probability).toFixed(2),
                  }))}
                  unit="%"
                  percent
                  wide
                />
              </section>
            )}
          </div>
        </>
      )}
    </motion.section>
  )
}
