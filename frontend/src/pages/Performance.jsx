import React, { useState } from 'react'
import { Star } from 'lucide-react'
import { num, pct } from '../services/api'
import { Bars } from '../components/Charts'
import Matrix from '../components/Matrix'

const measures = {
  accuracy: 'Accuracy',
  precision_macro: 'Macro precision',
  recall_macro: 'Macro recall',
  macro_f1: 'Macro F1',
  weighted_f1: 'Weighted F1',
}
export default function Performance({ models, registry, stats, metrics }) {
  const [profile, set] = useState('Main')
  const [measure, show] = useState('accuracy')
  const featured = models
    .filter((m) => m.kind === 'weighted')
    .sort((a, b) => (a.mode === 'Main' ? -1 : 1))
  const visible = models.filter((m) => m.profile === profile)
  return (
    <div className="wrap page space-y-6">
      <div className="heading">
        <div>
          <h1>Model performance</h1>
          <p>
            Frozen models on the same {num(stats.split.Test)} test films. This benchmark was used in
            earlier experiments.
          </p>
        </div>
      </div>
      <div className="grid md:grid-cols-2 gap-5">
        {featured.map((m) => (
          <article className="panel ensemble" key={m.id}>
            <div className="caption">{m.mode} · Weighted vote</div>
            <div className="metric">
              {pct(m.test?.accuracy)} <small>test accuracy</small>
            </div>
            <div className="row">
              <span>Validation accuracy</span>
              <b>{pct(m.validation.accuracy)}</b>
            </div>
            <div className="row">
              <span>Macro F1 · test</span>
              <b>{pct(m.test?.macro_f1)}</b>
            </div>
            <p>
              {m.mode === 'Main'
                ? 'Plot and optional details. Recommended for new films.'
                : 'Includes five reviewer scores. This version has extra information.'}
            </p>
            <p>
              {m.settings} · NB α = {m.alpha}
            </p>
          </article>
        ))}
      </div>
      <section className="panel">
        <div className="flex flex-wrap gap-4 items-center justify-between">
          <h2>Leaderboard</h2>
          <div className="tabs">
            {[...new Set(models.map((m) => m.profile))]
              .sort((a, b) => (a === 'Main' ? -1 : b === 'Main' ? 1 : 0))
              .map((k) => (
                <button key={k} aria-pressed={k === profile} onClick={() => set(k)}>
                  {k === 'Plot' ? 'Plot only' : k}
                </button>
              ))}
          </div>
        </div>
        <p>
          Sorted by validation accuracy, then validation macro F1. ★ marks the leader for these
          inputs. The original baseline winner was {registry.baseline_winner}. The majority
          reference ({metrics.majority_label}) achieved {pct(metrics.majority.accuracy)} on
          validation.
        </p>
        <p>
          Test scores marked † were measured during export after selection. Other test rows are
          original notebook benchmarks.
        </p>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Model</th>
                <th>Settings</th>
                <th>
                  Validation
                  <br />
                  accuracy
                </th>
                {Object.values(measures).map((t) => (
                  <th key={t}>
                    Test
                    <br />
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((m, i) => (
                <tr key={m.id}>
                  <td>
                    {!i && (
                      <Star size={13} className="inline mr-2 text-signal" fill="currentColor" />
                    )}
                    {m.name}
                    {!m.original_test ? ' †' : ''}
                    <small>
                      {m.id} · {m.family}
                    </small>
                  </td>
                  <td>{m.settings}</td>
                  <td>{pct(m.validation.accuracy)}</td>
                  {Object.keys(measures).map((k) => (
                    <td key={k}>{pct(m.test?.[k])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex gap-4 justify-between items-center mt-7 mb-4 flex-wrap">
          <h3>Validation vs test</h3>
          <select
            className="!w-auto"
            value={measure}
            aria-label="Performance metric"
            onChange={(e) => show(e.target.value)}
          >
            {Object.entries(measures).map(([k, t]) => (
              <option key={k} value={k}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <Bars
          title="Validation"
          second="Test"
          percent
          unit="%"
          wide
          items={visible.map((m) => ({
            name: m.id,
            value: +(100 * m.validation[measure]).toFixed(2),
            second: m.test ? +(100 * m.test[measure]).toFixed(2) : null,
          }))}
        />
      </section>
      <Matrix models={models} />
      <div className="grid md:grid-cols-2 gap-5">
        <article className="panel">
          <h3>How the votes work</h3>
          <p>
            Hard voting picks the majority label. The highest-ranked member breaks a three-way tie.
            The improved vote adds a logistic decision score, a weighted SVM margin and a weighted
            Naive Bayes log probability for each genre.
          </p>
          <p>
            Editorial uses its five extra fields only for the two linear members. The largest total
            wins. A score sum has no probability interpretation.
          </p>
        </article>
        <article className="panel">
          <h3>Why macro F1 matters</h3>
          <p>
            Accuracy counts films equally. Macro F1 counts genres equally, which exposes errors in
            rare classes. Weighted F1 accounts for each class’s support.
          </p>
          <p>
            The baseline compares unweighted and balanced training. The improved linear classifiers
            raise balanced sample weights to 0.65 to soften the adjustment. No synthetic films were
            created.
          </p>
        </article>
      </div>
      <details className="panel">
        <summary>Validation weight search · {metrics.grid.length} combinations</summary>
        <p>
          The first row per mode wins on validation accuracy, with macro F1 as the tiebreaker. The
          logistic multiplier stays at 1.
        </p>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Mode</th>
                <th>NB α</th>
                <th>SVM weight</th>
                <th>NB weight</th>
                <th>Accuracy</th>
                <th>Macro F1</th>
              </tr>
            </thead>
            <tbody>
              {metrics.grid.map((r, i) => (
                <tr key={i}>
                  <td>{r.mode}</td>
                  <td>{r.alpha}</td>
                  <td>{r.svm_weight}</td>
                  <td>{r.nb_weight}</td>
                  <td>{pct(r.accuracy)}</td>
                  <td>{pct(r.macro_f1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
