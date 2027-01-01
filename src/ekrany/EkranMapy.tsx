import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { KRAINY_PARKOW, LEGENDY, NAZWY_WARSTW, PYTANIA, SKALNE, SUROWCE, ZAKRESY, surowiecZloza, zestaw, type Mapa, type Obiekt, type Warstwa, type Zakres } from '../mapa/dane.ts'
import { Globus } from '../mapa/globus.ts'
import { sprawdzNazwe, uprosc } from '../nauka/nazwy.ts'
import { ochrona, wstrzymaj, zaWczesnie } from './ochrona.ts'
import { doPowtorki, kiedyWroci, numerDnia, ulozKolejke } from '../nauka/powtorki.ts'
import { postep, zapiszOdpowiedz } from '../nauka/zapis.ts'
import { BladMapy, Powrot, useMapa } from './wspolne.tsx'

type Tryb = 'nazwij' | 'wskaz' | 'ogladaj'
interface Wynik { ok: boolean; tytul: string; opis: string }
interface Props { zakres: Zakres; warstwa: Warstwa; powtorka?: 'dzis' | 'trudne' }
const NA_RAZ = 40
const TRYBY: [Tryb, string][] = [['nazwij', 'Nazwij'], ['wskaz', 'Wskaż'], ['ogladaj', 'Oglądaj']]
/** Słowa rodzaju z ogonkami, do podpowiedzi. */
const RODZAJ_PL: Record<string, string> = {
  masyw: 'masyw', pasmo: 'pasmo', lancuch: 'łańcuch', rzeka: 'rzeka', jezioro: 'jezioro', wyspa: 'wyspa', wyspy: 'wyspa', archipelag: 'archipelag', wyzyna: 'wyżyna', plaskowyz: 'płaskowyż', nizina: 'nizina', morze: 'morze', zatoka: 'zatoka',
  ciesnina: 'cieśnina', kanal: 'kanał', polwysep: 'półwysep', przyladek: 'przylądek', kotlina: 'kotlina', pustynia: 'pustynia', row: 'rów', pobrzeze: 'pobrzeże', pojezierze: 'pojezierze', wojewodztwo: 'województwo', prad: 'prąd', elektrownia: 'elektrownia', panstwo: 'państwo', kraj: 'kraj', republika: 'republika', miasto: 'miasto', stolica: 'stolica',
}
const PO_ILU = 3 // po tylu pytaniach wraca błędna odpowiedź
let ostatniTryb: Tryb = 'nazwij'

/** Zestaw, na którego tle pytamy o rzecz z powtórki: najmniejszy, w którym występuje. */
function tloPowtorki(o: Obiekt): [Zakres, Warstwa] {
  for (const z of ZAKRESY) if (o.zakresy.includes(z.k) && z.warstwy.includes(o.z)) return [z.k, o.z]
  return ['P', 'krainy']
}
export function idsDoPowtorki(mapa: Mapa): string[] {
  const p = postep().p, dzis = numerDnia()
  return mapa.obiekty.filter((o) => doPowtorki(p[o.id], dzis)).map((o) => o.id)
}
function trudne(mapa: Mapa): string[] {
  const w = new Set<string>()
  for (const [k] of Object.entries(postep().m).sort((a, b) => b[1] - a[1]).slice(0, 10)) { const [z, a, b] = k.split('|'); for (const n of [a, b]) if (mapa.poId.has(`${z}:${n}`)) w.add(`${z}:${n}`) }
  return [...w]
}

