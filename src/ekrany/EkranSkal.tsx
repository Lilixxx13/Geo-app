import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { sprawdzNazwe } from '../nauka/nazwy.ts'
import { doPowtorki, popraw, ulozKolejke } from '../nauka/powtorki.ts'
import { postep, zapiszOdpowiedz } from '../nauka/zapis.ts'
import { aiGotowa, ocenaAI, useAI, ustawZgode, type OcenaAI } from '../skaly/ai.ts'
import { NAZWY_GRUP, POTRZEBA, SKALY, ZDJECIA, poId, wymagania, type Grupa, type Skala, type Tryb, type Zdjecie } from '../skaly/dane.ts'
import { ocen } from '../skaly/ocena.ts'
import '../skaly/slownik.ts'
import { Powrot } from './wspolne.tsx'

const TRYBY: [Tryb, string][] = [['zdjecie', 'Rozpoznaj po wyglądzie'], ['cechy', 'Rozpoznaj po cechach'], ['geneza', 'Opisz powstanie']]
const pasuje = (s: Skala, t: Tryb) => (t === 'zdjecie' ? !!ZDJECIA[s.id]?.length : t === 'geneza' ? s.gen.length > 0 : true)
const trybStartowy = (): Tryb => (SKALY.some((s) => pasuje(s, 'zdjecie')) ? 'zdjecie' : 'cechy')
let ostatni: Tryb | null = null

interface Wynik { nazwaOk: boolean; tytul: string; opis: string; pomylone?: string; bledy: string[]; zaznaczone: boolean[] }
const losowe = (s: Skala): Zdjecie | undefined => { const z = ZDJECIA[s.id] ?? []; return z[Math.floor(Math.random() * z.length)] }

/** W powtórce każda skała ma tryb, w którym da się o nią zapytać: najlepiej ten używany ostatnio. */
const trybDla = (s: Skala): Tryb => (ostatni && pasuje(s, ostatni) ? ostatni : pasuje(s, 'zdjecie') ? 'zdjecie' : 'cechy')

