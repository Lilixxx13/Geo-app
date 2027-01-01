import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ZAKRESY, zestaw, type Mapa, type Obiekt } from '../mapa/dane.ts'
import { Globus } from '../mapa/globus.ts'
import { DZIEDZINY, LITERY, MIEJSCA, kandydaci, nazwyRodzaju, rozpietosc, obiektMiejsca, poNazwie, type Miejsce } from '../miejsca/dane.ts'
import { idMiejsca, type RodzajMiejsca } from '../miejsca/lista.ts'
import { UMIE, doPowtorki, kiedyWroci, numerDnia, popraw, ulozKolejke } from '../nauka/powtorki.ts'
import { postep, usePostep, zapiszOdpowiedz } from '../nauka/zapis.ts'
import '../miejsca/miejsca.css'
import { ochrona, wstrzymaj, zaWczesnie } from './ochrona.ts'
import { BladMapy, Powrot, useMapa } from './wspolne.tsx'

const RODZAJE: [RodzajMiejsca, string, string][] = [['panstwa', 'Państwa', 'Które to państwo?'], ['wojewodztwa', 'Województwa', 'Które to województwo?']]
/** Wraca do widoku całego kraju, gdy ktoś przybliżył mapę palcami. */
const calaPolska = (g: Globus, nagle = false) => g.dolec(ZAKRESY.find((x) => x.k === 'P')!.rot, 16, nagle)
/** Jak w arkuszu: do wyboru są tylko litery na mapie, bez nazw. */
let tylkoLitery = false

interface Pytanie { m: Miejsce; opis: number; wybor: Obiekt[] }

export function EkranMiejsc({ rodzaj, karta }: { rodzaj: RodzajMiejsca; karta?: string }) {
  const { mapa, blad, ponow } = useMapa(), cv = useRef<HTMLCanvasElement>(null), gl = useRef<Globus | null>(null)
  const [gotowy, setGotowy] = useState(false), tap = useRef<(o: Obiekt) => void>(() => {})
  const otwarta = karta && nazwyRodzaju(rodzaj).includes(karta) ? poNazwie.get(karta) : undefined
  const powtorka = karta === 'powtorka', widok = karta === undefined || powtorka ? 'pytania' : 'karty'

  useEffect(() => {
    if (!mapa || !cv.current) return
    const g = new Globus(cv.current, mapa)
    gl.current = g; g.kropki = false
    g.onTap = (o) => { if (o && !zaWczesnie()) tap.current(o) }
    if (location.search.includes('test')) (window as any).__globus = g
    setGotowy(true)
    return () => { g.zniszcz(); gl.current = null; setGotowy(false) }
  }, [mapa])
  // przed efektami dzieci (quiz, karta), bo to one ustawiają potem litery i widok
  useLayoutEffect(() => {
    const g = gl.current
    if (!g || !mapa || !gotowy) return
    g.ustawZestaw(rodzaj, zestaw(mapa, rodzaj === 'panstwa' ? 'S' : 'P', rodzaj), rodzaj === 'wojewodztwa')
    g.tylko = new Set(nazwyRodzaju(rodzaj).filter((n) => poNazwie.has(n)).map((n) => `${rodzaj}:${n}`))
    g.cel = null; g.litery = {}; g.stan = {}; g.podpis = null
    if (rodzaj === 'panstwa') { const s = ZAKRESY.find((x) => x.k === 'S')!; g.dolec(s.rot, s.z, true) } else calaPolska(g, true)
  }, [mapa, gotowy, rodzaj])

  return (
    <main className="skaly miejsca" {...ochrona}>
      <aside className="obraz mapka"><Powrot /><canvas ref={cv} role="img" aria-label="Mapa z zaznaczonymi miejscami. Możesz ją obracać i przybliżać." /></aside>
      <div className="tresc">
        <div className="wybor" role="group" aria-label="Zakres">
          {RODZAJE.map(([r, n]) => <a key={r} href={`#/miejsca/${r}${widok === 'karty' ? '/karty' : ''}`} aria-current={r === rodzaj ? 'page' : undefined}>{n}</a>)}
          <a className="osobno" href={`#/miejsca/${rodzaj}${widok === 'karty' ? '' : '/karty'}`}>{widok === 'karty' ? 'Wróć do pytań' : 'Przeglądaj karty'}</a>
        </div>
        {blad ? <BladMapy ponow={ponow} /> : !mapa || !gotowy ? <p className="cicho">Wczytuję mapę…</p>
          : otwarta ? <Karta key={otwarta.id} m={otwarta} mapa={mapa} rodzaj={rodzaj} g={gl.current!} tap={tap} />
          : widok === 'karty' ? <Lista rodzaj={rodzaj} g={gl.current!} mapa={mapa} tap={tap} />
          : <Quiz key={rodzaj + powtorka} powtorka={powtorka} rodzaj={rodzaj} mapa={mapa} g={gl.current!} tap={tap} />}
      </div>
    </main>
  )
}

