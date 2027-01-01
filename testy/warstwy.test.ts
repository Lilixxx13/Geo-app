import { geoContains } from 'd3-geo'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DZIALY, KRAINY_PARKOW, SUROWCE, ZAKRESY, surowiecZloza, zestaw, zlozMape } from '../src/mapa/dane.ts'
import { sprawdzNazwe } from '../src/nauka/nazwy.ts'

const surowa = JSON.parse(readFileSync('public/dane/mapa.json', 'utf8')), mapa = zlozMape(surowa)
const w = (z: string) => mapa.obiekty.filter((o) => o.z === z)
const ok = (r: { w: string }) => r.w === 'ok' || r.w === 'literowka'

describe('nowe warstwy mapy', () => {
  it('każda warstwa jest w menu i w jednym dziale postępu', () => {
    for (const z of new Set(mapa.obiekty.map((o) => o.z))) {
      expect(ZAKRESY.some((x) => x.warstwy.includes(z)), z).toBe(true)
      expect(DZIALY.filter((d) => d.warstwy.includes(z)).length, z).toBe(1)
    }
  })
  it('są 23 parki narodowe, prądy ciepłe i zimne, a prądy nie wchodzą na ląd', () => {
    expect(w('parki').length).toBe(23)
    expect(new Set(w('prady').map((o) => o.t))).toEqual(new Set(['ciepły', 'zimny']))
    for (const o of w('prady')) {
      const linie = o.g.type === 'LineString' ? [o.g.coordinates] : (o.g as any).coordinates
      for (const l of linie) for (const p of l) expect(surowa.krajeLo.filter((k: any) => geoContains(k.g, p)).map((k: any) => k.n), `${o.n} ${p}`).toEqual([])
    }
  })
  it('każdy punkt w Polsce leży w Polsce, a morskie na Bałtyku', () => {
    for (const z of ['parki', 'surowce', 'elektrownie']) for (const o of w(z)) {
      const lad = surowa.woj.some((x: any) => geoContains(x.g, o.p))
      if (!lad) expect(['Złoże B3 na Bałtyku', 'Morska farma wiatrowa Baltic Power', 'Słowiński Park Narodowy', 'Woliński Park Narodowy']).toContain(o.n)
    }
  })
  it('przyjmuje pełne i krótkie nazwy parków, prądów i elektrowni', () => {
    const p = (z: string, n: string, wpis: string) => sprawdzNazwe(wpis, w(z).find((o) => o.n === n)!, w(z))
    for (const x of ['Biebrzański', 'biebrzanski park narodowy', 'PN Biebrzański', 'park narodowy biebrzański']) expect(ok(p('parki', 'Biebrzański Park Narodowy', x)), x).toBe(true)
    for (const x of ['Gór Stołowych', 'góry stołowe', 'PN Gór Stołowych', 'park narodowy gór stołowych']) expect(ok(p('parki', 'Park Narodowy Gór Stołowych', x)), x).toBe(true)
    for (const x of ['Golfsztrom', 'zatokowy', 'prąd zatokowy']) expect(ok(p('prady', 'Prąd Zatokowy', x)), x).toBe(true)
    for (const x of ['Humboldta', 'prąd peruwiański', 'peruwianski']) expect(ok(p('prady', 'Prąd Peruwiański', x)), x).toBe(true)
    for (const x of ['Kuro Siwo', 'kuroshio', 'prąd kuro siwo']) expect(ok(p('prady', 'Kuro Siwo', x)), x).toBe(true)
    for (const x of ['Bełchatów', 'elektrownia bełchatów']) expect(ok(p('elektrownie', 'Elektrownia Bełchatów', x)), x).toBe(true)
    expect(p('parki', 'Biebrzański Park Narodowy', 'Narwiański')).toEqual({ w: 'zle', pomylone: 'Narwiański Park Narodowy' })
    expect(p('prady', 'Prąd Północnorównikowy', 'południoworównikowy').w).toBe('zle')
  })
  it('elektrownia: liczy się miejsce, a nie rodzaj ani przypadek', () => {
    const p = (n: string, wpis: string) => ok(sprawdzNazwe(wpis, w('elektrownie').find((o) => o.n === n)!, w('elektrownie')))
    for (const [n, x] of [['Elektrownia Włocławek', 'elektrownia wodna Włocławek'], ['Elektrownia Solina', 'elektrownia wodna Solina'], ['Elektrownia Solina', 'zapora w Solinie'], ['Elektrownia Żarnowiec', 'elektrownia szczytowo-pompowa Żarnowiec'], ['Elektrownia Bełchatów', 'elektrownia w Bełchatowie'], ['Elektrownia Turów', 'Turoszów'], ['Elektrownia Jaworzno', 'Jaworzno 3'], ['Elektrownia jądrowa Lubiatowo-Kopalino', 'elektrownia jądrowa Lubiatowo'], ['Elektrownia jądrowa Lubiatowo-Kopalino', 'elektrownia atomowa Lubiatowo'], ['Morska farma wiatrowa Baltic Power', 'farma Baltic Power'], ['Morska farma wiatrowa Baltic Power', 'morska farma wiatrowa Baltic Power'], ['Elektrownia Opole', 'elektrownia Opole']]) expect(p(n, x), x).toBe(true)
    expect(p('Elektrownia Opole', 'elektrownia Rybnik')).toBe(false)
    expect(sprawdzNazwe('elektrownia', w('elektrownie')[0], w('elektrownie')).w).not.toBe('ok')
  })
  it('prąd bez strony świata to niepełna nazwa, a nie błąd', () => {
    for (const [n, x] of [['Prąd Wschodniogrenlandzki', 'Prąd Grenlandzki'], ['Prąd Północnorównikowy', 'równikowy'], ['Prąd Wschodnioaustralijski', 'australijski']]) expect(sprawdzNazwe(x, w('prady').find((o) => o.n === n)!, w('prady')).w, x).toBe('niepelne')
  })
  it('kraina zamiast parku daje podpowiedź, a podobne słowo nie uchodzi za literówkę', () => {
    const nazwy = new Set(w('parki').map((o) => o.a[0]))
    for (const l of Object.values(KRAINY_PARKOW)) for (const n of l) expect(nazwy.has(n), n).toBe(true)
    const p = (n: string, x: string) => sprawdzNazwe(x, w('parki').find((o) => o.a[0] === n)!, w('parki')).w
    for (const [k, [n]] of Object.entries(KRAINY_PARKOW)) expect(p(n, k), k).toBe('zle')
    expect(p('Woliński', 'Wołyński')).toBe('zle'); expect(p('Poleski', 'polski')).toBe('zle'); expect(p('Woliński', 'wolinski')).toBe('ok'); expect(p('Tatrzański', 'TPN')).toBe('ok')
  })
  it('podobna nazwa czegoś innego nie przechodzi jako literówka, także z „Park Narodowy”', () => {
    const p = (n: string, x: string) => sprawdzNazwe(x, w('parki').find((o) => o.a[0] === n)!, w('parki')).w
    for (const [n, x] of [['Magurski', 'Mazurski'], ['Poleski', 'Podlaski'], ['Poleski', 'Polski'], ['Woliński', 'Wołyński'], ['Wigierski', 'Węgierski']]) for (const k of ['', ' Park Narodowy', ' PN', ' park narodowy']) expect(p(n, x + k), x + k).toBe('zle')
    for (const [n, x] of [['Magurski', 'Magurski Park Narodowy'], ['Magurski', 'magurski pn'], ['Poleski', 'Park Narodowy Poleski'], ['Ujście Warty', 'Park Narodowy Ujście Warty'], ['Ujście Warty', 'ujscie warty']]) expect(p(n, x), x).toBe('ok')
    expect(p('Magurski', 'Magursky Park Narodowy')).toBe('literowka')
    const prad = (n: string, x: string) => sprawdzNazwe(x, w('prady').find((o) => o.n === n)!, w('prady')).w
    expect(prad('Prąd Wschodniogrenlandzki', 'Prąd Zachodniogrenlandzki')).toBe('zle'); expect(prad('Prąd Wschodniogrenlandzki', 'Prąd Wschodnogrenlandzki')).toBe('literowka')
    for (const x of ['grafit', 'granat']) expect(sprawdzNazwe(x, surowiecZloza(w('surowce').find((o) => o.n === 'Strzegom')!)!, SUROWCE).w, x).toBe('zle')
  })
  it('literówka w słowie „przylądek” czy „wyspa” nie przekreśla krótkiej nazwy', () => {
    const jak = (z: string, n: string, x: string) => { const l = mapa.obiekty.filter((o) => o.z === z), o = l.find((o) => o.n === n); if (!o) throw new Error('brak ' + n); return sprawdzNazwe(x, o, l).w }
    for (const [z, n, x] of [['przyladki', 'Przylądek Horn', 'Przylądk Horn'], ['przyladki', 'Przylądek Roca', 'Pzylądek Roca'], ['polwyspy', 'Półwysep Jork', 'Półwysp Jork'], ['jeziora', 'Jezioro Eyre', 'Jezior Eyre'], ['elektrownie', 'Elektrownia jądrowa Lubiatowo-Kopalino', 'Eelktrownia jądrowa Lubiatowo-Kopalino'], ['zatoki', 'Zatoka Lwia', 'Zatok Lwia'], ['wyspy', 'Wyspa Man', 'Wypsa Man']]) expect(jak(z, n, x), x).toBe('literowka')
    expect(jak('przyladki', 'Przylądek Horn', 'Przylądk Roca')).toBe('zle')
    expect(jak('wyspy', 'Wyspa Man', 'Wypsa Mon')).toBe('zle')
    expect(jak('panstwa', 'Macedonia Północna', 'Macedonia Pn.')).toBe('ok'); expect(jak('panstwa', 'Korea Południowa', 'Korea Pd')).toBe('ok'); expect(jak('panstwa', 'Korea Południowa', 'Korea Pn.')).toBe('zle')
  })
  it('dwie nazwy jednego prądu, z drugą w nawiasie', () => {
    const prad = (n: string, x: string) => sprawdzNazwe(x, w('prady').find((o) => o.n === n)!, w('prady')).w
    for (const [n, x] of [['Prąd Zatokowy', 'Prąd Zatokowy (Golfsztrom)'], ['Prąd Zatokowy', 'Golfsztrom (Prąd Zatokowy)'], ['Kuro Siwo', 'Kuro Siwo (Prąd Japoński)'], ['Prąd Peruwiański', 'Peruwiański (Humboldta)']]) expect(prad(n, x), x).toBe('ok')
    expect(prad('Prąd Zatokowy', 'Prąd Zatokowy (Labradorski)')).not.toBe('ok')
  })
  it('przymiotnik bez ostatniej litery to literówka, choć tak nazywa się park', () => {
    for (const [z, n, x] of [['wojewodztwa', 'wielkopolskie', 'wielkopolski'], ['wojewodztwa', 'podlaskie', 'podlaski'], ['wojewodztwa', 'świętokrzyskie', 'świętokrzyski'], ['morza', 'Morze Norweskie', 'Morze Norweski']]) {
      const l = mapa.obiekty.filter((o) => o.z === z); expect(sprawdzNazwe(x, l.find((o) => o.n === n)!, l).w, x).toBe('literowka')
    }
    const usa = mapa.obiekty.filter((o) => o.z === 'panstwa'); expect(sprawdzNazwe('U.S.A.', usa.find((o) => o.n === 'Stany Zjednoczone')!, usa).w).toBe('ok')
  })
  it('surowce: przyjmuje potoczne nazwy, a kredę tylko w Chełmie', () => {
    const p = (n: string, x: string) => ok(sprawdzNazwe(x, surowiecZloza(w('surowce').find((o) => o.n === n)!)!, SUROWCE))
    for (const [n, x] of [['Olkusz', 'rudy cynkowo-ołowiowe'], ['Opole', 'wapień i margiel'], ['Kielce', 'skały wapienne'], ['Podhale', 'źródła geotermalne'], ['Dębno', 'ropa naftowa i gaz ziemny'], ['Dębno', 'ropa'], ['Chełm', 'kreda'], ['Nowogrodziec', 'kaolinit'], ['Przemyśl', 'metan']]) expect(p(n, x), x).toBe(true)
    expect(p('Kielce', 'kreda')).toBe(false); expect(p('Kielce', 'surowce skalne')).toBe(false); expect(p('Przemyśl', 'ropa naftowa')).toBe(false)
  })
  it('każdy surowiec z mapy ma odpowiedź, a węgiel trzeba doprecyzować', () => {
    for (const o of w('surowce')) expect(SUROWCE.some((s) => s.n === o.co), o.co).toBe(true)
    const s = (n: string, wpis: string) => sprawdzNazwe(wpis, SUROWCE.find((x) => x.n === n)!, SUROWCE)
    expect(s('węgiel kamienny', 'węgiel').w).toBe('niepelne')
    expect(s('węgiel kamienny', 'węgiel brunatny').w).toBe('zle')
    for (const [n, wpis] of [['rudy miedzi i srebro', 'miedź'], ['sól kamienna', 'sól'], ['ropa naftowa', 'ropa'], ['gaz ziemny', 'gaz'], ['wapienie i margle', 'wapień'], ['rudy cynku i ołowiu', 'cynk i ołów'], ['węgiel kamienny', 'wegiel kamienny']]) expect(ok(s(n, wpis)), wpis).toBe(true)
  })
  it('każdy zestaw w menu ma obiekty', () => { for (const x of ZAKRESY) for (const z of x.warstwy) expect(zestaw(mapa, x.k, z).length, x.k + z).toBeGreaterThan(3) })
})