export function EkranSkal({ powtorka }: { powtorka: boolean }) {
  const [tryb, setTryb] = useState<Tryb>(ostatni ?? trybStartowy)
  const kolejka = useRef<string[]>([]), bledy = useRef<Record<string, number>>({}), [runda, setRunda] = useState({ ile: -1, zrobione: 0 })
  const [cel, setCel] = useState<{ s: Skala; foto?: Zdjecie } | null>(null)
  const [nazwa, setNazwa] = useState(''), [tekst, setTekst] = useState(''), [wynik, setWynik] = useState<Wynik | null>(null), [uwaga, setUwaga] = useState('')
  const [ai, setAi] = useState<OcenaAI | 'czekam' | 'limit' | 'klucz' | 'blad' | null>(null), stanAI = useAI()
  /** Odpowiedź czeka na zapis, dopóki można poprawić listę; zapisuje się przy przejściu dalej i przy wyjściu z ekranu. */
  const doZapisu = useRef<(() => void) | null>(null)
  const przerwij = useRef<AbortController | null>(null), gora = useRef<HTMLDivElement>(null)

  const zadaj = useCallback((id: string | undefined) => {
    doZapisu.current?.(); doZapisu.current = null
    przerwij.current?.abort()
    const s = id ? poId.get(id) : undefined
    setNazwa(''); setTekst(''); setWynik(null); setUwaga(''); setAi(null)
    setCel(s ? { s, foto: losowe(s) } : null)
    if (s && powtorka) setTryb(trybDla(s))
  }, [powtorka])
  const zacznij = useCallback((t: Tryb) => {
    if (!powtorka) ostatni = t
    doZapisu.current?.(); doZapisu.current = null
    const p = postep().p, stan = Object.fromEntries(Object.entries(p).filter(([k]) => k.startsWith('skaly:')).map(([k, w]) => [k.slice(6), w]))
    kolejka.current = ulozKolejke(SKALY.filter((s) => (powtorka ? doPowtorki(stan[s.id]) : pasuje(s, t))).map((s) => s.id), stan); bledy.current = {}
    setTryb(t); setRunda({ ile: kolejka.current.length, zrobione: 0 }); zadaj(kolejka.current[0])
  }, [powtorka, zadaj])
  useEffect(() => { zacznij(ostatni ?? trybStartowy()); return () => { doZapisu.current?.(); doZapisu.current = null; przerwij.current?.abort() } }, [zacznij])

  const s = cel?.s, wym = useMemo(() => (s ? wymagania(s, tryb) : null), [s, tryb])
  const sprawdz = (nieWiem: boolean) => {
    if (!s || !wym) return
    let nazwaOk = true, tytul = '', opis = '', pomylone: string | undefined
    if (tryb !== 'geneza') {
      const r = sprawdzNazwe(nazwa, s, SKALY)
      if (!nieWiem && r.w === 'puste') { setUwaga('Najpierw wpisz nazwę albo wybierz „Nie wiem”.'); return }
      if (!nieWiem && r.w === 'niepelne') { setUwaga('Dobry początek, ale to nie cała nazwa. Dopisz resztę.'); return }
      nazwaOk = !nieWiem && (r.w === 'ok' || r.w === 'literowka')
      if (!nazwaOk && r.w === 'zle' && r.pomylone) pomylone = SKALY.find((x) => x.n === r.pomylone)?.id
      tytul = nazwaOk ? `Dobrze, to ${s.n.toLowerCase()}` : `To ${s.n.toLowerCase()}`
      opis = (r.w === 'literowka' ? 'Uwaga na pisownię. ' : !nazwaOk && nazwa.trim() ? `Twoja odpowiedź: ${nazwa.trim()}. ` : '') + `To ${NAZWY_GRUP[s.g]}.`
    } else if (!nieWiem && !tekst.trim()) { setUwaga('Najpierw napisz, jak powstaje, albo wybierz „Nie wiem”.'); return }
    const o = ocen(tekst, s, tryb)
    setUwaga('')
    setWynik({ nazwaOk, tytul, opis, pomylone, bledy: o.bledy, zaznaczone: o.jest })
    gora.current?.scrollIntoView({ block: 'nearest' })
    if (stanAI.zgoda) zapytajAI()
  }
  const zapytajAI = () => {
    if (!s || !tekst.trim() || !aiGotowa()) return
    const c = new AbortController()
    przerwij.current = c; setAi('czekam')
    void ocenaAI(s.id, tryb, nazwa, tekst, c.signal).then((x) => { if (!c.signal.aborted) setAi(x) })
  }
  const punkty = wynik ? wynik.zaznaczone.filter(Boolean).length : 0
  const uzasOk = !!wynik && !wynik.bledy.length && punkty >= POTRZEBA, zaliczone = !!wynik && wynik.nazwaOk && uzasOk
  useEffect(() => { doZapisu.current = s && wynik ? () => { zapiszOdpowiedz('skaly:' + s.id, zaliczone, wynik.pomylone) } : null })
  const dalej = () => {
    if (!s || !wynik) return
    kolejka.current = popraw(kolejka.current, s.id, zaliczone, bledy.current)
    setRunda((r) => ({ ...r, zrobione: r.zrobione + (zaliczone ? 1 : 0) }))
    zadaj(kolejka.current[0])
    scrollTo(0, 0)
  }
  const wgAI = () => { if (wynik && typeof ai === 'object' && ai) setWynik({ ...wynik, bledy: ai.bledy, zaznaczone: wynik.zaznaczone.map((_, i) => !!ai.jest[i]) }) }
  const aiInaczej = !!wynik && typeof ai === 'object' && !!ai && ((ai.bledy.length > 0) !== (wynik.bledy.length > 0) || wynik.zaznaczone.some((x, i) => x !== !!ai.jest[i]))

  const mineral = s?.g === 'mineral'
  const tytulWyniku = tryb === 'geneza' ? (uzasOk ? 'Dobrze' : wynik?.bledy.length ? 'Coś się tu nie zgadza' : 'Jeszcze czegoś brakuje') : wynik?.tytul
  const opisWyniku = tryb === 'geneza' ? `Punkty z listy: ${punkty} z ${wynik?.zaznaczone.length}.` : `${wynik?.opis} ${wynik?.nazwaOk ? (uzasOk ? 'Uzasadnienie też się zgadza.' : wynik.bledy.length ? 'W uzasadnieniu jest błąd.' : `Uzasadnienie: ${punkty} z ${POTRZEBA} potrzebnych cech.`) : ''}`
  return (
    <main className="skaly">
      <aside className="obraz">
        <Powrot />
        {cel?.foto && (tryb !== 'cechy' || wynik) ? (
          <div className={'foto' + (cel.foto.tlo ? ' cale' : '')} style={{ background: cel.foto.tlo }} key={cel.foto.plik}>
            <img src={'/skaly/' + cel.foto.plik} alt={wynik || tryb === 'geneza' ? cel.s.n : `Zdjęcie do rozpoznania: ${mineral ? 'minerał' : 'skała'}`} />
            <p className="podpis-foto">Fot. {cel.foto.autor}, {cel.foto.licencjaUrl ? <a href={cel.foto.licencjaUrl} target="_blank" rel="noreferrer">{cel.foto.licencja}</a> : cel.foto.licencja}{wynik && <>, <a href={cel.foto.zrodlo} target="_blank" rel="noreferrer">źródło</a></>}</p>
          </div>
        ) : mineral && cel ? <Mohs tw={cel.s.tw!} nazwy={!!wynik} /> : <Podzial g={wynik || tryb === 'geneza' ? s?.g : undefined} />}
      </aside>
      <div className="tresc" ref={gora}>
        {powtorka ? <p className="cicho">Powtórka na dziś</p> : <div className="wybor" role="group" aria-label="Sposób nauki">{TRYBY.filter(([t]) => SKALY.some((x) => pasuje(x, t))).map(([t, n]) => <button key={t} type="button" aria-pressed={t === tryb} onClick={() => zacznij(t)}>{n}</button>)}</div>}
        {!s && runda.ile >= 0 && (
          <><h1>{runda.ile ? 'Koniec' : 'Nic do powtórki'}</h1><p>{!runda.ile ? 'Na dziś wszystkie skały powtórzone.' : `${runda.ile === 1 ? 'Jedna rzecz za Tobą.' : `Wszystkie ${runda.ile} za Tobą.`} To, co sprawiło kłopot, wróci w powtórce.`}</p><div className="wybor">{powtorka ? <a className="guzik" href="#/skaly">Wszystkie skały</a> : <button className="guzik" type="button" onClick={() => zacznij(tryb)}>Jeszcze raz</button>}<a className="guzik pusty" href="#/">Start</a></div></>
        )}
        {s && wym && (
          <>
            <h1>{tryb === 'geneza' ? <>Jak powstaje {s.n.toLowerCase()}?</> : mineral ? 'Jaki to minerał?' : 'Jaka to skała?'}</h1>
            {tryb === 'cechy' && !wynik && <dl className="cechy">{s.opis.filter(([k]) => k !== 'W Polsce').map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
            {!wynik ? (
              <form onSubmit={(e: FormEvent) => { e.preventDefault(); sprawdz(false) }}>
                {tryb !== 'geneza' && <label>{mineral ? 'Nazwa minerału' : 'Nazwa skały'}<input type="text" value={nazwa} onChange={(e) => setNazwa(e.target.value)} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} /></label>}
                <label>{tryb === 'geneza' ? 'Twój opis' : 'Uzasadnienie'}<textarea rows={4} maxLength={1200} value={tekst} onChange={(e) => setTekst(e.target.value)} placeholder={tryb === 'geneza' ? 'Z czego powstaje i co się z tym dzieje? Dwa etapy wystarczą.' : 'Po czym to widać? Podaj dwie cechy.'} /></label>
                {uwaga && <p className="uwaga" role="status">{uwaga}</p>}
                <div className="para"><button className="guzik" type="submit">Sprawdź</button><button className="guzik pusty" type="button" onClick={() => sprawdz(true)}>Nie wiem</button></div>
              </form>
            ) : (
              <>
                <div className="wynik" role="status" data-ok={tryb === 'geneza' ? uzasOk : wynik.nazwaOk}><strong>{tytulWyniku}</strong><span>{opisWyniku}</span></div>
                <div className="sekcja"><strong>{tryb === 'geneza' ? 'Twój opis' : 'Twoje uzasadnienie'}</strong><p>{tekst.trim() || 'Nic tu nie ma. Na egzaminie samo rozpoznanie może nie wystarczyć.'}</p></div>
                {wynik.bledy.length > 0 && <div className="blad-tresci sekcja"><strong>To się nie zgadza</strong><ul>{wynik.bledy.map((b) => <li key={b}>{b}</li>)}</ul><div className="wybor"><button type="button" onClick={() => setWynik({ ...wynik, bledy: [] })}>Mam to dobrze, nie licz tego</button></div></div>}
                <div className="sekcja">
                  <strong>{tryb === 'geneza' ? 'Co powinno się w nim znaleźć' : `Po czym można to poznać (wystarczą ${POTRZEBA} cechy)`}</strong>
                  <p className="cicho">Zaznaczone jest to, co widać w Twoim tekście. Jeśli czegoś brakuje, dotknij i popraw.</p>
                  <div className="punkty">{wym.kryteria.map((k, i) => <button key={k.t} type="button" aria-pressed={wynik.zaznaczone[i]} onClick={() => setWynik({ ...wynik, zaznaczone: wynik.zaznaczone.map((x, j) => (j === i ? !x : x)) })}><span aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8.5l3.4 3.4L13 5" /></svg></span><span>{k.t}</span></button>)}</div>
                </div>
                {!ai && stanAI.zgoda === null && tekst.trim() && aiGotowa() && (
                  <div className="ocena-ai sekcja">
                    <strong>Chcesz też ocenę AI?</strong>
                    <p>AI przeczyta Twoje uzasadnienie i podpowie, co dopisać. Tekst trafi wtedy do firmy Anthropic, bez imienia i adresu. Możesz to później zmienić na ekranie Konto.</p>
                    <div className="wybor"><button type="button" onClick={() => { ustawZgode(true); zapytajAI() }}>Tak, włącz</button><button type="button" onClick={() => ustawZgode(false)}>Nie, dziękuję</button></div>
                  </div>
                )}
                {ai && (
                  <div className="ocena-ai sekcja" role="status">
                    <strong>Ocena AI</strong>
                    <p>{ai === 'czekam' ? 'AI czyta Twój tekst. Nie musisz czekać, możesz iść dalej.' : ai === 'limit' ? 'Dzisiejszy limit ocen AI jest wykorzystany. Ocena powyżej działa bez niego.' : ai === 'klucz' ? 'Tylko Ty to widzisz: w Vercelu brakuje klucza ANTHROPIC_API_KEY albo klucz jest nieprawidłowy.' : ai === 'blad' ? 'AI teraz nie odpowiada. Ocena powyżej działa bez niej.' : ai.komentarz}</p>
                    {aiInaczej && <div className="wybor"><button type="button" onClick={wgAI}>Popraw listę według AI</button></div>}
                  </div>
                )}
                <p className="wzor"><strong>Wzór: </strong>{wym.wzor}</p>
                <WPolsce s={s} />
                <button className="guzik" type="button" onClick={dalej}>{zaliczone ? 'Zaliczone, dalej' : 'Dalej, wróci za chwilę'}</button>
              </>
            )}
            <div className="licznik"><span className="slupek" aria-hidden="true"><span style={{ width: `${(runda.zrobione / runda.ile) * 100}%` }} /></span><span>{runda.zrobione} z {runda.ile}</span></div>
          </>
        )}
      </div>
    </main>
  )
}
function WPolsce({ s }: { s: Skala }) {
  const w = s.opis.find(([k]) => k === 'W Polsce')?.[1]
  return w ? <p className="cicho">W Polsce: {w}.</p> : null
}
const MOHS = ['talk', 'gips', 'kalcyt', 'fluoryt', 'apatyt', 'ortoklaz', 'kwarc', 'topaz', 'korund', 'diament']
const CZYM: Record<number, string> = { 1: 'rozciera się w palcach', 2: 'zarysuje paznokieć', 3: 'zarysuje drut miedziany', 5: 'zarysuje nóż', 7: 'rysuje szkło' }
function Mohs({ tw, nazwy }: { tw: number; nazwy: boolean }) {
  return (
    <div className="mohs"><strong>Twardość w skali Mohsa</strong><ol>{MOHS.map((m, i) => { const n = i + 1, ten = n === Math.floor(tw) || n === Math.ceil(tw); return <li key={m}><b>{n}</b><span><i aria-hidden="true" style={{ width: 8 + n * 4.6 + '%', background: ten ? '#ff5a1f' : '#6d6555' }} /><span>{[nazwy && m, CZYM[n]].filter(Boolean).join(', ')}</span></span></li> })}</ol></div>
  )
}
const PODZIAL: { n: string; g: Grupa[]; t: string }[] = [
  { n: 'Magmowe głębinowe', g: ['glebinowa'], t: 'magma stygnie powoli pod ziemią, ziarna widać gołym okiem' },
  { n: 'Magmowe wylewne', g: ['wylewna'], t: 'lawa stygnie szybko na powierzchni, ziaren nie widać' },
  { n: 'Osadowe okruchowe', g: ['okruchowa'], t: 'z okruchów starszych skał, luźnych albo zlepionych' },
  { n: 'Osadowe organiczne i chemiczne', g: ['organiczna', 'chemiczna'], t: 'ze szczątków organizmów albo z wytrącania się z wody' },
  { n: 'Przeobrażone', g: ['przeobrazona'], t: 'ze starszych skał, pod wpływem temperatury i ciśnienia' },
]
const Podzial = ({ g }: { g?: Grupa }) => (
  <div className="mohs"><strong>Podział skał</strong><ul className="podzial">{PODZIAL.map((x) => <li key={x.n} style={g && x.g.includes(g) ? { color: '#ff8a5c' } : undefined}><strong>{x.n}</strong><span>{x.t}</span></li>)}</ul></div>
)
