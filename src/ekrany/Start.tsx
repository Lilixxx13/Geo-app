import { useEffect, useMemo, useRef } from 'react'
import { useKonto, zaloguj } from '../konto/konto.ts'
import { NAZWY_WARSTW, ZAKRESY, zestaw, type Mapa } from '../mapa/dane.ts'
import { Globus } from '../mapa/globus.ts'
import { NAZWA } from '../nazwa.ts'
import { doPowtorki, dzienMatury, numerDnia, odmiana, type Wpis } from '../nauka/powtorki.ts'
import { usePostep } from '../nauka/zapis.ts'
import { SKALY } from '../skaly/dane.ts'
import { MIEJSCA_IDS, PANSTWA, idMiejsca } from '../miejsca/lista.ts'
import { BladMapy, POZA_MAPA, policzDzialy, useMapa, type Dzial } from './wspolne.tsx'

/** Pierwszy zestaw, w którym jest jeszcze coś nowego: najpierw Europa, potem Polska i świat. */
function coNowego(mapa: Mapa, p: Record<string, Wpis>) {
  for (const k of ['E', 'P', 'S']) {
    const z = ZAKRESY.find((x) => x.k === k)!
    for (const w of z.warstwy) if (zestaw(mapa, z.k, w).some((o) => !p[o.id])) return { n: `${NAZWY_WARSTW[w]}: ${z.n}`, href: `#/mapa/${z.k}/${w}` }
  }
  return { n: 'Otwórz mapę', href: '#/mapa/E/panstwa' }
}
const Rzad = ({ d }: { d: Dzial }) => (
  <a className="rzad" href={d.href}>
    <span>{d.n}</span>
    <span className="slupek" aria-hidden="true"><span style={{ width: `${(d.umie / d.ids.length) * 100}%` }} /></span>
    <span aria-label={`umiesz ${d.umie} z ${d.ids.length}`}>{d.umie} / {d.ids.length}</span>
  </a>
)

export function Start() {
  const { mapa, blad, ponow } = useMapa(), { p } = usePostep(), konto = useKonto()
  const cv = useRef<HTMLCanvasElement>(null)
  const dzis = numerDnia(), dni = dzienMatury - dzis
  const dzialy = useMemo(() => (mapa ? policzDzialy(mapa, p) : []), [mapa, p])
  const naMapie = mapa ? mapa.obiekty.filter((o) => doPowtorki(p[o.id], dzis)).length : 0
  const skaly = SKALY.filter((s) => doPowtorki(p['skaly:' + s.id], dzis)).length
  const doMiejsc = MIEJSCA_IDS.filter((id) => doPowtorki(p[id], dzis)).length, razem = naMapie + doMiejsc + skaly
  const miejscaHref = PANSTWA.some((n) => doPowtorki(p[idMiejsca(n)], dzis)) ? '#/miejsca/panstwa/powtorka' : '#/miejsca/wojewodztwa/powtorka'
  const nowe = mapa && coNowego(mapa, p), pierwszyRaz = !Object.keys(p).length

  useEffect(() => {
    if (!mapa || !cv.current) return
    const g = new Globus(cv.current, mapa)
    g.maxZ = 12; g.kropki = false; g.rot = [-19, -38]; g.z = 1.02
    g.ustawZestaw('panstwa', zestaw(mapa, 'S', 'panstwa'), false)
    const pokaz = (id: string | null) => { const o = id ? mapa.poId.get(id) : null; g.cel = o?.id ?? null; g.podpis = o ? { t: o.n, p: o.p } : null; g.rysuj() }
    g.onTap = (o) => pokaz(o?.id ?? null)
    pokaz('panstwa:Polska')
    return () => g.zniszcz()
  }, [mapa])

  return (
    <div className="strona">
      <header className="gora">
        <a className="logo" href="#/">{NAZWA}</a>
        <nav aria-label="Działy"><a href="#/mapa/E/panstwa">Mapa</a><a href="#/miejsca/panstwa">Co tam jest</a><a href="#/skaly">Skały</a><a href="#/obliczenia">Obliczenia</a><a href="#/postep">Postęp</a></nav>
        {konto.stan === 'wylogowany' ? <button className="guzik pusty maly" type="button" onClick={() => void zaloguj()}>Zaloguj przez Google</button>
          : <a className="guzik pusty maly" href="#/konto">{konto.stan === 'zalogowany' || konto.stan === 'bezsieci' ? 'Twoje konto' : 'Konto'}</a>}
      </header>
      <main className="start">
        <div className="lewa">
          <div className="wstep">
            {blad ? <BladMapy ponow={ponow} /> : !mapa ? <h1>Wczytuję mapę…</h1> : (
              <>
                <h1>{razem ? `${odmiana(razem, 'rzecz', 'rzeczy', 'rzeczy')} do powtórki na dziś` : pierwszyRaz ? 'Zacznij od państw Europy' : 'Na dziś wszystko powtórzone'}</h1>
                <p>
                  {razem ? `Około ${odmiana(Math.max(1, Math.round(razem / 3)), 'minuty', 'minut', 'minut')}. ` : pierwszyRaz ? 'Każda odpowiedź trafia do powtórek: im lepiej coś umiesz, tym rzadziej wraca. ' : 'Możesz poznać coś nowego albo poćwiczyć dowolny zestaw. '}
                  {dni > 1 ? `Do matury zostało ${odmiana(dni, 'dzień', 'dni', 'dni')}.` : dni === 1 ? 'Matura jest jutro.' : dni === 0 ? 'Matura jest dziś. Powodzenia!' : ''}
                </p>
                <div className="wybor">
                  {naMapie > 0 && <a className="guzik" href="#/powtorka">{skaly || doMiejsc ? `Powtórz mapę (${naMapie})` : 'Zacznij powtórkę'}</a>}
                  {doMiejsc > 0 && <a className={'guzik' + (naMapie ? ' pusty' : '')} href={miejscaHref}>{`Powtórz miejsca (${doMiejsc})`}</a>}
                  {skaly > 0 && <a className={'guzik' + (naMapie || doMiejsc ? ' pusty' : '')} href="#/skaly/powtorka">{`Powtórz skały (${skaly})`}</a>}
                  {!razem && nowe && <a className="guzik" href={nowe.href}>{pierwszyRaz ? 'Zaczynam' : nowe.n}</a>}
                </div>
              </>
            )}
            {konto.blad && <p className="uwaga" role="alert">{konto.blad}</p>}
          </div>
          {dzialy.length > 0 && (
            <>
              <section className="lista"><h2>Na mapie</h2>{dzialy.slice(0, -POZA_MAPA).map((d) => <Rzad key={d.n} d={d} />)}</section>
              <section className="lista"><h2>Poza mapą</h2>{dzialy.slice(-POZA_MAPA).map((d) => <Rzad key={d.n} d={d} />)}
                <a className="rzad bez-paska" href="#/obliczenia"><span>Obliczenia z rysunkami</span><span>bez powtórek</span></a>
              </section>
            </>
          )}
        </div>
        <div className="glob"><canvas ref={cv} role="img" aria-label="Globus. Możesz go obracać palcem i dotykać państw, żeby zobaczyć ich nazwy." /></div>
      </main>
    </div>
  )
}
