import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { DEKLINACJA, DZIALY_OBLICZEN, KIERUNKI, dlug, godz, kat, liczba, noweZadanie, ocen, szer, temp, zapisz, type IdDzialu, type Rysunek, type Zadanie } from '../obliczenia/zadania.ts'
import '../obliczenia/obliczenia.css'
import { Powrot } from './wspolne.tsx'

/** „krok” wskazuje rodzaj zadania: najpierw po kolei od najłatwiejszego, potem losowo. Rośnie tylko po dobrej odpowiedzi. */
interface Stan { seria: number; krok: number }
interface Wynik { ok: boolean; x: number | null; t: string }
const losuj = (id: IdDzialu, krok: number, poprzednie?: Zadanie) => {
  const { rodzaje } = DZIALY_OBLICZEN.find((d) => d.id === id)!, rodzaj = rodzaje[krok]
  let z = noweZadanie(id, Math.random, rodzaj)
  for (let i = 0; i < 20 && poprzednie && z.odp === poprzednie.odp; i++) z = noweZadanie(id, Math.random, rodzaj)
  return z
}

/** Wiersz nie łamie się w środku działania, między liczbą a jednostką ani po jednoliterowym słowie. */
const skl = (t: string) => t.replace(/(^| )([aiouwzAIOUWZ]) /g, '$1$2\u00a0').replace(/ ([AB])(?=[ .,)]|$)/g, '\u00a0$1').replace(/ ([=+−×:]) /g, '\u00a0$1\u00a0').replace(/(\d) (?=(czerwca|grudnia|marca|września|km|cm|m|h|min)(?![a-zł]))/g, '$1\u00a0').replace(/m n\.p\.m/g, 'm\u00a0n.p.m').replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0')

/** „dzial” to dział otwarty na początku, na przykład z adresu. */
export function EkranObliczen({ dzial }: { dzial?: string }) {
  const [id, setId] = useState<IdDzialu>(() => DZIALY_OBLICZEN.find((d) => d.id === dzial)?.id ?? 'azymut')
  const [stany, setStany] = useState<Partial<Record<IdDzialu, Stan>>>({}), stan = stany[id] ?? { seria: 0, krok: 0 }
  const [z, setZ] = useState(() => losuj(id, 0)), [tekst, setTekst] = useState(''), [wynik, setWynik] = useState<Wynik | null>(null), [uwaga, setUwaga] = useState('')
  const pole = useRef<HTMLInputElement>(null), tytul = useRef<HTMLHeadingElement>(null), nastepne = useRef<HTMLButtonElement>(null), swieze = useRef(false)

  const zadaj = (nowy: IdDzialu, krok: number) => {
    // adres idzie za działem, żeby po odświeżeniu wrócić w to samo miejsce
    if (nowy !== id) history.replaceState(null, '', location.pathname + location.search + '#/obliczenia/' + nowy)
    setId(nowy); setZ(losuj(nowy, krok, z)); setTekst(''); setWynik(null); setUwaga(''); scrollTo(0, 0)
  }
  useEffect(() => { const d = DZIALY_OBLICZEN.find((x) => x.id === dzial)?.id; if (d && d !== id) zadaj(d, stany[d]?.krok ?? 0) /* tylko gdy zmienia się adres */ }, [dzial])
  const sprawdz = (nieWiem: boolean) => {
    const o = nieWiem ? null : ocen(z, tekst)
    if (o?.w === 'uwaga') { setUwaga(o.t); return }
    const ok = o?.w === 'ok'
    setUwaga(''); setWynik({ ok, x: o?.x ?? null, t: o?.t ?? '' })
    setStany((s) => ({ ...s, [id]: ok ? { seria: stan.seria + 1, krok: stan.krok + 1 } : { ...stan, seria: 0 } }))
    scrollTo(0, 0)
  }
  // klawiatura i czytnik ekranu idą za zadaniem, a strona się przy tym nie przewija
  useEffect(() => { if (wynik) nastepne.current?.focus({ preventScroll: true }); else if (swieze.current) tytul.current?.focus({ preventScroll: true }); swieze.current = true }, [wynik])
  const dopisz = (c: string) => {
    const p = pole.current, tu = p && document.activeElement === p ? p.selectionStart ?? tekst.length : tekst.length
    setUwaga('')
    setTekst(c === '−' ? (/^\s*[-−]/.test(tekst) ? tekst.replace(/^\s*[-−]\s*/, '') : '−' + tekst) : /[A-Z]/.test(c) ? tekst.replace(/\s*[a-z]\s*$/i, '') + c : tekst.slice(0, tu) + c + tekst.slice(tu))
  }
  const promien = z.rys.r === 'azymut' && z.rys.tryb !== 'kierunek' && /^\s*\d+([.,]\d+)?\s*°?\s*$/.test(tekst) ? Math.min(360, parseFloat(tekst.replace(',', '.'))) : null
  const twoja = wynik?.x != null ? zapisz(z, wynik.x) : ''

  return (
    <main className="skaly obliczenia">
      <aside className="obraz">
        <Powrot />
        <div className="rysunek">
          <Rys rys={z.rys} wynik={!!wynik} promien={wynik ? wynik.x : promien} onPromien={wynik ? undefined : (k) => { setUwaga(''); setTekst(String(k)) }} />
        </div>
      </aside>
      <div className="tresc">
        <div className="wybor dzialy" role="group" aria-label="Dział obliczeń">{DZIALY_OBLICZEN.map((d) => <button key={d.id} type="button" aria-pressed={d.id === id} onClick={() => zadaj(d.id, stany[d.id]?.krok ?? 0)}>{d.n}</button>)}</div>
        <h1 ref={tytul} tabIndex={-1}>{z.tytul}</h1>
        <p className="zadanie">{skl(z.tresc)}</p>
        {!wynik ? (
          <form onSubmit={(e: FormEvent) => { e.preventDefault(); sprawdz(false) }}>
            {z.typ === 'kierunek' ? (
              <div className="kierunki" role="group" aria-label={z.pole}>{KIERUNKI.map(([k, n]) => <button key={k} type="button" aria-pressed={tekst === k} onClick={() => { setTekst(k); setUwaga('') }}><b>{k}</b>{n}</button>)}</div>
            ) : (
              <div className="odpowiedz">
                <label htmlFor="odpowiedz">{z.pole}</label>
                <div className="pole-rzad">
                  <span className="pole-jedn"><input id="odpowiedz" ref={pole} type="text" inputMode="decimal" value={tekst} onChange={(e) => { setTekst(e.target.value); setUwaga('') }} autoComplete="off" autoCorrect="off" spellCheck={false} aria-describedby={uwaga ? 'uwaga-pola' : undefined} />{z.jedn && z.typ === 'liczba' && <span aria-hidden="true">{z.jedn}</span>}</span>
                  {z.wstaw.map((c) => <button key={c} type="button" className="znak" aria-label={NAZWY_ZNAKOW[c] ?? c} onPointerDown={(e) => e.preventDefault()} onClick={() => dopisz(c)}>{c}</button>)}
                </div>
                {z.typ === 'kat' && <p className="cicho">{z.dzial === 'czas' ? 'Wpisz stopnie i półkulę, na przykład 5°E.' : `Na przykład 7°05′${z.polkule ? 'N' : ''} albo 7,1${z.polkule ? 'N' : ''}.`}</p>}
              </div>
            )}
            {uwaga && <p className="uwaga" id="uwaga-pola" role="status">{uwaga}</p>}
            <div className="para"><button className="guzik" type="submit">Sprawdź</button><button className="guzik pusty" type="button" onClick={() => sprawdz(true)}>Nie wiem</button></div>
          </form>
        ) : (
          <>
            <div className="wynik" role="status" data-ok={wynik.ok}>
              <strong>{wynik.ok ? `Dobrze, ${z.odpTekst}` : `Wynik to ${z.odpTekst}`}</strong>
              <span>{wynik.x === null ? 'Poniżej jest cały rachunek, krok po kroku.' : wynik.ok ? (twoja === z.odpTekst || z.typ === 'kierunek' ? 'Rachunek krok po kroku jest poniżej.' : `Twoja odpowiedź: ${twoja}. To wystarczająco blisko.`) : `Twoja odpowiedź: ${twoja}. ${skl(wynik.t) || 'Porównaj ją z rachunkiem poniżej.'}`}</span>
            </div>
            <ol className="kroki">{z.kroki.map((k) => <li key={k}><span>{skl(k)}</span></li>)}</ol>
            <p className="wzor"><strong>Najczęstszy błąd: </strong>{skl(z.czesty)}</p>
            <button className="guzik" type="button" ref={nastepne} onClick={() => zadaj(id, stan.krok)}>{wynik.ok ? 'Następne zadanie' : 'Podobne zadanie'}</button>
          </>
        )}
        <p className="licznik" aria-live="polite">{stan.seria ? `Udane pod rząd: ${stan.seria}` : 'Udane pod rząd: jeszcze nic'}</p>
      </div>
    </main>
  )
}
const NAZWY_ZNAKOW: Record<string, string> = { '°': 'wstaw znak stopnia', '′': 'wstaw znak minuty', ':': 'wstaw dwukropek', '−': 'zmień znak na minus albo plus', N: 'półkula północna, N', S: 'półkula południowa, S', E: 'półkula wschodnia, E', W: 'półkula zachodnia, W' }

