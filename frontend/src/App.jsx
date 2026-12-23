import React, { useState, useEffect } from 'react'
import { Menu, X, LoaderCircle, RefreshCw } from 'lucide-react'
import { MotionConfig, motion } from 'framer-motion'
import { bootstrap, orbit } from './services/api'
import Home from './pages/Home'
import Studio from './pages/Studio'
import Dataset from './pages/Dataset'
import Performance from './pages/Performance'

const pages = {
  home: 'Home',
  predict: 'Predict',
  compare: 'Compare',
  dataset: 'Dataset',
  performance: 'Performance',
}
const page = () => (Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : 'home')

export default function App() {
  const [route, setRoute] = useState(page)
  const [menu, setMenu] = useState(false)
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState('')
  const [attempt, retry] = useState(0)
  const [movie, setMovie] = useState({})
  const [profile, setProfile] = useState('Main')
  useEffect(() => {
    const change = () => {
      setRoute(page())
      setMenu(false)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    setFailed('')
    bootstrap()
      .then(setData)
      .catch((err) => setFailed(err.message))
  }, [attempt])
  function demo() {
    setProfile('Main')
    setMovie(orbit)
    location.hash = 'predict'
  }
  return (
    <MotionConfig reducedMotion="user">
      <header>
        <div className="wrap flex items-center justify-between h-full">
          <a href="#home" className="brand" onClick={() => setMenu(false)}>
            <img src="/mark.svg" alt="" />
            CineSense<span>AI</span>
          </a>
          <nav className={menu ? 'open' : ''}>
            {Object.entries(pages).map(([id, title]) => (
              <a
                key={id}
                href={'#' + id}
                onClick={() => setMenu(false)}
                aria-current={id === route ? 'page' : undefined}
              >
                {title}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-4">
            <div className="status">
              <i className={data ? 'ready' : ''} />
              {data ? 'API connected' : failed ? 'API offline' : 'Connecting'}
            </div>
            <button
              className="mobile"
              aria-label="Toggle navigation"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      {!data && (
        <div role="status" className="wrap text-center py-24">
          {failed ? (
            <>
              <p className="mb-6">{failed}</p>
              <button className="btn" onClick={() => retry(attempt + 1)}>
                <RefreshCw />
                Retry connection
              </button>
            </>
          ) : (
            <LoaderCircle className="animate-spin mx-auto" />
          )}
        </div>
      )}
      {data && (
        <motion.main
          key={route}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.22 }}
        >
          {route === 'home' ? (
            <Home {...data} demo={demo} />
          ) : route === 'dataset' ? (
            <Dataset {...data} />
          ) : route === 'performance' ? (
            <Performance {...data} />
          ) : (
            <Studio
              {...data}
              compare={route === 'compare'}
              {...{ movie, setMovie, profile, setProfile }}
            />
          )}
        </motion.main>
      )}
      <footer>
        <div className="wrap flex justify-between gap-4 flex-wrap">
          <span>CineSense AI · FilmTV</span>
          <span>Pattern Recognition Project</span>
        </div>
      </footer>
    </MotionConfig>
  )
}