type Tap = { current: (o: Obiekt) => void }

const doPowtorzenia = (r: RodzajMiejsca) => { const p = postep().p, dzis = numerDnia(); return nazwyRodzaju(r).filter((n) => poNazwie.has(n) && doPowtorki(p[idMiejsca(n)], dzis)) }

function Quiz({ rodzaj, powtorka, mapa, g, tap }: { rodzaj: RodzajMiejsca; powtorka: boolean; mapa: Mapa; g: Globus; tap: Tap }) {
  const kolejka = useRef<string[]>([]), bledy = useRef<Record<string, number>>({}), [runda, setRunda] = useState({ ile: -1, zrobione: 0 })
  const [q, setQ] = useState<Pytanie | null>(null), [odp, setOdp] = useState<Obiekt | null | 'niewiem'>(null)
  const [pf, setPf] = useState<(boolean | null)[]>([]), [koniecPF, setKoniecPF] = useState(false), [litery, setLitery] = useState(tylkoLitery)
  const gora = useRef<HTMLHeadingElement>(null)
  const pytanie = RODZAJE.find(([r]) => r === rodzaj)![2]

  const zadaj = useCallback((n: string | undefined) => {
    const m = n ? poNazwie.get(n) : undefined
    wstrzymaj(); setOdp(null); setKoniecPF(false); setPf(m ? m.pf.map(() => null) : [])
    if (!m) { setQ(null); g.litery = {}; g.stan = {}; g.cel = null; g.rysuj(); return }
    const wybor = kandydaci(mapa, rodzaj, m.id)
    const ile = postep().p[idMiejsca(m.id)]
    setQ({ m, wybor, opis: ((ile?.o ?? 0) + (ile?.z ?? 0)) % m.opisy.length })
    g.cel = null; g.podpis = null
    g.litery = Object.fromEntries(wybor.map((o, i) => [o.id, LITERY[i]])); g.stan = Object.fromEntries(wybor.map((o) => [o.id, 'kand']))
    if (rodzaj === 'panstwa') g.obejmij(wybor); else calaPolska(g)
  }, [g, mapa, rodzaj])
  const zacznij = useCallback(() => {
    const p = postep().p, nazwy = powtorka ? doPowtorzenia(rodzaj) : nazwyRodzaju(rodzaj).filter((n) => poNazwie.has(n))
    kolejka.current = ulozKolejke(nazwy, Object.fromEntries(nazwy.flatMap((n) => (p[idMiejsca(n)] ? [[n, p[idMiejsca(n)]]] : []))))
    bledy.current = {}; setRunda({ ile: kolejka.current.length, zrobione: 0 }); zadaj(kolejka.current[0])
  }, [rodzaj, powtorka, zadaj])
  useEffect(() => { zacznij() }, [zacznij])

  const cel = q && obiektMiejsca(mapa, rodzaj, q.m.id)!, trafione = !!odp && odp !== 'niewiem' && odp === cel
  const odpowiedz = (o: Obiekt | 'niewiem') => {
    if (!q || odp || (o !== 'niewiem' && !q.wybor.includes(o))) return
    setOdp(o)
    // złe miejsce zapisuje się od razu, żeby pomyłka nie zginęła po wyjściu z ekranu
    if (o === 'niewiem' || o !== cel) zapiszOdpowiedz(idMiejsca(q.m.id), false, o === 'niewiem' ? undefined : o.n)
    g.stan = Object.fromEntries(q.wybor.map((x) => [x.id, x === cel ? 'ok' : x === o ? 'zle' : 'kand'])); g.rysuj()
    gora.current?.scrollIntoView({ block: 'nearest' })
  }
  useEffect(() => { tap.current = (o) => odpowiedz(o); return () => { tap.current = () => {} } })

  const bledyPF = q ? q.m.pf.filter((s, i) => pf[i] !== s.p).length : 0
  /** Zaliczone: dobre miejsce i najwyżej jeden błąd w zdaniach prawda/fałsz. */
  const zaliczone = trafione && bledyPF <= 1
  const sprawdzPF = () => {
    if (!q) return
    setKoniecPF(true)
    if (trafione) zapiszOdpowiedz(idMiejsca(q.m.id), zaliczone)
  }
  const dalej = () => {
    if (!q) return
    kolejka.current = popraw(kolejka.current, q.m.id, zaliczone, bledy.current)
    setRunda((r) => ({ ...r, zrobione: r.zrobione + (zaliczone ? 1 : 0) }))
    zadaj(kolejka.current[0]); scrollTo(0, 0)
  }
  const drugi: RodzajMiejsca = rodzaj === 'panstwa' ? 'wojewodztwa' : 'panstwa'
  if (runda.ile < 0) return null // pierwsza kolejka dopiero się układa
  if (!q || !cel) {
    const tam = powtorka ? doPowtorzenia(drugi).length : 0
    return (
      <>
        <h1>{runda.ile ? 'Koniec' : 'Nic do powtórki'}</h1>
        <p>{!runda.ile ? 'Na dziś wszystko powtórzone. Możesz poznać coś nowego.' : `${runda.ile === 1 ? 'Jedno miejsce za Tobą.' : `Wszystkie ${runda.ile} za Tobą.`} To, co sprawiło kłopot, wróci w powtórce.`}</p>
        <div className="wybor">
          {tam > 0 && <a href={`#/miejsca/${drugi}/powtorka`}>{`Powtórz ${drugi === 'panstwa' ? 'państwa' : 'województwa'} (${tam})`}</a>}
          {powtorka ? <a href={`#/miejsca/${rodzaj}`}>Wszystkie {rodzaj === 'panstwa' ? 'państwa' : 'województwa'}</a> : <button type="button" onClick={zacznij}>Jeszcze raz</button>}
          <a href="#/">Start</a>
        </div>
      </>
    )
  }
  const wpis = postep().p[idMiejsca(q.m.id)]
  return (
    <>
      <h1 ref={gora}>{pytanie}</h1>
      {powtorka && !odp && <p className="cicho">Powtórka na dziś</p>}
      <p className="opis-miejsca">{q.m.opisy[q.opis].t}</p>
      {!odp ? (
        <>
          <div className={'odpowiedzi' + (litery ? ' same' : '')} role="group" aria-label="Odpowiedzi">
            {q.wybor.map((o, i) => <button key={o.id} type="button" onClick={() => odpowiedz(o)} aria-label={litery ? `Miejsce ${LITERY[i]} na mapie` : undefined}><b>{LITERY[i]}</b>{!litery && <span>{o.n}</span>}</button>)}
          </div>
          <div className="wybor">
            <button type="button" onClick={() => odpowiedz('niewiem')}>Nie wiem</button>
            <button type="button" aria-pressed={litery} onClick={() => { tylkoLitery = !litery; setLitery(!litery) }}>Trudniej: same litery</button>
          </div>
        </>
      ) : (
        <>
          <div className="wynik" role="status" data-ok={trafione}><strong>{trafione ? `Dobrze, to ${cel.n}` : `To ${cel.n}`}</strong><span>{!trafione && odp !== 'niewiem' ? `Twoja odpowiedź: ${odp.n}. ` : ''}{q.m.opisy[q.opis].klucz}{!trafione && odp !== 'niewiem' && odp.n === q.m.nie_myl.z ? ' ' + q.m.nie_myl.czym : ''}</span></div>
          <div className="sekcja">
            <strong>Prawda czy fałsz?</strong>
            {trafione && !koniecPF && <p className="cicho">Miejsce się zalicza, gdy w zdaniach jest najwyżej jeden błąd.</p>}
            <div className="pf">{q.m.pf.map((s, i) => (
              <div key={s.t} data-ok={koniecPF ? pf[i] === s.p : undefined}>
                <p>{s.t}</p>
                <div role="group" aria-label={`Ocena zdania ${i + 1}`}>{([true, false] as const).map((w) => <button key={String(w)} type="button" disabled={koniecPF} aria-pressed={pf[i] === w} onClick={() => setPf(pf.map((x, j) => (j === i ? w : x)))}>{w ? 'Prawda' : 'Fałsz'}</button>)}</div>
                {koniecPF && <p className="wyjasnienie"><b>{pf[i] === s.p ? 'Dobrze. ' : s.p ? 'To prawda. ' : 'To fałsz. '}</b>{s.w}</p>}
              </div>
            ))}</div>
          </div>
          {!koniecPF ? <button className="guzik" type="button" disabled={pf.includes(null)} onClick={sprawdzPF}>{pf.includes(null) ? 'Oceń wszystkie zdania' : 'Sprawdź'}</button> : (
            <>
              <button className="guzik" type="button" onClick={dalej}>{zaliczone ? 'Zaliczone, dalej' : 'Dalej, wróci za chwilę'}</button>
              {zaliczone && wpis && <p className="cicho">{kiedyWroci(wpis)}</p>}
              {trafione && !zaliczone && <p className="cicho">Miejsce jest dobre, ale błędów w zdaniach jest za dużo, żeby je zaliczyć.</p>}
              <Cechy m={q.m} />
            </>
          )}
        </>
      )}
      <div className="licznik"><span className="slupek" aria-hidden="true"><span style={{ width: `${(runda.zrobione / runda.ile) * 100}%` }} /></span><span>{runda.zrobione} z {runda.ile}</span></div>
    </>
  )
}