/* ---------- rysunki: płótno 600 na 520, napisy od 18 wzwyż, żeby były czytelne na telefonie ---------- */
const TUSZ = '#1b1916', PAPIER = '#fffaf0', WODA = '#cfe0e6', RZEKA = '#4f879e', LAS = '#e1e6c9', ZIEMIA = '#e9dcbf', SZARY = '#5c5445', AKCENT = '#ff5a1f', OK = '#1d7a5f'
interface Wspolne { wynik: boolean }
type R<K extends Rysunek['r']> = Extract<Rysunek, { r: K }>
function Rys({ rys, wynik, promien, onPromien }: { rys: Rysunek; wynik: boolean; promien: number | null; onPromien?: (k: number) => void }) {
  switch (rys.r) {
    case 'azymut': return <RysAzymut rys={rys} wynik={wynik} promien={promien} onPromien={onPromien} />
    case 'skala': return <RysSkala rys={rys} wynik={wynik} />
    case 'slonce': return <RysSlonce rys={rys} wynik={wynik} />
    case 'czas': return <RysCzas rys={rys} wynik={wynik} />
    case 'spadek': return <RysSpadek rys={rys} wynik={wynik} />
    case 'temperatura': return <RysTemperatura rys={rys} wynik={wynik} />
  }
}
const Plotno = ({ opis, children }: { opis: string; children: ReactNode }) => <svg viewBox="0 0 600 520" role="img" aria-label={opis}>{children}</svg>
/** Szerokość napisu w przybliżeniu: krój Instrument Sans 600 ma średnio 0,57 wysokości na znak. */
const szerokosc = (t: string, m: number) => [...t].reduce((s, c) => s + (/[ .,:°′ilj|]/.test(c) ? 0.32 : /[mwMW%‰]/.test(c) ? 0.92 : 0.61), 0) * m
type Wyglad = 'ciemna' | 'jasna' | 'akcent' | 'ok'
const BARWY: Record<Wyglad, [string, string, string]> = { ciemna: [TUSZ, PAPIER, TUSZ], jasna: [PAPIER, TUSZ, TUSZ], akcent: [AKCENT, TUSZ, AKCENT], ok: [OK, '#fff', OK] }
/** Napis w pastylce. „od” mówi, która część pastylki leży w punkcie x. Nigdy nie wychodzi poza płótno. */
function Etykieta({ x, y, t, w = 'ciemna', m = 22, od = 'srodek' }: { x: number; y: number; t: string; w?: Wyglad; m?: number; od?: 'lewo' | 'srodek' | 'prawo' }) {
  const s = szerokosc(t, m) + m * 1.1, h = m * 1.6, lewy = Math.min(596 - s, Math.max(4, od === 'lewo' ? x : od === 'prawo' ? x - s : x - s / 2)), [tlo, napis, brzeg] = BARWY[w]
  return <g><rect x={lewy} y={y - h / 2} width={s} height={h} rx={h / 2} fill={tlo} stroke={brzeg} strokeWidth="1.5" /><text x={lewy + s / 2} y={y + m * 0.35} fontSize={m} textAnchor="middle" fill={napis}>{t}</text></g>
}
const Punkt = ({ x, y, t, dx = 0, dy = -24 }: { x: number; y: number; t: string; dx?: number; dy?: number }) => <g><circle cx={x} cy={y} r="9" fill={TUSZ} stroke={PAPIER} strokeWidth="3" /><text x={x + dx} y={y + dy + 9} fontSize="26" className="obrys" textAnchor="middle">{t}</text></g>
const Strzalka = ({ x1, y1, x2, y2, k = AKCENT }: { x1: number; y1: number; x2: number; y2: number; k?: string }) => {
  const a = Math.atan2(y2 - y1, x2 - x1), g = (o: number) => `${x2 - 18 * Math.cos(a + o)} ${y2 - 18 * Math.sin(a + o)}`
  return <path d={`M${x1} ${y1}L${x2} ${y2}M${g(0.5)}L${x2} ${y2}L${g(-0.5)}`} fill="none" stroke={k} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
}
/** Punkt w odległości r od środka, w kierunku azymutu a. */
const pkt = (x: number, y: number, r: number, a: number): [number, number] => [x + r * Math.sin((a * Math.PI) / 180), y - r * Math.cos((a * Math.PI) / 180)]
/** Łuk od azymutu a do b, zgodnie z ruchem wskazówek zegara. */
const luk = (x: number, y: number, r: number, a: number, b: number) => `M${pkt(x, y, r, a).join(' ')}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${pkt(x, y, r, b).join(' ')}`

