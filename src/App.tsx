import { lazy, Suspense, useEffect, useSyncExternalStore } from 'react'
import { Konto } from './ekrany/Konto.tsx'
import { EkranMapy } from './ekrany/EkranMapy.tsx'
import { EkranPostepu } from './ekrany/EkranPostepu.tsx'
import { Start } from './ekrany/Start.tsx'
import { Zrodla } from './ekrany/Zrodla.tsx'
import { uruchomKonto } from './konto/konto.ts'
import { ZAKRESY, type Warstwa, type Zakres } from './mapa/dane.ts'

const Niewczytane = () => <main className="kolumna akapity"><p>Nie udało się wczytać tego działu. Sprawdź internet i odśwież stronę.</p><a className="guzik od-lewej" href="#/">Start</a></main>
/** Osobne paczki: słownik do oceniania skał i treść kart są duże, a na mapie niepotrzebne. */
const EkranSkal = lazy(() => import('./ekrany/EkranSkal.tsx').then((m) => ({ default: m.EkranSkal }), () => ({ default: Niewczytane })))
const EkranMiejsc = lazy(() => import('./ekrany/EkranMiejsc.tsx').then((m) => ({ default: m.EkranMiejsc }), () => ({ default: Niewczytane as never })))
const EkranObliczen = lazy(() => import('./ekrany/EkranObliczen.tsx').then((m) => ({ default: m.EkranObliczen }), () => ({ default: Niewczytane as never })))
const Wczytuje = () => <main className="kolumna"><p className="cicho">Wczytuję…</p></main>

/** Nazwa z adresu; uszkodzony adres nie może zatrzymać aplikacji. */
const odkoduj = (s: string) => { try { return decodeURIComponent(s) } catch { return '' } }
const adres = () => location.hash.replace(/^#\/?/, '')
const naAdres = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }

export function App() {
  const a = useSyncExternalStore(naAdres, adres), [ekran, b, c] = a.split('/')
  useEffect(() => uruchomKonto(), [])
  useEffect(() => { scrollTo(0, 0) }, [ekran])
  if (ekran === 'mapa') {
    const z = ZAKRESY.find((x) => x.k === b) ?? ZAKRESY[1]
    const w = z.warstwy.includes(c as Warstwa) ? (c as Warstwa) : z.warstwy[0]
    return <EkranMapy zakres={z.k as Zakres} warstwa={w} />
  }
  if (ekran === 'powtorka') return <EkranMapy key="powtorka" powtorka={b === 'trudne' ? 'trudne' : 'dzis'} zakres="E" warstwa="panstwa" />
  if (ekran === 'skaly') return <Suspense fallback={<Wczytuje />}><EkranSkal /></Suspense>
  if (ekran === 'miejsca') return <Suspense fallback={<Wczytuje />}><EkranMiejsc rodzaj={b === 'wojewodztwa' ? 'wojewodztwa' : 'panstwa'} karta={c === undefined ? undefined : odkoduj(c)} /></Suspense>
  if (ekran === 'obliczenia') return <Suspense fallback={<Wczytuje />}><EkranObliczen key={b} dzial={b} /></Suspense>
  if (ekran === 'postep') return <EkranPostepu />
  if (ekran === 'konto') return <Konto />
  if (ekran === 'zrodla') return <Zrodla />
  return <Start />
}