/** The World Factbook nie jest już dostępny u wydawcy, więc link prowadzi do kopii danych. */
const nazwaZrodla = (z: string) => (z.includes('factbook') ? 'The World Factbook (kopia danych)' : new URL(z).hostname.replace(/^www\./, ''))

function Cechy({ m }: { m: Miejsce }) {
  return (
    <>
      <h2>Co warto wiedzieć: {m.id}</h2>
      <dl className="cechy cechy-miejsca">{DZIEDZINY.map(([k, n]) => {
        const c = m.cechy.filter((x) => x.k === k)
        return c.length ? <div key={k}><dt>{n}</dt><dd>{c.map((x) => <p key={x.t}>{x.t} <span>{x.d}</span></p>)}</dd></div> : null
      })}</dl>
      <p className="wzor"><strong>Nie pomyl z: {m.nie_myl.z}. </strong>{m.nie_myl.czym}</p>
      <details className="zrodla-karty"><summary>Skąd te informacje</summary><ul>{m.zrodla.map((z) => <li key={z}><a href={z} target="_blank" rel="noreferrer">{nazwaZrodla(z)}</a></li>)}</ul></details>
    </>
  )
}

function Karta({ m, mapa, rodzaj, g, tap }: { m: Miejsce; mapa: Mapa; rodzaj: RodzajMiejsca; g: Globus; tap: Tap }) {
  useEffect(() => {
    const o = obiektMiejsca(mapa, rodzaj, m.id)!, inne = obiektMiejsca(mapa, rodzaj, m.nie_myl.z)
    g.litery = {}; g.stan = {}; g.cel = o.id; g.podpis = { t: o.n, p: o.p }
    if (rodzaj === 'panstwa') { if (inne && rozpietosc([o, inne]) < 0.95) g.obejmij([o, inne], false, 5); else g.lecDo(o, 1, 5) } else calaPolska(g)
    tap.current = (x) => { if (poNazwie.has(x.n)) location.hash = `#/miejsca/${rodzaj}/${encodeURIComponent(x.n)}` }
    scrollTo(0, 0)
    return () => { tap.current = () => {}; g.cel = null; g.podpis = null }
  }, [m, mapa, rodzaj, g, tap])
  return <><a className="wroc" href={`#/miejsca/${rodzaj}/karty`}>Wszystkie karty</a><Cechy m={m} /></>
}