/** Kawałek mapy: poziomice, las, jezioro, rzeka i droga, w czterech ustawieniach. */
const Mapka = ({ tlo }: { tlo: number }) => (
  <g>
    <clipPath id="ramka"><rect x="8" y="8" width="584" height="504" rx="18" /></clipPath>
    <g clipPath="url(#ramka)">
      <rect width="600" height="520" fill={PAPIER} />
      <g transform={['', 'translate(600 0) scale(-1 1)', 'translate(0 520) scale(1 -1)', 'rotate(180 300 260)'][tlo]}>
        <path d="M-10 330C60 300 120 330 150 390S130 540 60 540H-10Z" fill={LAS} />
        <path d="M430 -10C450 60 520 90 610 80V-10Z" fill={LAS} />
        <path d="M455 385C490 350 560 360 570 400S520 465 480 450 430 412 455 385Z" fill={WODA} stroke={RZEKA} strokeWidth="1.5" />
        <path d="M455 400C390 380 380 300 300 290S180 230 170 160 90 60 60 -10" fill="none" stroke={RZEKA} strokeWidth="3" opacity=".55" />
        <g fill="none" stroke="#b08d57" strokeWidth="1.5" opacity=".55"><ellipse cx="410" cy="190" rx="34" ry="22" /><ellipse cx="408" cy="192" rx="66" ry="46" /><ellipse cx="404" cy="196" rx="100" ry="74" /><ellipse cx="398" cy="200" rx="138" ry="104" /></g>
        <path d="M-10 230C120 250 190 400 330 420S500 500 520 540" fill="none" stroke="#a79a80" strokeWidth="3" strokeDasharray="9 7" />
      </g>
    </g>
    <rect x="8" y="8" width="584" height="504" rx="18" fill="none" stroke={TUSZ} strokeWidth="2" />
  </g>
)

