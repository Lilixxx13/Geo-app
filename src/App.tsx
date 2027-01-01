import { lazy, Suspense, useEffect, useSyncExternalStore } from 'react'
import { Konto } from './ekrany/Konto.tsx'
import { EkranMapy } from './ekrany/EkranMapy.tsx'
import { EkranPostepu } from './ekrany/EkranPostepu.tsx'
import { Start } from './ekrany/Start.tsx'
import { Zrodla } from './ekrany/Zrodla.tsx'
import { uruchomKonto } from './konto/konto.ts'
import { ZAKRESY, type Warstwa, type Zakres } from './mapa/dane.ts'
import { numerDnia } from './nauka/powtorki.ts'
import { dzial } from './wersja.ts'

const Niewczytane = () => (
  <main className="kolumna akapity">
    <p>Nie udało się wczytać tego działu. Sprawdź internet i spróbuj jeszcze raz.</p>
    <button type="button" className="guzik od-lewej" onClick={() => location.reload()}>Wczytaj ponownie</button>
    <p><a href="#/">Start</a></p>
  </main>
)
/** Osobne paczki: słownik do oceniania skał i treść kart są duże, a na mapie niepotrzebne. */
const EkranSkal = lazy(dzial(() => import('./ekrany/EkranSkal.tsx'), (m) => m.EkranSkal, Niewczytane))
const EkranMiejsc = lazy(dzial(() => import('./ekrany/EkranMiejsc.tsx'), (m) => m.EkranMiejsc, Niewczytane))
const EkranObliczen = lazy(dzial(() => import('./ekrany/EkranObliczen.tsx'), (m) => m.EkranObliczen, Niewczytane))
const Wczytuje = () => <main className="kolumna"><p className="cicho">Wczytuję…</p></main>

/** Nazwa z adresu; uszkodzony adres nie może zatrzymać aplikacji. */
const odkoduj = (s: string) => { try { return decodeURIComponent(s) } catch { return '' } }
const adres = () => location.hash.replace(/^#\/?/, '')
const naAdres = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }
const dzisiaj = () => numerDnia()
const naDzien = (f: () => void) => {
  const t = setInterval(f, 30_000)
  document.addEventListener('visibilitychange', f); addEventListener('pageshow', f)
  return () => { clearInterval(t); document.removeEventListener('visibilitychange', f); removeEventListener('pageshow', f) }
}

export function App() {
  const a = useSyncExternalStore(naAdres, adres), [ekran, b, c] = a.split('/')
  useSyncExternalStore(naDzien, dzisiaj) // po północy i po powrocie do aplikacji ekrany liczą powtórki od nowa
  useEffect(() => uruchomKonto(), [])
  useEffect(() => { scrollTo(0, 0) }, [ekran])
  if (ekran === 'mapa') {
    const z = ZAKRESY.find((x) => x.k === b) ?? ZAKRESY[1]
    const w = z.warstwy.includes(c as Warstwa) ? (c as Warstwa) : z.warstwy[0]
    return <EkranMapy zakres={z.k as Zakres} warstwa={w} />
  }
  if (ekran === 'powtorka') return <EkranMapy key="powtorka" powtorka={b === 'trudne' ? 'trudne' : 'dzis'} zakres="E" warstwa="panstwa" />
  if (ekran === 'skaly') return <Suspense fallback={<Wczytuje />}><EkranSkal key={b} powtorka={b === 'powtorka'} /></Suspense>
  if (ekran === 'miejsca') return <Suspense fallback={<Wczytuje />}><EkranMiejsc rodzaj={b === 'wojewodztwa' ? 'wojewodztwa' : 'panstwa'} karta={c === undefined ? undefined : odkoduj(c)} /></Suspense>
  if (ekran === 'obliczenia') return <Suspense fallback={<Wczytuje />}><EkranObliczen dzial={b} /></Suspense>
  if (ekran === 'postep') return <EkranPostepu />
  if (ekran === 'konto') return <Konto />
  if (ekran === 'zrodla') return <Zrodla />
  return <Start />
}