export function EkranMapy({ zakres, warstwa, powtorka }: Props) {
  const { mapa, blad, ponow } = useMapa()
  const cv = useRef<HTMLCanvasElement>(null), karta = useRef<HTMLElement>(null), pasek = useRef<HTMLElement>(null), pole = useRef<HTMLInputElement>(null), dalejRef = useRef<HTMLButtonElement>(null)
  const g = useRef<Globus | null>(null), kolejka = useRef<string[]>([]), tlo = useRef<[Zakres, Warstwa]>([zakres, warstwa]), pisane = useRef(false), oddal = useRef(false), dolKarty = useRef(0)
  const [gotowy, setGotowy] = useState(false)
  const [tryb, setTryb] = useState<Tryb>(powtorka && ostatniTryb === 'ogladaj' ? 'nazwij' : ostatniTryb)
  const [cel, setCel] = useState<Obiekt | null>(null), [wynik, setWynik] = useState<Wynik | null>(null), [wpis, setWpis] = useState(''), [uwaga, setUwaga] = useState('')
  const [runda, setRunda] = useState<{ ile: number; pierwsze: Record<string, boolean>; zrobione: number }>({ ile: 0, pierwsze: {}, zrobione: 0 })
  const [koniec, setKoniec] = useState(false), [ogladane, setOgladane] = useState<Obiekt | null>(null)
  const lista = useMemo(() => (mapa ? zestaw(mapa, zakres, warstwa) : []), [mapa, zakres, warstwa])

  // globus żyje tak długo jak ekran
  useEffect(() => {
    if (!mapa || !cv.current) return
    const gl = new Globus(cv.current, mapa)
    g.current = gl
    if (import.meta.env.DEV || location.search.includes('test')) (window as any).__globus = gl
    const uklad = () => {
      const W = innerWidth, vv = visualViewport, klaw = vv ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0
      const k = karta.current?.getBoundingClientRect(), p = pasek.current?.getBoundingClientRect()
      // mapa zajmuje większą z dwóch wolnych części: obok karty albo pod nią
      const prawa = k?.right ?? 0, gora = p?.bottom ?? 0, H = innerHeight - klaw
      dolKarty.current = Math.max(dolKarty.current, k?.bottom ?? 0) // karta rośnie po odpowiedzi, a mapa ma przy tym nie skakać
      const obok = Math.min(W - prawa, H - gora), pod = Math.min(W, H - dolKarty.current)
      gl.odstepy = obok >= pod && W > 760 ? { l: prawa + 8, t: gora - 24, r: 0, b: klaw } : { l: 0, t: dolKarty.current - 4, r: 0, b: klaw }
      if (klaw > 0) scrollTo(0, 0)
      gl.rysuj()
    }
    const ro = new ResizeObserver(uklad)
    if (karta.current) ro.observe(karta.current)
    if (pasek.current) ro.observe(pasek.current)
    addEventListener('resize', uklad); visualViewport?.addEventListener('resize', uklad)
    uklad(); setGotowy(true)
    return () => { ro.disconnect(); removeEventListener('resize', uklad); visualViewport?.removeEventListener('resize', uklad); gl.zniszcz(); g.current = null; setGotowy(false) }
  }, [mapa])

  const pokazTlo = useCallback((z: Zakres, w: Warstwa) => { tlo.current = [z, w]; g.current?.ustawZestaw(w, zestaw(mapa!, z, w), z === 'P') }, [mapa])

  const zadaj = useCallback((id: string | undefined, t: Tryb, lec = true) => {
    const gl = g.current
    if (!gl || !mapa) return
    setWynik(null); setWpis(''); setUwaga(''); gl.podpis = null
    dolKarty.current = 0 // karta po odpowiedzi była wyższa, a przy nowym pytaniu mapa odzyskuje miejsce
    const o = id ? mapa.poId.get(id) : undefined
    if (!o) { gl.cel = null; gl.rysuj(); setCel(null); setKoniec(true); return }
    if (powtorka) { const [z, w] = tloPowtorki(o); if (z !== tlo.current[0] || w !== tlo.current[1]) { pokazTlo(z, w); oddal.current = true } }
    const z = ZAKRESY.find((x) => x.k === tlo.current[0])!
    gl.cel = t === 'nazwij' ? o.id : null
    if (t === 'nazwij' && lec) gl.lecDo(o, z.k === 'P' ? 10 : z.k === 'E' ? 2.4 : 1.2, z.k === 'P' ? 16 : 9)
    else if (t === 'wskaz' && oddal.current) gl.dolec(z.rot, z.z)
    oddal.current = false
    gl.rysuj(); setCel(o)
  }, [mapa, pokazTlo, powtorka])

  const zacznij = useCallback((t: Tryb) => {
    const gl = g.current
    if (!gl || !mapa) return
    ostatniTryb = t; dolKarty.current = 0
    gl.stan = {}; gl.cel = null; gl.podpis = null
    setTryb(t); setKoniec(false); setWynik(null); setOgladane(null); setCel(null); setUwaga('')
    const p = postep().p
    let ids: string[]
    if (powtorka) {
      const wszystkie = powtorka === 'dzis' ? idsDoPowtorki(mapa) : trudne(mapa)
      // rzeczy z jednego zestawu idą po kolei, żeby mapa nie przeskakiwała po każdym pytaniu
      const grupa = (id: string) => tloPowtorki(mapa.poId.get(id)!).join('/')
      const los = ulozKolejke(wszystkie, p), grupy = [...new Set(los.map(grupa))]
      ids = los.sort((a, b) => grupy.indexOf(grupa(a)) - grupy.indexOf(grupa(b))).slice(0, NA_RAZ)
      if (ids[0]) { const [z, w] = tloPowtorki(mapa.poId.get(ids[0])!); pokazTlo(z, w) }
    } else { ids = ulozKolejke(lista.map((o) => o.id), p); pokazTlo(zakres, warstwa) }
    kolejka.current = ids
    setRunda({ ile: ids.length, pierwsze: {}, zrobione: 0 })
    if (t === 'ogladaj') { gl.rysuj(); return }
    oddal.current = t === 'wskaz'
    zadaj(ids[0], t)
  }, [mapa, lista, pokazTlo, powtorka, zakres, warstwa, zadaj])

  // zmiana zestawu: nowa runda i przelot nad właściwy obszar
  useEffect(() => {
    if (!gotowy || !g.current) return
    const z = ZAKRESY.find((x) => x.k === zakres)!
    if (!powtorka && (tryb !== 'nazwij')) g.current.dolec(z.rot, z.z)
    zacznij(powtorka && tryb === 'ogladaj' ? 'nazwij' : tryb)
    // tryb zmienia się przez zacznij(), więc celowo nie jest zależnością
  }, [gotowy, zakres, warstwa, powtorka])

  const ocen = (ok: boolean, tytul: string, opis: string, pomylono?: string) => {
    const gl = g.current!, o = cel!
    const w = zapiszOdpowiedz(o.id, ok, pomylono)
    kolejka.current = kolejka.current.filter((x) => x !== o.id)
    if (!ok) kolejka.current.splice(PO_ILU, 0, o.id)
    gl.stan = { ...gl.stan, [o.id]: ok ? 'ok' : 'zle' }
    gl.cel = ok ? null : o.id
    gl.podpis = { t: o.n, p: o.p }
    gl.rysuj()
    setRunda((r) => ({ ...r, pierwsze: o.id in r.pierwsze ? r.pierwsze : { ...r.pierwsze, [o.id]: ok }, zrobione: r.zrobione + (ok ? 1 : 0) }))
    setWynik({ ok, tytul, opis: [opis, o.u, ok ? kiedyWroci(w) : 'Zapytam jeszcze raz za chwilę.'].filter(Boolean).join(' ') })
    setUwaga('')
  }
  const dalej = () => { wstrzymaj(); zadaj(kolejka.current[0], tryb); if (pisane.current) pole.current?.focus({ preventScroll: true }) }
  const sprawdz = (e: FormEvent) => {
    e.preventDefault()
    pisane.current = document.activeElement === pole.current
    if (wynik) return dalej()
    if (!cel || !mapa) return
    const surowiec = cel.z === 'surowce' ? surowiecZloza(cel) : undefined
    const r = surowiec ? sprawdzNazwe(wpis, surowiec, SUROWCE) : sprawdzNazwe(wpis, cel, zestaw(mapa, ...tlo.current))
    if (r.w === 'zle' && cel.z === 'parki' && KRAINY_PARKOW[uprosc(wpis)]?.includes(cel.a[0])) { setUwaga('Miejsce się zgadza, ale park nazywa się trochę inaczej. Wpisz nazwę parku.'); return }
    if (r.w === 'zle' && surowiec && SKALNE.includes(surowiec.n) && /^(surow\w* skaln\w*|skal\w*|kamien\w*|kruszyw\w*)$/.test(uprosc(wpis))) { setUwaga('Dokładniej: jaka to skała?'); return }
    if (r.w === 'puste') { setUwaga('Najpierw wpisz nazwę albo wybierz „Nie wiem”.'); return }
    if (r.w === 'niepelne') { setUwaga('Dobry początek, ale to nie cała nazwa. Dopisz resztę.'); return }
    if (r.w === 'rodzaj') { setUwaga(`Nazwa się zgadza, ale to nie ${r.rodzaj === 'gory' ? 'są góry' : 'jest ' + RODZAJ_PL[r.rodzaj]}. Popraw i sprawdź jeszcze raz.`); return }
    if (surowiec) return ocen(r.w !== 'zle', r.w === 'ok' ? 'Dobrze' : r.w === 'literowka' ? 'Dobrze, ale z literówką' : 'To: ' + surowiec.n, `${r.w === 'zle' ? `Twoja odpowiedź: ${wpis.trim()}. ` : ''}${cel.n}: ${surowiec.n}.`)
    const skad = cel.k && cel.z === 'stolice' ? ` (${cel.k})` : ''
    if (r.w === 'ok') ocen(true, 'Dobrze', `${cel.n}${skad}.`)
    else if (r.w === 'literowka') ocen(true, 'Dobrze, ale z literówką', `Poprawna pisownia: ${cel.n}.`)
    else ocen(false, 'To jest: ' + cel.n, `Twoja odpowiedź: ${wpis.trim()}.`, r.pomylone)
  }
  const tap = (o: Obiekt | null, trafione: Obiekt[]) => {
    if (zaWczesnie()) return // drugie tapnięcie w „Dalej”, gdy pod palcem jest już mapa
    const gl = g.current!
    if (tryb === 'ogladaj') { gl.podpis = o ? { t: o.n, p: o.p } : null; gl.cel = o?.id ?? null; gl.rysuj(); setOgladane(o); return }
    if (wynik || !cel || koniec) return
    if (tryb === 'nazwij') {
      if (!o || o.id === cel.id || powtorka) return
      kolejka.current = [o.id, ...kolejka.current.filter((x) => x !== o.id)]
      setRunda((r) => ({ ...r, ile: Math.max(r.ile, r.zrobione + kolejka.current.length) }))
      zadaj(o.id, tryb, false)
      return
    }
    wstrzymaj()
    if (trafione.some((x) => x.id === cel.id)) return ocen(true, 'Dobrze', cel.n + '.')
    if (!o) { setUwaga('Tu nie ma nic z tego zestawu. Spróbuj w innym miejscu.'); return }
    oddal.current = true
    const dobry = cel
    ocen(false, `To było: ${o.n}${o.z === 'surowce' ? ` (${o.co})` : ''}`, `${cel.n} ${cel.z === 'prady' ? 'to pogrubiona linia ze strzałkami' : 'świeci na pomarańczowo'}.`, o.n)
    gl.stan = { ...gl.stan, [o.id]: 'zle' }
    const z = tlo.current[0]
    gl.lecDo(dobry, z === 'P' ? 10 : 1.2, z === 'P' ? 14 : 6)
  }
  useEffect(() => { if (g.current) g.current.onTap = tap })
  useEffect(() => { if (wynik && !pisane.current && innerWidth > 760) dalejRef.current?.focus({ preventScroll: true }) }, [wynik])

  const z = ZAKRESY.find((x) => x.k === zakres)!, pierwsze = Object.values(runda.pierwsze), pytam = !!cel && !koniec
  const zblizenie = (k: number) => { const gl = g.current; if (gl) gl.dolec([...gl.rot], Math.max(0.9, Math.min(gl.maxZ, gl.z * k))) }
  return (
    <div className="mapa" {...ochrona}>
      <canvas ref={cv} role="img" aria-label="Mapa do klikania. Przeciągnij, żeby obrócić, rozsuń palce, żeby przybliżyć." />
      <header className="pasek" ref={pasek}>
        <Powrot />
        {powtorka ? <strong className="tytul-paska">{powtorka === 'dzis' ? 'Powtórka na dziś' : 'Najczęściej mylone'}</strong> : (
          <>
            <div className="zakresy" role="group" aria-label="Obszar">
              {ZAKRESY.map((x) => <a key={x.k} href={`#/mapa/${x.k}/${x.warstwy.includes(warstwa) ? warstwa : x.warstwy[0]}`} aria-current={x.k === zakres ? 'true' : undefined}>{x.n}</a>)}
            </div>
            <nav className="zestawy" aria-label="Zestaw">
              {z.warstwy.map((w) => <a key={w} href={`#/mapa/${zakres}/${w}`} aria-current={w === warstwa ? 'page' : undefined} ref={w === warstwa ? wWidoku : undefined}>{NAZWY_WARSTW[w]}</a>)}
            </nav>
          </>
        )}
      </header>
      <section className="karta" ref={karta}>
        <div className="tryby" role="group" aria-label="Sposób nauki" data-ile={powtorka ? 2 : 3}>
          {TRYBY.filter(([k]) => !powtorka || k !== 'ogladaj').map(([k, n]) => <button key={k} type="button" aria-pressed={tryb === k} onClick={() => { pisane.current = false; if (k !== 'nazwij' && !powtorka) g.current?.dolec(z.rot, z.z); zacznij(k) }}>{n}</button>)}
        </div>
        {blad && <BladMapy ponow={ponow} />}
        {!blad && !mapa && <p className="cicho">Wczytuję mapę…</p>}
        {tryb === 'nazwij' && pytam && (
          <form onSubmit={sprawdz}>
            {cel.z === 'stolice' ? <label className="pytanie" htmlFor="odp"><small>Stolica państwa</small>{cel.k}</label> : <label className="pytanie" htmlFor="odp">{cel.z === 'surowce' && <small>{cel.n}</small>}{PYTANIA[cel.z]}</label>}
            <input ref={pole} id="odp" value={wpis} readOnly={!!wynik} onChange={(e) => setWpis(e.target.value)} placeholder={cel.z === 'surowce' ? 'Wpisz surowiec' : 'Wpisz nazwę'} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint={wynik ? 'next' : 'done'} data-ok={wynik ? String(wynik.ok) : undefined} />
            {!wynik && <div className="para"><button className="guzik" type="submit">Sprawdź</button><button className="guzik pusty" type="button" onClick={() => { pisane.current = false; cel.z === 'surowce' ? ocen(false, 'To: ' + cel.co, `${cel.n}: ${cel.co}.`) : ocen(false, 'To jest: ' + cel.n, cel.u ? '' : 'Spójrz, z czym sąsiaduje.') }}>Nie wiem</button></div>}
          </form>
        )}
        {tryb === 'wskaz' && pytam && <p className="pytanie"><small>Dotknij na mapie</small>{cel.n}{cel.z === 'surowce' && <span className="dopisek">{cel.co}</span>}</p>}
        {tryb === 'ogladaj' && mapa && (ogladane
          ? <p className="pytanie"><small>{ogladane.k ? 'Stolica: ' + ogladane.k : ogladane.co ?? NAZWY_WARSTW[ogladane.z]}</small>{ogladane.n}{ogladane.u && <span className="dopisek">{ogladane.u}</span>}</p>
          : <p className="cicho">Dotknij dowolnego miejsca, a pokażę jego nazwę. Nic się tu nie ocenia.</p>)}
        {!wynik && !koniec && mapa && LEGENDY[pytam ? cel!.z : warstwa] && <p className="cicho">{LEGENDY[pytam ? cel!.z : warstwa]}</p>}
        {uwaga && <p className="uwaga" role="status">{uwaga}</p>}
        {wynik && (
          <>
            <div className="wynik" role="status" data-ok={wynik.ok}><strong>{wynik.tytul}</strong><span>{wynik.opis}</span></div>
            <button className="guzik" type="button" ref={dalejRef} onClick={dalej}>Dalej</button>
          </>
        )}
        {koniec && (
          <>
            <p className="pytanie">{runda.ile ? 'Koniec' : 'Dziś nic do powtórki'}</p>
            <p>{runda.ile ? `Za pierwszym razem: ${pierwsze.filter(Boolean).length} z ${pierwsze.length}. ${pierwsze.every(Boolean) ? 'Wszystko dobrze.' : 'Reszta wróci w powtórce.'}` : 'Możesz poznać coś nowego: wybierz zestaw na mapie.'}</p>
            <div className="para">{runda.ile > 0 && <button className="guzik" type="button" onClick={() => zacznij(tryb)}>{powtorka === 'dzis' ? 'Sprawdź, czy coś zostało' : 'Jeszcze raz'}</button>}<a className={'guzik' + (runda.ile ? ' pusty' : '')} href={runda.ile ? '#/' : '#/mapa/E/panstwa'}>{runda.ile ? 'Start' : 'Państwa Europy'}</a></div>
          </>
        )}
        {tryb !== 'ogladaj' && runda.ile > 0 && !koniec && (
          <div className="licznik"><span className="slupek" aria-hidden="true"><span style={{ width: `${(runda.zrobione / runda.ile) * 100}%` }} /></span><span>{runda.zrobione} z {runda.ile}</span></div>
        )}
      </section>
      <div className="przyblizanie">
        <button type="button" className="kolo" aria-label="Przybliż" onClick={() => zblizenie(1.8)}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M9 3v12M3 9h12" /></svg></button>
        <button type="button" className="kolo" aria-label="Oddal" onClick={() => zblizenie(1 / 1.8)}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M3 9h12" /></svg></button>
        <button type="button" className="kolo" aria-label="Pokaż cały globus" onClick={() => { const gl = g.current; gl?.dolec([...gl.rot], 1) }}><svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="8.5" /><ellipse cx="11" cy="11" rx="3.8" ry="8.5" /><path d="M2.5 11h17" /></svg></button>
      </div>
    </div>
  )
}
/** Przewija pasek zestawów tak, żeby wybrany był widoczny. */
function wWidoku(el: HTMLAnchorElement | null) {
  const r = el?.parentElement
  if (el && r) { const a = el.offsetLeft - r.offsetLeft, b = a + el.offsetWidth; if (a < r.scrollLeft || b > r.scrollLeft + r.clientWidth) r.scrollLeft = a - 40 }
}