/* ---------- azymut: tarcza z promieniem ---------- */
const TX = 300, TY = 264, TR = 192
function RysAzymut({ rys, wynik, promien, onPromien }: Wspolne & { rys: R<'azymut'>; promien: number | null; onPromien?: (k: number) => void }) {
  const { tryb, kat: a } = rys, cel = tryb === 'powrot' ? (a + 180) % 360 : a, galka = useRef<SVGGElement>(null), ruchomy = tryb !== 'kierunek' && !!onPromien
  // Safari na iPadzie nie zawsze słucha touch-action wewnątrz SVG, więc przewijanie zatrzymuje się tutaj
  useEffect(() => {
    const g = galka.current, stop = (e: Event) => { if (e.cancelable) e.preventDefault() }
    if (!g || !ruchomy) return
    g.addEventListener('touchstart', stop, { passive: false }); g.addEventListener('touchmove', stop, { passive: false })
    return () => { g.removeEventListener('touchstart', stop); g.removeEventListener('touchmove', stop) }
  }, [ruchomy])
  const wskaz = (e: PointerEvent<SVGGElement>) => {
    const m = e.currentTarget.ownerSVGElement?.getScreenCTM()
    if (!m) return
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()), dx = p.x - TX, dy = TY - p.y
    if (Math.hypot(dx, dy) > 12) onPromien?.((Math.round((Math.atan2(dx, dy) * 180) / Math.PI) + 360) % 360)
  }
  const klawisz = (e: KeyboardEvent) => {
    const o = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key], teraz = Math.round(promien ?? 0)
    if (o === undefined && e.key !== 'Home' && e.key !== 'End') return
    e.preventDefault(); onPromien?.(o === undefined ? (e.key === 'Home' ? 0 : 359) : (teraz + o + 360) % 360)
  }
  const pokaz = wynik ? cel : tryb === 'kierunek' ? a : promien, kreska = pokaz ?? 0, barwa = wynik ? AKCENT : TUSZ, [gx, gy] = pkt(TX, TY, TR, kreska)
  const zlyPromien = wynik && promien !== null && tryb !== 'kierunek' && Math.abs(((promien - cel + 540) % 360) - 180) > 5
  // liczba stoi w środku łuku, a przy małym kącie obok, żeby nie zasłaniać kreski
  const [lx, ly] = kreska < 70 ? pkt(TX, TY, 92, -48) : pkt(TX, TY, 92, kreska / 2), drugi = tryb === 'powrot' ? pkt(TX, TY, 128, (a + 180) % 360) : pkt(TX, TY, 128, a), dr = tryb === 'powrot' ? cel : a, bok = pkt(0, 0, tryb === 'powrot' ? 46 : 32, dr < 180 ? dr + 90 : dr - 90)
  const najblizszy = Math.round(a / 45) * 45
  return (
    <svg viewBox="0 0 600 520" role="group" aria-label={tryb === 'powrot' ? `Mapa z tarczą kompasu ustawioną w punkcie B. Punkt A leży w odległości kilku centymetrów, a droga z A do B ma azymut ${a}°.` : tryb === 'kierunek' ? `Tarcza kompasu w punkcie A z promieniem na azymut ${a}°.` : 'Mapa z tarczą kompasu ustawioną w punkcie A i zaznaczonym punktem B.'}>
      <Mapka tlo={rys.tlo} />
      <circle cx={TX} cy={TY} r={TR} fill={PAPIER} fillOpacity=".72" stroke={TUSZ} strokeWidth="2.5" />
      {wynik && tryb === 'kierunek' && <path d={`M${TX} ${TY}L${pkt(TX, TY, TR, najblizszy - 22.5).join(' ')}A${TR} ${TR} 0 0 1 ${pkt(TX, TY, TR, najblizszy + 22.5).join(' ')}Z`} fill={AKCENT} fillOpacity=".22" />}
      {Array.from({ length: 36 }, (_, i) => { const [x1, y1] = pkt(TX, TY, TR, i * 10), [x2, y2] = pkt(TX, TY, TR - (i % 9 === 0 ? 20 : i % 3 === 0 ? 14 : 8), i * 10); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={TUSZ} strokeWidth={i % 3 ? 1.5 : 3} /> })}
      {Array.from({ length: 12 }, (_, i) => {
        const litera = i % 3 === 0 && (i === 0 || tryb !== 'kierunek'), [x, y] = pkt(TX, TY, TR + (litera ? 38 : 26), i * 30)
        return <text key={i} x={x} y={y + (litera ? 10 : 7)} fontSize={litera ? 28 : 19} className="obrys" textAnchor="middle">{litera ? 'NESW'[i / 3] : i * 30}</text>
      })}
      {wynik && KIERUNKI.map(([k], i) => { if (i === 0 || (tryb !== 'kierunek' && (i % 2 || Math.abs(((i * 45 - dr + 540) % 360) - 180) < 40))) return null; const [x, y] = pkt(TX, TY, TR - 40, i * 45); return tryb === 'kierunek' ? <text key={k} x={x} y={y + 8} fontSize="22" className="obrys" textAnchor="middle">{k}</text> : <text key={k} x={x} y={y + 7} fontSize="18" className="obrys" textAnchor="middle" fill={SZARY}>{i * 45}°</text> })}
      <path d={`M${TX} ${TY}V${TY - TR + 24}M${TX - 9} ${TY - TR + 42}L${TX} ${TY - TR + 24}L${TX + 9} ${TY - TR + 42}`} fill="none" stroke={TUSZ} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {tryb !== 'kierunek' && <line x1={TX} y1={TY} x2={drugi[0]} y2={drugi[1]} stroke={TUSZ} strokeWidth="2" strokeDasharray="3 7" strokeLinecap="round" />}
      {pokaz !== null && kreska > 0 && <><path d={`${luk(TX, TY, 60, 0, kreska)}L${TX} ${TY}Z`} fill={barwa} fillOpacity=".14" /><path d={luk(TX, TY, 60, 0, kreska)} fill="none" stroke={barwa} strokeWidth="4" /></>}
      {zlyPromien && <line x1={TX} y1={TY} x2={pkt(TX, TY, TR, promien)[0]} y2={pkt(TX, TY, TR, promien)[1]} stroke={SZARY} strokeWidth="4" strokeDasharray="12 9" />}
      {tryb === 'powrot' && <g><path d={`M${drugi[0]} ${drugi[1]}v-44`} stroke={TUSZ} strokeWidth="2" /><path d={luk(drugi[0], drugi[1], 26, 0, a)} fill="none" stroke={TUSZ} strokeWidth="3" /></g>}
      {tryb !== 'kierunek' && <Punkt x={drugi[0]} y={drugi[1]} t={tryb === 'powrot' ? 'A' : 'B'} dx={bok[0]} dy={bok[1]} />}
      {tryb === 'powrot' && <text x={drugi[0] + bok[0] - Math.sign(bok[0]) * 8} y={drugi[1] + bok[1] + 32} fontSize="20" className="obrys" textAnchor={bok[0] > 12 ? 'start' : bok[0] < -12 ? 'end' : 'middle'}>{a}°</text>}
      <g ref={galka} className="promien" {...(ruchomy ? { role: 'slider', tabIndex: 0, 'aria-label': 'Promień na tarczy', 'aria-valuemin': 0, 'aria-valuemax': 359, 'aria-valuenow': Math.round(kreska) % 360, 'aria-valuetext': pokaz === null ? 'jeszcze nieustawiony, wskazuje północ' : `${liczba(kreska)} stopni`, onKeyDown: klawisz, onPointerDown: (e: PointerEvent<SVGGElement>) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); wskaz(e) }, onPointerMove: (e: PointerEvent<SVGGElement>) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) wskaz(e) } } : {})}>
        {ruchomy && <circle cx={TX} cy={TY} r={TR + 30} fill="transparent" />}
        <line x1={TX} y1={TY} x2={gx} y2={gy} stroke={barwa} strokeWidth="5" strokeLinecap="round" />
        <circle className="galka" cx={gx} cy={gy} r={ruchomy ? 21 : 9} fill={ruchomy ? PAPIER : barwa} stroke={barwa} strokeWidth="5" />
        {ruchomy && <circle cx={gx} cy={gy} r="6" fill={barwa} />}
      </g>
      <Punkt x={TX} y={TY} t={tryb === 'powrot' ? 'B' : 'A'} dx={kreska > 90 && kreska < 200 ? -26 : 26 * (kreska > 180 ? 1 : -1)} dy={16} />
      {pokaz !== null && <Etykieta x={lx} y={ly} t={`${liczba(kreska)}°`} w={wynik ? 'akcent' : 'ciemna'} m={24} />}
    </svg>
  )
}

