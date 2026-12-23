import React, { useState, useEffect } from 'react'
import { api, pct } from '../services/api'

export default function Matrix({ models }) {
  const [id, choose] = useState(models.find((m) => m.id === 'vote-main')?.id || models[0].id)
  const [split, change] = useState('test')
  const [rates, setRates] = useState(true)
  const [data, load] = useState(null)
  const [hover, point] = useState([0, 0])
  const [error, fail] = useState('')
  useEffect(() => {
    let keep = true
    load(null)
    fail('')
    api('/confusion-matrix/' + encodeURIComponent(id) + '?split=' + split)
      .then((d) => {
        if (keep) load(d)
      })
      .catch((e) => {
        if (keep) fail(e.message)
      })
    return () => {
      keep = false
    }
  }, [id, split])
  const [i, j] = hover
  const sum = (row) => row.reduce((a, b) => a + b, 0)
  return (
    <section className="panel">
      <h2>Confusion matrix</h2>
      <p>
        Rows are recorded genres. Columns are predicted genres. Select a square to inspect the count
        and share of that row.
      </p>
      <div className="flex gap-3 flex-wrap my-4">
        <select
          className="!w-auto max-w-full"
          aria-label="Confusion model"
          value={id}
          onChange={(e) => choose(e.target.value)}
        >
          {models.map((m) => (
            <option value={m.id} key={m.id}>
              {m.id} · {m.name}
            </option>
          ))}
        </select>
        <select
          className="!w-auto"
          aria-label="Partition"
          value={split}
          onChange={(e) => change(e.target.value)}
        >
          <option value="test">Test</option>
          <option value="validation">Validation</option>
        </select>
        <button className="btn sm" onClick={() => setRates(!rates)}>
          {rates ? 'Show counts' : 'Show row %'}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {data && (
        <>
          <div className="inspect">
            {data.labels[i]} → {data.labels[j]} &nbsp; · &nbsp;
            {data.counts[i][j]} of {sum(data.counts[i])} films &nbsp; · &nbsp;{' '}
            {pct(data.counts[i][j] / sum(data.counts[i]))}
          </div>
          <div className="matrix">
            <table>
              <thead>
                <tr>
                  <th>Actual ↓</th>
                  {data.labels.map((k) => (
                    <th key={k}>{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.counts.map((row, r) => (
                  <tr key={r}>
                    <th>{data.labels[r]}</th>
                    {row.map((v, c) => {
                      const rate = v / sum(row)
                      const hint =
                        data.labels[r] + ' → ' + data.labels[c] + ' · ' + v + ' (' + pct(rate) + ')'
                      const focus = () => point([r, c])
                      return (
                        <td key={c}>
                          <button
                            onMouseEnter={focus}
                            onFocus={focus}
                            onClick={focus}
                            title={hint}
                            aria-label={hint}
                            style={{
                              background: 'rgba(255,60,67,' + (0.025 + Math.sqrt(rate) * 0.9) + ')',
                            }}
                          >
                            {v ? (rates ? (rate < 0.01 ? '<1' : Math.round(rate * 100)) : v) : '·'}
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Darker cells indicate a smaller share of the actual class. The diagonal gives recall in
            row percentage view.
          </p>
        </>
      )}
    </section>
  )
}
