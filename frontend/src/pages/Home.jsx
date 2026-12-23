import React from 'react'
import {
  Play,
  Columns2,
  Film,
  Tags,
  Boxes,
  Crosshair,
  ArrowUpRight,
  TextSearch,
  SlidersHorizontal,
  Layers3,
  MoveRight,
} from 'lucide-react'
import { num, pct } from '../services/api'

export default function Home({ stats, models, registry, demo }) {
  const verified = models
    .filter((m) => m.original_test && m.test)
    .sort((a, b) => b.test.accuracy - a.test.accuracy)[0]
  const metrics = [
    [Film, num(stats.eligible), 'Movies in dataset', 'dataset'],
    [Tags, registry.labels.length, 'Movie genres', 'dataset'],
    [Boxes, models.filter((m) => m.kind === 'single').length, 'Trained classifiers', 'compare'],
    [Crosshair, pct(verified.test.accuracy), 'Best test · ' + verified.profile, 'performance'],
  ]
  const steps = [
    [
      TextSearch,
      'Describe a movie',
      'Start with an English plot. Add the cast, year or other details if you have them.',
    ],
    [
      SlidersHorizontal,
      'Extract features',
      'TF–IDF and fitted encoders turn words, names and numbers into model inputs.',
    ],
    [
      Layers3,
      'Compare predictions',
      'See where individual classifiers agree and how the ensemble ranks genres.',
    ],
  ]
  return (
    <>
      <section className="hero">
        <div className="wrap relative">
          <div className="eyebrow">
            <b />
            FILMTV &nbsp; / &nbsp; GENRE CLASSIFICATION
          </div>
          <h1>
            Every story
            <br />
            has a <em>genre.</em>
          </h1>
          <p>
            Turn a movie plot into a genre prediction. Compare machine learning models on the same
            story.
          </p>
          <div className="flex flex-wrap gap-3">
            <a href="#predict" className="btn red">
              <Play fill="currentColor" />
              Predict genre
            </a>
            <a href="#compare" className="btn">
              <Columns2 />
              Compare models
            </a>
          </div>
          <button className="sample" onClick={demo}>
            <span>
              <small>TRY A SAMPLE PLOT</small>The Distant Orbit
            </span>
            <ArrowUpRight />
          </button>
        </div>
      </section>
      <div className="strip">
        <div className="wrap stats">
          {metrics.map(([Icon, value, text, page]) => (
            <a href={'#' + page} key={text}>
              <Icon />
              <div>
                <strong>{value}</strong>
                <span>{text}</span>
              </div>
            </a>
          ))}
        </div>
      </div>
      <section className="wrap workflow">
        <div className="flex justify-between items-center">
          <h2>How it works</h2>
          <a href="#performance" className="link">
            Explore performance <MoveRight />
          </a>
        </div>
        <div className="grid md:grid-cols-3 gap-5 mt-6">
          {steps.map(([Icon, title, desc], i) => (
            <article key={title} className="panel">
              <div className="flex items-center justify-between">
                <Icon className="text-signal" />
                <span className="number">0{i + 1}</span>
              </div>
              <h3 className="mt-4">{title}</h3>
              <p>{desc}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}