/* ---------- skala: odcinek, linijka i podziałka ---------- */
const CM = 44
function RysSkala({ rys, wynik }: Wspolne & { rys: R<'skala'> }) {
  const { cm, naCm } = rys, x0 = 300 - (cm * CM) / 2, x1 = x0 + cm * CM, y = 210, linijka = rys.szukane === 'teren' || wynik, ile = Math.ceil(cm) + (cm % 1 ? 0 : 0.3), teren = (n: number) => (naCm * n >= 1000 ? `${liczba((naCm * n) / 1000)} km` : `${naCm * n} m`)
  return (
    <Plotno opis={`Fragment mapy w skali 1 : ${liczba(rys.skala)} z odcinkiem od A do B${linijka ? `. Linijka pokazuje ${liczba(cm)} cm` : ` i podpisem ${rys.teren}`}.`}>
      <Mapka tlo={rys.tlo} />
      <g transform={`rotate(${[-7, 6, -4, 8][rys.tlo]} 300 230)`}>
        {linijka && (
          <g>
            <rect x={x0 - 16} y={y + 12} width={ile * CM + 62} height="68" rx="6" fill="#f6e3a8" fillOpacity=".95" stroke={TUSZ} strokeWidth="2" />
            {wynik && <rect x={x0} y={y + 12} width={CM} height="68" fill={AKCENT} fillOpacity=".55" />}
            {Array.from({ length: Math.floor(ile * 10) + 1 }, (_, i) => <line key={i} x1={x0 + i * CM * 0.1} x2={x0 + i * CM * 0.1} y1={y + 13} y2={y + 13 + (i % 10 === 0 ? 24 : i % 5 === 0 ? 17 : 9)} stroke={TUSZ} strokeWidth={i % 10 === 0 ? 2.5 : i % 5 === 0 ? 2 : 1} />)}
            {Array.from({ length: Math.floor(ile) + 1 }, (_, i) => <text key={i} x={x0 + i * CM} y={y + 62} fontSize="22" textAnchor="middle" fill={TUSZ}>{i}</text>)}
            <text x={x0 + ile * CM + 40} y={y + 62} fontSize="18" textAnchor="end" fill={TUSZ}>cm</text>
            <path d={`M${x0} ${y}v14M${x1} ${y}v14`} stroke={wynik ? AKCENT : TUSZ} strokeWidth="2.5" />
          </g>
        )}
        <line x1={x0} y1={y} x2={x1} y2={y} stroke={wynik ? AKCENT : TUSZ} strokeWidth="5" />
        <Punkt x={x0} y={y} t="A" dy={-32} /><Punkt x={x1} y={y} t="B" dy={-32} />
        {wynik ? <Etykieta x={300} y={y - (cm < 6 ? 76 : 36)} t={`${liczba(cm)} cm = ${rys.teren}`} w="akcent" /> : rys.szukane === 'mapa' ? <Etykieta x={300} y={y - (cm < 6 ? 76 : 36)} t={rys.teren} /> : null}
        {wynik && <><path d={`M${x0 + CM / 2} ${y + 82}v16`} stroke={AKCENT} strokeWidth="3" /><Etykieta x={x0 - 14} y={y + 114} t={`1 cm = ${teren(1)}`} w="jasna" od="lewo" /></>}
      </g>
      <Etykieta x={26} y={44} t={`1 : ${liczba(rys.skala)}`} od="lewo" m={24} />
      <g>
        <rect x="26" y="418" width={CM * 4 + 96} height="78" rx="12" fill={PAPIER} fillOpacity=".92" />
        {[0, 1, 2, 3].map((i) => <rect key={i} x={48 + i * CM} y="466" width={CM} height="13" fill={i % 2 ? PAPIER : TUSZ} stroke={TUSZ} strokeWidth="2" />)}
        {[0, 2, 4].map((i) => <text key={i} x={48 + i * CM} y="455" fontSize="20" textAnchor="middle" fill={TUSZ}>{i ? teren(i) : 0}</text>)}
      </g>
    </Plotno>
  )
}