function Lista({ rodzaj, g, mapa, tap }: { rodzaj: RodzajMiejsca; g: Globus; mapa: Mapa; tap: Tap }) {
  const { p } = usePostep(), dzis = numerDnia()
  const nazwy = nazwyRodzaju(rodzaj).filter((n) => poNazwie.has(n)).sort((a, b) => a.localeCompare(b, 'pl'))
  useEffect(() => {
    g.litery = {}; g.podpis = null; g.cel = null
    g.stan = Object.fromEntries(MIEJSCA.map((m) => [`${rodzaj}:${m.id}`, 'kand' as const])); g.rysuj()
    tap.current = (x) => { if (poNazwie.has(x.n)) location.hash = `#/miejsca/${rodzaj}/${encodeURIComponent(x.n)}` }
    return () => { tap.current = () => {} }
  }, [rodzaj, g, mapa, tap])
  return (
    <>
      <h1>Karty</h1>
      <p className="cicho">Wybierz miejsce z listy albo dotknij go na mapie.</p>
      <ul className="lista-miejsc">{nazwy.map((n) => {
        const w = p[idMiejsca(n)]
        return <li key={n}><a href={`#/miejsca/${rodzaj}/${encodeURIComponent(n)}`}><span>{n}</span><span className="cicho">{!w ? '' : w.l >= UMIE ? 'umiesz' : doPowtorki(w, dzis) ? 'do powtórki' : 'w nauce'}</span></a></li>
      })}</ul>
    </>
  )
}