/* ---------- wysokość Słońca: przekrój nieba nad obserwatorem ---------- */
function RysSlonce({ rys, wynik }: Wspolne & { rys: R<'slonce'> }) {
  const X = 300, Y = 416, PR = 260, str = rys.strona === 'S' ? 1 : -1, h = rys.h / 60, odZenitu = 90 - h
  // na rysunku kąt liczy się od zenitu, w prawo ku południu
  const slonce = str * odZenitu, rownik = rys.fi / 60, [sx, sy] = pkt(X, Y, PR, slonce), [ex, ey] = pkt(X, Y, PR, rownik), miedzy = (r: number, a: number, b: number) => luk(X, Y, r, Math.min(a, b), Math.max(a, b))
  const znaneH = wynik || rys.szukane === 'fi', znaneFi = wynik || rys.szukane === 'h', leg = str > 0 ? 34 : 392, [fx, fy] = pkt(X, Y, PR - 62, rownik * (Math.abs(slonce - rownik / 2) < 9 ? 0.8 : 0.5)), [dx, dy] = pkt(X, Y, PR + 26, (slonce + rownik) / 2), [hx, hy] = pkt(X, Y, 122, str * (90 - h / 2))
  const afi = Math.abs(rys.fi), surowe = 5400 - afi + rys.lato * DEKLINACJA, zn = rys.lato ? ` ${rys.lato > 0 ? '+' : '−'} 23°26′` : ''
  const rachunek = rys.szukane === 'fi' ? `φ = 90° − ${kat(rys.h)}${zn} = ${kat(afi)}` : surowe > 5400 ? `90° − ${kat(afi)}${zn} = ${kat(surowe)}, a 180° − ${kat(surowe)} = ${kat(rys.h)}` : `h = 90° − ${kat(afi)}${zn} = ${kat(rys.h)}`
  const wiersze: [string, string, string][] = [['φ', znaneFi ? szer(rys.fi) : '?', TUSZ], ...(rys.lato ? [['δ', '23°26′', AKCENT] as [string, string, string]] : []), ['h', znaneH ? kat(rys.h) : '?', OK]]
  return (
    <Plotno opis={`Niebo nad obserwatorem, ${rys.data}. Słońce góruje po ${rys.strona === 'S' ? 'południowej' : 'północnej'} stronie nieba${znaneH ? ` na wysokości ${kat(rys.h)}` : ''}.`}>
      <path d={`M${X - PR} ${Y}A${PR} ${PR} 0 0 1 ${X + PR} ${Y}Z`} fill={WODA} fillOpacity=".5" stroke={TUSZ} strokeWidth="2" />
      <rect x="0" y={Y} width="600" height={520 - Y} fill={ZIEMIA} />
      {Array.from({ length: 17 }, (_, i) => { const a = (i + 1) * 10 - 90, p = pkt(X, Y, PR, a), q = pkt(X, Y, PR - (a % 30 ? 8 : 14), a); return <line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={TUSZ} strokeWidth="1.5" opacity=".6" /> })}
      <line x1={X} y1={Y} x2={X} y2={Y - PR} stroke={TUSZ} strokeWidth="2" strokeDasharray="4 8" />
      <text x={X} y={Y - PR - 46} fontSize="22" textAnchor="middle" fill={TUSZ}>zenit</text>
      <path d={`${miedzy(70, slonce, str * 90)}L${X} ${Y}Z`} fill={OK} fillOpacity=".16" /><path d={miedzy(70, slonce, str * 90)} fill="none" stroke={OK} strokeWidth="5" />
      {wynik && (
        <g>
          {!!rys.lato && <><line x1={X} y1={Y} x2={ex} y2={ey} stroke={TUSZ} strokeWidth="2" strokeDasharray="8 7" /><circle cx={ex} cy={ey} r="13" fill={PAPIER} stroke={TUSZ} strokeWidth="2.5" strokeDasharray="5 4" /><path d={miedzy(PR, slonce, rownik)} fill="none" stroke={AKCENT} strokeWidth="8" /></>}
          <path d={miedzy(PR - 38, 0, rownik)} fill="none" stroke={TUSZ} strokeWidth="5" />
          {Math.abs(rownik) > 8 && <text x={fx} y={fy + 9} fontSize="26" className="obrys" textAnchor="middle">φ</text>}
          {!!rys.lato && <text x={dx + Math.sign(slonce + rownik) * 6} y={dy + 6} fontSize="26" textAnchor="middle" fill={TUSZ}>δ</text>}
        </g>
      )}
      <line x1={X} y1={Y} x2={sx} y2={sy} stroke={AKCENT} strokeWidth="4" />
      <g stroke={AKCENT} strokeWidth="4" strokeLinecap="round">{Array.from({ length: 12 }, (_, i) => { const p = pkt(sx, sy, 27, i * 30), q = pkt(sx, sy, 35, i * 30); return <line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} /> })}<circle cx={sx} cy={sy} r="20" fill="#ffb03b" /></g>
      {h > 24 && <text x={hx} y={hy + 9} fontSize="28" className="obrys" textAnchor="middle">h</text>}
      <line x1="14" y1={Y} x2="586" y2={Y} stroke={TUSZ} strokeWidth="4" strokeLinecap="round" />
      <g stroke={TUSZ} strokeWidth="4" strokeLinecap="round" fill="none"><circle cx={X} cy={Y - 44} r="7" fill={TUSZ} /><path d={`M${X} ${Y - 36}v20l-8 15M${X} ${Y - 16}l8 15M${X - 10} ${Y - 26}h20`} /></g>
      <text x="22" y={Y + 34} fontSize="24" fill={TUSZ}>N, północ</text><text x="578" y={Y + 34} fontSize="24" textAnchor="end" fill={TUSZ}>S, południe</text>
      <text x={X} y={Y + 34} fontSize="20" textAnchor="middle" fill={SZARY}>horyzont</text>
      {wynik && <text x={X} y={Y + 82} fontSize={surowe > 5400 ? 21 : 24} textAnchor="middle" fill={TUSZ}>{rachunek}</text>}
      <Etykieta x={str > 0 ? 14 : 586} y={34} t={rys.data} od={str > 0 ? 'lewo' : 'prawo'} />
      <g>
        {wiersze.map(([l, w, k], i) => { const y = Y - 40 * (wiersze.length - i) + 12; return <g key={l}><rect x={leg - 10} y={y - 24} width="186" height="34" rx="9" fill={PAPIER} fillOpacity=".9" /><rect x={leg} y={y - 17} width="8" height="20" rx="3" fill={k} /><text x={leg + 20} y={y} fontSize="24" fill={TUSZ}>{l} = {w}</text></g> })}
      </g>
    </Plotno>
  )
}

/* ---------- czas słoneczny: pas południków z zegarami ---------- */
function Zegar({ x, t, w }: { x: number; t: number | null; w: Wyglad }) {
  const y = 66, m = t === null ? null : pkt(x, y, 36, (t % 60) * 6), g = t === null ? null : pkt(x, y, 24, (t % 720) / 2)
  return <g><circle cx={x} cy={y} r="48" fill={PAPIER} stroke={w === 'akcent' ? AKCENT : TUSZ} strokeWidth="4" />{Array.from({ length: 12 }, (_, i) => { const p = pkt(x, y, 43, i * 30), q = pkt(x, y, i % 3 ? 38 : 34, i * 30); return <line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={TUSZ} strokeWidth="2.5" /> })}{m && g ? <g stroke={TUSZ} strokeLinecap="round"><line x1={x} y1={y} x2={g[0]} y2={g[1]} strokeWidth="6" /><line x1={x} y1={y} x2={m[0]} y2={m[1]} strokeWidth="4" /></g> : <text x={x} y={y + 13} fontSize="38" textAnchor="middle" fill={TUSZ}>?</text>}</g>
}
function RysCzas({ rys, wynik }: Wspolne & { rys: R<'czas'> }) {
  const { a, b } = rys, r = b.dl - a.dl, ar = Math.abs(r), ukryte = rys.szukane === 'dlugosc' && !wynik, min = 4 * ar
  // przy nieznanej długości B okno jest wyśrodkowane na A, żeby rysunek nie zdradzał strony
  const zakres = ukryte ? 90 : Math.min(Math.max(48, ar * 1.6), ar * 5), // miasta blisko siebie: pas węższy, żeby podpisy się nie zasłaniały
     sr = Math.max(-180 + zakres / 2, Math.min(180 - zakres / 2, ukryte ? a.dl : (a.dl + b.dl) / 2)), lon = (d: number) => 300 + ((d - sr) * 552) / zakres
  const xa = lon(a.dl), xb = ukryte ? 0 : lon(b.dl), co = zakres <= 80 ? 15 : 30, wPasie: number[] = []
  for (let d = Math.ceil((sr - zakres / 2) / 15) * 15; d <= sr + zakres / 2; d += 15) wPasie.push(d)
  const trwa = [Math.floor(min / 60) && `${Math.floor(min / 60)} h`, min % 60 && `${min % 60} min`].filter(Boolean).join(' ')
  const opisz = (x: number, m: typeof a, prawy: boolean, w: Wyglad, t: string | null) => <g><path d={`M${x} 114V402`} stroke={w === 'akcent' ? AKCENT : TUSZ} strokeWidth="5" /><Etykieta x={prawy ? x - 46 : x + 46} y={136} t={m.n} od={prawy ? 'lewo' : 'prawo'} w={w} m={21} />{t && <Etykieta x={prawy ? x - 46 : x + 46} y={176} t={t} od={prawy ? 'lewo' : 'prawo'} w="jasna" />}</g>
  const napis = (x: number) => Math.min(562, Math.max(38, x))
  return (
    <Plotno opis={`Pas południków. ${a.n}: ${dlug(a.dl)}, godzina ${godz(a.t)}. ${b.n}: ${ukryte ? 'położenie nieznane' : dlug(b.dl)}, ${wynik || rys.szukane === 'dlugosc' ? `godzina ${godz(b.t)}` : 'godzina nieznana'}.`}>
      <rect x="12" y="216" width="576" height="186" rx="14" fill={WODA} />
      {wPasie.map((d) => { const x = lon(d); return x > 14 && x < 586 ? <g key={d}><line x1={x} x2={x} y1="216" y2="402" stroke={TUSZ} strokeWidth={d ? 1.5 : 3} opacity={d ? 0.35 : 0.8} strokeDasharray={d ? undefined : '9 6'} />{d % co === 0 && Math.abs(napis(x) - xa) > 76 && (ukryte || Math.abs(napis(x) - xb) > 76) && <text x={napis(x)} y="432" fontSize="19" textAnchor="middle" fill={SZARY}>{dlug(d)}</text>}</g> : null })}
      <rect x="12" y="216" width="576" height="186" rx="14" fill="none" stroke={TUSZ} strokeWidth="2" />
      {opisz(xa, a, !ukryte && r < 0, 'ciemna', godz(a.t))}<Zegar x={xa} t={a.t} w="ciemna" /><Etykieta x={xa} y={426} t={dlug(a.dl)} m={21} />
      {ukryte ? <><Zegar x={528} t={b.t} w="ciemna" /><Etykieta x={574} y={136} t="B, gdzie to?" od="prawo" w="jasna" m={21} /><Etykieta x={574} y={176} t={godz(b.t)} od="prawo" w="jasna" /></>
        : <>{opisz(xb, b, r > 0, wynik ? 'akcent' : 'ciemna', wynik ? godz(b.t) : null)}<Zegar x={xb} t={wynik || rys.szukane === 'dlugosc' ? b.t : null} w={wynik ? 'akcent' : 'ciemna'} /><Etykieta x={xb} y={426} t={dlug(b.dl)} m={21} w={wynik ? 'akcent' : 'ciemna'} /></>}
      {wynik && <><Strzalka x1={xa} y1={308} x2={xb - Math.sign(r) * 5} y2={308} /><Etykieta x={(xa + xb) / 2} y={270} t={`${ar}°`} w="jasna" /><Etykieta x={(xa + xb) / 2} y={348} t={`${ar} × 4 min = ${trwa}`} w="jasna" /></>}
      <Strzalka x1={92} y1={486} x2={26} y2={486} k={TUSZ} /><text x="106" y="493" fontSize="21" fill={TUSZ}>W{wynik && ', wcześniej'}</text>
      <Strzalka x1={508} y1={486} x2={574} y2={486} k={TUSZ} /><text x="494" y="493" fontSize="21" textAnchor="end" fill={TUSZ}>{wynik && 'później, '}E</text>
    </Plotno>
  )
}

/* ---------- spadek: profil ---------- */
const Domek = ({ x, y, k = TUSZ }: { x: number; y: number; k?: string }) => <path d={`M${x - 15} ${y}v-17l15 -13 15 13v17z`} fill={k} stroke={PAPIER} strokeWidth="2" strokeLinejoin="round" />
function RysSpadek({ rys, wynik }: Wspolne & { rys: R<'spadek'> }) {
  const { rzeka, gora, dol, dlug: d, wynik: p } = rys, xl = 104, xp = 520, yd = 384, yg = rzeka ? (p >= 8 ? 130 : 226) : yd - Math.max(56, (xp - xl) * (p / 100) * 1.9), r = Math.round((gora - dol) * 100) / 100
  const stok = rzeka ? `M${xl} ${yg}C${xl + 90} ${yg + (yd - yg) * 0.62} ${xl + 190} ${yd - 24} ${xp} ${yd}` : `M${xl} ${yg}L${xp} ${yd}`
  return (
    <Plotno opis={`Profil ${rzeka ? 'rzeki' : 'stoku'}: od ${gora} m do ${dol} m n.p.m., długość ${d} ${rzeka ? 'km' : 'm'}${wynik ? `, różnica wysokości ${r} m` : ''}.`}>
      <path d={`${stok.replace(/^M/, `M0 ${yg - (rzeka ? 26 : 0)}L`)}H600V520H0Z`} fill={ZIEMIA} />
      {rzeka && <path d={`M${xp} ${yd}H600V${yd + 40}C560 ${yd + 40} 540 ${yd + 30} ${xp} ${yd}Z`} fill={RZEKA} />}
      {!rzeka && <g stroke={TUSZ} strokeWidth="3"><path d={`M${xl} ${yg - 34}L${xp} ${yd - 34}`} strokeWidth="2" />{[0.33, 0.66].map((u) => <path key={u} d={`M${xl + (xp - xl) * u} ${yg + (yd - yg) * u}v-38m-9 0h18`} />)}</g>}
      <path d={stok} fill="none" stroke={rzeka ? RZEKA : TUSZ} strokeWidth={rzeka ? 8 : 5} strokeLinecap="round" />
      {!rzeka && <><Domek x={xl} y={yg} /><Domek x={xp} y={yd} /></>}
      {rzeka && <><circle cx={xl} cy={yg} r="9" fill={PAPIER} stroke={RZEKA} strokeWidth="5" /></>}
      <Etykieta x={20} y={yg - (rzeka ? 42 : 58)} t={`${rzeka ? 'źródło ' : ''}${gora} m n.p.m.`} od="lewo" />
      <Etykieta x={580} y={yd - (rzeka ? 64 : 62 + ((yd - yg) / (xp - xl)) * 95)} t={`${rzeka ? 'ujście ' : ''}${dol} m n.p.m.`} od="prawo" />
      <path d={`M${xl} 446H${xp}M${xl} 434v24M${xp} 434v24`} stroke={TUSZ} strokeWidth="3" /><Etykieta x={(xl + xp) / 2} y={446} t={rzeka ? `długość rzeki ${d} km` : `w poziomie ${d} m`} w="jasna" />
      <text x="588" y="505" fontSize="18" textAnchor="end" fill={SZARY}>profil przewyższony</text>
      {wynik && (
        <g>
          <path d={`M${xl} ${yd}H${xp}`} stroke={AKCENT} strokeWidth="3" strokeDasharray="9 7" />
          <Strzalka x1={xl} y1={yg + 12} x2={xl} y2={yd} />
          <Etykieta x={xl + 16} y={rzeka ? (yg + yd) / 2 + 24 : yd - 20} t={`${r} m`} w="akcent" od="lewo" />
          <Etykieta x={580} y={rzeka ? 60 : 54} t={rzeka ? `1 km drogi, ${liczba(p)} m w dół` : `100 m w poziomie, ${p} m w dół`} w="akcent" od="prawo" />
        </g>
      )}
    </Plotno>
  )
}

/* ---------- temperatura: dolina i schronisko na stoku ---------- */
function RysTemperatura({ rys, wynik }: Wspolne & { rys: R<'temperatura'> }) {
  const { gora, dol } = rys, szczyt = gora.h + 240, y = (h: number) => 470 - (h / szczyt) * 400, ys = y(szczyt), yd = y(dol.h), yg = y(gora.h), xs = 404, xg = 236 + ((gora.h - dol.h) / (szczyt - dol.h)) * (xs - 236)
  const t = (k: 'gora' | 'dol') => (wynik || rys.szukane !== k ? temp(rys[k].t) : '?'), w = (k: 'gora' | 'dol'): Wyglad => (wynik && rys.szukane === k ? 'akcent' : 'ciemna'), wdol = rys.szukane === 'dol', sr = (yg + yd) / 2
  return (
    <Plotno opis={`Schronisko na ${gora.h} m n.p.m.: ${t('gora')}. Dolina na ${dol.h} m n.p.m.: ${t('dol')}.`}>
      <path d={`M-5 ${yd}H236L${xs} ${ys}L${xs + 60} ${ys + (yd - ys) * 0.3}L${xs + 92} ${ys + (yd - ys) * 0.26}L605 ${ys + (yd - ys) * 0.72}V525H-5Z`} fill={ZIEMIA} />
      <path d={`M74 ${yd}H236L${xs} ${ys}L${xs + 60} ${ys + (yd - ys) * 0.3}L${xs + 92} ${ys + (yd - ys) * 0.26}L605 ${ys + (yd - ys) * 0.72}`} fill="none" stroke={TUSZ} strokeWidth="3" strokeLinejoin="round" />
      {Array.from({ length: Math.floor(szczyt / 500) + 1 }, (_, i) => <g key={i}><line x1="62" x2="74" y1={y(i * 500)} y2={y(i * 500)} stroke={TUSZ} strokeWidth="2.5" /><text x="56" y={y(i * 500) + 6} fontSize="18" textAnchor="end" fill={SZARY}>{i * 500}</text></g>)}
      <path d={`M74 470V${ys}`} stroke={TUSZ} strokeWidth="2.5" /><text x="14" y={ys - 14} fontSize="18" fill={SZARY}>m n.p.m.</text>
      {wynik && <g>
        <path d={`M122 ${yg}H${xg}`} stroke={AKCENT} strokeWidth="3" strokeDasharray="8 7" />
        <Strzalka x1={122} y1={wdol ? yg : yd} x2={122} y2={wdol ? yd : yg} />
        <Etykieta x={92} y={sr - 18} t={`${gora.h - dol.h} m`} od="lewo" w="jasna" m={21} /><Etykieta x={92} y={sr + 18} t={`${wdol ? '+' : '−'}${temp(rys.roznica)}`} od="lewo" w="akcent" m={21} />
      </g>}
      <Domek x={xg} y={yg + 3} /><Etykieta x={xg + 26} y={yg - 8} t={t('gora')} od="lewo" m={25} w={w('gora')} /><text x={xg - 26} y={yg - 14} fontSize="21" textAnchor="end" fill={TUSZ}>{gora.h} m n.p.m.</text>
      <Domek x={208} y={yd} /><Etykieta x={164} y={yd + 28} t={t('dol')} od="lewo" m={25} w={w('dol')} /><text x={168 + szerokosc(t('dol'), 25) + 40} y={yd + 36} fontSize="21" fill={TUSZ}>{dol.h} m n.p.m.</text>
    </Plotno>
  )
}
